const MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh',
  щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

/** Ren'Py не понимает кириллицу в именах — переводим в латиницу. */
export function transliterate(value: string): string {
  return value
    .toLowerCase()
    .split('')
    .map((char) => (char in MAP ? MAP[char] : char))
    .join('');
}

/**
 * «Симпатия к К» → `simpatiya_k_k`.
 * Результат годится и как имя переменной Ren'Py, и как часть имени файла.
 */
export function toCodeName(value: string, fallback = 'item'): string {
  const code = transliterate(value)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^(\d)/, '_$1');
  return code || fallback;
}

/** Делает имя уникальным среди уже занятых: name, name_2, name_3… */
export function uniqueCodeName(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  let index = 2;
  while (used.has(`${base}_${index}`)) index += 1;
  return `${base}_${index}`;
}
