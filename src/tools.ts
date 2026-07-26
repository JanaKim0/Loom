import type { NodeKind } from './types/project';

/** Инструменты левой панели. `kind` — какой узел создаёт, null у служебных. */
export interface Tool {
  id: string;
  kind: NodeKind | null;
  /** Ключ перевода: tools.<id> и tools.<id>.hint */
  labelKey: string;
  hotkey: string;
  color: string;
}

export const TOOLS: Tool[] = [
  { id: 'cursor', kind: null, labelKey: 'cursor', hotkey: 'V', color: 'var(--fg-muted)' },
  { id: 'scene', kind: 'scene', labelKey: 'scene', hotkey: '1', color: 'var(--node-scene)' },
  { id: 'dialogue', kind: 'dialogue', labelKey: 'dialogue', hotkey: '2', color: 'var(--node-dialogue)' },
  { id: 'choice', kind: 'choice', labelKey: 'choice', hotkey: '3', color: 'var(--node-choice)' },
  { id: 'condition', kind: 'condition', labelKey: 'condition', hotkey: '4', color: 'var(--node-condition)' },
  { id: 'action', kind: 'action', labelKey: 'action', hotkey: '5', color: 'var(--node-action)' },
  { id: 'ending', kind: 'ending', labelKey: 'ending', hotkey: '6', color: 'var(--node-ending)' },
  { id: 'note', kind: 'note', labelKey: 'note', hotkey: '7', color: 'var(--node-note)' },
  { id: 'connect', kind: null, labelKey: 'connect', hotkey: 'C', color: 'var(--fg-muted)' },
];
