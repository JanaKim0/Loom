import { LANGUAGES, LANGUAGE_LABELS, useI18n, type Language } from '../i18n';

export function TopBar({ projectTitle }: { projectTitle: string }) {
  const { t, language, setLanguage } = useI18n();

  // Действия появятся на этапе 1 — пока кнопки видны, но выключены,
  // чтобы форма интерфейса была понятна с самого начала.
  const actions = [
    { key: 'topbar.new', label: t('topbar.new') },
    { key: 'topbar.open', label: t('topbar.open') },
    { key: 'topbar.save', label: t('topbar.save') },
  ];

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <span className="topbar__logo">Loom</span>
        <span className="topbar__tagline">{t('app.tagline')}</span>
      </div>

      <div className="topbar__actions">
        {actions.map((action) => (
          <button key={action.key} type="button" className="btn" disabled>
            {action.label}
          </button>
        ))}
        <button type="button" className="btn btn--accent" disabled>
          {t('topbar.export')}
        </button>
      </div>

      <div className="topbar__right">
        <span className="topbar__project" title={projectTitle}>
          {projectTitle}
        </span>
        <label className="lang" title={t('topbar.language')}>
          <select
            className="lang__select"
            value={language}
            onChange={(event) => setLanguage(event.target.value as Language)}
          >
            {LANGUAGES.map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_LABELS[code]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </header>
  );
}
