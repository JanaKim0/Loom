import { useI18n } from '../../i18n';
import { assetUrl } from '../../lib/fileAccess';
import { useProject } from '../../store/project';
import type {
  Asset,
  AssetKind,
  DialogueNode,
  EndingNode,
  NoteNode,
  SceneNode,
  StagePosition,
  StoryNode,
  TransitionKind,
} from '../../types/project';
import { Field } from '../ui';

const STAGE_POSITIONS: StagePosition[] = ['left', 'center', 'right'];
const TRANSITIONS: TransitionKind[] = ['none', 'dissolve', 'fade'];

export function NodeInspector({ node }: { node: StoryNode }) {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const isStart = state.project.meta.startNodeId === node.id;

  return (
    <div className="panel-body">
      <div className="inspector__kind">{t(`tools.${node.kind}`)}</div>

      <Field label={t('inspector.title')} hint={t('inspector.title.hint')}>
        <input
          className="input"
          value={node.title}
          placeholder={t(`tools.${node.kind}`)}
          onChange={(event) =>
            dispatch({ type: 'renameNode', id: node.id, title: event.target.value })
          }
        />
      </Field>

      {node.kind === 'scene' && <SceneFields node={node} />}
      {node.kind === 'dialogue' && <DialogueFields node={node} />}
      {node.kind === 'ending' && <EndingFields node={node} />}
      {node.kind === 'note' && <NoteFields node={node} />}
      {node.kind === 'choice' && <div className="notice">{t('inspector.choice.hint')}</div>}
      {(node.kind === 'condition' || node.kind === 'action') && (
        <div className="notice">{t('inspector.stage4')}</div>
      )}

      {node.kind !== 'note' && node.kind !== 'scene' && (
        <button
          type="button"
          className="btn btn--wide"
          disabled={isStart}
          onClick={() => dispatch({ type: 'setStartNode', id: node.id })}
        >
          {isStart ? t('inspector.isStart') : t('inspector.makeStart')}
        </button>
      )}
    </div>
  );
}

/** Выпадающий список ассетов одного вида. */
function AssetSelect({
  kind,
  value,
  onChange,
  emptyLabel,
}: {
  kind: AssetKind;
  value: string | null;
  onChange: (id: string | null) => void;
  emptyLabel: string;
}) {
  const { state } = useProject();
  const options: Asset[] = state.project.assets.filter((asset) => asset.kind === kind);

  return (
    <select
      className="input"
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value || null)}
    >
      <option value="">{emptyLabel}</option>
      {options.map((asset) => (
        <option key={asset.id} value={asset.id}>
          {asset.name}
        </option>
      ))}
    </select>
  );
}

function AssetPreview({ id }: { id: string | null }) {
  const { state } = useProject();
  const asset = state.project.assets.find((item) => item.id === id);
  if (!asset) return null;
  return <img className="preview" src={assetUrl(asset.path)} alt={asset.name} />;
}

