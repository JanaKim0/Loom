import type { NodeKind, StoryNode, ChoiceOption } from '../types/project';

/** Габариты блоков. Нужны для геометрии: попал ли блок внутрь рамки сцены. */
export const NODE_SIZE: Record<NodeKind, { width: number; height: number }> = {
  scene: { width: 640, height: 420 },
  dialogue: { width: 236, height: 78 },
  choice: { width: 236, height: 92 },
  condition: { width: 212, height: 78 },
  action: { width: 212, height: 70 },
  ending: { width: 190, height: 64 },
  note: { width: 212, height: 96 },
};

/** Высота узла выбора зависит от числа вариантов. Нужна только для геометрии сцен. */
export function choiceHeight(optionCount: number): number {
  return 122 + Math.max(optionCount, 1) * 30;
}

export function nodeSize(node: StoryNode): { width: number; height: number } {
  if (node.kind === 'scene') return node.data.size;
  if (node.kind === 'choice') {
    return { width: NODE_SIZE.choice.width, height: choiceHeight(node.data.options.length) };
  }
  return NODE_SIZE[node.kind];
}

export function createChoiceOption(text = ''): ChoiceOption {
  return { id: crypto.randomUUID(), text, effects: [], condition: null };
}

const SCENE_COLORS = ['#8b7cf6', '#4c9aff', '#4bbf7a', '#e5804f', '#d94f8a', '#3fb6c4'];

/** Создаёт узел с разумными значениями по умолчанию. */
export function createNode(
  kind: NodeKind,
  position: { x: number; y: number },
  title: string,
  sceneIndex = 0,
): StoryNode {
  const base = { id: crypto.randomUUID(), position, title, sceneId: null };

  switch (kind) {
    case 'scene':
      return {
        ...base,
        kind,
        data: {
          backgroundAssetId: null,
          musicAssetId: null,
          transition: 'dissolve',
          size: { ...NODE_SIZE.scene },
          color: SCENE_COLORS[sceneIndex % SCENE_COLORS.length],
        },
      };

    case 'dialogue':
      return {
        ...base,
        kind,
        data: {
          speakerId: null,
          text: '',
          isThought: false,
          stage: { left: null, center: null, right: null },
          cgAssetId: null,
          condition: null,
        },
      };

    case 'choice':
      return {
        ...base,
        kind,
        data: {
          prompt: '',
          options: [createChoiceOption(), createChoiceOption()],
        },
      };

    case 'condition':
      return { ...base, kind, data: { condition: { mode: 'all', rules: [] } } };

    case 'action':
      return {
        ...base,
        kind,
        data: {
          effects: [],
          soundAssetId: null,
          screenEffect: null,
          inputVariableId: null,
          inputPrompt: null,
        },
      };

    case 'ending':
      return { ...base, kind, data: { endingName: title, text: '' } };

    case 'note':
      return { ...base, kind, data: { text: '', color: '#d9b26f' } };
  }
}
