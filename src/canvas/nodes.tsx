import { Handle, NodeResizer, Position, type Node, type NodeProps } from '@xyflow/react';
import { useI18n } from '../i18n';
import { createChoiceOption, NODE_SIZE } from '../lib/nodeFactory';
import { useProject } from '../store/project';
import type {
  ActionNode,
  ChoiceNode,
  ConditionNode,
  DialogueNode,
  EndingNode,
  NoteNode,
  SceneNode,
  StoryNode,
} from '../types/project';
import { ToolIcon } from '../components/ToolIcon';
import { NodeTitle } from './NodeTitle';

export type StoryFlowNode = Node<{ node: StoryNode; isStart: boolean }>;

function Card({
  kind,
  children,
  width,
}: {
  kind: string;
  children: React.ReactNode;
  width: number;
}) {
  return (
    <div className={`node node--${kind}`} style={{ width }}>
      {children}
    </div>
  );
}

function Header({
  kind,
  id,
  title,
  isStart,
}: {
  kind: string;
  id: string;
  title: string;
  isStart?: boolean;
}) {
  const { t } = useI18n();
  return (
    <div className="node__header">
      <span className="node__icon">
        <ToolIcon id={kind} />
      </span>
      <NodeTitle id={id} title={title} placeholder={t(`tools.${kind}`)} />
      {isStart && (
        <span className="node__start" title={t('node.start.hint')}>
          {t('node.start')}
        </span>
      )}
    </div>
  );
}

const targetHandle = <Handle type="target" position={Position.Top} id="in" />;

// ─── Сцена: рамка, внутри которой лежат блоки ────────────────

export function SceneNodeView({ data, selected }: NodeProps<StoryFlowNode>) {
  const node = data.node as SceneNode;
  const { dispatch } = useProject();
  const { t } = useI18n();

  return (
    <div
      className="scene-frame"
      style={{
        width: node.data.size.width,
        height: node.data.size.height,
        borderColor: node.data.color,
        // Цвет заливки берём от цвета сцены, но очень слабый — блоки должны читаться поверх.
        background: `color-mix(in srgb, ${node.data.color} 7%, transparent)`,
      }}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={280}
        minHeight={200}
        color={node.data.color}
        onResize={(_, params) =>
          dispatch({
            type: 'updateNodeData',
            id: node.id,
            data: { ...node.data, size: { width: params.width, height: params.height } },
          })
        }
      />
      <div className="scene-frame__header" style={{ color: node.data.color }}>
        <span className="node__icon">
          <ToolIcon id="scene" />
        </span>
        <NodeTitle id={node.id} title={node.title} placeholder={t('tools.scene')} />
        <SceneAssets node={node} />
      </div>
    </div>
  );
}

/** Подпись у рамки сцены: какой фон и какая музыка выбраны. */
function SceneAssets({ node }: { node: SceneNode }) {
  const { state } = useProject();
  const background = state.project.assets.find((a) => a.id === node.data.backgroundAssetId);
  const music = state.project.assets.find((a) => a.id === node.data.musicAssetId);
  if (!background && !music) return null;

  return (
    <span className="scene-frame__assets">
      {background?.name}
      {background && music && ' · '}
      {music && `♪ ${music.name}`}
    </span>
  );
}

// ─── Диалог ──────────────────────────────────────────────────

export function DialogueNodeView({ data }: NodeProps<StoryFlowNode>) {
  const node = data.node as DialogueNode;
  const { t } = useI18n();
  const { state } = useProject();
  const speaker = state.project.characters.find((item) => item.id === node.data.speakerId);
  const onStage = Object.values(node.data.stage).filter(Boolean).length;

  return (
    <Card kind="dialogue" width={NODE_SIZE.dialogue.width}>
      {targetHandle}
      <Header kind="dialogue" id={node.id} title={node.title} isStart={data.isStart} />
      <div className={`node__body${node.data.text ? '' : ' node__body--muted'}`}>
        {speaker && (
          <span className="node__speaker" style={{ color: speaker.color }}>
            {speaker.name || speaker.codeName}:{' '}
          </span>
        )}
        <span className={node.data.isThought ? 'node__thought' : undefined}>
          {node.data.text || t('node.dialogue.empty')}
        </span>
      </div>
      {onStage > 0 && <div className="node__meta">{t('node.dialogue.onStage', { n: onStage })}</div>}
      <Handle type="source" position={Position.Bottom} id="out" />
    </Card>
  );
}

// ─── Выбор ───────────────────────────────────────────────────

