import { useEffect, useState } from 'react';
import logo from '../assets/loom-icon.png';
import { LANGUAGES, LANGUAGE_LABELS, useI18n, type Language } from '../i18n';
import { useProjectCommands } from '../lib/useProjectCommands';
import { useProject } from '../store/project';
import { useTheme } from '../theme';

export function TopBar({
  onExport,
  exporting,
  onPreview,
  canPreview,
  onNew,
  onStats,
}: {
  onExport: () => void;
  exporting: boolean;
  onPreview: () => void;
  canPreview: boolean;
  onNew: () => void;
  onStats: () => void;
}) {
  const { t, language, setLanguage } = useI18n();
  const { state, dispatch } = useProject();
  const { open, save } = useProjectCommands();
  const { theme, toggleTheme } = useTheme();
  const [draftTitle, setDraftTitle] = useState(state.project.meta.title);

  // Название могло смениться извне — например, когда открыли другой файл.
  useEffect(() => setDraftTitle(state.project.meta.title), [state.project.meta.title]);

  function commitTitle() {
    const next = draftTitle.trim();
    if (next !== state.project.meta.title) dispatch({ type: 'setTitle', title: next });
  }

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <img className="topbar__mark" src={logo} alt="" />
        <span className="topbar__logo">Loom</span>
      </div>

      <div className="topbar__actions">
        <button
          type="button"
          className="btn btn--icon"
          title={`${t('topbar.undo')} (Ctrl+Z)`}
          disabled={state.past.length === 0}
          onClick={() => dispatch({ type: 'undo' })}
        >
          ↶
        </button>
        <button
          type="button"
          className="btn btn--icon"
          title={`${t('topbar.redo')} (Ctrl+Y)`}
          disabled={state.future.length === 0}
          onClick={() => dispatch({ type: 'redo' })}
        >
          ↷
        </button>

        <button type="button" className="btn" onClick={onNew}>
          {t('topbar.new')}
        </button>
        <button type="button" className="btn" onClick={open}>
          {t('topbar.open')}
        </button>
        <button type="button" className="btn" onClick={() => save()}>
          {t('topbar.save')}
          {state.dirty && <span className="btn__dot" />}
        </button>
        <button type="button" className="btn" onClick={() => save(true)}>
          {t('topbar.saveAs')}
        </button>
        <button
          type="button"
          className="btn"
          onClick={onPreview}
          disabled={!canPreview}
          title={`${t('topbar.preview')} (F5)`}
        >
          ▶ {t('topbar.preview')}
        </button>
        <button
          type="button"
          className="btn btn--accent"
          onClick={onExport}
          disabled={exporting}
        >
          {exporting ? t('topbar.exporting') : t('topbar.export')}
        </button>
      </div>

      <div className="topbar__right">
        <input
          className="topbar__title"
          value={draftTitle}
          placeholder={t('app.untitled')}
          title={t('topbar.title.hint')}
          onChange={(event) => setDraftTitle(event.target.value)}
          onBlur={commitTitle}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        <button
          type="button"
          className="btn btn--icon"
          title={t('topbar.stats')}
          onClick={onStats}
        >
          ∑
        </button>

        <button
          type="button"
          className="btn btn--icon"
          title={t(theme === 'dark' ? 'topbar.lightTheme' : 'topbar.darkTheme')}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? '☀' : '☾'}
        </button>

        <select
          className="lang__select"
          value={language}
          title={t('topbar.language')}
          onChange={(event) => setLanguage(event.target.value as Language)}
        >
          {LANGUAGES.map((code) => (
            <option key={code} value={code}>
              {LANGUAGE_LABELS[code]}
            </option>
          ))}
        </select>
      </div>
    </header>
  );
}
