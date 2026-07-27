import { useCallback, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Connection,
  type Edge as RFEdge,
  type EdgeChange,
  type NodeChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useI18n } from '../i18n';
import { createNode, nodeSize } from '../lib/nodeFactory';
import { useProject } from '../store/project';
import { useTheme } from '../theme';
import { TOOLS } from '../tools';
import type { NodeKind, StoryNode } from '../types/project';
import { nodeTypes, type StoryFlowNode } from './nodes';

/** Цвета блоков на миникарте — те же, что и на карте. */
const NODE_COLOR: Record<NodeKind, string> = {
  scene: 'var(--node-scene)',
  dialogue: 'var(--node-dialogue)',
  choice: 'var(--node-choice)',
  condition: 'var(--node-condition)',
  action: 'var(--node-action)',
  ending: 'var(--node-ending)',
  note: 'var(--node-note)',
};

interface StoryCanvasProps {
  activeTool: string;
  onToolUsed: () => void;
}

/** Внутрь какой сцены попал блок: берём самую маленькую рамку, накрывающую его центр. */
function findScene(node: StoryNode, scenes: StoryNode[]): string | null {
  const size = nodeSize(node);
  const cx = node.position.x + size.width / 2;
  const cy = node.position.y + size.height / 2;

  let best: { id: string; area: number } | null = null;
  for (const scene of scenes) {
    const box = nodeSize(scene);
    const inside =
      cx >= scene.position.x &&
      cx <= scene.position.x + box.width &&
      cy >= scene.position.y &&
      cy <= scene.position.y + box.height;
    if (!inside) continue;
    const area = box.width * box.height;
    if (!best || area < best.area) best = { id: scene.id, area };
  }
  return best?.id ?? null;
}