export function ChoiceNodeView({ data }: NodeProps<StoryFlowNode>) {
  const node = data.node as ChoiceNode;
  const { dispatch } = useProject();
  const { t } = useI18n();
  const options = node.data.options;

  function setOptions(next: typeof options) {
    dispatch({ type: 'updateNodeData', id: node.id, data: { ...node.data, options: next } });
  }

  return (
    <Card kind="choice" width={NODE_SIZE.choice.width}>
      {targetHandle}
      <Header kind="choice" id={node.id} title={node.title} isStart={data.isStart} />

      <input
        className="choice__prompt nodrag"
        value={node.data.prompt}
        placeholder={t('node.choice.prompt')}
        onChange={(event) =>
          dispatch({ type: 'updateNodeData', id: node.id, data: { ...node.data, prompt: event.target.value } })
        }
        onKeyDown={(event) => event.stopPropagation()}
      />

      <div className="choice__options">
        {options.map((option, index) => (
          <div className="choice__option" key={option.id}>
            <input
              className="choice__input nodrag"
              value={option.text}
              placeholder={t('node.choice.option', { n: index + 1 })}
              onChange={(event) =>
                setOptions(
                  options.map((item) =>
                    item.id === option.id ? { ...item, text: event.target.value } : item,
                  ),
                )
              }
              onKeyDown={(event) => event.stopPropagation()}
            />
            {/* Логика настраивается в правой панели, а на карте видно, что она есть. */}
            {option.effects.length > 0 && (
              <span className="choice__mark" title={t('node.choice.hasEffects')}>
                ±
              </span>
            )}
            {option.condition?.rules.length ? (
              <span className="choice__mark" title={t('node.choice.hasCondition')}>
                ?
              </span>
            ) : null}

            {options.length > 1 && (
              <button
                type="button"
                className="choice__remove nodrag"
                title={t('node.choice.remove')}
                onClick={() => setOptions(options.filter((item) => item.id !== option.id))}
              >
                ×
              </button>
            )}
            <Handle type="source" position={Position.Right} id={option.id} />
          </div>
        ))}

        <button
          type="button"
          className="choice__add nodrag"
          onClick={() => setOptions([...options, createChoiceOption()])}
        >
          + {t('node.choice.add')}
        </button>
      </div>
    </Card>
  );
}

// ─── Условие ─────────────────────────────────────────────────

export function ConditionNodeView({ data }: NodeProps<StoryFlowNode>) {
  const node = data.node as ConditionNode;
  const { t } = useI18n();
  const isEmpty = node.data.condition.rules.length === 0;

  return (
    <Card kind="condition" width={NODE_SIZE.condition.width}>
      {targetHandle}
      <Header kind="condition" id={node.id} title={node.title} isStart={data.isStart} />
      <div className="node__body node__body--muted">
        {isEmpty ? t('node.condition.empty') : t('node.condition.rules', { n: node.data.condition.rules.length })}
      </div>
      <div className="condition__ports">
        <span className="condition__port condition__port--true">{t('node.condition.true')}</span>
        <span className="condition__port condition__port--false">{t('node.condition.false')}</span>
      </div>
      <Handle type="source" position={Position.Bottom} id="true" style={{ left: '28%' }} />
      <Handle type="source" position={Position.Bottom} id="false" style={{ left: '72%' }} />
    </Card>
  );
}

// ─── Действие ────────────────────────────────────────────────

export function ActionNodeView({ data }: NodeProps<StoryFlowNode>) {
  const node = data.node as ActionNode;
  const { t } = useI18n();

  return (
    <Card kind="action" width={NODE_SIZE.action.width}>
      {targetHandle}
      <Header kind="action" id={node.id} title={node.title} isStart={data.isStart} />
      <div className="node__body node__body--muted">{t('node.action.empty')}</div>
      <Handle type="source" position={Position.Bottom} id="out" />
    </Card>
  );
}

// ─── Конец ───────────────────────────────────────────────────

export function EndingNodeView({ data }: NodeProps<StoryFlowNode>) {
  const node = data.node as EndingNode;
  return (
    <Card kind="ending" width={NODE_SIZE.ending.width}>
      {targetHandle}
      <Header kind="ending" id={node.id} title={node.title} isStart={data.isStart} />
      {node.data.endingName && <div className="node__body">{node.data.endingName}</div>}
    </Card>
  );
}

// ─── Заметка ─────────────────────────────────────────────────

export function NoteNodeView({ data }: NodeProps<StoryFlowNode>) {
  const node = data.node as NoteNode;
  const { dispatch } = useProject();
  const { t } = useI18n();

  return (
    <div className="node node--note" style={{ width: NODE_SIZE.note.width }}>
      <textarea
        className="note__text nodrag"
        value={node.data.text}
        placeholder={t('node.note.placeholder')}
        onChange={(event) =>
          dispatch({ type: 'updateNodeData', id: node.id, data: { ...node.data, text: event.target.value } })
        }
        onKeyDown={(event) => event.stopPropagation()}
      />
    </div>
  );
}

export const nodeTypes = {
  scene: SceneNodeView,
  dialogue: DialogueNodeView,
  choice: ChoiceNodeView,
  condition: ConditionNodeView,
  action: ActionNodeView,
  ending: EndingNodeView,
  note: NoteNodeView,
};
