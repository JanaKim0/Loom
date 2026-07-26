import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import {
  createEmptyProject,
  type Edge,
  type LoomProject,
  type StoryNode,
} from '../types/project';

export interface ProjectState {
  project: LoomProject;
  /** Путь к открытому файлу. null — проект ещё ни разу не сохраняли. */
  filePath: string | null;
  /** Есть несохранённые изменения. */
  dirty: boolean;
}

export type ProjectAction =
  | { type: 'load'; project: LoomProject; filePath: string | null }
  | { type: 'reset' }
  | { type: 'saved'; filePath: string }
  | { type: 'setTitle'; title: string }
  | { type: 'addNode'; node: StoryNode }
  | { type: 'moveNodes'; positions: Record<string, { x: number; y: number }> }
  | { type: 'renameNode'; id: string; title: string }
  | { type: 'updateNodeData'; id: string; data: StoryNode['data'] }
  | { type: 'setNodeScene'; assignments: Record<string, string | null> }
  | { type: 'removeNodes'; ids: string[] }
  | { type: 'addEdge'; edge: Edge }
  | { type: 'removeEdges'; ids: string[] }
  | { type: 'setStartNode'; id: string | null };

function initialState(): ProjectState {
  return { project: createEmptyProject(''), filePath: null, dirty: false };
}

function reducer(state: ProjectState, action: ProjectAction): ProjectState {
  switch (action.type) {
    case 'load':
      return { project: action.project, filePath: action.filePath, dirty: false };

    case 'reset':
      return initialState();

    case 'saved':
      return { ...state, filePath: action.filePath, dirty: false };

    case 'setTitle':
      return touch(state, {
        ...state.project,
        meta: { ...state.project.meta, title: action.title },
      });

    case 'addNode': {
      const nodes = [...state.project.nodes, action.node];
      // Первый созданный блок автоматически становится началом истории.
      const startNodeId =
        state.project.meta.startNodeId ?? (action.node.kind === 'note' ? null : action.node.id);
      return touch(state, { ...state.project, nodes, meta: { ...state.project.meta, startNodeId } });
    }

    case 'moveNodes': {
      const nodes = state.project.nodes.map((node) =>
        action.positions[node.id] ? { ...node, position: action.positions[node.id] } : node,
      );
      return touch(state, { ...state.project, nodes });
    }

    case 'renameNode': {
      const nodes = state.project.nodes.map((node) =>
        node.id === action.id ? { ...node, title: action.title } : node,
      );
      return touch(state, { ...state.project, nodes });
    }

    case 'updateNodeData': {
      const nodes = state.project.nodes.map((node) =>
        node.id === action.id ? ({ ...node, data: action.data } as StoryNode) : node,
      );
      return touch(state, { ...state.project, nodes });
    }

    case 'setNodeScene': {
      const nodes = state.project.nodes.map((node) =>
        node.id in action.assignments ? { ...node, sceneId: action.assignments[node.id] } : node,
      );
      return touch(state, { ...state.project, nodes });
    }

    case 'removeNodes': {
      const removed = new Set(action.ids);
      const nodes = state.project.nodes
        .filter((node) => !removed.has(node.id))
        // Блоки, лежавшие в удалённой сцене, перестают ей принадлежать.
        .map((node) => (node.sceneId && removed.has(node.sceneId) ? { ...node, sceneId: null } : node));
      const edges = state.project.edges.filter(
        (edge) => !removed.has(edge.sourceNodeId) && !removed.has(edge.targetNodeId),
      );
      const startNodeId = state.project.meta.startNodeId;
      return touch(state, {
        ...state.project,
        nodes,
        edges,
        meta: {
          ...state.project.meta,
          startNodeId: startNodeId && removed.has(startNodeId) ? null : startNodeId,
        },
      });
    }

    case 'addEdge': {
      // Из одного выхода идёт ровно одна связь — новая вытесняет старую.
      const edges = state.project.edges.filter(
        (edge) =>
          !(
            edge.sourceNodeId === action.edge.sourceNodeId &&
            edge.sourcePort === action.edge.sourcePort
          ),
      );
      return touch(state, { ...state.project, edges: [...edges, action.edge] });
    }

    case 'removeEdges': {
      const removed = new Set(action.ids);
      return touch(state, {
        ...state.project,
        edges: state.project.edges.filter((edge) => !removed.has(edge.id)),
      });
    }

    case 'setStartNode':
      return touch(state, {
        ...state.project,
        meta: { ...state.project.meta, startNodeId: action.id },
      });
  }
}

function touch(state: ProjectState, project: LoomProject): ProjectState {
  return { ...state, project, dirty: true };
}

const ProjectContext = createContext<{
  state: ProjectState;
  dispatch: Dispatch<ProjectAction>;
} | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProject() {
  const value = useContext(ProjectContext);
  if (!value) throw new Error('useProject must be used inside <ProjectProvider>');
  return value;
}
