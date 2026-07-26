# Формат файла проекта `.loom`

Проект Loom — это один JSON-файл. Его можно открыть блокнотом, починить руками и положить в git.
Ассеты (картинки, музыка) внутрь не кладутся — только пути к ним относительно папки проекта.

Исходные типы: [`src/types/project.ts`](../src/types/project.ts).

## Верхний уровень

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

`version` растёт при несовместимых изменениях схемы — по нему работает миграция старых проектов.

## meta

| Поле | Что это |
|---|---|
| `id` | Идентификатор проекта |
| `title` | Название новеллы — попадёт в заголовок игры |
| `author` | Автор |
| `createdAt`, `updatedAt` | Даты в формате ISO |
| `startNodeId` | С какого узла начинается история |

## characters

| Поле | Что это |
|---|---|
| `name` | Имя, которое видит игрок: «Нора» |
| `codeName` | Идентификатор для Ren'Py: `nora`. Только латиница, цифры и `_` |
| `color` | Цвет имени в реплике |
| `isPlayer` | Главный герой. Такой персонаж один |
| `sprites` | Набор эмоций: `{ emotion: "весёлая", assetId }` |

`codeName` генерируется транслитом из `name`, но правится вручную. При экспорте:

```renpy
define nora = Character("Нора", color="#f0a0c0")
```

## variables — шкалы

| Поле | Что это |
|---|---|
| `name` | Как видит автор: «Симпатия к К» |
| `codeName` | Как попадёт в Ren'Py: `sympathy_k` |
| `type` | `number` \| `boolean` \| `text` |
| `initial` | Стартовое значение |
| `min`, `max` | Границы, за которые шкала не выходит (только для `number`) |
| `description` | Заметка автора, в игру не попадает |

При экспорте: `default sympathy_k = 0`

## assets

| Поле | Что это |
|---|---|
| `kind` | `background` \| `sprite` \| `cg` \| `music` \| `sound` |
| `name` | Имя для автора: «Парк, вечер» |
| `path` | Путь относительно папки проекта |

## nodes — узлы истории

Общие поля у всех узлов: `id`, `kind`, `position` (координаты на карте), `title` (подпись, из неё же генерируется имя метки в Ren'Py), `sceneId` (внутри какой сцены лежит узел).

### `scene`

Фон и музыка. На карте — рамка, внутри которой лежат блоки.
`backgroundAssetId`, `musicAssetId`, `transition` (`none` / `dissolve` / `fade`), `size`, `color`.

### `dialogue`

`speakerId` (`null` — говорит рассказчик), `text`, `isThought` (мысль: курсивом и без имени), `stage` (кто на экране), `cgAssetId` (полноэкранная иллюстрация), `condition` (блок показывается, только если условие выполнено).

`stage` — три слота:

```json
"stage": {
  "left":   { "characterId": "...", "spriteId": "..." },
  "center": null,
  "right":  null
}
```

### `choice`

`prompt` — вопрос, `options` — варианты. У каждого варианта:

| Поле | Что это |
|---|---|
| `text` | Текст варианта |
| `effects` | Что происходит со шкалами при выборе |
| `condition` | Вариант виден, только если условие выполнено |

### `condition`

Один `condition`. Куда ведут ветки — задаётся связями с портами `true` и `false`.

### `action`

`effects`, `soundAssetId`, `screenEffect` (`shake` / `flash` / `blackout`), `inputVariableId` + `inputPrompt` (спросить у игрока текст, например имя).

### `ending`

`endingName` — название концовки, `text` — прощальная реплика.

### `note`

`text`, `color`. При экспорте игнорируется.

## Эффекты и условия

Эффект — изменение шкалы:

```json
{ "variableId": "...", "op": "add", "value": 1 }
```

`op`: `add` \| `subtract` \| `set` \| `toggle`.

Условие — группа правил:

```json
{
  "mode": "all",
  "rules": [ { "variableId": "...", "comparator": ">=", "value": 3 } ]
}
```

`mode`: `all` — все правила (И), `any` — хотя бы одно (ИЛИ).
`comparator`: `>` `>=` `<` `<=` `==` `!=`.

## edges — связи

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
- `out` — обычный единственный выход
- `true` / `false` — ветки узла-условия
- id варианта — выход из узла выбора

`kind`:
- `flow` — обычный ход истории, сплошная линия
- `jump` — возврат к уже нарисованному узлу, пунктир
