import { useState } from 'react';
import { useI18n } from '../i18n';
import { useProject } from '../store/project';
import { NodeInspector } from './inspector/NodeInspector';
import { AssetsPanel } from './panels/AssetsPanel';
import { CharactersPanel } from './panels/CharactersPanel';
import { GamePanel } from './panels/GamePanel';
import { VariablesPanel } from './panels/VariablesPanel';

const TABS = [
  { id: 'characters', labelKey: 'panel.characters' },
  { id: 'variables', labelKey: 'panel.variables' },
  { id: 'assets', labelKey: 'panel.assets' },
  { id: 'game', labelKey: 'panel.game' },
] as const;

export function InspectorPanel() {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('characters');

  // Выделен ровно один блок — панель показывает его свойства,
  // иначе это библиотека проекта.
  const selectedNode =
    state.selection.length === 1
      ? state.project.nodes.find((node) => node.id === state.selection[0])
      : undefined;

  if (selectedNode) {
    return (
      <aside className="inspector">
        <div className="inspector__tabs">
          <button
            type="button"
            className="inspector__back"
            onClick={() => dispatch({ type: 'setSelection', ids: [] })}
          >
            ← {t('inspector.back')}
          </button>
        </div>
        <div className="inspector__body">
          <NodeInspector node={selectedNode} />
        </div>
      </aside>
    );
  }

  return (
    <aside className="inspector">
      <div className="inspector__tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`inspector__tab${tab.id === activeTab ? ' inspector__tab--active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      <div className="inspector__body">
        {activeTab === 'characters' && <CharactersPanel />}
        {activeTab === 'variables' && <VariablesPanel />}
        {activeTab === 'assets' && <AssetsPanel />}
        {activeTab === 'game' && <GamePanel />}
      </div>
    </aside>
  );
}
