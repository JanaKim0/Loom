import { useEffect, useMemo, useState } from 'react';
import { Canvas } from './components/Canvas';
import { InspectorPanel } from './components/InspectorPanel';
import { StatusBar } from './components/StatusBar';
import { Toolbar } from './components/Toolbar';
import { TopBar } from './components/TopBar';
import { useI18n } from './i18n';
import { TOOLS } from './tools';
import { createEmptyProject } from './types/project';

export function App() {
  const { t } = useI18n();
  const [activeTool, setActiveTool] = useState('cursor');
  const [project] = useState(() => createEmptyProject(''));

  // Горячие клавиши инструментов: V, 1–7, C
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;

      const tool = TOOLS.find((item) => item.hotkey.toLowerCase() === event.key.toLowerCase());
      if (tool) {
        event.preventDefault();
        setActiveTool(tool.id);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeToolLabel = useMemo(() => {
    const tool = TOOLS.find((item) => item.id === activeTool);
    return tool ? t(`tools.${tool.labelKey}`) : '';
  }, [activeTool, t]);

  return (
    <div className="app">
      <TopBar projectTitle={project.meta.title || t('app.untitled')} />
      <Toolbar activeTool={activeTool} onSelect={setActiveTool} />
      <Canvas />
      <InspectorPanel />
      <StatusBar activeToolLabel={activeToolLabel} />
    </div>
  );
}
