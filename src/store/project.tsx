import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react';
import {
  createEmptyProject,
  type Asset,
  type Character,
  type Edge,
  type GameSettings,
  type LoomProject,
  type StoryNode,
  type Variable,
} from '../types/project';

export interface ProjectState {
  project: LoomProject;
  /** Путь к открытому файлу. null — проект ещё ни разу не сохраняли. */
  filePath: string | null;
  /** Есть несохранённые изменения. */
  dirty: boolean;
  /** Выделенные блоки. Не часть проекта — в файл не сохраняется. */
  selection: string[];
  /** История для отмены: снимки проекта до каждой правки. */
  past: LoomProject[];
  future: LoomProject[];
  /** Последняя правка — чтобы слить подряд идущие изменения в одну отмену. */
  lastEdit: { type: string; at: number } | null;
}

/** Сколько шагов отмены помним. */
const HISTORY_LIMIT = 60;

/** Правки одного вида подряд склеиваются в один шаг отмены, если идут быстро. */
const COALESCE_MS = 700;

export type ProjectAction =
  | { type: 'load'; project: LoomProject; filePath: string | null; dirty?: boolean }
  | { type: 'reset' }
  | { type: 'saved'; filePath: string }
  | { type: 'setTitle'; title: string }
  | { type: 'setAuthor'; author: string }
  | { type: 'updateGame'; game: GameSettings }
  | { type: 'addNode'; node: StoryNode }
  | { type: 'moveNodes'; positions: Record<string, { x: number; y: number }> }
  | { type: 'renameNode'; id: string; title: string }
  | { type: 'updateNodeData'; id: string; data: StoryNode['data'] }
  | { type: 'setNodeScene'; assignments: Record<string, string | null> }
  | { type: 'removeNodes'; ids: string[] }
  | { type: 'addEdge'; edge: Edge }
  | { type: 'removeEdges'; ids: string[] }
  | { type: 'setStartNode'; id: string | null }
  | { type: 'setSelection'; ids: string[] }
  | { type: 'addCharacter'; character: Character }
  | { type: 'updateCharacter'; character: Character }
  | { type: 'removeCharacter'; id: string }
  | { type: 'addVariable'; variable: Variable }
  | { type: 'updateVariable'; variable: Variable }
  | { type: 'removeVariable'; id: string }
  | { type: 'addAssets'; assets: Asset[] }
  | { type: 'removeAsset'; id: string }
  | { type: 'undo' }
  | { type: 'redo' };

function initialState(): ProjectState {
  return {
    project: createEmptyProject(''),
    filePath: null,
    dirty: false,
    selection: [],
    past: [],
    future: [],
    lastEdit: null,
  };
}

/** Действия, которые не попадают в историю отмены. */
const NOT_UNDOABLE = new Set(['load', 'reset', 'saved', 'setSelection', 'undo', 'redo']);

function reducer(state: ProjectState, action: ProjectAction): ProjectState {
  const next = applyAction(state, action);

  if (next === state || NOT_UNDOABLE.has(action.type)) return next;
  if (next.project === state.project) return next;

  const now = Date.now();
  // Набор текста или перетаскивание блока — это один шаг отмены, а не сотня.
  const coalesce =
    state.lastEdit?.type === action.type && now - state.lastEdit.at < COALESCE_MS;

  return {
    ...next,
    past: coalesce ? state.past : [...state.past, state.project].slice(-HISTORY_LIMIT),
    future: [],
    lastEdit: { type: action.type, at: now },
  };
}

