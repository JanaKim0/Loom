import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { useProject } from '../store/project';
import type { StoryNode } from '../types/project';
import { ToolIcon } from './ToolIcon';

interface Match {
  nodeId: string;
  kind: StoryNode['kind'];
  title: string;
  snippet: string;
}

/** Всё, что в блоке можно прочитать глазами — по этому и ищем. */
function searchableText(node: StoryNode): string[] {
  switch (node.kind) {
    case 'dialogue':
      return [node.data.text];
    case 'choice':
      return [node.data.prompt, ...node.data.options.map((option) => option.text)];
    case 'ending':
      return [node.data.endingName, node.data.text];
    case 'note':
      return [node.data.text];
    default:
      return [];
  }
}

export function SearchDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  const matches = useMemo<Match[]>(() => {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return [];

    const found: Match[] = [];
    for (const node of state.project.nodes) {
      const haystack = [node.title, ...searchableText(node)];
      const hit = haystack.find((text) => text?.toLowerCase().includes(needle));
      if (!hit) continue;

      found.push({
        nodeId: node.id,
        kind: node.kind,
        title: node.title.trim() || t(`tools.${node.kind}`),
        snippet: hit.length > 90 ? `${hit.slice(0, 90)}…` : hit,
      });
    }
    return found;
  }, [query, state.project.nodes, t]);

  function pick(nodeId: string) {
    dispatch({ type: 'setSelection', ids: [nodeId] });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal--search" onClick={(event) => event.stopPropagation()}>
        <input
          ref={inputRef}
          className="input"
          value={query}
          placeholder={t('search.placeholder')}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onClose();
            if (event.key === 'Enter' && matches[0]) pick(matches[0].nodeId);
          }}
        />

        <div className="modal__row">
          {query.trim().length < 2
            ? t('search.hint')
            : t('search.found', { n: matches.length })}
        </div>

        <ul className="problem-list">
          {matches.map((match) => (
            <li key={match.nodeId}>
              <button type="button" className="search-hit" onClick={() => pick(match.nodeId)}>
                <span className={`node__icon node--${match.kind}`}>
                  <ToolIcon id={match.kind} />
                </span>
                <span className="search-hit__text">
                  <span className="search-hit__title">{match.title}</span>
                  <span className="search-hit__snippet">{match.snippet}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
