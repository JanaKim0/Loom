import type {
  ActionNode,
  Asset,
  ChoiceNode,
  DialogueNode,
  EndingNode,
  LoomProject,
  SceneNode,
  StagePosition,
  StoryNode,
} from '../../types/project';
import { conditionExpression, effectStatements } from './logic';
import { escapeText, fileName, fileStem, safeName } from './names';

export interface ExportFile {
  /** Путь относительно корня проекта Ren'Py. */
  path: string;
  content: string;
  /** Не трогать, если файл уже есть (чтобы не затереть чужую работу). */
  skipIfExists?: boolean;
}

export interface ExportCopy {
  /** Путь относительно папки проекта Loom. */
  from: string;
  /** Путь относительно корня проекта Ren'Py. */
  to: string;
}

export interface ExportPlan {
  files: ExportFile[];
  copies: ExportCopy[];
  /** Что Loom не смог перенести один в один — показываем автору. */
  warnings: string[];
  startLabel: string | null;
}

const HEADER = [
  '# Сгенерировано Loom. Файл перезаписывается при каждом экспорте —',
  '# правки, сделанные здесь руками, потеряются.',
  '',
].join('\n');

const ASSET_FOLDER: Record<Asset['kind'], string> = {
  background: 'backgrounds',
  sprite: 'sprites',
  cg: 'cg',
  music: 'music',
  sound: 'sounds',
  font: 'fonts',
};

const POSITIONS: StagePosition[] = ['left', 'center', 'right'];
const AT_CLAUSE: Record<StagePosition, string> = {
  left: 'at left',
  center: 'at center',
  right: 'at right',
};

const TRANSITION: Record<SceneNode['data']['transition'], string> = {
  none: '',
  dissolve: ' with dissolve',
  fade: ' with fade',
};

