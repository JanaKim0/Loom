import { useI18n } from '../i18n';

/** Спрашивает, начать с пустого холста или с готового примера. */
export function NewProjectDialog({
  onPick,
  onClose,
}: {
  onPick: (withExample: boolean) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal__title">{t('newProject.title')}</div>

        <div className="choice-cards">
          <button type="button" className="choice-card" onClick={() => onPick(false)}>
            <span className="choice-card__title">{t('newProject.empty')}</span>
            <span className="choice-card__text">{t('newProject.empty.hint')}</span>
          </button>

          <button type="button" className="choice-card" onClick={() => onPick(true)}>
            <span className="choice-card__title">{t('newProject.example')}</span>
            <span className="choice-card__text">{t('newProject.example.hint')}</span>
          </button>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn" onClick={onClose}>
            {t('newProject.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
