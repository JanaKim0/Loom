import { useI18n } from '../i18n';
import { useProject } from '../store/project';

export function StatusBar({ activeToolLabel }: { activeToolLabel: string }) {
  const { t } = useI18n();
  const { state } = useProject();

  const blocks = state.project.nodes.filter((node) => node.kind !== 'note').length;
  const links = state.project.edges.length;
  const fileName = state.filePath?.split(/[\\/]/).pop() ?? t('status.notSaved');

  return (
    <footer className="statusbar">
      <span>{t('status.blocks', { n: blocks })}</span>
      <span className="statusbar__dot" />
      <span>{t('status.links', { n: links })}</span>
      <span className="statusbar__spacer" />
      <span className="statusbar__tool">{activeToolLabel}</span>
      <span className="statusbar__dot" />
      <span title={state.filePath ?? ''}>
        {fileName}
        {state.dirty && ' •'}
      </span>
    </footer>
  );
}
