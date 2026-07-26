import { useI18n } from '../../i18n';
import { assetUrl } from '../../lib/fileAccess';
import { AUDIO_KINDS, useAssetCommands } from '../../lib/useAssetCommands';
import { useProject } from '../../store/project';
import type { AssetKind } from '../../types/project';
import { RemoveButton } from '../ui';

const KINDS: AssetKind[] = ['background', 'sprite', 'cg', 'music', 'sound', 'font'];

export function AssetsPanel() {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const { addAssets } = useAssetCommands();

  return (
    <div className="panel-body">
      {!state.filePath && <div className="notice">{t('assets.saveFirst')}</div>}

      {KINDS.map((kind) => {
        const items = state.project.assets.filter((asset) => asset.kind === kind);
        return (
          <div className="section" key={kind}>
            <div className="section__title">
              {t(`assets.kind.${kind}`)}
              <button
                type="button"
                className="icon-btn"
                title={t('assets.add')}
                onClick={() => void addAssets(kind)}
              >
                +
              </button>
            </div>

            {items.length === 0 && <div className="muted-small">{t('assets.none')}</div>}

            <div className={AUDIO_KINDS.includes(kind) ? 'asset-list' : 'asset-grid'}>
              {items.map((asset) => (
                <div className="asset" key={asset.id} title={asset.path}>
                  {AUDIO_KINDS.includes(kind) ? (
                    <audio className="asset__audio" controls preload="none" src={assetUrl(asset.path)} />
                  ) : (
                    <img className="asset__image" src={assetUrl(asset.path)} alt={asset.name} />
                  )}
                  <span className="asset__name">{asset.name}</span>
                  <RemoveButton
                    title={t('assets.remove')}
                    onClick={() => {
                      if (window.confirm(t('assets.confirmRemove'))) {
                        dispatch({ type: 'removeAsset', id: asset.id });
                      }
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
