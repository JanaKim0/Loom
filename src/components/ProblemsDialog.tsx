import { useI18n } from '../i18n';
import { countIssues, type Issue } from '../lib/validate';
import { useProject } from '../store/project';

export function ProblemsDialog({ issues, onClose }: { issues: Issue[]; onClose: () => void }) {
  const { t } = useI18n();
  const { dispatch } = useProject();
  const { errors, warnings } = countIssues(issues);

  // Ошибки вперёд: их чинить обязательно.
  const sorted = [...issues].sort((a, b) => (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal__title">{t('problems.title')}</div>

        {issues.length === 0 ? (
          <div className="modal__row">{t('problems.none')}</div>
        ) : (
          <div className="modal__row">
            {t('problems.summary', { errors, warnings })}
          </div>
        )}

        <ul className="problem-list">
          {sorted.map((issue, index) => (
            <li key={index} className={`problem problem--${issue.level}`}>
              <button
                type="button"
                className="problem__button"
                disabled={!issue.nodeId}
                onClick={() => {
                  if (!issue.nodeId) return;
                  dispatch({ type: 'setSelection', ids: [issue.nodeId] });
                  onClose();
                }}
              >
                <span className="problem__text">{t(`problems.${issue.key}`)}</span>
                {issue.subject && <span className="problem__subject">{issue.subject}</span>}
              </button>
            </li>
          ))}
        </ul>

        <div className="modal__actions">
          <button type="button" className="btn btn--accent" onClick={onClose}>
            {t('export.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
