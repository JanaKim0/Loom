import { useI18n } from '../i18n';

/**
 * Холст карты истории. На этапе 0 — только сетка и подсказка;
 * на этапе 1 сюда встанет полноценный редактор узлов.
 */
export function Canvas() {
  const { t } = useI18n();

  return (
    <main className="canvas">
      <div className="canvas__grid" />
      <div className="canvas__empty">
        <div className="canvas__empty-title">{t('canvas.empty.title')}</div>
        <div className="canvas__empty-hint">{t('canvas.empty.hint')}</div>
      </div>
    </main>
  );
}
