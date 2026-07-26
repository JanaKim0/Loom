/**
 * Сборка приложения.
 *
 * electron-builder распаковывает ~300 МБ и потом переименовывает папку.
 * Антивирус в это время держит свежие файлы, и на Windows переименование
 * падает с EPERM, если собирать внутри папки проекта. Поэтому собираем
 * во временной папке, а в release/ приносим только готовый установщик —
 * копирование одного файла антивирусу не мешает.
 *
 *   node scripts/build-app.mjs            установщик
 *   node scripts/build-app.mjs --dir      просто распакованное приложение
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const unpackedOnly = process.argv.includes('--dir');
const workDir = join(tmpdir(), 'loom-build');
const releaseDir = 'release';

rmSync(workDir, { recursive: true, force: true });

const builderCli = join('node_modules', 'electron-builder', 'out', 'cli', 'cli.js');
const args = [builderCli, '--win'];
if (unpackedOnly) args.push('--dir');
args.push(`--config.directories.output=${workDir}`);

// Запускаем напрямую через node: без shell, чтобы пути с пробелами не ломались.
const build = spawnSync(process.execPath, args, { stdio: 'inherit' });
if (build.status !== 0) process.exit(build.status ?? 1);

if (unpackedOnly) {
  console.log(`\nГотово: ${join(workDir, 'win-unpacked', 'Loom.exe')}`);
  process.exit(0);
}

mkdirSync(releaseDir, { recursive: true });
const installers = readdirSync(workDir).filter((name) => name.endsWith('.exe'));

for (const name of installers) {
  copyFileSync(join(workDir, name), join(releaseDir, name));
  console.log(`\nГотово: ${join(releaseDir, name)}`);
}

if (!installers.length) {
  console.error('Установщик не найден — смотри вывод electron-builder выше.');
  process.exit(1);
}
