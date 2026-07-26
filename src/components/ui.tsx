import type { ReactNode } from 'react';

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span className="field__label">
        {label}
        {hint && <span className="field__hint">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="section">
      <div className="section__title">{title}</div>
      {children}
    </div>
  );
}

export function EmptyHint({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className="empty-hint">
      <span>{text}</span>
      {action}
    </div>
  );
}

export function RemoveButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button type="button" className="icon-btn icon-btn--danger" title={title} onClick={onClick}>
      ×
    </button>
  );
}