function applyAction(state: ProjectState, action: ProjectAction): ProjectState {
  switch (action.type) {
    case 'load':
      return {
        ...initialState(),
        project: action.project,
        filePath: action.filePath,
        // Пример из шаблона ещё не на диске — считаем его несохранённым.
        dirty: action.dirty ?? false,
      };

    case 'reset':
      return initialState();

    case 'undo': {
      const previous = state.past.at(-1);
      if (!previous) return state;
      return {
        ...state,
        project: previous,
        past: state.past.slice(0, -1),
        future: [state.project, ...state.future],
        dirty: true,
        lastEdit: null,
      };
    }

    case 'redo': {
      const next = state.future[0];
      if (!next) return state;
      return {
        ...state,
        project: next,
        past: [...state.past, state.project],
        future: state.future.slice(1),
        dirty: true,
        lastEdit: null,
      };
    }

    case 'saved':
      return { ...state, filePath: action.filePath, dirty: false };

    case 'setTitle':
      return touch(state, {
        ...state.project,
        meta: { ...state.project.meta, title: action.title },
      });

    case 'setAuthor':
      return touch(state, {
        ...state.project,
        meta: { ...state.project.meta, author: action.author },
      });

    case 'updateGame':
      return touch(state, {
        ...state.project,
        meta: { ...state.project.meta, game: action.game },
      });

    case 'addNode': {
      const nodes = [...state.project.nodes, action.node];
      // Первый созданный блок автоматически становится началом истории.
      const startNodeId =
        state.project.meta.startNodeId ?? (action.node.kind === 'note' ? null : action.node.id);
      return touch(state, { ...state.project, nodes, meta: { ...state.project.meta, startNodeId } });
    }

    case 'moveNodes': {
      const nodes = state.project.nodes.map((node) =>
        action.positions[node.id] ? { ...node, position: action.positions[node.id] } : node,
      );
      return touch(state, { ...state.project, nodes });
    }

    case 'renameNode': {
      const nodes = state.project.nodes.map((node) =>
        node.id === action.id ? { ...node, title: action.title } : node,
      );
      return touch(state, { ...state.project, nodes });
    }

    case 'updateNodeData': {
      const nodes = state.project.nodes.map((node) =>
        node.id === action.id ? ({ ...node, data: action.data } as StoryNode) : node,
      );
      return touch(state, { ...state.project, nodes });
    }

    case 'setNodeScene': {
      const nodes = state.project.nodes.map((node) =>
        node.id in action.assignments ? { ...node, sceneId: action.assignments[node.id] } : node,
      );
      return touch(state, { ...state.project, nodes });
    }

    case 'removeNodes': {
      const removed = new Set(action.ids);
      const nodes = state.project.nodes
        .filter((node) => !removed.has(node.id))
        // Блоки, лежавшие в удалённой сцене, перестают ей принадлежать.
        .map((node) => (node.sceneId && removed.has(node.sceneId) ? { ...node, sceneId: null } : node));
      const edges = state.project.edges.filter(
        (edge) => !removed.has(edge.sourceNodeId) && !removed.has(edge.targetNodeId),
      );
      const startNodeId = state.project.meta.startNodeId;
      state = { ...state, selection: state.selection.filter((id) => !removed.has(id)) };
      return touch(state, {
        ...state.project,
        nodes,
        edges,
        meta: {
          ...state.project.meta,
          startNodeId: startNodeId && removed.has(startNodeId) ? null : startNodeId,
        },
      });
    }

    case 'addEdge': {
      // Из одного выхода идёт ровно одна связь — новая вытесняет старую.
      const edges = state.project.edges.filter(
        (edge) =>
          !(
            edge.sourceNodeId === action.edge.sourceNodeId &&
            edge.sourcePort === action.edge.sourcePort
          ),
      );
      return touch(state, { ...state.project, edges: [...edges, action.edge] });
    }

    case 'removeEdges': {
      const removed = new Set(action.ids);
      return touch(state, {
        ...state.project,
        edges: state.project.edges.filter((edge) => !removed.has(edge.id)),
      });
    }

    case 'setStartNode':
      return touch(state, {
        ...state.project,
        meta: { ...state.project.meta, startNodeId: action.id },
      });

    case 'setSelection':
      // Выделение — состояние интерфейса, проект от него «грязным» не становится.
      return { ...state, selection: action.ids };

    case 'addCharacter':
      return touch(state, {
        ...state.project,
        characters: [...state.project.characters, action.character],
      });

    case 'updateCharacter': {
      const characters = state.project.characters.map((item) =>
        item.id === action.character.id ? action.character : item,
      );
      // Главный герой один: назначая нового, снимаем пометку со старого.
      const normalized = action.character.isPlayer
        ? characters.map((item) =>
            item.id === action.character.id ? item : { ...item, isPlayer: false },
          )
        : characters;
      return touch(state, { ...state.project, characters: normalized });
    }

    case 'removeCharacter': {
      const characters = state.project.characters.filter((item) => item.id !== action.id);
      // Реплики и слоты, ссылавшиеся на удалённого персонажа, освобождаем.
      const nodes = state.project.nodes.map((node) => {
        if (node.kind !== 'dialogue') return node;
        const stage = Object.fromEntries(
          Object.entries(node.data.stage).map(([slot, value]) => [
            slot,
            value?.characterId === action.id ? null : value,
          ]),
        ) as typeof node.data.stage;
        const speakerId = node.data.speakerId === action.id ? null : node.data.speakerId;
        return { ...node, data: { ...node.data, speakerId, stage } };
      });
      return touch(state, { ...state.project, characters, nodes });
    }

    case 'addVariable':
      return touch(state, {
        ...state.project,
        variables: [...state.project.variables, action.variable],
      });

    case 'updateVariable':
      return touch(state, {
        ...state.project,
        variables: state.project.variables.map((item) =>
          item.id === action.variable.id ? action.variable : item,
        ),
      });

    case 'removeVariable': {
      const variables = state.project.variables.filter((item) => item.id !== action.id);
      return touch(state, {
        ...state.project,
        variables,
        nodes: state.project.nodes.map((node) => dropVariable(node, action.id)),
      });
    }

    case 'addAssets':
      return touch(state, { ...state.project, assets: [...state.project.assets, ...action.assets] });

    case 'removeAsset': {
      const assets = state.project.assets.filter((item) => item.id !== action.id);
      const characters = state.project.characters.map((character) => ({
        ...character,
        sprites: character.sprites.filter((sprite) => sprite.assetId !== action.id),
      }));
      const game = state.project.meta.game;
      return touch(state, {
        ...state.project,
        assets,
        characters,
        meta: {
          ...state.project.meta,
          game: {
            ...game,
            iconAssetId: game.iconAssetId === action.id ? null : game.iconAssetId,
            fontAssetId: game.fontAssetId === action.id ? null : game.fontAssetId,
          },
        },
        nodes: state.project.nodes.map((node) => dropAsset(node, action.id)),
      });
    }
  }
}

