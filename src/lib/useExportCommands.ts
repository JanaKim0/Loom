import { useCallback, useState } from 'react';
import { useI18n } from '../i18n';
import { useProject } from '../store/project';
import { isDesktop, projectDirOf, type ExportResult } from './fileAccess';
import { buildExportPlan } from './renpy/generate';

export interface ExportReport extends ExportResult {
  targetDir: string;
  warnings: string[];
  startLabel: string | null;
  /** Сколько ассетов реально перенесено. */
  copied: number;
  /** script.rpy уже существовал — историю надо подключить руками. */
  needsManualJump: boolean;
}

export function useExportCommands() {
  const { state } = useProject();
  const { t } = useI18n();
  const [report, setReport] = useState<ExportReport | null>(null);
  const [busy, setBusy] = useState(false);

  const exportProject = useCallback(async () => {
    if (!isDesktop()) {
      window.alert(t('export.desktopOnly'));
      return;
    }
    const projectDir = projectDirOf(state.filePath);
    if (!projectDir) {
      window.alert(t('export.saveFirst'));
      return;
    }
    if (!state.project.nodes.some((node) => node.kind !== 'note' && node.kind !== 'scene')) {
      window.alert(t('export.empty'));
      return;
    }

    const picked = await window.loom!.exporter.pickFolder();
    if (picked.canceled || !picked.dir) return;

    // Папка с чужими файлами и без game/ — почти наверняка промах:
    // так игра однажды уехала прямо на рабочий стол.
    const info = await window.loom!.exporter.inspect(picked.dir);
    if (!info.isEmpty && !info.hasGameDir) {
      const folderName = picked.dir.split(/[\\/]/).pop() ?? picked.dir;
      const proceed = window.confirm(
        t('export.notAProject', { folder: folderName, n: info.entryCount }),
      );
      if (!proceed) return;
    }

    setBusy(true);
    try {
      const plan = buildExportPlan(state.project);
      const result = await window.loom!.exporter.run({
        targetDir: picked.dir,
        projectDir,
        files: plan.files,
        copies: plan.copies,
      });

      setReport({
        ...result,
        targetDir: picked.dir,
        warnings: [...new Set(plan.warnings)],
        startLabel: plan.startLabel,
        copied: plan.copies.length - result.missing.length,
        needsManualJump: result.skipped.includes('game/script.rpy'),
      });
    } finally {
      setBusy(false);
    }
  }, [state.filePath, state.project, t]);

  return { exportProject, report, closeReport: () => setReport(null), busy };
}
