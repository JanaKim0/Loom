import { useI18n } from '../i18n';
import { countIssues, type Issue } from '../lib/validate';
import { useProject } from '../store/project';

export function StatusBar({
  activeToolLabel,
  issues,
  onOpenProblems,
}: {
  activeToolLabel: string;
  issues: Issue[];
  onOpenProblems: () => void;
}) {
  const { t } = useI18n();
  const { state } = useProject();

  const blocks = state.project.nodes.filter((node) => node.kind !== 'note').length;
  const links = state.project.edges.length;
  const fileName = state.filePath?.split(/[\\/]/).pop() ?? t('status.notSaved');
  const { errors, warnings } = countIssues(issues);

  return (
    <footer className="statusbar">
      <span>{t('status.blocks', { n: blocks })}</span>
      <span className="statusbar__dot" />
      <span>{t('status.links', { n: links })}</span>
      <span className="statusbar__dot" />

      <button
        type="button"
        className={`statusbar__problems${errors ? ' statusbar__problems--error' : ''}`}
        onClick={onOpenProblems}
        title={t('problems.title')}
      >
        {errors === 0 && warnings === 0
          ? t('problems.clean')
          : t('problems.short', { errors, warnings })}
      </button>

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
