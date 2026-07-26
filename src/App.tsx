import { useCallback, useEffect, useMemo, useState } from 'react';
import { StoryCanvas } from './canvas/StoryCanvas';
import { ExportReportDialog } from './components/ExportReportDialog';
import { InspectorPanel } from './components/InspectorPanel';
import { NewProjectDialog } from './components/NewProjectDialog';
import { PreviewPlayer } from './components/PreviewPlayer';
import { ProblemsDialog } from './components/ProblemsDialog';
import { SearchDialog } from './components/SearchDialog';
import { StatsDialog } from './components/StatsDialog';
import { StatusBar } from './components/StatusBar';
import { Toolbar } from './components/Toolbar';
import { TopBar } from './components/TopBar';
import { useI18n } from './i18n';
import { useExportCommands } from './lib/useExportCommands';
import { useProjectCommands } from './lib/useProjectCommands';
import { validateProject } from './lib/validate';
import { useProject } from './store/project';
import { TOOLS } from './tools';

/** Пауза без правок, после которой проект сам уходит на диск. */
const AUTOSAVE_DELAY_MS = 4000;

export function App() {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const { newProject, open, save } = useProjectCommands();
  const { exportProject, report, closeReport, busy } = useExportCommands();
  const [activeTool, setActiveTool] = useState('cursor');
  const [problemsOpen, setProblemsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [newOpen, setNewOpen] = useState(false);

  const hasStory = state.project.nodes.some(
    (node) => node.kind !== 'note' && node.kind !== 'scene',
  );

  const issues = useMemo(() => validateProject(state.project), [state.project]);

  const resetTool = useCallback(() => setActiveTool('cursor'), []);

  useEffect(() => {
    const title = state.project.meta.title || t('app.untitled');
    document.title = `${title}${state.dirty ? ' •' : ''} — Loom`;
  }, [state.project.meta.title, state.dirty, t]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const inField = Boolean(target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

      if (event.ctrlKey || event.metaKey) {
        const key = event.key.toLowerCase();
        if (key === 's') {
          event.preventDefault();
          void save(event.shiftKey);
        } else if (key === 'o') {
          event.preventDefault();
          void open();
        } else if (key === 'n') {
          event.preventDefault();
          setNewOpen(true);
        } else if (key === 'f') {
          event.preventDefault();
          setSearchOpen(true);
        } else if (key === 'z') {
          event.preventDefault();
          dispatch({ type: event.shiftKey ? 'redo' : 'undo' });
        } else if (key === 'y') {
          event.preventDefault();
          dispatch({ type: 'redo' });
        }
        return;
      }

      if (event.altKey || inField) return;

      if (event.key === 'Escape') {
        setActiveTool('cursor');
        return;
      }

      if (event.key === 'F5' && hasStory) {
        event.preventDefault();
        setPreviewOpen(true);
        return;
      }

      const tool = TOOLS.find((item) => item.hotkey.toLowerCase() === event.key.toLowerCase());
      if (tool) {
        event.preventDefault();
        setActiveTool(tool.id);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, hasStory, open, save]);

  // Автосохранение: только для проекта, у которого уже есть файл —
  // спрашивать «куда сохранить» посреди работы было бы издевательством.
  useEffect(() => {
    if (!state.dirty || !state.filePath) return;
    const timer = setTimeout(() => void save(), AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [state.dirty, state.filePath, state.project, save]);

  const activeToolLabel = useMemo(() => {
    const tool = TOOLS.find((item) => item.id === activeTool);
    return tool ? t(`tools.${tool.labelKey}`) : '';
  }, [activeTool, t]);

  return (
    <div className="app">
      <TopBar
        onExport={() => void exportProject()}
        exporting={busy}
        onPreview={() => setPreviewOpen(true)}
        canPreview={hasStory}
        onNew={() => setNewOpen(true)}
        onStats={() => setStatsOpen(true)}
      />
      <Toolbar activeTool={activeTool} onSelect={setActiveTool} />
      <StoryCanvas activeTool={activeTool} onToolUsed={resetTool} />
      <InspectorPanel />
      <StatusBar
        activeToolLabel={activeToolLabel}
        issues={issues}
        onOpenProblems={() => setProblemsOpen(true)}
      />
      {newOpen && (
        <NewProjectDialog
          onClose={() => setNewOpen(false)}
          onPick={(withExample) => {
            setNewOpen(false);
            newProject(withExample);
          }}
        />
      )}
      {statsOpen && <StatsDialog onClose={() => setStatsOpen(false)} />}
      {previewOpen && <PreviewPlayer onClose={() => setPreviewOpen(false)} />}
      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}
      {problemsOpen && <ProblemsDialog issues={issues} onClose={() => setProblemsOpen(false)} />}
      {report && <ExportReportDialog report={report} onClose={closeReport} />}
    </div>
  );
}
