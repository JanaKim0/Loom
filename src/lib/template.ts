import {
  createEmptyProject,
  type Character,
  type Edge,
  type LoomProject,
  type Variable,
} from '../types/project';
import { createChoiceOption, createNode } from './nodeFactory';

type Translate = (key: string) => string;

/**
 * Небольшая готовая история: сцена, персонаж, шкала, развилка и две концовки.
 * Нужна, чтобы с первого запуска было видно, как всё связано между собой.
 */
export function createTemplateProject(t: Translate): LoomProject {
  const project = createEmptyProject(t('template.title'));

  const heroine: Character = {
    id: crypto.randomUUID(),
    name: t('template.character'),
    codeName: 'nora',
    color: '#f2a5c4',
    isPlayer: false,
    sprites: [],
  };
  const player: Character = {
    id: crypto.randomUUID(),
    name: t('template.player'),
    codeName: 'mc',
    color: '#7cc4f6',
    isPlayer: true,
    sprites: [],
  };
  project.characters = [heroine, player];

  const sympathy: Variable = {
    id: crypto.randomUUID(),
    name: t('template.stat'),
    codeName: 'sympathy',
    type: 'number',
    initial: 0,
    min: -5,
    max: 10,
    description: t('template.stat.note'),
  };
  project.variables = [sympathy];

  const scene = createNode('scene', { x: -60, y: -60 }, t('template.scene'));
  if (scene.kind === 'scene') scene.data.size = { width: 720, height: 560 };

  const intro = createNode('dialogue', { x: 40, y: 40 }, t('template.introTitle'));
  const greeting = createNode('dialogue', { x: 40, y: 170 }, t('template.greetingTitle'));
  const thought = createNode('dialogue', { x: 40, y: 300 }, t('template.thoughtTitle'));
  const choice = createNode('choice', { x: 40, y: 420 }, t('template.choiceTitle'));
  const check = createNode('condition', { x: 420, y: 620 }, t('template.checkTitle'));
  const good = createNode('ending', { x: 300, y: 760 }, t('template.goodTitle'));
  const bad = createNode('ending', { x: 560, y: 760 }, t('template.badTitle'));

  for (const node of [intro, greeting, thought, choice]) node.sceneId = scene.id;

  if (intro.kind === 'dialogue') intro.data.text = t('template.intro');
  if (greeting.kind === 'dialogue') {
    greeting.data.speakerId = heroine.id;
    greeting.data.text = t('template.greeting');
  }
  if (thought.kind === 'dialogue') {
    thought.data.speakerId = player.id;
    thought.data.isThought = true;
    thought.data.text = t('template.thought');
  }

  const meet = createChoiceOption(t('template.optionMeet'));
  meet.effects = [{ variableId: sympathy.id, op: 'add', value: 1 }];
  const pass = createChoiceOption(t('template.optionPass'));
  pass.effects = [{ variableId: sympathy.id, op: 'subtract', value: 1 }];

  if (choice.kind === 'choice') {
    choice.data.prompt = t('template.choicePrompt');
    choice.data.options = [meet, pass];
  }
  if (check.kind === 'condition') {
    check.data.condition = {
      mode: 'all',
      rules: [{ variableId: sympathy.id, comparator: '>=', value: 1 }],
    };
  }
  if (good.kind === 'ending') {
    good.data.endingName = t('template.goodName');
    good.data.text = t('template.goodText');
  }
  if (bad.kind === 'ending') {
    bad.data.endingName = t('template.badName');
    bad.data.text = t('template.badText');
  }

  const note = createNode('note', { x: 800, y: 40 }, '');
  if (note.kind === 'note') note.data.text = t('template.note');

  project.nodes = [scene, intro, greeting, thought, choice, check, good, bad, note];
  project.meta.startNodeId = intro.id;

  const edge = (from: string, port: string, to: string, kind: Edge['kind'] = 'flow'): Edge => ({
    id: crypto.randomUUID(),
    sourceNodeId: from,
    sourcePort: port,
    targetNodeId: to,
    kind,
  });

  project.edges = [
    edge(intro.id, 'out', greeting.id),
    edge(greeting.id, 'out', thought.id),
    edge(thought.id, 'out', choice.id),
    edge(choice.id, meet.id, check.id),
    edge(choice.id, pass.id, check.id, 'jump'),
    edge(check.id, 'true', good.id),
    edge(check.id, 'false', bad.id),
  ];

  return project;
}
