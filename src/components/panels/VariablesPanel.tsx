import { useState } from 'react';
import { useI18n } from '../../i18n';
import { toCodeName, uniqueCodeName } from '../../lib/translit';
import { useProject } from '../../store/project';
import type { Variable, VariableType } from '../../types/project';
import { EmptyHint, Field } from '../ui';

const TYPES: VariableType[] = ['number', 'boolean', 'text'];

const DEFAULTS: Record<VariableType, number | boolean | string> = {
  number: 0,
  boolean: false,
  text: '',
};

export function VariablesPanel() {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const { variables, nodes } = state.project;
  const [openId, setOpenId] = useState<string | null>(null);

  /** Сколько раз шкала меняется и сколько раз проверяется — видно сразу в списке. */
  function usage(id: string) {
    let changed = 0;
    let checked = 0;
    for (const node of nodes) {
      if (node.kind === 'action') {
        changed += node.data.effects.filter((effect) => effect.variableId === id).length;
      }
      if (node.kind === 'choice') {
        for (const option of node.data.options) {
          changed += option.effects.filter((effect) => effect.variableId === id).length;
          checked += option.condition?.rules.filter((rule) => rule.variableId === id).length ?? 0;
        }
      }
      if (node.kind === 'condition') {
        checked += node.data.condition.rules.filter((rule) => rule.variableId === id).length;
      }
      if (node.kind === 'dialogue') {
        checked += node.data.condition?.rules.filter((rule) => rule.variableId === id).length ?? 0;
      }
    }
    return { changed, checked };
  }

  function addVariable() {
    const variable: Variable = {
      id: crypto.randomUUID(),
      name: '',
      codeName: uniqueCodeName(
        `stat_${variables.length + 1}`,
        variables.map((item) => item.codeName),
      ),
      type: 'number',
      initial: 0,
    };
    dispatch({ type: 'addVariable', variable });
    setOpenId(variable.id);
  }

  function update(variable: Variable) {
    dispatch({ type: 'updateVariable', variable });
  }

  return (
    <div className="panel-body">
      {variables.length === 0 && <EmptyHint text={t('panel.empty.variables')} />}

      {variables.map((variable) => {
        const isOpen = variable.id === openId;
        const stats = usage(variable.id);
        return (
          <div className={`card${isOpen ? ' card--open' : ''}`} key={variable.id}>
            <button
              type="button"
              className="card__head"
              onClick={() => setOpenId(isOpen ? null : variable.id)}
            >
              <span className="card__name">{variable.name || t('variables.unnamed')}</span>
              <span className="card__code" title={t('variables.usage.hint')}>
                ↑{stats.changed} ?{stats.checked}
              </span>
            </button>

            {isOpen && (
              <div className="card__body">
                <Field label={t('variables.name')}>
                  <input
                    className="input"
                    value={variable.name}
                    onChange={(event) => {
                      const name = event.target.value;
                      update({
                        ...variable,
                        name,
                        codeName: uniqueCodeName(
                          toCodeName(name, 'stat'),
                          variables.filter((v) => v.id !== variable.id).map((v) => v.codeName),
                        ),
                      });
                    }}
                  />
                </Field>

                <Field label={t('variables.codeName')} hint={t('variables.codeName.hint')}>
                  <input
                    className="input input--mono"
                    value={variable.codeName}
                    onChange={(event) =>
                      update({ ...variable, codeName: toCodeName(event.target.value, 'stat') })
                    }
                  />
                </Field>

                <Field label={t('variables.type')}>
                  <select
                    className="input"
                    value={variable.type}
                    onChange={(event) => {
                      const type = event.target.value as VariableType;
                      update({ ...variable, type, initial: DEFAULTS[type], min: undefined, max: undefined });
                    }}
                  >
                    {TYPES.map((type) => (
                      <option key={type} value={type}>
                        {t(`variables.type.${type}`)}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label={t('variables.initial')}>
                  {variable.type === 'number' && (
                    <input
                      className="input"
                      type="number"
                      value={String(variable.initial)}
                      onChange={(event) =>
                        update({ ...variable, initial: Number(event.target.value) || 0 })
                      }
                    />
                  )}
                  {variable.type === 'boolean' && (
                    <select
                      className="input"
                      value={String(variable.initial)}
                      onChange={(event) =>
                        update({ ...variable, initial: event.target.value === 'true' })
                      }
                    >
                      <option value="false">{t('variables.false')}</option>
                      <option value="true">{t('variables.true')}</option>
                    </select>
                  )}
                  {variable.type === 'text' && (
                    <input
                      className="input"
                      value={String(variable.initial)}
                      onChange={(event) => update({ ...variable, initial: event.target.value })}
                    />
                  )}
                </Field>

                {variable.type === 'number' && (
                  <div className="row">
                    <Field label={t('variables.min')}>
                      <input
                        className="input"
                        type="number"
                        value={variable.min ?? ''}
                        onChange={(event) =>
                          update({
                            ...variable,
                            min: event.target.value === '' ? undefined : Number(event.target.value),
                          })
                        }
                      />
                    </Field>
                    <Field label={t('variables.max')}>
                      <input
                        className="input"
                        type="number"
                        value={variable.max ?? ''}
                        onChange={(event) =>
                          update({
                            ...variable,
                            max: event.target.value === '' ? undefined : Number(event.target.value),
                          })
                        }
                      />
                    </Field>
                  </div>
                )}

                <Field label={t('variables.description')}>
                  <input
                    className="input"
                    value={variable.description ?? ''}
                    onChange={(event) => update({ ...variable, description: event.target.value })}
                  />
                </Field>

                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => {
                    if (window.confirm(t('variables.confirmRemove'))) {
                      dispatch({ type: 'removeVariable', id: variable.id });
                    }
                  }}
                >
                  {t('variables.remove')}
                </button>
              </div>
            )}
          </div>
        );
      })}

      <button type="button" className="btn btn--wide" onClick={addVariable}>
        + {t('variables.add')}
      </button>
    </div>
  );
}