/** Убирает из блока все упоминания удалённой шкалы. */
function dropVariable(node: StoryNode, variableId: string): StoryNode {
  const clean = <T extends { variableId: string }>(list: T[]) =>
    list.filter((item) => item.variableId !== variableId);

  switch (node.kind) {
    case 'choice':
      return {
        ...node,
        data: {
          ...node.data,
          options: node.data.options.map((option) => ({
            ...option,
            effects: clean(option.effects),
            condition: option.condition
              ? { ...option.condition, rules: clean(option.condition.rules) }
              : null,
          })),
        },
      };

    case 'condition':
      return {
        ...node,
        data: {
          ...node.data,
          condition: { ...node.data.condition, rules: clean(node.data.condition.rules) },
        },
      };

    case 'action':
      return {
        ...node,
        data: {
          ...node.data,
          effects: clean(node.data.effects),
          inputVariableId: node.data.inputVariableId === variableId ? null : node.data.inputVariableId,
        },
      };

    case 'dialogue':
      return node.data.condition
        ? {
            ...node,
            data: {
              ...node.data,
              condition: { ...node.data.condition, rules: clean(node.data.condition.rules) },
            },
          }
        : node;

    default:
      return node;
  }
}

/** Убирает из блока все ссылки на удалённый ассет. */
function dropAsset(node: StoryNode, assetId: string): StoryNode {
  switch (node.kind) {
    case 'scene':
      return {
        ...node,
        data: {
          ...node.data,
          backgroundAssetId: node.data.backgroundAssetId === assetId ? null : node.data.backgroundAssetId,
          musicAssetId: node.data.musicAssetId === assetId ? null : node.data.musicAssetId,
        },
      };

    case 'dialogue':
      return {
        ...node,
        data: {
          ...node.data,
          cgAssetId: node.data.cgAssetId === assetId ? null : node.data.cgAssetId,
        },
      };

    case 'action':
      return {
        ...node,
        data: {
          ...node.data,
          soundAssetId: node.data.soundAssetId === assetId ? null : node.data.soundAssetId,
        },
      };

    default:
      return node;
  }
}

function touch(state: ProjectState, project: LoomProject): ProjectState {
  return { ...state, project, dirty: true };
}

const ProjectContext = createContext<{
  state: ProjectState;
  dispatch: Dispatch<ProjectAction>;
} | null>(null);

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProject() {
  const value = useContext(ProjectContext);
  if (!value) throw new Error('useProject must be used inside <ProjectProvider>');
  return value;
}
