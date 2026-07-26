const { contextBridge, ipcRenderer } = require('electron');

// Мост между Electron и интерфейсом. Работа с диском живёт только здесь:
// само окно редактора файловой системы не видит.
contextBridge.exposeInMainWorld('loom', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
  files: {
    /** Диалог «открыть». → { canceled, filePath?, content? } */
    open: () => ipcRenderer.invoke('project:open'),
    /**
     * Записывает проект. Если filePath пуст — сначала спрашивает, куда сохранять.
     * → { canceled, filePath? }
     */
    save: (filePath, content, suggestedName) =>
      ipcRenderer.invoke('project:save', { filePath, content, suggestedName }),
  },
  assets: {
    /** Сообщает главному процессу, где лежит открытый проект. */
    setProjectDir: (dir) => ipcRenderer.invoke('project:setDir', dir),
    /** Диалог выбора файлов: 'image' | 'audio' | 'font'. → { canceled, files? } */
    pick: (filter) => ipcRenderer.invoke('assets:pick', { filter }),
    /** Копирует файл внутрь папки проекта. → { ok, reason? } */
    copy: (sourcePath, relativePath) =>
      ipcRenderer.invoke('assets:copy', { sourcePath, relativePath }),
  },
  exporter: {
    /** Диалог выбора папки проекта Ren'Py. → { canceled, dir? } */
    pickFolder: () => ipcRenderer.invoke('export:pickFolder'),
    /** Что уже лежит в выбранной папке. → { isEmpty, hasGameDir, hasScript, entryCount } */
    inspect: (dir) => ipcRenderer.invoke('export:inspect', dir),
    /** Пишет файлы и копирует ассеты. → { ok, written, skipped, missing } */
    run: (payload) => ipcRenderer.invoke('export:run', payload),
    /** Открыть папку в проводнике. */
    reveal: (dir) => ipcRenderer.invoke('export:reveal', dir),
  },
});
