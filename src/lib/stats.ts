import type { LoomProject, NodeKind, StoryNode } from '../types/project';

export interface EndingStat {
  id: string;
  name: string;
  reachable: boolean;
  /** Сколько реплик минимум увидит игрок по пути к этой концовке. */
  shortestLines: number | null;
}

export interface ProjectStats {
  words: number;
  letters: number;
  lines: number;
  /** Среднее число слов в реплике. */
  wordsPerLine: number;
  byKind: Record<NodeKind, number>;
  characters: number;
  variables: number;
  assets: number;
  choices: number;
  options: number;
  endings: EndingStat[];
  unreachable: number;
  /** Примерное время чтения в минутах при 140 словах в минуту. */
  readingMinutes: number;
}

const READING_SPEED = 140;

/** Тексты, которые игрок увидит: заметки автора не считаем. */
function playerText(node: StoryNode): string[] {
  switch (node.kind) {
    case 'dialogue':
      return [node.data.text];
    case 'choice':
      return [node.data.prompt, ...node.data.options.map((option) => option.text)];
    case 'ending':
      return [node.data.text];
    default:
      return [];
  }
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function computeStats(project: LoomProject): ProjectStats {
  const byKind = {
    scene: 0,
    dialogue: 0,
    choice: 0,
    condition: 0,
    action: 0,
    ending: 0,
    note: 0,
  } as Record<NodeKind, number>;

  let words = 0;
  let letters = 0;
  let lines = 0;
  let options = 0;

  for (const node of project.nodes) {
    byKind[node.kind] += 1;
    if (node.kind === 'choice') options += node.data.options.filter((o) => o.text.trim()).length;
    if (node.kind === 'dialogue' && node.data.text.trim()) lines += 1;

    for (const text of playerText(node)) {
      words += countWords(text);
      letters += text.replace(/\s/g, '').length;
    }
  }

  // ── Достижимость и кратчайшие пути ──────────────────────
  const start =
    project.nodes.find((node) => node.id === project.meta.startNodeId) ??
    project.nodes.find((node) => node.kind !== 'note' && node.kind !== 'scene');

  const distance = new Map<string, number>();
  if (start) {
    const queue: string[] = [start.id];
    distance.set(start.id, start.kind === 'dialogue' ? 1 : 0);

    while (queue.length) {
      const id = queue.shift()!;
      const current = distance.get(id)!;
      for (const edge of project.edges) {
        if (edge.sourceNodeId !== id || distance.has(edge.targetNodeId)) continue;
        const target = project.nodes.find((node) => node.id === edge.targetNodeId);
        distance.set(edge.targetNodeId, current + (target?.kind === 'dialogue' ? 1 : 0));
        queue.push(edge.targetNodeId);
      }
    }
  }

  const endings: EndingStat[] = project.nodes
    .filter((node) => node.kind === 'ending')
    .map((node) => ({
      id: node.id,
      name: (node.kind === 'ending' && node.data.endingName.trim()) || node.title.trim(),
      reachable: distance.has(node.id),
      shortestLines: distance.get(node.id) ?? null,
    }));

  const flowKinds = new Set<NodeKind>(['dialogue', 'choice', 'condition', 'action', 'ending']);
  const unreachable = project.nodes.filter(
    (node) => flowKinds.has(node.kind) && !distance.has(node.id),
  ).length;

  return {
    words,
    letters,
    lines,
    wordsPerLine: lines ? Math.round((words / lines) * 10) / 10 : 0,
    byKind,
    characters: project.characters.length,
    variables: project.variables.length,
    assets: project.assets.length,
    choices: byKind.choice,
    options,
    endings,
    unreachable,
    readingMinutes: Math.max(1, Math.round(words / READING_SPEED)),
  };
}
