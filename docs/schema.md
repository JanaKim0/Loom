# The `.loom` project file format

A Loom project is a single JSON file. You can open it in a text editor, fix it by hand, and keep it in git.
Assets (images, audio) are not embedded — the file only stores paths relative to the project folder.

Source of truth: [`src/types/project.ts`](../src/types/project.ts).

🇷🇺 [Читать по-русски](schema.ru.md)

## Top level

```json
{
  "format": "loom",
  "version": 1,
  "meta": { },
  "characters": [ ],
  "variables": [ ],
  "assets": [ ],
  "nodes": [ ],
  "edges": [ ]
}
```

`version` increases on breaking schema changes and drives migration of older projects.

## meta

| Field | Meaning |
|---|---|
| `id` | Project identifier |
| `title` | Novel title — becomes the game title on export |
| `author` | Author |
| `createdAt`, `updatedAt` | ISO dates |
| `startNodeId` | Which node the story starts from |
| `game` | Settings of the game itself (below) |

### meta.game

| Field | Meaning |
|---|---|
| `version` | Game version, becomes `config.version` |
| `width`, `height` | Game window size |
| `iconAssetId` | Window icon — any image from the assets |
| `fontAssetId` | Game font (a `font` asset). `null` means Ren'Py's default |

Older projects without this section still open: missing values fall back to the
defaults (1920 × 1080, version `1.0`, default icon and font).

## characters

| Field | Meaning |
|---|---|
| `name` | Name the player sees: "Nora" |
| `codeName` | Ren'Py identifier: `nora`. Latin letters, digits and `_` only |
| `color` | Colour of the speaker name |
| `isPlayer` | The protagonist. Only one character has this |
| `sprites` | Emotion set: `{ emotion: "happy", assetId }` |

`codeName` is transliterated from `name` but stays editable. On export:

```renpy
define nora = Character("Nora", color="#f0a0c0")
```

## variables — stats

| Field | Meaning |
|---|---|
| `name` | What the author sees: "Sympathy toward K" |
| `codeName` | What Ren'Py sees: `sympathy_k` |
| `type` | `number` \| `boolean` \| `text` |
| `initial` | Starting value |
| `min`, `max` | Clamp bounds (`number` only) |
| `description` | Author's note, never exported |

On export: `default sympathy_k = 0`

## assets

| Field | Meaning |
|---|---|
| `kind` | `background` \| `sprite` \| `cg` \| `music` \| `sound` \| `font` |
| `name` | Author-facing name: "Park, evening" |
| `path` | Path relative to the project folder |

## nodes

Every node has: `id`, `kind`, `position` (on the map), `title` (caption, and the source of the generated Ren'Py label), `sceneId` (which scene frame it sits in).

### `scene`

Background and music; drawn as a frame containing other blocks.
`backgroundAssetId`, `musicAssetId`, `transition` (`none` / `dissolve` / `fade`), `size`, `color`.

### `dialogue`

`speakerId` (`null` = narrator), `text`, `isThought` (inner thought: italic, no name), `stage` (who is on screen), `cgAssetId` (full-screen illustration), `condition` (block only shows if the condition holds).

`stage` has three slots:

```json
"stage": {
  "left":   { "characterId": "...", "spriteId": "..." },
  "center": null,
  "right":  null
}
```

### `choice`

`prompt` is the question, `options` are the answers. Each option has:

| Field | Meaning |
|---|---|
| `text` | Option text |
| `effects` | What happens to stats when picked |
| `condition` | Option is only visible if the condition holds |

### `condition`

A single `condition`. Where each branch goes is defined by edges on ports `true` and `false`.

### `action`

`effects`, `soundAssetId`, `screenEffect` (`shake` / `flash` / `blackout`), `inputVariableId` + `inputPrompt` (ask the player for text, e.g. their name).

### `ending`

`endingName` — the ending's name, `text` — a closing line.

### `note`

`text`, `color`. Ignored on export.

## Effects and conditions

An effect changes a stat:

```json
{ "variableId": "...", "op": "add", "value": 1 }
```

`op`: `add` \| `subtract` \| `set` \| `toggle`.

A condition is a group of rules:

```json
{
  "mode": "all",
  "rules": [ { "variableId": "...", "comparator": ">=", "value": 3 } ]
}
```

`mode`: `all` = AND, `any` = OR.
`comparator`: `>` `>=` `<` `<=` `==` `!=`.

## edges

```json
{
  "id": "...",
  "sourceNodeId": "...",
  "sourcePort": "out",
  "targetNodeId": "...",
  "kind": "flow"
}
```

`sourcePort`:
- `out` — the single regular exit
- `true` / `false` — branches of a condition node
- an option id — an exit of a choice node

`kind`:
- `flow` — normal story progression, solid line
- `jump` — a return to an already-drawn node, dashed line
