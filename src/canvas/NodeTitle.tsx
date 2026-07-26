import { useEffect, useRef, useState } from 'react';
import { useProject } from '../store/project';

/** Подпись блока. Двойной щелчок — переименовать. */
export function NodeTitle({ id, title, placeholder }: { id: string; title: string; placeholder: string }) {
  const { dispatch } = useProject();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  function commit() {
    setEditing(false);
    const next = draft.trim();
    if (next !== title) dispatch({ type: 'renameNode', id, title: next });
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="node__title-input nodrag"
        value={draft}
        placeholder={placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape') {
            setDraft(title);
            setEditing(false);
          }
          event.stopPropagation();
        }}
      />
    );
  }

  return (
    <span
      className={`node__title${title ? '' : ' node__title--empty'}`}
      onDoubleClick={() => {
        setDraft(title);
        setEditing(true);
      }}
      title={title || placeholder}
    >
      {title || placeholder}
    </span>
  );
}