export function buildExportPlan(project: LoomProject): ExportPlan {
  const warnings: string[] = [];

  // ── Имена ──────────────────────────────────────────────
  const takenNames = new Set<string>();

  const characterName = new Map<string, string>();
  for (const character of project.characters) {
    characterName.set(
      character.id,
      safeName(character.codeName || character.name, 'character', takenNames),
    );
  }

  const variableName = new Map<string, string>();
  for (const variable of project.variables) {
    variableName.set(variable.id, safeName(variable.codeName || variable.name, 'stat', takenNames));
  }

  /** Имя картинки в Ren'Py для фона или CG. */
  const imageName = new Map<string, string>();
  for (const asset of project.assets) {
    if (asset.kind === 'background') {
      imageName.set(asset.id, safeName(`bg_${fileStem(asset.path)}`, 'bg', takenNames));
    } else if (asset.kind === 'cg') {
      imageName.set(asset.id, safeName(`cg_${fileStem(asset.path)}`, 'cg', takenNames));
    }
  }

  /** Имя картинки для спрайта персонажа: nora_happy */
  const spriteName = new Map<string, string>();
  for (const character of project.characters) {
    const base = characterName.get(character.id) ?? 'character';
    character.sprites.forEach((sprite, index) => {
      spriteName.set(
        sprite.id,
        safeName(`${base}_${sprite.emotion || index + 1}`, 'sprite', takenNames),
      );
    });
  }

  const labels = new Map<string, string>();
  const flowNodes = project.nodes.filter((node) => node.kind !== 'note' && node.kind !== 'scene');
  for (const node of flowNodes) {
    labels.set(node.id, safeName(`loom_${node.title || node.kind}`, `loom_${node.kind}`, takenNames));
  }

  // ── Точка входа ────────────────────────────────────────
  let startNode = flowNodes.find((node) => node.id === project.meta.startNodeId);
  if (!startNode && flowNodes.length) {
    startNode = flowNodes[0];
    warnings.push('warn.noStart');
  }

  // ── Файлы ──────────────────────────────────────────────
  const files: ExportFile[] = [];

  files.push({
    path: 'game/loom/characters.rpy',
    content:
      HEADER +
      project.characters
        .map((character) => {
          const name = escapeText(character.name || character.codeName);
          return `define ${characterName.get(character.id)} = Character("${name}", color="${character.color}")`;
        })
        .join('\n') +
      '\n',
  });

  files.push({
    path: 'game/loom/variables.rpy',
    content:
      HEADER +
      project.variables
        .map((variable) => {
          const value =
            variable.type === 'text'
              ? `"${escapeText(String(variable.initial))}"`
              : variable.type === 'boolean'
                ? variable.initial
                  ? 'True'
                  : 'False'
                : String(Number(variable.initial) || 0);
          return `default ${variableName.get(variable.id)} = ${value}`;
        })
        .join('\n') +
      '\n',
  });

  const imageLines: string[] = [];
  for (const asset of project.assets) {
    const name = imageName.get(asset.id);
    if (name) {
      imageLines.push(`image ${name} = "loom/${ASSET_FOLDER[asset.kind]}/${fileName(asset.path)}"`);
    }
  }
  for (const character of project.characters) {
    for (const sprite of character.sprites) {
      const asset = project.assets.find((item) => item.id === sprite.assetId);
      if (!asset) continue;
      imageLines.push(
        `image ${spriteName.get(sprite.id)} = "loom/${ASSET_FOLDER[asset.kind]}/${fileName(asset.path)}"`,
      );
    }
  }
  files.push({ path: 'game/loom/images.rpy', content: HEADER + imageLines.join('\n') + '\n' });

  files.push(optionsFile(project));

  files.push({
    path: 'game/loom/effects.rpy',
    content:
      HEADER +
      [
        '# Экранные эффекты для блоков «Действие».',
        'define loom_flash = Fade(0.1, 0.0, 0.4, color="#ffffff")',
        'define loom_blackout = Fade(0.4, 0.4, 0.4, color="#000000")',
      ].join('\n') +
      '\n',
  });

  // ── Сама история ───────────────────────────────────────
  const context: Context = {
    project,
    labels,
    characterName,
    variableName,
    imageName,
    spriteName,
    warnings,
    stages: resolveStages(project),
    knownNames: new Set(variableName.values()),
  };
  const story = flowNodes.map((node) => emitNode(node, context)).join('\n');
  files.push({ path: 'game/loom/story.rpy', content: HEADER + story });

  const startLabel = startNode ? (labels.get(startNode.id) ?? null) : null;
  if (startLabel) {
    files.push({
      path: 'game/script.rpy',
      skipIfExists: true,
      content: `${HEADER}label start:\n    jump ${startLabel}\n`,
    });
  } else {
    warnings.push('warn.empty');
  }

  // ── Ассеты ─────────────────────────────────────────────
  const copies: ExportCopy[] = project.assets.map((asset) => ({
    from: asset.path,
    to: `game/loom/${ASSET_FOLDER[asset.kind]}/${fileName(asset.path)}`,
  }));

  return { files, copies, warnings, startLabel };
}

/**
 * Настройки игры: заголовок окна, размер, иконка, шрифт.
 * Лежат в game/loom/, чтобы не спорить с настоящим options.rpy проекта.
 */
