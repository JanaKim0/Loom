const { contextBridge } = require('electron');

// Мост между Electron и интерфейсом. Пока отдаёт только сведения о среде —
// работа с файлами проекта (.loom) появится на этапе 1.
contextBridge.exposeInMainWorld('loom', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
});
