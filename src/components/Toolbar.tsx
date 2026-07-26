import type { CSSProperties } from 'react';
import { useI18n } from '../i18n';
import { TOOLS } from '../tools';
import { ToolIcon } from './ToolIcon';

interface ToolbarProps {
  activeTool: string;
  onSelect: (toolId: string) => void;
}

export function Toolbar({ activeTool, onSelect }: ToolbarProps) {
  const { t } = useI18n();

  return (
    <aside className="toolbar">
      <div className="panel-title">{t('tools.title')}</div>

      <div className="tool-list">
        {TOOLS.map((tool) => {
          const isActive = tool.id === activeTool;
          return (
            <button
              key={tool.id}
              type="button"
              className={`tool${isActive ? ' tool--active' : ''}`}
              style={{ '--tool-color': tool.color } as CSSProperties}
              onClick={() => onSelect(tool.id)}
              aria-pressed={isActive}
            >
              <span className="tool__icon">
                <ToolIcon id={tool.id} />
              </span>
              <span className="tool__text">
                <span className="tool__name">{t(`tools.${tool.labelKey}`)}</span>
                <span className="tool__hint">{t(`tools.${tool.labelKey}.hint`)}</span>
              </span>
              <kbd className="tool__hotkey">{tool.hotkey}</kbd>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