function SceneFields({ node }: { node: SceneNode }) {
  const { t } = useI18n();
  const { dispatch } = useProject();
  const update = (data: SceneNode['data']) =>
    dispatch({ type: 'updateNodeData', id: node.id, data });

  return (
    <>
      <Field label={t('inspector.background')}>
        <AssetSelect
          kind="background"
          value={node.data.backgroundAssetId}
          emptyLabel={t('inspector.noBackground')}
          onChange={(backgroundAssetId) => update({ ...node.data, backgroundAssetId })}
        />
      </Field>
      <AssetPreview id={node.data.backgroundAssetId} />

      <Field label={t('inspector.music')}>
        <AssetSelect
          kind="music"
          value={node.data.musicAssetId}
          emptyLabel={t('inspector.noMusic')}
          onChange={(musicAssetId) => update({ ...node.data, musicAssetId })}
        />
      </Field>

      <Field label={t('inspector.transition')}>
        <select
          className="input"
          value={node.data.transition}
          onChange={(event) =>
            update({ ...node.data, transition: event.target.value as TransitionKind })
          }
        >
          {TRANSITIONS.map((transition) => (
            <option key={transition} value={transition}>
              {t(`inspector.transition.${transition}`)}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}

function DialogueFields({ node }: { node: DialogueNode }) {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const { characters } = state.project;
  const update = (data: DialogueNode['data']) =>
    dispatch({ type: 'updateNodeData', id: node.id, data });

  return (
    <>
      <Field label={t('inspector.speaker')}>
        <select
          className="input"
          value={node.data.speakerId ?? ''}
          onChange={(event) => update({ ...node.data, speakerId: event.target.value || null })}
        >
          <option value="">{t('inspector.narrator')}</option>
          {characters.map((character) => (
            <option key={character.id} value={character.id}>
              {character.name || character.codeName}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t('inspector.text')}>
        <textarea
          className="input textarea"
          rows={5}
          value={node.data.text}
          placeholder={t('inspector.text.placeholder')}
          onChange={(event) => update({ ...node.data, text: event.target.value })}
        />
      </Field>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={node.data.isThought}
          onChange={(event) => update({ ...node.data, isThought: event.target.checked })}
        />
        {t('inspector.isThought')}
      </label>

      <div className="section__title">{t('inspector.stage')}</div>
      {characters.length === 0 && <div className="muted-small">{t('inspector.noCharacters')}</div>}

      {STAGE_POSITIONS.map((position) => {
        const slot = node.data.stage[position];
        const character = characters.find((item) => item.id === slot?.characterId);
        return (
          <div className="stage-slot" key={position}>
            <span className="stage-slot__label">{t(`inspector.stage.${position}`)}</span>
            <select
              className="input"
              value={slot?.characterId ?? ''}
              onChange={(event) => {
                const characterId = event.target.value;
                const next = characters.find((item) => item.id === characterId);
                update({
                  ...node.data,
                  stage: {
                    ...node.data.stage,
                    [position]: characterId
                      ? { characterId, spriteId: next?.sprites[0]?.id ?? '' }
                      : null,
                  },
                });
              }}
            >
              <option value="">{t('inspector.nobody')}</option>
              {characters.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name || item.codeName}
                </option>
              ))}
            </select>

            {character && (
              <select
                className="input"
                value={slot?.spriteId ?? ''}
                onChange={(event) =>
                  update({
                    ...node.data,
                    stage: {
                      ...node.data.stage,
                      [position]: { characterId: character.id, spriteId: event.target.value },
                    },
                  })
                }
              >
                <option value="">{t('inspector.noSprite')}</option>
                {character.sprites.map((sprite) => (
                  <option key={sprite.id} value={sprite.id}>
                    {sprite.emotion || t('characters.emotion')}
                  </option>
                ))}
              </select>
            )}
          </div>
        );
      })}

      <Field label={t('inspector.cg')} hint={t('inspector.cg.hint')}>
        <AssetSelect
          kind="cg"
          value={node.data.cgAssetId}
          emptyLabel={t('inspector.noCg')}
          onChange={(cgAssetId) => update({ ...node.data, cgAssetId })}
        />
      </Field>
      <AssetPreview id={node.data.cgAssetId} />
    </>
  );
}

function EndingFields({ node }: { node: EndingNode }) {
  const { t } = useI18n();
  const { dispatch } = useProject();
  const update = (data: EndingNode['data']) =>
    dispatch({ type: 'updateNodeData', id: node.id, data });

  return (
    <>
      <Field label={t('inspector.endingName')} hint={t('inspector.endingName.hint')}>
        <input
          className="input"
          value={node.data.endingName}
          onChange={(event) => update({ ...node.data, endingName: event.target.value })}
        />
      </Field>
      <Field label={t('inspector.endingText')}>
        <textarea
          className="input textarea"
          rows={3}
          value={node.data.text}
          onChange={(event) => update({ ...node.data, text: event.target.value })}
        />
      </Field>
    </>
  );
}

function NoteFields({ node }: { node: NoteNode }) {
  const { t } = useI18n();
  const { dispatch } = useProject();
  return (
    <Field label={t('inspector.noteText')}>
      <textarea
        className="input textarea"
        rows={5}
        value={node.data.text}
        onChange={(event) =>
          dispatch({
            type: 'updateNodeData',
            id: node.id,
            data: { ...node.data, text: event.target.value },
          })
        }
      />
    </Field>
  );
}
