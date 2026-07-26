/**
 * Схема файла проекта `.loom`.
 *
 * Файл — обычный JSON: его можно открыть блокнотом, починить руками
 * и он нормально ложится в git (по строке на осмысленное изменение).
 * Ассеты (картинки, музыка) внутрь НЕ кладутся — только пути к ним
 * относительно папки проекта.
 */

/** Версия схемы. Растёт при несовместимых изменениях — по ней работает миграция. */
export const LOOM_FORMAT_VERSION = 1;

// ─────────────────────────────────────────────────────────────
// Корень
// ─────────────────────────────────────────────────────────────

export interface LoomProject {
  format: 'loom';
  version: number;
  meta: ProjectMeta;
  characters: Character[];
  variables: Variable[];
  assets: Asset[];
  nodes: StoryNode[];
  edges: Edge[];
}

export interface ProjectMeta {
  id: string;
  /** Название новеллы — попадёт в заголовок игры при экспорте. */
  title: string;
  author: string;
  /** ISO-даты. */
  createdAt: string;
  updatedAt: string;
  /** С какого узла начинается история. */
  startNodeId: string | null;
  /** Настройки самой игры, а не редактора. */
  game: GameSettings;
}

export interface GameSettings {
  version: string;
  /** Размер окна игры. */
  width: number;
  height: number;
  /** Иконка окна — любая картинка из ассетов. */
  iconAssetId: string | null;
  /** Шрифт игры: ассет вида 'font'. null — стандартный шрифт Ren'Py. */
  fontAssetId: string | null;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  version: '1.0',
  width: 1920,
  height: 1080,
  iconAssetId: null,
  fontAssetId: null,
};

// ─────────────────────────────────────────────────────────────
// Персонажи
// ─────────────────────────────────────────────────────────────

export interface Character {
  id: string;
  /** Имя, которое видит игрок: «Нора». */
  name: string;
  /**
   * Идентификатор для Ren'Py: `nora`. Только латиница, цифры и `_`.
   * Генерируется транслитом из name, но правится вручную.
   */
  codeName: string;
  /** Цвет имени в реплике, hex. */
  color: string;
  /** Главный герой — от его лица идёт повествование. Такой персонаж один. */
  isPlayer: boolean;
  /** Набор эмоций/поз со ссылками на спрайты. */
  sprites: CharacterSprite[];
}

export interface CharacterSprite {
  id: string;
  /** «весёлая», «грустная» — как называет автор. */
  emotion: string;
  assetId: string;
}

// ─────────────────────────────────────────────────────────────
// Шкалы (переменные)
// ─────────────────────────────────────────────────────────────

export type VariableType = 'number' | 'boolean' | 'text';

export interface Variable {
  id: string;
  /** «Симпатия к К» — как видит автор. */
  name: string;
  /** `sympathy_k` — как попадёт в Ren'Py. */
  codeName: string;
  type: VariableType;
  initial: number | boolean | string;
  /** Только для number: границы, за которые шкала не выходит. */
  min?: number;
  max?: number;
  /** Заметка автора, в игру не попадает. */
  description?: string;
}

// ─────────────────────────────────────────────────────────────
// Ассеты
// ─────────────────────────────────────────────────────────────

export type AssetKind = 'background' | 'sprite' | 'cg' | 'music' | 'sound' | 'font';

export interface Asset {
  id: string;
  kind: AssetKind;
  /** Имя для автора: «Парк, вечер». */
  name: string;
  /** Путь относительно папки проекта: `assets/backgrounds/park_evening.png`. */
  path: string;
}

// ─────────────────────────────────────────────────────────────
// Узлы истории
// ─────────────────────────────────────────────────────────────

export type NodeKind =
  | 'scene' // фон + музыка, визуально рамка вокруг блоков
  | 'dialogue' // реплика
  | 'choice' // выбор игрока (menu)
  | 'condition' // проверка шкалы (if)
  | 'action' // действие без текста
  | 'ending' // концовка
  | 'note'; // заметка автора, не экспортируется

export interface NodeBase {
  id: string;
  kind: NodeKind;
  position: { x: number; y: number };
  /** Подпись узла на карте. Из неё же генерируется имя label в Ren'Py. */
  title: string;
  /** Внутри какой сцены лежит узел (id узла типа 'scene'). */
  sceneId: string | null;
}

export interface SceneNode extends NodeBase {
  kind: 'scene';
  data: {
    backgroundAssetId: string | null;
    musicAssetId: string | null;
    transition: TransitionKind;
    /** Габариты рамки на карте. */
    size: { width: number; height: number };
    color: string;
  };
}

