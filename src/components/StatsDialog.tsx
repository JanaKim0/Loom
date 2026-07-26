import { useMemo } from 'react';
import { useI18n } from '../i18n';
import { computeStats } from '../lib/stats';
import { useProject } from '../store/project';
import type { NodeKind } from '../types/project';

const BLOCK_ORDER: NodeKind[] = [
  'scene',
  'dialogue',
  'choice',
  'condition',
  'action',
  'ending',
  'note',
];

/** Сводка по истории: объём текста, из чего она собрана и куда ведёт. */
export function StatsDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const stats = useMemo(() => computeStats(state.project), [state.project]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal__title">{t('stats.title')}</div>

        <div className="stat-grid">
          <StatCell label={t('stats.words')} value={stats.words} />
          <StatCell label={t('stats.lines')} value={stats.lines} />
          <StatCell label={t('stats.wordsPerLine')} value={stats.wordsPerLine} />
          <StatCell label={t('stats.reading')} value={t('stats.minutes', { n: stats.readingMinutes })} />
        </div>

        <div className="section__title">{t('stats.blocks')}</div>
        <div className="stat-rows">
          {BLOCK_ORDER.filter((kind) => stats.byKind[kind] > 0).map((kind) => (
            <div className="stat-row" key={kind}>
              <span>{t(`tools.${kind}`)}</span>
              <b>{stats.byKind[kind]}</b>
            </div>
          ))}
          <div className="stat-row">
            <span>{t('stats.options')}</span>
            <b>{stats.options}</b>
          </div>
          <div className="stat-row">
            <span>{t('panel.characters')}</span>
            <b>{stats.characters}</b>
          </div>
          <div className="stat-row">
            <span>{t('panel.variables')}</span>
            <b>{stats.variables}</b>
          </div>
          <div className="stat-row">
            <span>{t('panel.assets')}</span>
            <b>{stats.assets}</b>
          </div>
        </div>

        <div className="section__title">{t('stats.endings')}</div>
        {stats.endings.length === 0 ? (
          <div className="muted-small">{t('stats.noEndings')}</div>
        ) : (
          <div className="stat-rows">
            {stats.endings.map((ending) => (
              <button
                type="button"
                className="stat-row stat-row--button"
                key={ending.id}
                onClick={() => {
                  dispatch({ type: 'setSelection', ids: [ending.id] });
                  onClose();
                }}
              >
                <span>{ending.name || t('tools.ending')}</span>
                <span className="stat-row__note">
                  {ending.reachable
                    ? t('stats.shortestLines', { n: ending.shortestLines ?? 0 })
                    : t('stats.unreachableEnding')}
                </span>
              </button>
            ))}
          </div>
        )}

        {stats.unreachable > 0 && (
          <div className="notice">{t('stats.unreachable', { n: stats.unreachable })}</div>
        )}

        <div className="modal__actions">
          <button type="button" className="btn btn--accent" onClick={onClose}>
            {t('export.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="stat-cell">
      <div className="stat-cell__value">{value}</div>
      <div className="stat-cell__label">{label}</div>
    </div>
  );
}
