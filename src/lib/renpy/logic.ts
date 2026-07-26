import type { ConditionGroup, Effect, Variable } from '../../types/project';
import { escapeText } from './names';

/** Значение шкалы в виде выражения Python. */
function literal(value: number | boolean | string, variable: Variable | undefined): string {
  if (variable?.type === 'boolean') return value ? 'True' : 'False';
  if (variable?.type === 'text') return `"${escapeText(String(value))}"`;
  return String(Number(value) || 0);
}

/**
 * Условие → выражение Ren'Py: `sympathy_k >= 3 and znakomy == True`.
 * Возвращает null, если проверять нечего.
 */
export function conditionExpression(
  condition: ConditionGroup | null,
  variables: Variable[],
  nameOf: Map<string, string>,
): string | null {
  if (!condition?.rules.length) return null;

  const parts: string[] = [];
  for (const rule of condition.rules) {
    const variable = variables.find((item) => item.id === rule.variableId);
    const name = nameOf.get(rule.variableId);
    if (!name) continue;
    parts.push(`${name} ${rule.comparator} ${literal(rule.value, variable)}`);
  }

  if (!parts.length) return null;

  const joiner = condition.mode === 'any' ? ' or ' : ' and ';
  // Скобки нужны, чтобы «или» не перемешалось с «и» у вложенных условий.
  return parts.length > 1 ? parts.map((part) => `(${part})`).join(joiner) : parts[0];
}

/**
 * Эффекты → строчки `$ sympathy_k += 1`.
 * Шкалы с границами сразу подрезаются, чтобы не уехали за min/max.
 */
export function effectStatements(
  effects: Effect[],
  variables: Variable[],
  nameOf: Map<string, string>,
): string[] {
  const lines: string[] = [];

  for (const effect of effects) {
    const variable = variables.find((item) => item.id === effect.variableId);
    const name = nameOf.get(effect.variableId);
    if (!name) continue;

    switch (effect.op) {
      case 'add':
        lines.push(`$ ${name} += ${literal(effect.value, variable)}`);
        break;
      case 'subtract':
        lines.push(`$ ${name} -= ${literal(effect.value, variable)}`);
        break;
      case 'toggle':
        lines.push(`$ ${name} = not ${name}`);
        break;
      case 'set':
        lines.push(`$ ${name} = ${literal(effect.value, variable)}`);
        break;
    }

    if (variable?.type === 'number') {
      const clamp = clampStatement(name, variable);
      if (clamp) lines.push(clamp);
    }
  }

  return lines;
}

function clampStatement(name: string, variable: Variable): string | null {
  const hasMin = typeof variable.min === 'number';
  const hasMax = typeof variable.max === 'number';
  if (!hasMin && !hasMax) return null;

  let expression = name;
  if (hasMax) expression = `min(${expression}, ${variable.max})`;
  if (hasMin) expression = `max(${expression}, ${variable.min})`;
  return `$ ${name} = ${expression}`;
}
