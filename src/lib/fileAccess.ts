export interface OpenResult {
  canceled: boolean;
  filePath?: string;
  content?: string;
}

export interface SaveResult {
  canceled: boolean;
  filePath?: string;
}

interface LoomBridge {
  files: {
    open: () => Promise<OpenResult>;
    save: (filePath: string | null, content: string, suggestedName: string) => Promise<SaveResult>;
  };
}

declare global {
  interface Window {
    loom?: LoomBridge;
  }
}

/**
 * В Electron открытие и сохранение идут через системные диалоги.
 * Если интерфейс запущен в обычном браузере (например, `npm run dev:vite`),
 * падаем на выбор файла и скачивание — чтобы редактор оставался проверяемым.
 */

export function isDesktop(): boolean {
  return Boolean(window.loom?.files);
}

export async function openProjectFile(): Promise<OpenResult> {
  const bridge = window.loom?.files;
  if (bridge) return bridge.open();

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.loom,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve({ canceled: true });
      resolve({ canceled: false, filePath: file.name, content: await file.text() });
    };
    input.oncancel = () => resolve({ canceled: true });
    input.click();
  });
}

export async function saveProjectFile(
  filePath: string | null,
  content: string,
  suggestedName: string,
): Promise<SaveResult> {
  const bridge = window.loom?.files;
  if (bridge) return bridge.save(filePath, content, suggestedName);

  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filePath ?? suggestedName;
  link.click();
  URL.revokeObjectURL(url);
  return { canceled: false, filePath: link.download };
}

/** «Моя история.loom» — имя, которое подставится в диалоге сохранения. */
export function suggestFileName(title: string, fallback: string): string {
  const base = title.trim() || fallback;
  return `${base.replace(/[\\/:*?"<>|]/g, '')}.loom`;
}
