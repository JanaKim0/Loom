import { DEFAULT_GAME_SETTINGS, LOOM_FORMAT_VERSION, type LoomProject } from '../types/project';

export class LoomFileError extends Error {
  constructor(public readonly reason: 'not-json' | 'not-loom' | 'too-new') {
    super(reason);
    this.name = 'LoomFileError';
  }
}

/** Проект → текст файла. Отступы в два пробела, чтобы git показывал понятный diff. */
export function serializeProject(project: LoomProject): string {
  const withTimestamp: LoomProject = {
    ...project,
    meta: { ...project.meta, updatedAt: new Date().toISOString() },
  };
  return JSON.stringify(withTimestamp, null, 2);
}

/**
 * Текст файла → проект.
 * Кидает LoomFileError, если это не файл Loom или он новее, чем понимает программа.
 */
export function parseProject(content: string): LoomProject {
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    throw new LoomFileError('not-json');
  }

  if (!isRecord(raw) || raw.format !== 'loom' || typeof raw.version !== 'number') {
    throw new LoomFileError('not-loom');
  }
  if (raw.version > LOOM_FORMAT_VERSION) {
    throw new LoomFileError('too-new');
  }

  // Недостающие разделы добиваем пустыми — файл, собранный руками, тоже должен открыться.
  const project = raw as unknown as LoomProject;
  return {
    ...project,
    // Настройки игры появились позже — старым проектам подставляем значения по умолчанию.
    meta: { ...project.meta, game: { ...DEFAULT_GAME_SETTINGS, ...project.meta?.game } },
    characters: project.characters ?? [],
    variables: project.variables ?? [],
    assets: project.assets ?? [],
    nodes: project.nodes ?? [],
    edges: project.edges ?? [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
