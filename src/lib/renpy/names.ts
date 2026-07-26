import { toCodeName, uniqueCodeName } from '../translit';

/** Слова, которые Ren'Py и Python занимают под себя. */
const RESERVED = new Set([
  'start', 'menu', 'label', 'jump', 'call', 'return', 'scene', 'show', 'hide',
  'play', 'stop', 'queue', 'pause', 'if', 'elif', 'else', 'while', 'for', 'in',
  'and', 'or', 'not', 'is', 'None', 'True', 'False', 'def', 'class', 'import',
  'from', 'with', 'as', 'pass', 'init', 'python', 'define', 'default', 'image',
  'transform', 'screen', 'style', 'nvl', 'window', 'config', 'renpy', 'store',
  'persistent', 'narrator', 'centered', 'extend',
]);

/** Превращает подпись в безопасный идентификатор Ren'Py. */
export function safeName(value: string, fallback: string, taken: Set<string>): string {
  let base = toCodeName(value, fallback);
  if (RESERVED.has(base)) base = `${base}_`;
  const name = uniqueCodeName(base, taken);
  taken.add(name);
  return name;
}

/**
 * Экранирование текста реплики.
 * В Ren'Py квадратные скобки — подстановка переменных, фигурные — теги,
 * поэтому в обычном тексте их надо удваивать.
 *
 * Исключение: `[имя_шкалы]`, где имя есть среди шкал проекта, остаётся как есть —
 * так автор может вставить в реплику имя игрока или число.
 */
export function escapeText(value: string, knownNames: Set<string> = new Set()): string {
  const escapeChunk = (chunk: string) =>
    chunk
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\[/g, '[[')
      .replace(/\{/g, '{{');

  let result = '';
  let index = 0;
  const pattern = /\[([A-Za-z_]\w*)\]/g;

  for (let match = pattern.exec(value); match; match = pattern.exec(value)) {
    if (!knownNames.has(match[1])) continue;
    result += escapeChunk(value.slice(index, match.index)) + match[0];
    index = match.index + match[0].length;
  }

  return result + escapeChunk(value.slice(index));
}

/** Имя файла без папок и расширения: assets/backgrounds/park.png → park */
export function fileStem(path: string): string {
  return path.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '');
}

/** Имя файла с расширением. */
export function fileName(path: string): string {
  return path.replace(/^.*[\\/]/, '');
}