function optionsFile(project: LoomProject): ExportFile {
  const game = project.meta.game;
  const lines: string[] = [
    `define config.name = _("${escapeText(project.meta.title || 'Loom')}")`,
    `define config.version = "${escapeText(game.version)}"`,
  ];

  if (project.meta.author.trim()) {
    lines.push(`define gui.about = _("${escapeText(project.meta.author)}")`);
  }

  const icon = project.assets.find((asset) => asset.id === game.iconAssetId);
  if (icon) {
    lines.push(`define config.window_icon = "loom/${ASSET_FOLDER[icon.kind]}/${fileName(icon.path)}"`);
  }

  const font = project.assets.find((asset) => asset.id === game.fontAssetId);
  if (font) {
    const path = `loom/fonts/${fileName(font.path)}`;
    lines.push(
      `define gui.text_font = "${path}"`,
      `define gui.name_text_font = "${path}"`,
      `define gui.interface_text_font = "${path}"`,
    );
  }

  // Размер окна задаётся до инициализации интерфейса, поэтому init -2.
  lines.push(
    '',
    'init -2 python:',
    `    config.screen_width = ${Math.round(game.width)}`,
    `    config.screen_height = ${Math.round(game.height)}`,
  );

  return { path: 'game/loom/options.rpy', content: HEADER + lines.join('\n') + '\n' };
}

interface Context {
  project: LoomProject;
  labels: Map<string, string>;
  characterName: Map<string, string>;
  variableName: Map<string, string>;
  imageName: Map<string, string>;
  spriteName: Map<string, string>;
  warnings: string[];
  /** Кто на экране в каждом блоке с учётом наследования от предыдущего. */
  stages: Map<string, DialogueNode['data']['stage']>;
  /** Имена шкал — по ним разрешаются вставки вида [sympathy_k] в тексте. */
  knownNames: Set<string>;
}

const EMPTY_STAGE: DialogueNode['data']['stage'] = { left: null, center: null, right: null };

function stageIsEmpty(stage: DialogueNode['data']['stage']): boolean {
  return POSITIONS.every((position) => !stage[position]);
}

/**
 * Спрайты держатся на экране, пока их не поменяют.
 * Блок, где не выбран никто, повторяет состав предыдущего блока;
 * блок, где выбран хоть кто-то, задаёт состав целиком.
 */
function resolveStages(project: LoomProject): Map<string, DialogueNode['data']['stage']> {
  const stages = new Map<string, DialogueNode['data']['stage']>();
  const byId = new Map(project.nodes.map((node) => [node.id, node]));

  const queue: { id: string; inherited: DialogueNode['data']['stage'] }[] = [];
  for (const node of project.nodes) {
    if (node.kind === 'scene' || node.kind === 'note') continue;
    // Точки входа: начало истории и любой блок, в который никто не ведёт.
    const hasIncoming = project.edges.some((edge) => edge.targetNodeId === node.id);
    if (!hasIncoming || node.id === project.meta.startNodeId) {
      queue.push({ id: node.id, inherited: EMPTY_STAGE });
    }
  }

  while (queue.length) {
    const { id, inherited } = queue.shift()!;
    if (stages.has(id)) continue;

    const node = byId.get(id);
    if (!node) continue;

    let current = inherited;
    if (node.kind === 'dialogue') {
      current = stageIsEmpty(node.data.stage) ? inherited : node.data.stage;
    }
    stages.set(id, current);

    for (const edge of project.edges) {
      if (edge.sourceNodeId !== id || stages.has(edge.targetNodeId)) continue;
      const target = byId.get(edge.targetNodeId);
      // Новая сцена начинается с чистого экрана.
      const next = target && target.sceneId !== node.sceneId ? EMPTY_STAGE : current;
      queue.push({ id: edge.targetNodeId, inherited: next });
    }
  }

  // Блоки, до которых поиск не добрался, показывают то, что в них задано.
  for (const node of project.nodes) {
    if (stages.has(node.id)) continue;
    stages.set(node.id, node.kind === 'dialogue' ? node.data.stage : EMPTY_STAGE);
  }

  return stages;
}

