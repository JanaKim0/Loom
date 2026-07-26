const { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const isDev = !app.isPackaged;
const DEV_SERVER_URL = 'http://localhost:5173';

/** @type {BrowserWindow | null} */
let mainWindow = null;

/**
 * Папка открытого проекта. Ассеты живут внутри неё, и только оттуда
 * окну разрешено читать картинки и звуки через loom-asset://
 */
let projectDir = null;

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'loom-asset',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
  },
]);

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#14161c',
    show: false,
    autoHideMenuBar: true,
    title: 'Loom',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());

  // Внешние ссылки открываем в системном браузере, а не внутри окна редактора
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  if (isDev) {
    mainWindow.loadURL(DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

const PROJECT_FILTERS = [{ name: 'Loom', extensions: ['loom'] }];

ipcMain.handle('project:open', async () => {
  const result = await dialog.showOpenDialog(mainWindow ?? undefined, {
    properties: ['openFile'],
    filters: PROJECT_FILTERS,
  });
  const filePath = result.filePaths[0];
  if (result.canceled || !filePath) return { canceled: true };

  return { canceled: false, filePath, content: await fs.readFile(filePath, 'utf8') };
});

ipcMain.handle('project:save', async (_event, { filePath, content, suggestedName }) => {
  let target = filePath;

  if (!target) {
    const result = await dialog.showSaveDialog(mainWindow ?? undefined, {
      defaultPath: suggestedName,
      filters: PROJECT_FILTERS,
    });
    if (result.canceled || !result.filePath) return { canceled: true };
    target = result.filePath;
  }

  await fs.writeFile(target, content, 'utf8');
  return { canceled: false, filePath: target };
});

const PICK_FILTERS = {
  image: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
  audio: [{ name: 'Audio', extensions: ['ogg', 'mp3', 'wav', 'opus'] }],
  font: [{ name: 'Fonts', extensions: ['ttf', 'otf'] }],
};

ipcMain.handle('project:setDir', (_event, dir) => {
  projectDir = dir || null;
});

/** Показывает диалог выбора файлов. Ничего не копирует — только возвращает пути. */
ipcMain.handle('assets:pick', async (_event, { filter }) => {
  const result = await dialog.showOpenDialog(mainWindow ?? undefined, {
    properties: ['openFile', 'multiSelections'],
    filters: PICK_FILTERS[filter] ?? PICK_FILTERS.image,
  });
  if (result.canceled) return { canceled: true };

  return {
    canceled: false,
    files: result.filePaths.map((filePath) => ({
      sourcePath: filePath,
      baseName: path.parse(filePath).name,
      extension: path.extname(filePath).toLowerCase(),
    })),
  };
});

/** Копирует выбранный файл внутрь папки проекта по заданному относительному пути. */
ipcMain.handle('assets:copy', async (_event, { sourcePath, relativePath }) => {
  if (!projectDir) return { ok: false, reason: 'no-project-dir' };

  const target = path.join(projectDir, relativePath);
  // Относительный путь приходит из окна — не даём ему увести запись за пределы проекта.
  if (!target.startsWith(path.join(projectDir, 'assets') + path.sep)) {
    return { ok: false, reason: 'outside-project' };
  }

  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.copyFile(sourcePath, target);
  return { ok: true };
});

ipcMain.handle('export:pickFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow ?? undefined, {
    properties: ['openDirectory', 'createDirectory'],
  });
  const dir = result.filePaths[0];
  return result.canceled || !dir ? { canceled: true } : { canceled: false, dir };
});

/** Похожа ли выбранная папка на проект Ren'Py — чтобы не разложить игру посреди чужих файлов. */
ipcMain.handle('export:inspect', async (_event, dir) => {
  const entries = await fs.readdir(dir).catch(() => []);
  const meaningful = entries.filter((name) => !name.startsWith('.') && name !== 'desktop.ini');

  let hasScript = false;
  try {
    await fs.access(path.join(dir, 'game', 'script.rpy'));
    hasScript = true;
  } catch {
    // своего script.rpy нет — Loom создаст его сам
  }

  return {
    isEmpty: meaningful.length === 0,
    hasGameDir: entries.includes('game'),
    hasScript,
    entryCount: meaningful.length,
  };
});

/** Раскладывает готовый план экспорта по диску. */
ipcMain.handle('export:run', async (_event, { targetDir, projectDir: sourceDir, files, copies }) => {
  const written = [];
  const skipped = [];
  const missing = [];

  for (const file of files) {
    const target = path.join(targetDir, file.path);
    if (file.skipIfExists) {
      try {
        await fs.access(target);
        skipped.push(file.path);
        continue;
      } catch {
        // файла нет — значит можно писать
      }
    }
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, file.content, 'utf8');
    written.push(file.path);
  }

  for (const copy of copies) {
    const source = path.join(sourceDir, copy.from);
    const target = path.join(targetDir, copy.to);
    try {
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.copyFile(source, target);
    } catch {
      missing.push(copy.from);
    }
  }

  return { ok: true, written, skipped, missing };
});

ipcMain.handle('export:reveal', async (_event, dir) => {
  shell.openPath(dir);
});

app.whenReady().then(() => {
  // Картинки и звуки проекта: loom-asset://project/<путь внутри папки проекта>
  protocol.handle('loom-asset', async (request) => {
    if (!projectDir) return new Response('no project', { status: 404 });

    const relative = decodeURIComponent(new URL(request.url).pathname).replace(/^\/+/, '');
    const target = path.join(projectDir, relative);
    if (!target.startsWith(path.join(projectDir, 'assets') + path.sep)) {
      return new Response('forbidden', { status: 403 });
    }

    return net.fetch(pathToFileURL(target).toString());
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
