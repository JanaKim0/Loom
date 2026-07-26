const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const isDev = !app.isPackaged;
const DEV_SERVER_URL = 'http://localhost:5173';

/** @type {BrowserWindow | null} */
let mainWindow = null;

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

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
