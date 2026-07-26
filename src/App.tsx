import { useCallback, useEffect, useMemo, useState } from 'react';
import { StoryCanvas } from './canvas/StoryCanvas';
import { ExportReportDialog } from './components/ExportReportDialog';
import { InspectorPanel } from './components/InspectorPanel';
import { ProblemsDialog } from './components/ProblemsDialog';
import { StatusBar } from './components/StatusBar';
import { Toolbar } from './components/Toolbar';
import { TopBar } from './components/TopBar';
import { useI18n } from './i18n';
import { useExportCommands } from './lib/useExportCommands';
import { useProjectCommands } from './lib/useProjectCommands';
import { validateProject } from './lib/validate';
import { useProject } from './store/project';
import { TOOLS } from './tools';

export function App() {
  const { t } = useI18n();
  const { state } = useProject();
  const { newProject, open, save } = useProjectCommands();
  const { exportProject, report, closeReport, busy } = useExportCommands();
  const [activeTool, setActiveTool] = useState('cursor');
  const [problemsOpen, setProblemsOpen] = useState(false);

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
          newProject();
        }
        return;
      }

      if (event.altKey || inField) return;

      if (event.key === 'Escape') {
        setActiveTool('cursor');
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
  }, [newProject, open, save]);

  const activeToolLabel = useMemo(() => {
    const tool = TOOLS.find((item) => item.id === activeTool);
    return tool ? t(`tools.${tool.labelKey}`) : '';
  }, [activeTool, t]);

  return (
    <div className="app">
      <TopBar onExport={() => void exportProject()} exporting={busy} />
      <Toolbar activeTool={activeTool} onSelect={setActiveTool} />
      <StoryCanvas activeTool={activeTool} onToolUsed={resetTool} />
      <InspectorPanel />
      <StatusBar
        activeToolLabel={activeToolLabel}
        issues={issues}
        onOpenProblems={() => setProblemsOpen(true)}
      />
      {problemsOpen && <ProblemsDialog issues={issues} onClose={() => setProblemsOpen(false)} />}
      {report && <ExportReportDialog report={report} onClose={closeReport} />}
    </div>
  );
}
