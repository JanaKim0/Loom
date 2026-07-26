import { useCallback } from 'react';
import { useI18n } from '../i18n';
import { useProject } from '../store/project';
import { openProjectFile, saveProjectFile, setProjectDir, suggestFileName } from './fileAccess';
import { LoomFileError, parseProject, serializeProject } from './serialize';
import { createTemplateProject } from './template';

/** Команды «Новый», «Открыть», «Сохранить», «Сохранить как». */
export function useProjectCommands() {
  const { state, dispatch } = useProject();
  const { t } = useI18n();

  const confirmDiscard = useCallback(
    () => !state.dirty || window.confirm(t('confirm.discard')),
    [state.dirty, t],
  );

  /** Пустой холст или готовый пример — второй нужен, чтобы было с чего начать. */
  const newProject = useCallback(
    (withExample = false) => {
      if (!confirmDiscard()) return;
      setProjectDir(null);
      if (withExample) {
        dispatch({
          type: 'load',
          project: createTemplateProject(t),
          filePath: null,
          dirty: true,
        });
      } else {
        dispatch({ type: 'reset' });
      }
    },
    [confirmDiscard, dispatch, t],
  );

  const open = useCallback(async () => {
    if (!confirmDiscard()) return;

    const result = await openProjectFile();
    if (result.canceled || result.content === undefined) return;

    try {
      const project = parseProject(result.content);
      setProjectDir(result.filePath ?? null);
      dispatch({ type: 'load', project, filePath: result.filePath ?? null });
    } catch (error) {
      const reason = error instanceof LoomFileError ? error.reason : 'not-loom';
      window.alert(t(`error.open.${reason}`));
    }
  }, [confirmDiscard, dispatch, t]);

  const save = useCallback(
    async (asNew = false) => {
      const result = await saveProjectFile(
        asNew ? null : state.filePath,
        serializeProject(state.project),
        suggestFileName(state.project.meta.title, t('app.untitled')),
      );
      if (!result.canceled && result.filePath) {
        setProjectDir(result.filePath);
        dispatch({ type: 'saved', filePath: result.filePath });
      }
    },
    [dispatch, state.filePath, state.project, t],
  );

  return { newProject, open, save };
}