function emitNode(node: StoryNode, context: Context): string {
  const label = context.labels.get(node.id);
  if (!label) return '';

  const body: string[] = [];

  switch (node.kind) {
    case 'dialogue':
      body.push(...emitDialogue(node, context), ...emitNext(node, context));
      break;

    case 'choice':
      body.push(...emitChoice(node, context));
      break;

    case 'ending':
      body.push(...emitEnding(node, context));
      break;

    case 'condition': {
      const yes = outgoing(node.id, 'true', context);
      const no = outgoing(node.id, 'false', context);
      const expression = conditionExpression(
        node.data.condition,
        context.project.variables,
        context.variableName,
      );

      if (!expression) {
        // Проверять нечего — ветка «да» становится единственной дорогой.
        context.warnings.push('warn.emptyCondition');
        body.push(yes ? `jump ${yes}` : no ? `jump ${no}` : 'return');
        break;
      }

      body.push(`if ${expression}:`);
      body.push(`    ${yes ? `jump ${yes}` : 'return'}`);
      body.push('else:');
      body.push(`    ${no ? `jump ${no}` : 'return'}`);
      break;
    }

    case 'action':
      body.push(...emitAction(node, context), ...emitNext(node, context));
      break;

    default:
      return '';
  }

  return [`label ${label}:`, ...body.map((line) => `    ${line}`), ''].join('\n');
}

/** Куда ведёт выход `port` этого блока. */
function outgoing(nodeId: string, port: string, context: Context): string | null {
  const edge = context.project.edges.find(
    (item) => item.sourceNodeId === nodeId && item.sourcePort === port,
  );
  return edge ? (context.labels.get(edge.targetNodeId) ?? null) : null;
}

function emitNext(node: StoryNode, context: Context): string[] {
  const next = outgoing(node.id, 'out', context);
  return [next ? `jump ${next}` : 'return'];
}

/** Блоки, лежащие в этой же сцене. */
function sceneMembers(sceneId: string | null, context: Context): StoryNode[] {
  return context.project.nodes.filter((node) => node.sceneId === sceneId && node.kind !== 'scene');
}

/** Первый блок сцены — тот, в который никто из этой же сцены не ведёт. */
function isSceneEntry(node: StoryNode, context: Context): boolean {
  return !context.project.edges.some((edge) => {
    if (edge.targetNodeId !== node.id) return false;
    const source = context.project.nodes.find((item) => item.id === edge.sourceNodeId);
    return source?.sceneId === node.sceneId;
  });
}

function emitDialogue(node: DialogueNode, context: Context): string[] {
  const lines: string[] = [];
  const scene = context.project.nodes.find(
    (item) => item.id === node.sceneId && item.kind === 'scene',
  ) as SceneNode | undefined;

  const members = sceneMembers(node.sceneId, context);
  const sceneHasCg = members.some((item) => item.kind === 'dialogue' && item.data.cgAssetId);
  const entry = isSceneEntry(node, context);
  const stage = context.stages.get(node.id) ?? node.data.stage;
  let clearedByScene = false;

  // Фон: на входе в сцену, а если в сцене есть иллюстрации — то в каждом блоке,
  // иначе после CG фон бы не вернулся.
  if (entry || sceneHasCg) {
    const backgroundId = node.data.cgAssetId ?? scene?.data.backgroundAssetId ?? null;
    const image = backgroundId ? context.imageName.get(backgroundId) : null;
    if (image) {
      lines.push(`scene ${image}${entry ? TRANSITION[scene?.data.transition ?? 'dissolve'] : ''}`);
      clearedByScene = true;
    }
  }

  if (entry && scene?.data.musicAssetId) {
    const asset = context.project.assets.find((item) => item.id === scene.data.musicAssetId);
    if (asset) lines.push(`play music "loom/music/${fileName(asset.path)}" fadein 1.0`);
  }

  // Каждый блок задаёт состав экрана целиком: кого показать, кого убрать.
  // Так вид сцены не зависит от того, каким путём игрок сюда пришёл.
  const used = new Set<string>();
  for (const member of members) {
    if (member.kind !== 'dialogue') continue;
    for (const position of POSITIONS) {
      const slot = member.data.stage[position];
      if (slot) used.add(slot.characterId);
    }
  }

  for (const characterId of used) {
    const shown = POSITIONS.find((position) => stage[position]?.characterId === characterId);
    if (shown) {
      const slot = stage[shown]!;
      const image = context.spriteName.get(slot.spriteId);
      if (image) lines.push(`show ${image} ${AT_CLAUSE[shown]}`);
    } else if (!clearedByScene) {
      // scene уже очистил экран — лишние hide не нужны.
      const character = context.project.characters.find((item) => item.id === characterId);
      for (const sprite of character?.sprites ?? []) {
        const image = context.spriteName.get(sprite.id);
        if (image) lines.push(`hide ${image}`);
      }
    }
  }

  const speaker = context.project.characters.find((item) => item.id === node.data.speakerId);
  const text = escapeText(node.data.text, context.knownNames);
  const shaped = node.data.isThought ? `{i}${text}{/i}` : text;

  if (node.data.text.trim()) {
    const who = speaker ? `${context.characterName.get(speaker.id)} ` : '';
    const line = `${who}"${shaped}"`;
    const expression = conditionExpression(
      node.data.condition,
      context.project.variables,
      context.variableName,
    );
    // Реплика под условием: не подошло — просто идём дальше.
    if (expression) lines.push(`if ${expression}:`, `    ${line}`);
    else lines.push(line);
  }

  return lines;
}

