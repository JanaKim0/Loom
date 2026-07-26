import { useI18n } from '../i18n';
import { LOOM_FORMAT_VERSION } from '../types/project';

export function StatusBar({ activeToolLabel }: { activeToolLabel: string }) {
  const { t } = useI18n();

  return (
    <footer className="statusbar">
      <span>{t('status.stage')}</span>
      <span className="statusbar__dot" />
      <span>{t('status.format', { version: LOOM_FORMAT_VERSION })}</span>
      <span className="statusbar__spacer" />
      <span className="statusbar__tool">{activeToolLabel}</span>
    </footer>
  );
}
