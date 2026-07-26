import { useI18n } from '../i18n';
import type { ExportReport } from '../lib/useExportCommands';

export function ExportReportDialog({
  report,
  onClose,
}: {
  report: ExportReport;
  onClose: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal__title">{t('export.done')}</div>

        <div className="modal__path" title={report.targetDir}>
          {report.targetDir}
        </div>

        <div className="modal__row">
          {t('export.files', { n: report.written.length })} ·{' '}
          {t('export.assets', { n: report.copied })}
        </div>

        {report.needsManualJump && (
          <div className="notice">
            {t('export.manualJump')}
            <code className="code-line">jump {report.startLabel}</code>
          </div>
        )}

        {report.missing.length > 0 && (
          <div className="notice">
            {t('export.missing', { n: report.missing.length })}
            <div className="muted-small">{report.missing.join(', ')}</div>
          </div>
        )}

        {report.warnings.length > 0 && (
          <div className="notice">
            <div className="section__title">{t('export.warnings')}</div>
            <ul className="warn-list">
              {report.warnings.map((warning) => (
                <li key={warning}>{t(`export.${warning}`)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="modal__actions">
          <button
            type="button"
            className="btn"
            onClick={() => void window.loom?.exporter.reveal(report.targetDir)}
          >
            {t('export.openFolder')}
          </button>
          <button type="button" className="btn btn--accent" onClick={onClose}>
            {t('export.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
