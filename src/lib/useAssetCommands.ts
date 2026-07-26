import { useCallback } from 'react';
import { useI18n } from '../i18n';
import { useProject } from '../store/project';
import type { Asset, AssetKind } from '../types/project';
import { copyAssetFile, isDesktop, pickAssetFiles, type PickFilter } from './fileAccess';
import { toCodeName, uniqueCodeName } from './translit';

const FOLDER: Record<AssetKind, string> = {
  background: 'backgrounds',
  sprite: 'sprites',
  cg: 'cg',
  music: 'music',
  sound: 'sounds',
  font: 'fonts',
};

/** Какой фильтр показать в диалоге выбора файлов для каждого вида ассета. */
const PICK_FILTER: Record<AssetKind, PickFilter> = {
  background: 'image',
  sprite: 'image',
  cg: 'image',
  music: 'audio',
  sound: 'audio',
  font: 'font',
};

export const AUDIO_KINDS: AssetKind[] = ['music', 'sound'];

/** Добавление ассетов: выбрать файлы → скопировать в папку проекта → занести в список. */
export function useAssetCommands() {
  const { state, dispatch } = useProject();
  const { t } = useI18n();

  const addAssets = useCallback(
    async (kind: AssetKind) => {
      if (!isDesktop()) {
        window.alert(t('assets.desktopOnly'));
        return;
      }
      if (!state.filePath) {
        window.alert(t('assets.saveFirst'));
        return;
      }

      const files = await pickAssetFiles(PICK_FILTER[kind]);
      if (!files.length) return;

      const taken = new Set(state.project.assets.map((asset) => asset.path));
      const added: Asset[] = [];

      for (const file of files) {
        const folder = FOLDER[kind];
        // Имена файлов уезжают в Ren'Py, поэтому только латиница и подчёркивания.
        const base = uniqueCodeName(
          toCodeName(file.baseName, kind),
          [...taken].map((path) => path.replace(/^.*[\\/]/, '').replace(/\.[^.]+$/, '')),
        );
        const relativePath = `assets/${folder}/${base}${file.extension}`;

        if (await copyAssetFile(file.sourcePath, relativePath)) {
          taken.add(relativePath);
          added.push({ id: crypto.randomUUID(), kind, name: file.baseName, path: relativePath });
        }
      }

      if (added.length) dispatch({ type: 'addAssets', assets: added });
    },
    [dispatch, state.filePath, state.project.assets, t],
  );

  return { addAssets };
}
