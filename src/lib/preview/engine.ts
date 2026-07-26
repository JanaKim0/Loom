import type {
  ChoiceOption,
  ConditionGroup,
  Effect,
  LoomProject,
  SceneNode,
  StageSlots,
  StoryNode,
  Variable,
} from '../../types/project';

export interface PreviewState {
  /** Блок, который сейчас на экране. null — история кончилась. */
  nodeId: string | null;
  /** Значения шкал по id. */
  values: Record<string, number | boolean | string>;
  stage: StageSlots;
  backgroundAssetId: string | null;
  cgAssetId: string | null;
  musicAssetId: string | null;
  sceneId: string | null;
  /** Название концовки, если дошли до неё. */
  endingName: string | null;
  /** Сколько блоков пройдено — для защиты от бесконечной петли. */
  steps: number;
}

const EMPTY_STAGE: StageSlots = { left: null, center: null, right: null };

/** Сколько блоков подряд можно пройти без остановки, прежде чем считать это петлёй. */
const MAX_SILENT_STEPS = 500;

export type AskFunction = (prompt: string) => string | null;

function initialValues(project: LoomProject): Record<string, number | boolean | string> {
  const values: Record<string, number | boolean | string> = {};
  for (const variable of project.variables) values[variable.id] = variable.initial;
  return values;
}

function nodeById(project: LoomProject, id: string | null): StoryNode | undefined {
  return id ? project.nodes.find((node) => node.id === id) : undefined;
}

function sceneOf(project: LoomProject, node: StoryNode | undefined): SceneNode | undefined {
  if (!node?.sceneId) return undefined;
  const scene = project.nodes.find((item) => item.id === node.sceneId);
  return scene?.kind === 'scene' ? scene : undefined;
}

function outgoing(project: LoomProject, nodeId: string, port: string): string | null {
  const edge = project.edges.find(
    (item) => item.sourceNodeId === nodeId && item.sourcePort === port,
  );
  return edge?.targetNodeId ?? null;
}

// ─────────────────────────────────────────────────────────────
// Условия и эффекты
// ─────────────────────────────────────────────────────────────

export function checkCondition(
  condition: ConditionGroup | null,
  values: PreviewState['values'],
): boolean {
  if (!condition?.rules.length) return true;

  const results = condition.rules.map((rule) => {
    const left = values[rule.variableId];
    const right = rule.value;
    switch (rule.comparator) {
      case '>':
        return Number(left) > Number(right);
      case '>=':
        return Number(left) >= Number(right);
      case '<':
        return Number(left) < Number(right);
      case '<=':
        return Number(left) <= Number(right);
      case '==':
        return left === right;
      case '!=':
        return left !== right;
    }
  });

  return condition.mode === 'any' ? results.some(Boolean) : results.every(Boolean);
}

export function applyEffects(
  effects: Effect[],
  values: PreviewState['values'],
  variables: Variable[],
): PreviewState['values'] {
  const next = { ...values };

  for (const effect of effects) {
    const variable = variables.find((item) => item.id === effect.variableId);
    if (!variable) continue;
    const current = next[effect.variableId];

    switch (effect.op) {
      case 'add':
        next[effect.variableId] = Number(current) + Number(effect.value);
        break;
      case 'subtract':
        next[effect.variableId] = Number(current) - Number(effect.value);
        break;
      case 'toggle':
        next[effect.variableId] = !current;
        break;
      case 'set':
        next[effect.variableId] = effect.value;
        break;
    }

    if (variable.type === 'number') {
      let value = Number(next[effect.variableId]);
      if (typeof variable.max === 'number') value = Math.min(value, variable.max);
      if (typeof variable.min === 'number') value = Math.max(value, variable.min);
      next[effect.variableId] = value;
    }
  }

  return next;
}

/** Подставляет значения шкал в текст: «Привет, [player_name]!» */
export function interpolate(text: string, project: LoomProject, values: PreviewState['values']): string {
  return text.replace(/\[([A-Za-z_]\w*)\]/g, (match, name: string) => {
    const variable = project.variables.find((item) => item.codeName === name);
    return variable ? String(values[variable.id]) : match;
  });
}

// ─────────────────────────────────────────────────────────────
// Ход истории
// ─────────────────────────────────────────────────────────────

