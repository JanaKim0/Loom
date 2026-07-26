import { useI18n } from '../../i18n';
import { useProject } from '../../store/project';
import type { Comparator, ConditionGroup, ConditionRule, Variable } from '../../types/project';
import { RemoveButton } from '../ui';

const COMPARATORS: Comparator[] = ['>=', '>', '==', '!=', '<', '<='];

/** Сравнения, которые имеют смысл для «да/нет» и текста. */
const SIMPLE_COMPARATORS: Comparator[] = ['==', '!='];

export function defaultRule(variable: Variable): ConditionRule {
  return {
    variableId: variable.id,
    comparator: variable.type === 'number' ? '>=' : '==',
    value: variable.type === 'number' ? 1 : variable.type === 'boolean' ? true : '',
  };
}

export function ConditionEditor({
  condition,
  onChange,
  allowEmpty,
}: {
  condition: ConditionGroup | null;
  onChange: (next: ConditionGroup | null) => void;
  /** У блоков и вариантов условие необязательно, у узла «Условие» — обязательно. */
  allowEmpty: boolean;
}) {
  const { t } = useI18n();
  const { state } = useProject();
  const { variables } = state.project;

  const rules = condition?.rules ?? [];
  const mode = condition?.mode ?? 'all';

  function update(next: Partial<ConditionGroup>) {
    const merged: ConditionGroup = { mode, rules, ...next };
    onChange(allowEmpty && merged.rules.length === 0 ? null : merged);
  }

  if (!variables.length) {
    return <div className="muted-small">{t('logic.noVariables')}</div>;
  }

  return (
    <div className="logic-block">
      {rules.length > 1 && (
        <div className="mode-switch">
          {(['all', 'any'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={`mode-switch__btn${mode === option ? ' mode-switch__btn--active' : ''}`}
              onClick={() => update({ mode: option })}
            >
              {t(`logic.mode.${option}`)}
            </button>
          ))}
        </div>
      )}

      {rules.map((rule, index) => {
        const variable = variables.find((item) => item.id === rule.variableId);
        const comparators =
          variable?.type === 'number' ? COMPARATORS : SIMPLE_COMPARATORS;

        return (
          <div className="rule" key={index}>
            <select
              className="input"
              value={rule.variableId}
              onChange={(event) => {
                const next = variables.find((item) => item.id === event.target.value);
                if (!next) return;
                update({
                  rules: rules.map((item, i) => (i === index ? defaultRule(next) : item)),
                });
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
              value={rule.comparator}
              onChange={(event) =>
                update({
                  rules: rules.map((item, i) =>
                    i === index ? { ...item, comparator: event.target.value as Comparator } : item,
                  ),
                })
              }
            >
              {comparators.map((comparator) => (
                <option key={comparator} value={comparator}>
                  {comparator}
                </option>
              ))}
            </select>

            <ValueInput
              variable={variable}
              value={rule.value}
              onChange={(value) =>
                update({
                  rules: rules.map((item, i) => (i === index ? { ...item, value } : item)),
                })
              }
            />

            <RemoveButton
              title={t('common.remove')}
              onClick={() => update({ rules: rules.filter((_, i) => i !== index) })}
            />
          </div>
        );
      })}

      <button
        type="button"
        className="btn btn--small"
        onClick={() => update({ rules: [...rules, defaultRule(variables[0])] })}
      >
        + {t('logic.addRule')}
      </button>
    </div>
  );
}

export function ValueInput({
  variable,
  value,
  onChange,
}: {
  variable: Variable | undefined;
  value: number | boolean | string;
  onChange: (value: number | boolean | string) => void;
}) {
  const { t } = useI18n();

  if (variable?.type === 'boolean') {
    return (
      <select
        className="input input--narrow"
        value={String(value)}
        onChange={(event) => onChange(event.target.value === 'true')}
      >
        <option value="true">{t('variables.true')}</option>
        <option value="false">{t('variables.false')}</option>
      </select>
    );
  }

  if (variable?.type === 'text') {
    return (
      <input
        className="input input--narrow"
        value={String(value)}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }

  return (
    <input
      className="input input--narrow"
      type="number"
      value={String(value)}
      onChange={(event) => onChange(Number(event.target.value) || 0)}
    />
  );
}
