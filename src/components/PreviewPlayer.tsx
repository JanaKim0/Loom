import { useCallback, useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import { assetUrl } from '../lib/fileAccess';
import {
  advance,
  interpolate,
  startPreview,
  visibleOptions,
  type PreviewState,
} from '../lib/preview/engine';
import { useProject } from '../store/project';
import type { StagePosition } from '../types/project';

const POSITIONS: StagePosition[] = ['left', 'center', 'right'];

/** Проигрывание истории внутри редактора: те же ветки и шкалы, но без Ren'Py. */
export function PreviewPlayer({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const project = state.project;

  const ask = useCallback(
    (prompt: string) => window.prompt(prompt || t('preview.ask'), ''),
    [t],
  );

  const [history, setHistory] = useState<PreviewState[]>(() => [startPreview(project, ask)]);
  const [showStats, setShowStats] = useState(true);
  const [muted, setMuted] = useState(false);

  const current = history[history.length - 1];
  const node = project.nodes.find((item) => item.id === current.nodeId);
  const options = node ? visibleOptions(node, current.values) : [];

  const speaker =
    node?.kind === 'dialogue'
      ? project.characters.find((item) => item.id === node.data.speakerId)
      : undefined;

  const background = project.assets.find(
    (item) => item.id === (current.cgAssetId ?? current.backgroundAssetId),
  );
  const music = project.assets.find((item) => item.id === current.musicAssetId);

  const push = useCallback(
    (next: PreviewState) => setHistory((items) => [...items, next]),
    [],
  );

  const restart = useCallback(
    () => setHistory([startPreview(project, ask)]),
    [ask, project],
  );

  const text = useMemo(() => {
    if (node?.kind === 'dialogue') return interpolate(node.data.text, project, current.values);
    if (node?.kind === 'ending') return interpolate(node.data.text, project, current.values);
    if (node?.kind === 'choice') return interpolate(node.data.prompt, project, current.values);
    return '';
  }, [node, project, current.values]);

  const finished = !node;

  return (
    <div className="preview">
      <div className="preview__bar">
        <span className="preview__title">{t('preview.title')}</span>

        <button type="button" className="btn btn--icon" title={t('preview.back')} disabled={history.length < 2} onClick={() => setHistory((items) => items.slice(0, -1))}>
          ←
        </button>
        <button type="button" className="btn" onClick={restart}>
          {t('preview.restart')}
        </button>
        <button type="button" className="btn" onClick={() => setShowStats((value) => !value)}>
          {t('preview.stats')}
        </button>
        {music && (
          <button type="button" className="btn btn--icon" title={t('preview.mute')} onClick={() => setMuted((value) => !value)}>
            {muted ? '🔇' : '🔊'}
          </button>
        )}

        <span className="statusbar__spacer" />

        {node && (
          <button
            type="button"
            className="btn"
            title={t('preview.showOnMap')}
            onClick={() => {
              dispatch({ type: 'setSelection', ids: [node.id] });
              onClose();
            }}
          >
            {node.title || t(`tools.${node.kind}`)}
          </button>
        )}
        <button type="button" className="btn btn--accent" onClick={onClose}>
          {t('preview.close')}
        </button>
      </div>

      <div className="preview__stage">
        {background ? (
          <img className="preview__bg" src={assetUrl(background.path)} alt="" />
        ) : (
          <div className="preview__bg preview__bg--empty" />
        )}

        {!current.cgAssetId &&
          POSITIONS.map((position) => {
            const slot = current.stage[position];
            if (!slot) return null;
            const character = project.characters.find((item) => item.id === slot.characterId);
            const sprite = character?.sprites.find((item) => item.id === slot.spriteId);
            const asset = project.assets.find((item) => item.id === sprite?.assetId);
            if (!asset) return null;
            return (
              <img
                key={position}
                className={`preview__sprite preview__sprite--${position}`}
                src={assetUrl(asset.path)}
                alt=""
              />
            );
          })}

        {showStats && project.variables.length > 0 && (
          <div className="preview__stats">
            {project.variables.map((variable) => (
              <div className="preview__stat" key={variable.id}>
                <span>{variable.name || variable.codeName}</span>
                <b>{String(current.values[variable.id])}</b>
              </div>
            ))}
          </div>
        )}

        {finished && (
          <div className="preview__end">
            <div className="preview__end-title">{t('preview.theEnd')}</div>
            {current.endingName && <div className="preview__end-name">{current.endingName}</div>}
            <button type="button" className="btn" onClick={restart}>
              {t('preview.restart')}
            </button>
          </div>
        )}
      </div>

      {node && (
        <div
          className="preview__box"
          onClick={() => {
            if (node.kind !== 'choice') push(advance(project, current, ask));
          }}
        >
          {speaker && (
            <div className="preview__speaker" style={{ color: speaker.color }}>
              {speaker.name || speaker.codeName}
            </div>
          )}

          {node.kind === 'ending' && current.endingName && (
            <div className="preview__ending-tag">{current.endingName}</div>
          )}

          <div className={`preview__text${node.kind === 'dialogue' && node.data.isThought ? ' preview__text--thought' : ''}`}>
            {text || (node.kind === 'choice' ? '' : t('preview.noText'))}
          </div>

          {node.kind === 'choice' && (
            <div className="preview__options">
              {options.length === 0 && <div className="preview__warn">{t('preview.noOptions')}</div>}
              {options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className="preview__option"
                  onClick={(event) => {
                    event.stopPropagation();
                    push(advance(project, current, ask, option));
                  }}
                >
                  {interpolate(option.text, project, current.values)}
                </button>
              ))}
            </div>
          )}

          {node.kind !== 'choice' && <div className="preview__hint">{t('preview.clickToContinue')}</div>}
        </div>
      )}

      {music && !muted && <audio src={assetUrl(music.path)} autoPlay loop />}
    </div>
  );
}
