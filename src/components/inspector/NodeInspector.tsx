import { useI18n } from '../../i18n';
import { assetUrl } from '../../lib/fileAccess';
import { useProject } from '../../store/project';
import type {
  ActionNode,
  Asset,
  AssetKind,
  ChoiceNode,
  ConditionNode,
  DialogueNode,
  EndingNode,
  NoteNode,
  SceneNode,
  ScreenEffect,
  StagePosition,
  StoryNode,
  TransitionKind,
} from '../../types/project';
import { Field } from '../ui';
import { ConditionEditor, defaultRule } from './ConditionEditor';
import { EffectsEditor } from './EffectsEditor';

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
      {node.kind === 'choice' && <ChoiceFields node={node} />}
      {node.kind === 'condition' && <ConditionFields node={node} />}
      {node.kind === 'action' && <ActionFields node={node} />}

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
  return <img className="asset-preview" src={assetUrl(asset.path)} alt={asset.name} />;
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
      {state.project.variables.length > 0 && (
        <div className="muted-small">{t('inspector.text.tip')}</div>
      )}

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

      <div className="section__title">{t('inspector.showIf')}</div>
      {!node.data.condition && state.project.variables.length > 0 && (
        <button
          type="button"
          className="btn btn--small"
          onClick={() =>
            update({
              ...node.data,
              condition: { mode: 'all', rules: [defaultRule(state.project.variables[0])] },
            })
          }
        >
          + {t('inspector.addCondition')}
        </button>
      )}
      {node.data.condition && (
        <ConditionEditor
          condition={node.data.condition}
          allowEmpty
          onChange={(condition) => update({ ...node.data, condition })}
        />
      )}
      {state.project.variables.length === 0 && (
        <div className="muted-small">{t('logic.noVariables')}</div>
      )}
    </>
  );
}

function ChoiceFields({ node }: { node: ChoiceNode }) {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const hasVariables = state.project.variables.length > 0;

  const update = (data: ChoiceNode['data']) =>
    dispatch({ type: 'updateNodeData', id: node.id, data });

  const setOption = (id: string, patch: Partial<ChoiceNode['data']['options'][number]>) =>
    update({
      ...node.data,
      options: node.data.options.map((option) =>
        option.id === id ? { ...option, ...patch } : option,
      ),
    });

  return (
    <>
      <Field label={t('inspector.prompt')} hint={t('inspector.prompt.hint')}>
        <input
          className="input"
          value={node.data.prompt}
          onChange={(event) => update({ ...node.data, prompt: event.target.value })}
        />
      </Field>

      {node.data.options.map((option, index) => (
        <div className="option-card" key={option.id}>
          <div className="option-card__title">
            {option.text || t('node.choice.option', { n: index + 1 })}
          </div>

          <div className="section__title">{t('inspector.effects')}</div>
          <EffectsEditor
            effects={option.effects}
            onChange={(effects) => setOption(option.id, { effects })}
          />

          <div className="section__title">{t('inspector.optionCondition')}</div>
          {hasVariables && !option.condition && (
            <button
              type="button"
              className="btn btn--small"
              onClick={() =>
                setOption(option.id, {
                  condition: { mode: 'all', rules: [defaultRule(state.project.variables[0])] },
                })
              }
            >
              + {t('inspector.addCondition')}
            </button>
          )}
          {option.condition && (
            <ConditionEditor
              condition={option.condition}
              allowEmpty
              onChange={(condition) => setOption(option.id, { condition })}
            />
          )}
          {!hasVariables && <div className="muted-small">{t('logic.noVariables')}</div>}
        </div>
      ))}

      <div className="muted-small">{t('inspector.choice.hint')}</div>
    </>
  );
}

function ConditionFields({ node }: { node: ConditionNode }) {
  const { t } = useI18n();
  const { dispatch } = useProject();

  return (
    <>
      <div className="notice">{t('inspector.condition.hint')}</div>
      <ConditionEditor
        condition={node.data.condition}
        allowEmpty={false}
        onChange={(condition) =>
          dispatch({
            type: 'updateNodeData',
            id: node.id,
            data: { condition: condition ?? { mode: 'all', rules: [] } },
          })
        }
      />
    </>
  );
}

const SCREEN_EFFECTS: ScreenEffect[] = ['shake', 'flash', 'blackout'];

function ActionFields({ node }: { node: ActionNode }) {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const update = (data: ActionNode['data']) =>
    dispatch({ type: 'updateNodeData', id: node.id, data });

  const textVariables = state.project.variables.filter((item) => item.type === 'text');

  return (
    <>
      <div className="section__title">{t('inspector.effects')}</div>
      <EffectsEditor
        effects={node.data.effects}
        onChange={(effects) => update({ ...node.data, effects })}
      />

      <Field label={t('inspector.sound')}>
        <AssetSelect
          kind="sound"
          value={node.data.soundAssetId}
          emptyLabel={t('inspector.noSound')}
          onChange={(soundAssetId) => update({ ...node.data, soundAssetId })}
        />
      </Field>

      <Field label={t('inspector.screenEffect')}>
        <select
          className="input"
          value={node.data.screenEffect ?? ''}
          onChange={(event) =>
            update({
              ...node.data,
              screenEffect: (event.target.value || null) as ScreenEffect | null,
            })
          }
        >
          <option value="">{t('inspector.noScreenEffect')}</option>
          {SCREEN_EFFECTS.map((effect) => (
            <option key={effect} value={effect}>
              {t(`inspector.screenEffect.${effect}`)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t('inspector.ask')} hint={t('inspector.ask.hint')}>
        <select
          className="input"
          value={node.data.inputVariableId ?? ''}
          disabled={textVariables.length === 0}
          onChange={(event) =>
            update({ ...node.data, inputVariableId: event.target.value || null })
          }
        >
          <option value="">
            {textVariables.length ? t('inspector.noAsk') : t('inspector.needTextVariable')}
          </option>
          {textVariables.map((variable) => (
            <option key={variable.id} value={variable.id}>
              {variable.name || variable.codeName}
            </option>
          ))}
        </select>
      </Field>

      {node.data.inputVariableId && (
        <Field label={t('inspector.askPrompt')}>
          <input
            className="input"
            value={node.data.inputPrompt ?? ''}
            placeholder={t('inspector.askPrompt.placeholder')}
            onChange={(event) => update({ ...node.data, inputPrompt: event.target.value })}
          />
        </Field>
      )}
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
