import { useI18n } from '../../i18n';
import { assetUrl } from '../../lib/fileAccess';
import { useProject } from '../../store/project';
import type { GameSettings } from '../../types/project';
import { Field } from '../ui';

/** Готовые размеры окна: почти все новеллы делают в одном из них. */
const PRESETS = [
  { width: 1920, height: 1080, label: '1920 × 1080' },
  { width: 1280, height: 720, label: '1280 × 720' },
];

/** Настройки не истории, а самой игры: заголовок окна, размер, иконка, шрифт. */
export function GamePanel() {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const { meta, assets } = state.project;
  const game = meta.game;

  const images = assets.filter((asset) => asset.kind !== 'music' && asset.kind !== 'sound' && asset.kind !== 'font');
  const fonts = assets.filter((asset) => asset.kind === 'font');
  const icon = assets.find((asset) => asset.id === game.iconAssetId);

  const update = (patch: Partial<GameSettings>) =>
    dispatch({ type: 'updateGame', game: { ...game, ...patch } });

  return (
    <div className="panel-body">
      <Field label={t('game.title')} hint={t('game.title.hint')}>
        <input
          className="input"
          value={meta.title}
          placeholder={t('app.untitled')}
          onChange={(event) => dispatch({ type: 'setTitle', title: event.target.value })}
        />
      </Field>

      <Field label={t('game.author')}>
        <input
          className="input"
          value={meta.author}
          onChange={(event) => dispatch({ type: 'setAuthor', author: event.target.value })}
        />
      </Field>

      <Field label={t('game.version')}>
        <input
          className="input"
          value={game.version}
          onChange={(event) => update({ version: event.target.value })}
        />
      </Field>

      <div className="section__title">{t('game.size')}</div>
      <div className="mode-switch">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className={`mode-switch__btn${
              game.width === preset.width && game.height === preset.height
                ? ' mode-switch__btn--active'
                : ''
            }`}
            onClick={() => update({ width: preset.width, height: preset.height })}
          >
            {preset.label}
          </button>
        ))}
      </div>
      <div className="row">
        <Field label={t('game.width')}>
          <input
            className="input"
            type="number"
            value={game.width}
            onChange={(event) => update({ width: Math.max(320, Number(event.target.value) || 0) })}
          />
        </Field>
        <Field label={t('game.height')}>
          <input
            className="input"
            type="number"
            value={game.height}
            onChange={(event) => update({ height: Math.max(240, Number(event.target.value) || 0) })}
          />
        </Field>
      </div>

      <Field label={t('game.icon')} hint={t('game.icon.hint')}>
        <select
          className="input"
          value={game.iconAssetId ?? ''}
          disabled={images.length === 0}
          onChange={(event) => update({ iconAssetId: event.target.value || null })}
        >
          <option value="">{images.length ? t('game.noIcon') : t('game.needImage')}</option>
          {images.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.name}
            </option>
          ))}
        </select>
      </Field>
      {icon && <img className="thumb thumb--large" src={assetUrl(icon.path)} alt="" />}

      <Field label={t('game.font')} hint={t('game.font.hint')}>
        <select
          className="input"
          value={game.fontAssetId ?? ''}
          disabled={fonts.length === 0}
          onChange={(event) => update({ fontAssetId: event.target.value || null })}
        >
          <option value="">{fonts.length ? t('game.defaultFont') : t('game.needFont')}</option>
          {fonts.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="notice">{t('game.note')}</div>
    </div>
  );
}
