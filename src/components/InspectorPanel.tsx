import { useState } from 'react';
import { useI18n } from '../i18n';

const TABS = [
  { id: 'characters', labelKey: 'panel.characters', emptyKey: 'panel.empty.characters' },
  { id: 'variables', labelKey: 'panel.variables', emptyKey: 'panel.empty.variables' },
  { id: 'assets', labelKey: 'panel.assets', emptyKey: 'panel.empty.assets' },
] as const;

export function InspectorPanel() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]['id']>('characters');

  const current = TABS.find((tab) => tab.id === activeTab)!;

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
        <div className="inspector__empty">
          <div>{t(current.emptyKey)}</div>
          <div className="inspector__soon">{t('panel.comingSoon')}</div>
        </div>
      </div>
    </aside>
  );
}