function CanvasInner({ activeTool, onToolUsed }: StoryCanvasProps) {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const { project } = state;
  const { screenToFlowPosition } = useReactFlow();
  const { theme } = useTheme();

  /**
   * Замеры блоков, которые присылает холст. Узлы мы пересобираем из проекта на
   * каждой перерисовке, поэтому размеры надо хранить отдельно — без них
   * миникарта считает блоки безразмерными и не рисует их вовсе.
   */
  const [measured, setMeasured] = useState<Record<string, { width: number; height: number }>>({});
  const selected = useMemo(() => new Set(state.selection), [state.selection]);

  const activeKind = useMemo<NodeKind | null>(
    () => TOOLS.find((tool) => tool.id === activeTool)?.kind ?? null,
    [activeTool],
  );

  const rfNodes = useMemo<StoryFlowNode[]>(
    () =>
      project.nodes.map((node) => ({
        id: node.id,
        type: node.kind,
        position: node.position,
        data: { node, isStart: project.meta.startNodeId === node.id },
        measured: measured[node.id],
        selected: selected.has(node.id),
        // Рамки сцен всегда под блоками, заметки — над всеми.
        zIndex: node.kind === 'scene' ? 0 : node.kind === 'note' ? 2 : 1,
      })),
    [project.nodes, project.meta.startNodeId, selected, measured],
  );

  const rfEdges = useMemo<RFEdge[]>(
    () =>
      project.edges.map((edge) => ({
        id: edge.id,
        source: edge.sourceNodeId,
        sourceHandle: edge.sourcePort,
        target: edge.targetNodeId,
        targetHandle: 'in',
        type: 'smoothstep',
        className: edge.kind === 'jump' ? 'edge--jump' : undefined,
      })),
    [project.edges],
  );

  const handleNodesChange = useCallback(
    (changes: NodeChange<StoryFlowNode>[]) => {
      const positions: Record<string, { x: number; y: number }> = {};
      const sizes: Record<string, { width: number; height: number }> = {};
      const removed: string[] = [];
      let nextSelected: Set<string> | null = null;

      for (const change of changes) {
        if (change.type === 'position' && change.position) {
          const moved = project.nodes.find((node) => node.id === change.id);
          // Рамка сцены тащит за собой всё, что внутри неё лежит.
          if (moved?.kind === 'scene') {
            const dx = change.position.x - moved.position.x;
            const dy = change.position.y - moved.position.y;
            for (const child of project.nodes) {
              if (child.sceneId === moved.id) {
                positions[child.id] = { x: child.position.x + dx, y: child.position.y + dy };
              }
            }
          }
          positions[change.id] = change.position;
        } else if (change.type === 'remove') {
          removed.push(change.id);
        } else if (change.type === 'select') {
          nextSelected ??= new Set(selected);
          if (change.selected) nextSelected.add(change.id);
          else nextSelected.delete(change.id);
        } else if (change.type === 'dimensions' && change.dimensions) {
          sizes[change.id] = change.dimensions;
        }
      }

      if (Object.keys(sizes).length) {
        setMeasured((current) => {
          const changed = Object.entries(sizes).some(
            ([id, size]) =>
              current[id]?.width !== size.width || current[id]?.height !== size.height,
          );
          return changed ? { ...current, ...sizes } : current;
        });
      }

      if (Object.keys(positions).length) dispatch({ type: 'moveNodes', positions });
      if (removed.length) dispatch({ type: 'removeNodes', ids: removed });
      if (nextSelected) dispatch({ type: 'setSelection', ids: [...nextSelected] });
    },
    [dispatch, project.nodes, selected],
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange<RFEdge>[]) => {
      const removed = changes.filter((change) => change.type === 'remove').map((change) => change.id);
      if (removed.length) dispatch({ type: 'removeEdges', ids: removed });
    },
    [dispatch],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;

      // Связь в блок, к которому уже кто-то ведёт, — это возврат назад: рисуем пунктиром.
      const alreadyReached = project.edges.some((edge) => edge.targetNodeId === connection.target);

      dispatch({
        type: 'addEdge',
        edge: {
          id: crypto.randomUUID(),
          sourceNodeId: connection.source,
          sourcePort: connection.sourceHandle ?? 'out',
          targetNodeId: connection.target,
          kind: alreadyReached ? 'jump' : 'flow',
        },
      });
    },
    [dispatch, project.edges],
  );

  /** Клик по холсту при выбранном инструменте создаёт блок. */
  const createAtPointer = useCallback(
    (event: React.MouseEvent) => {
      if (!activeKind) return false;
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const size =
        activeKind === 'scene' ? { width: 640, height: 420 } : { width: 236, height: 78 };
      const sceneCount = project.nodes.filter((node) => node.kind === 'scene').length;

      const node = createNode(
        activeKind,
        { x: Math.round(point.x - size.width / 2), y: Math.round(point.y - size.height / 2) },
        '',
        sceneCount,
      );
      node.sceneId = activeKind === 'scene' ? null : findScene(node, project.nodes.filter((n) => n.kind === 'scene'));

      dispatch({ type: 'addNode', node });
      onToolUsed();
      return true;
    },
    [activeKind, dispatch, onToolUsed, project.nodes, screenToFlowPosition],
  );

  /** После перетаскивания пересчитываем, в какой сцене теперь лежат блоки. */
  const handleDragStop = useCallback(() => {
    const scenes = project.nodes.filter((node) => node.kind === 'scene');
    const assignments: Record<string, string | null> = {};
    for (const node of project.nodes) {
      if (node.kind === 'scene') continue;
      const sceneId = findScene(node, scenes);
      if (sceneId !== node.sceneId) assignments[node.id] = sceneId;
    }
    if (Object.keys(assignments).length) dispatch({ type: 'setNodeScene', assignments });
  }, [dispatch, project.nodes]);

  const isEmpty = project.nodes.length === 0;

  return (
    <main
      className={`canvas${activeKind ? ' canvas--placing' : ''}${
        activeTool === 'connect' ? ' canvas--connecting' : ''
      }`}
    >
      <ReactFlow<StoryFlowNode>
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={handleConnect}
        onNodeDragStop={handleDragStop}
        onPaneClick={createAtPointer}
        onNodeClick={(event) => createAtPointer(event)}
        deleteKeyCode={['Delete', 'Backspace']}
        colorMode={theme}
        // Связь притягивается к ближайшей точке — не нужно попадать в неё точно.
        connectionRadius={55}
        minZoom={0.15}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        fitView
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="var(--border)" />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          className="minimap"
          maskColor="var(--minimap-mask)"
          nodeColor={(node) => NODE_COLOR[node.type as NodeKind] ?? 'var(--fg-dim)'}
        />
      </ReactFlow>

      {isEmpty && (
        <div className="canvas__empty">
          <div className="canvas__empty-title">{t('canvas.empty.title')}</div>
          <div className="canvas__empty-hint">{t('canvas.empty.hint')}</div>
        </div>
      )}
    </main>
  );
}

export function StoryCanvas(props: StoryCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
