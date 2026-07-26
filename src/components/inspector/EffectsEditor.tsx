import { useI18n } from '../../i18n';
import { useProject } from '../../store/project';
import type { Effect, EffectOp, Variable } from '../../types/project';
import { RemoveButton } from '../ui';
import { ValueInput } from './ConditionEditor';

const NUMBER_OPS: EffectOp[] = ['add', 'subtract', 'set'];
const BOOLEAN_OPS: EffectOp[] = ['set', 'toggle'];
const TEXT_OPS: EffectOp[] = ['set'];

function opsFor(variable: Variable | undefined): EffectOp[] {
  if (variable?.type === 'boolean') return BOOLEAN_OPS;
  if (variable?.type === 'text') return TEXT_OPS;
  return NUMBER_OPS;
}

function defaultEffect(variable: Variable): Effect {
  if (variable.type === 'boolean') return { variableId: variable.id, op: 'set', value: true };
  if (variable.type === 'text') return { variableId: variable.id, op: 'set', value: '' };
  return { variableId: variable.id, op: 'add', value: 1 };
}

/** Что происходит со шкалами: +1 симпатии, «знакомы = да» и так далее. */
export function EffectsEditor({
  effects,
  onChange,
}: {
  effects: Effect[];
  onChange: (next: Effect[]) => void;
}) {
  const { t } = useI18n();
  const { state } = useProject();
  const { variables } = state.project;

  if (!variables.length) {
    return <div className="muted-small">{t('logic.noVariables')}</div>;
  }

  return (
    <div className="logic-block">
      {effects.map((effect, index) => {
        const variable = variables.find((item) => item.id === effect.variableId);
        const ops = opsFor(variable);

        return (
          <div className="rule" key={index}>
            <select
              className="input"
              value={effect.variableId}
              onChange={(event) => {
                const next = variables.find((item) => item.id === event.target.value);
                if (!next) return;
                onChange(effects.map((item, i) => (i === index ? defaultEffect(next) : item)));
              }}
            >
              {variables.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name || item.codeName}
                </option>
              ))}
            </select>

            <select
              className="input input--narrow"
              value={effect.op}
              onChange={(event) =>
                onChange(
                  effects.map((item, i) =>
                    i === index ? { ...item, op: event.target.value as EffectOp } : item,
                  ),
                )
              }
            >
              {ops.map((op) => (
                <option key={op} value={op}>
                  {t(`logic.op.${op}`)}
                </option>
              ))}
            </select>

            {effect.op !== 'toggle' && (
              <ValueInput
                variable={variable}
                value={effect.value}
                onChange={(value) =>
                  onChange(effects.map((item, i) => (i === index ? { ...item, value } : item)))
                }
              />
            )}

            <RemoveButton
              title={t('common.remove')}
              onClick={() => onChange(effects.filter((_, i) => i !== index))}
            />
          </div>
        );
      })}

      <button
        type="button"
        className="btn btn--small"
        onClick={() => onChange([...effects, defaultEffect(variables[0])])}
      >
        + {t('logic.addEffect')}
      </button>
    </div>
  );
}