const SCREEN_EFFECT_TRANSITION: Record<string, string> = {
  shake: 'hpunch',
  flash: 'loom_flash',
  blackout: 'loom_blackout',
};

function emitAction(node: ActionNode, context: Context): string[] {
  const lines = effectStatements(
    node.data.effects,
    context.project.variables,
    context.variableName,
  );

  if (node.data.soundAssetId) {
    const asset = context.project.assets.find((item) => item.id === node.data.soundAssetId);
    if (asset) lines.push(`play sound "loom/sounds/${fileName(asset.path)}"`);
  }

  if (node.data.screenEffect) {
    lines.push(`with ${SCREEN_EFFECT_TRANSITION[node.data.screenEffect]}`);
  }

  if (node.data.inputVariableId) {
    const name = context.variableName.get(node.data.inputVariableId);
    if (name) {
      const prompt = escapeText(node.data.inputPrompt ?? '', context.knownNames);
      lines.push(`$ ${name} = renpy.input("${prompt}").strip()`);
    }
  }

  if (!lines.length) context.warnings.push('warn.emptyAction');
  return lines;
}

function emitChoice(node: ChoiceNode, context: Context): string[] {
  const lines = ['menu:'];

  if (node.data.prompt.trim()) {
    lines.push(`    "${escapeText(node.data.prompt, context.knownNames)}"`);
  }

  const usable = node.data.options.filter((option) => option.text.trim());
  if (!usable.length) {
    context.warnings.push('warn.emptyChoice');
    return ['# У выбора нет ни одного варианта с текстом', ...emitNext(node, context)];
  }

  for (const option of usable) {
    const target = outgoing(node.id, option.id, context);
    const guard = conditionExpression(
      option.condition,
      context.project.variables,
      context.variableName,
    );

    lines.push(
      `    "${escapeText(option.text, context.knownNames)}"${guard ? ` if ${guard}` : ''}:`,
    );

    for (const statement of effectStatements(
      option.effects,
      context.project.variables,
      context.variableName,
    )) {
      lines.push(`        ${statement}`);
    }

    lines.push(`        ${target ? `jump ${target}` : 'return'}`);
  }

  return lines;
}

function emitEnding(node: EndingNode, context: Context): string[] {
  const lines: string[] = [];
  if (node.data.text.trim()) lines.push(`"${escapeText(node.data.text, context.knownNames)}"`);
  if (node.data.endingName.trim()) {
    lines.unshift(`# Концовка: ${node.data.endingName.replace(/\r?\n/g, ' ')}`);
  }
  void context;
  lines.push('return');
  return lines;
}