function stageIsEmpty(stage: StageSlots): boolean {
  return !stage.left && !stage.center && !stage.right;
}

/**
 * Прокручивает историю до ближайшего блока, который надо показать игроку:
 * условия проверяются, действия выполняются, пропущенные реплики пролистываются.
 */
function settle(project: LoomProject, state: PreviewState, ask: AskFunction): PreviewState {
  let current = state;

  for (let guard = 0; guard < MAX_SILENT_STEPS; guard += 1) {
    const node = nodeById(project, current.nodeId);
    if (!node) return { ...current, nodeId: null };

    // Смена сцены — новый фон, музыка и чистый экран.
    if (node.sceneId !== current.sceneId) {
      const scene = sceneOf(project, node);
      current = {
        ...current,
        sceneId: node.sceneId,
        backgroundAssetId: scene?.data.backgroundAssetId ?? null,
        musicAssetId: scene?.data.musicAssetId ?? current.musicAssetId,
        stage: EMPTY_STAGE,
      };
    }

    switch (node.kind) {
      case 'dialogue': {
        const stage = stageIsEmpty(node.data.stage) ? current.stage : node.data.stage;
        current = { ...current, stage, cgAssetId: node.data.cgAssetId };

        if (checkCondition(node.data.condition, current.values)) return current;
        // Реплика не подошла по условию — молча идём дальше.
        current = { ...current, nodeId: outgoing(project, node.id, 'out'), steps: current.steps + 1 };
        break;
      }

      case 'choice':
        return current;

      case 'ending':
        return { ...current, endingName: node.data.endingName || null };

      case 'condition': {
        const passed = checkCondition(node.data.condition, current.values);
        current = {
          ...current,
          nodeId: outgoing(project, node.id, passed ? 'true' : 'false'),
          steps: current.steps + 1,
        };
        break;
      }

      case 'action': {
        let values = applyEffects(node.data.effects, current.values, project.variables);

        if (node.data.inputVariableId) {
          const answer = ask(interpolate(node.data.inputPrompt ?? '', project, values));
          if (answer !== null) values = { ...values, [node.data.inputVariableId]: answer.trim() };
        }

        current = {
          ...current,
          values,
          nodeId: outgoing(project, node.id, 'out'),
          steps: current.steps + 1,
        };
        break;
      }

      default:
        current = { ...current, nodeId: outgoing(project, node.id, 'out'), steps: current.steps + 1 };
    }

    if (!current.nodeId) return current;
  }

  // Слишком много блоков подряд без единой реплики — почти наверняка кольцо.
  return { ...current, nodeId: null };
}

export function startPreview(project: LoomProject, ask: AskFunction): PreviewState {
  const start =
    project.nodes.find((node) => node.id === project.meta.startNodeId) ??
    project.nodes.find((node) => node.kind !== 'note' && node.kind !== 'scene');

  return settle(
    project,
    {
      nodeId: start?.id ?? null,
      values: initialValues(project),
      stage: EMPTY_STAGE,
      backgroundAssetId: null,
      cgAssetId: null,
      musicAssetId: null,
      sceneId: null,
      endingName: null,
      steps: 0,
    },
    ask,
  );
}

/** Дальше по истории: щелчок по реплике или выбранный вариант. */
export function advance(
  project: LoomProject,
  state: PreviewState,
  ask: AskFunction,
  option?: ChoiceOption,
): PreviewState {
  const node = nodeById(project, state.nodeId);
  if (!node) return state;

  if (node.kind === 'choice' && option) {
    return settle(
      project,
      {
        ...state,
        values: applyEffects(option.effects, state.values, project.variables),
        nodeId: outgoing(project, node.id, option.id),
        steps: state.steps + 1,
      },
      ask,
    );
  }

  if (node.kind === 'ending') return { ...state, nodeId: null };

  return settle(
    project,
    { ...state, nodeId: outgoing(project, node.id, 'out'), steps: state.steps + 1 },
    ask,
  );
}

/** Варианты, которые игрок реально видит: скрытые условием отсеиваются. */
export function visibleOptions(node: StoryNode, values: PreviewState['values']): ChoiceOption[] {
  if (node.kind !== 'choice') return [];
  return node.data.options.filter(
    (option) => option.text.trim() && checkCondition(option.condition, values),
  );
}
