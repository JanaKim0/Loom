import type { LoomProject, StoryNode } from '../types/project';

export type IssueLevel = 'error' | 'warning';

export interface Issue {
  level: IssueLevel;
  /** Ключ перевода: problems.<key> */
  key: string;
  /** Блок, к которому относится замечание — по клику камера прыгнет к нему. */
  nodeId?: string;
  /** Подпись блока или другое уточнение для строки списка. */
  subject?: string;
}

const FLOW_KINDS = new Set(['dialogue', 'choice', 'condition', 'action', 'ending']);

function titleOf(node: StoryNode): string {
  return node.title.trim();
}

/**
 * Проверка истории перед экспортом: что сломается или просто выглядит забытым.
 * Ошибки чинить обязательно, предупреждения — на усмотрение автора.
 */
export function validateProject(project: LoomProject): Issue[] {
  const issues: Issue[] = [];
  const flowNodes = project.nodes.filter((node) => FLOW_KINDS.has(node.kind));

  if (!flowNodes.length) {
    issues.push({ level: 'error', key: 'noBlocks' });
    return issues;
  }

  // ── Начало ──────────────────────────────────────────────
  const start = flowNodes.find((node) => node.id === project.meta.startNodeId);
  if (!start) issues.push({ level: 'warning', key: 'noStart' });

  // ── Достижимость ────────────────────────────────────────
  const reachable = new Set<string>();
  const queue = [start?.id ?? flowNodes[0].id];
  while (queue.length) {
    const id = queue.shift()!;
    if (reachable.has(id)) continue;
    reachable.add(id);
    for (const edge of project.edges) {
      if (edge.sourceNodeId === id) queue.push(edge.targetNodeId);
    }
  }

  const hasEnding = flowNodes.some((node) => node.kind === 'ending' && reachable.has(node.id));
  if (!hasEnding) issues.push({ level: 'warning', key: 'noEnding' });

  // ── По блокам ───────────────────────────────────────────
  for (const node of flowNodes) {
    const subject = titleOf(node);

    if (!reachable.has(node.id)) {
      issues.push({ level: 'warning', key: 'unreachable', nodeId: node.id, subject });
    }

    const outEdges = project.edges.filter((edge) => edge.sourceNodeId === node.id);

    switch (node.kind) {
      case 'dialogue':
        if (!node.data.text.trim()) {
          issues.push({ level: 'warning', key: 'emptyDialogue', nodeId: node.id, subject });
        }
        if (!outEdges.length) {
          issues.push({ level: 'error', key: 'deadEnd', nodeId: node.id, subject });
        }
        break;

      case 'action':
        if (!outEdges.length) {
          issues.push({ level: 'error', key: 'deadEnd', nodeId: node.id, subject });
        }
        if (
          !node.data.effects.length &&
          !node.data.soundAssetId &&
          !node.data.screenEffect &&
          !node.data.inputVariableId
        ) {
          issues.push({ level: 'warning', key: 'emptyAction', nodeId: node.id, subject });
        }
        break;

      case 'choice': {
        const usable = node.data.options.filter((option) => option.text.trim());
        if (!usable.length) {
          issues.push({ level: 'error', key: 'choiceNoOptions', nodeId: node.id, subject });
          break;
        }
        for (const option of usable) {
          const hasTarget = outEdges.some((edge) => edge.sourcePort === option.id);
          if (!hasTarget) {
            issues.push({
              level: 'error',
              key: 'optionNoTarget',
              nodeId: node.id,
              subject: option.text,
            });
          }
        }
        // Вариант, который виден только при условии, может оказаться единственным.
        if (usable.every((option) => option.condition?.rules.length)) {
          issues.push({ level: 'warning', key: 'allOptionsConditional', nodeId: node.id, subject });
        }
        break;
      }

      case 'condition': {
        if (!node.data.condition.rules.length) {
          issues.push({ level: 'error', key: 'emptyCondition', nodeId: node.id, subject });
        }
        for (const port of ['true', 'false'] as const) {
          if (!outEdges.some((edge) => edge.sourcePort === port)) {
            issues.push({
              level: 'warning',
              key: port === 'true' ? 'noTrueBranch' : 'noFalseBranch',
              nodeId: node.id,
              subject,
            });
          }
        }
        break;
      }

      case 'ending':
        if (!node.data.endingName.trim()) {
          issues.push({ level: 'warning', key: 'endingNoName', nodeId: node.id, subject });
        }
        break;
    }
  }

  // ── Сцены, персонажи, шкалы ─────────────────────────────
  for (const node of project.nodes) {
    if (node.kind !== 'scene') continue;
    if (!node.data.backgroundAssetId) {
      issues.push({
        level: 'warning',
        key: 'sceneNoBackground',
        nodeId: node.id,
        subject: titleOf(node),
      });
    }
  }

  for (const character of project.characters) {
    if (!character.name.trim()) {
      issues.push({ level: 'warning', key: 'characterNoName', subject: character.codeName });
    }
    for (const sprite of character.sprites) {
      if (!sprite.emotion.trim()) {
        issues.push({ level: 'warning', key: 'spriteNoEmotion', subject: character.name });
      }
    }
  }

  for (const variable of project.variables) {
    if (!variable.name.trim()) {
      issues.push({ level: 'warning', key: 'variableNoName', subject: variable.codeName });
    }
  }

  return issues;
}

export function countIssues(issues: Issue[]): { errors: number; warnings: number } {
  return {
    errors: issues.filter((issue) => issue.level === 'error').length,
    warnings: issues.filter((issue) => issue.level === 'warning').length,
  };
}
