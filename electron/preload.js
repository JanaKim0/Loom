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
});