export interface DialogueNode extends NodeBase {
  kind: 'dialogue';
  data: {
    /** null — говорит рассказчик. */
    speakerId: string | null;
    text: string;
    /** Мысль героя: курсивом и без имени. */
    isThought: boolean;
    /** Кто стоит на экране во время реплики. */
    stage: StageSlots;
    /** Полноэкранная иллюстрация вместо фона на время реплики. */
    cgAssetId: string | null;
    /** Блок показывается, только если условие выполнено. null — всегда. */
    condition: ConditionGroup | null;
  };
}

export interface ChoiceNode extends NodeBase {
  kind: 'choice';
  data: {
    /** «Как поступит ГГ?» Может быть пустым. */
    prompt: string;
    options: ChoiceOption[];
  };
}

export interface ChoiceOption {
  id: string;
  text: string;
  /** Что происходит со шкалами при выборе этого варианта. */
  effects: Effect[];
  /** Вариант виден, только если условие выполнено. null — всегда виден. */
  condition: ConditionGroup | null;
}

export interface ConditionNode extends NodeBase {
  kind: 'condition';
  data: {
    condition: ConditionGroup;
  };
}

export interface ActionNode extends NodeBase {
  kind: 'action';
  data: {
    effects: Effect[];
    soundAssetId: string | null;
    screenEffect: ScreenEffect | null;
    /** Спросить у игрока текст и записать в переменную (например, имя). */
    inputVariableId: string | null;
    inputPrompt: string | null;
  };
}

export interface EndingNode extends NodeBase {
  kind: 'ending';
  data: {
    /** «Хорошая концовка К» — показывается игроку и попадает в статистику. */
    endingName: string;
    text: string;
  };
}

export interface NoteNode extends NodeBase {
  kind: 'note';
  data: {
    text: string;
    color: string;
  };
}

export type StoryNode =
  | SceneNode
  | DialogueNode
  | ChoiceNode
  | ConditionNode
  | ActionNode
  | EndingNode
  | NoteNode;

// ─────────────────────────────────────────────────────────────
// Вспомогательные структуры
// ─────────────────────────────────────────────────────────────

export type StagePosition = 'left' | 'center' | 'right';

export interface StageSlot {
  characterId: string;
  spriteId: string;
}

/** Кто на экране. null в слоте — там никого. */
export type StageSlots = Record<StagePosition, StageSlot | null>;

export type TransitionKind = 'none' | 'dissolve' | 'fade';

export type ScreenEffect = 'shake' | 'flash' | 'blackout';

export type EffectOp = 'add' | 'subtract' | 'set' | 'toggle';

export interface Effect {
  variableId: string;
  op: EffectOp;
  value: number | boolean | string;
}

export type Comparator = '>' | '>=' | '<' | '<=' | '==' | '!=';

export interface ConditionRule {
  variableId: string;
  comparator: Comparator;
  value: number | boolean | string;
}

export interface ConditionGroup {
  /** 'all' — И, 'any' — ИЛИ. */
  mode: 'all' | 'any';
  rules: ConditionRule[];
}

// ─────────────────────────────────────────────────────────────
// Связи
// ─────────────────────────────────────────────────────────────

/**
 * Откуда выходит связь:
 *   'out'          — обычный единственный выход
 *   'true'/'false' — ветки узла-условия
 *   опция выбора   — id варианта из ChoiceNode
 */
export type SourcePort = 'out' | 'true' | 'false' | (string & {});

export interface Edge {
  id: string;
  sourceNodeId: string;
  sourcePort: SourcePort;
  targetNodeId: string;
  /**
   * 'flow' — обычный ход истории (сплошная линия)
   * 'jump' — возврат к уже нарисованному узлу (пунктир)
   */
  kind: 'flow' | 'jump';
}

// ─────────────────────────────────────────────────────────────
// Пустой проект
// ─────────────────────────────────────────────────────────────

export function createEmptyProject(title: string, author = ''): LoomProject {
  const now = new Date().toISOString();
  return {
    format: 'loom',
    version: LOOM_FORMAT_VERSION,
    meta: {
      id: crypto.randomUUID(),
      title,
      author,
      createdAt: now,
      updatedAt: now,
      startNodeId: null,
      game: { ...DEFAULT_GAME_SETTINGS },
    },
    characters: [],
    variables: [],
    assets: [],
    nodes: [],
    edges: [],
  };
}
