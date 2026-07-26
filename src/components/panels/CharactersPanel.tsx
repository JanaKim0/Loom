import { useState } from 'react';
import { useI18n } from '../../i18n';
import { toCodeName, uniqueCodeName } from '../../lib/translit';
import { useProject } from '../../store/project';
import type { Character } from '../../types/project';
import { assetUrl } from '../../lib/fileAccess';
import { EmptyHint, Field, RemoveButton } from '../ui';

const PALETTE = ['#f2a5c4', '#7cc4f6', '#8be0a4', '#f6c97c', '#c4a5f2', '#f28b82'];

export function CharactersPanel() {
  const { t } = useI18n();
  const { state, dispatch } = useProject();
  const { characters, assets } = state.project;
  const [openId, setOpenId] = useState<string | null>(null);

  const sprites = assets.filter((asset) => asset.kind === 'sprite');

  function addCharacter() {
    const character: Character = {
      id: crypto.randomUUID(),
      name: '',
      codeName: uniqueCodeName(
        `character_${characters.length + 1}`,
        characters.map((item) => item.codeName),
      ),
      color: PALETTE[characters.length % PALETTE.length],
      isPlayer: characters.length === 0,
      sprites: [],
    };
    dispatch({ type: 'addCharacter', character });
    setOpenId(character.id);
  }

  function update(character: Character) {
    dispatch({ type: 'updateCharacter', character });
  }

  return (
    <div className="panel-body">
      {characters.length === 0 && <EmptyHint text={t('panel.empty.characters')} />}

      {characters.map((character) => {
        const isOpen = character.id === openId;
        return (
          <div className={`card${isOpen ? ' card--open' : ''}`} key={character.id}>
            <button
              type="button"
              className="card__head"
              onClick={() => setOpenId(isOpen ? null : character.id)}
            >
              <span className="swatch" style={{ background: character.color }} />
              <span className="card__name">
                {character.name || t('characters.unnamed')}
                {character.isPlayer && <span className="tag">{t('characters.player')}</span>}
              </span>
              <span className="card__code">{character.codeName}</span>
            </button>

            {isOpen && (
              <div className="card__body">
                <Field label={t('characters.name')}>
                  <input
                    className="input"
                    value={character.name}
                    onChange={(event) => {
                      const name = event.target.value;
                      update({
                        ...character,
                        name,
                        codeName: uniqueCodeName(
                          toCodeName(name, 'character'),
                          characters.filter((c) => c.id !== character.id).map((c) => c.codeName),
                        ),
                      });
                    }}
                  />
                </Field>

                <Field label={t('characters.codeName')} hint={t('characters.codeName.hint')}>
                  <input
                    className="input input--mono"
                    value={character.codeName}
                    onChange={(event) =>
                      update({ ...character, codeName: toCodeName(event.target.value, 'character') })
                    }
                  />
                </Field>

                <Field label={t('characters.color')}>
                  <div className="palette">
                    {PALETTE.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={`swatch swatch--btn${character.color === color ? ' swatch--active' : ''}`}
                        style={{ background: color }}
                        onClick={() => update({ ...character, color })}
                      />
                    ))}
                    <input
                      type="color"
                      className="color-input"
                      value={character.color}
                      onChange={(event) => update({ ...character, color: event.target.value })}
                    />
                  </div>
                </Field>

                <label className="checkbox">
                  <input
                    type="checkbox"
                    checked={character.isPlayer}
                    onChange={(event) => update({ ...character, isPlayer: event.target.checked })}
                  />
                  {t('characters.isPlayer')}
                </label>

                <div className="section__title">{t('characters.sprites')}</div>
                {character.sprites.length === 0 && (
                  <div className="muted-small">{t('characters.sprites.empty')}</div>
                )}

                {character.sprites.map((sprite) => {
                  const asset = assets.find((item) => item.id === sprite.assetId);
                  return (
                    <div className="row" key={sprite.id}>
                      {asset && <img className="thumb" src={assetUrl(asset.path)} alt="" />}
                      <input
                        className="input"
                        value={sprite.emotion}
                        placeholder={t('characters.emotion')}
                        onChange={(event) =>
                          update({
                            ...character,
                            sprites: character.sprites.map((item) =>
                              item.id === sprite.id
                                ? { ...item, emotion: event.target.value }
                                : item,
                            ),
                          })
                        }
                      />
                      <RemoveButton
                        title={t('common.remove')}
                        onClick={() =>
                          update({
                            ...character,
                            sprites: character.sprites.filter((item) => item.id !== sprite.id),
                          })
                        }
                      />
                    </div>
                  );
                })}

                <select
                  className="input"
                  value=""
                  disabled={sprites.length === 0}
                  onChange={(event) => {
                    if (!event.target.value) return;
                    update({
                      ...character,
                      sprites: [
                        ...character.sprites,
                        {
                          id: crypto.randomUUID(),
                          emotion: '',
                          assetId: event.target.value,
                        },
                      ],
                    });
                  }}
                >
                  <option value="">
                    {sprites.length ? t('characters.addSprite') : t('characters.noSprites')}
                  </option>
                  {sprites.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => {
                    if (window.confirm(t('characters.confirmRemove'))) {
                      dispatch({ type: 'removeCharacter', id: character.id });
                    }
                  }}
                >
                  {t('characters.remove')}
                </button>
              </div>
            )}
          </div>
        );
      })}

      <button type="button" className="btn btn--wide" onClick={addCharacter}>
        + {t('characters.add')}
      </button>
    </div>
  );
}
