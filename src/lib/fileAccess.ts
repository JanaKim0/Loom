export interface OpenResult {
  canceled: boolean;
  filePath?: string;
  content?: string;
}

export interface SaveResult {
  canceled: boolean;
  filePath?: string;
}

export type PickFilter = 'image' | 'audio' | 'font';

export interface PickedFile {
  sourcePath: string;
  baseName: string;
  extension: string;
}

interface LoomBridge {
  files: {
    open: () => Promise<OpenResult>;
    save: (filePath: string | null, content: string, suggestedName: string) => Promise<SaveResult>;
  };
  assets: {
    setProjectDir: (dir: string | null) => Promise<void>;
    pick: (filter: PickFilter) => Promise<{ canceled: boolean; files?: PickedFile[] }>;
    copy: (
      sourcePath: string,
      relativePath: string,
    ) => Promise<{ ok: boolean; reason?: string }>;
  };
  exporter: {
    pickFolder: () => Promise<{ canceled: boolean; dir?: string }>;
    inspect: (dir: string) => Promise<FolderInfo>;
    run: (payload: ExportPayload) => Promise<ExportResult>;
    reveal: (dir: string) => Promise<void>;
  };
}

export interface FolderInfo {
  isEmpty: boolean;
  hasGameDir: boolean;
  hasScript: boolean;
  entryCount: number;
}

export interface ExportPayload {
  targetDir: string;
  projectDir: string;
  files: { path: string; content: string; skipIfExists?: boolean }[];
  copies: { from: string; to: string }[];
}

export interface ExportResult {
  ok: boolean;
  written: string[];
  skipped: string[];
  missing: string[];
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

/** Папка, в которой лежит файл проекта. Рядом с ней живут ассеты. */
export function projectDirOf(filePath: string | null): string | null {
  if (!filePath) return null;
  const cut = filePath.replace(/[\\/][^\\/]*$/, '');
  return cut === filePath ? null : cut;
}

/** Сообщает Electron, где искать ассеты открытого проекта. */
export function setProjectDir(filePath: string | null): void {
  void window.loom?.assets.setProjectDir(projectDirOf(filePath));
}

/** Адрес ассета для <img> и <audio>. Вне Electron картинок не будет. */
export function assetUrl(relativePath: string): string {
  return `loom-asset://project/${relativePath.split(/[\\/]/).map(encodeURIComponent).join('/')}`;
}

export async function pickAssetFiles(filter: PickFilter): Promise<PickedFile[]> {
  const result = await window.loom?.assets.pick(filter);
  return result && !result.canceled ? (result.files ?? []) : [];
}

export async function copyAssetFile(sourcePath: string, relativePath: string): Promise<boolean> {
  const result = await window.loom?.assets.copy(sourcePath, relativePath);
  return Boolean(result?.ok);
}

/** «Моя история.loom» — имя, которое подставится в диалоге сохранения. */
export function suggestFileName(title: string, fallback: string): string {
  const base = title.trim() || fallback;
  return `${base.replace(/[\\/:*?"<>|]/g, '')}.loom`;
}
