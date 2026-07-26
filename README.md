# Loom

**A visual editor for Ren'Py visual novels.**
Draw your story as a map of blocks — dialogue, choices, conditions, endings — then export it as working Ren'Py code.

🇷🇺 [Читать по-русски](README.ru.md)

---

## Why

Writing a branching visual novel in raw Ren'Py means holding the whole structure in your head: labels, jumps, variables, which branch is reachable when. Loom moves that structure onto a canvas you can see, and generates the script for you.

Loom is **not** a replacement for Ren'Py. Ren'Py already gives you the main menu, saves, settings, rollback and skip for free. Loom handles the part Ren'Py makes painful: **the story and its logic.**

## Blocks

| Block | What it is | Becomes |
|---|---|---|
| **Scene** | Background + music. A frame that holds blocks inside | `scene bg_x` / `play music` |
| **Dialogue** | One line: speaker, text, sprites on screen | `nora "Hi"` |
| **Choice** | The player picks. Each option affects stats | `menu:` |
| **Condition** | The game checks a stat and picks the branch | `if stat >= 3:` |
| **Action** | No text: change a stat, sound, effect, ask for a name | `$ stat += 1` |
| **Ending** | An ending of the story | `return` |
| **Note** | A note to yourself — never exported | — |

Stats ("sympathy toward K", "friendship", any scale you invent) become Ren'Py variables. A choice can raise or lower them; a condition, a dialogue block, or even a single choice option can be hidden until a stat is high enough.

## Roadmap

| Stage | | Status |
|---|---|---|
| 0 | Foundation — app shell, project format, bilingual UI | ✅ done |
| 1 | Story map — nodes, dragging, connections, save/load | ✅ done |
| 2 | Content — characters, stats, assets, block editor | ✅ done |
| 3 | Thin export — a linear story runs in Ren'Py; first `.exe` build | ⬜ |
| 4 | Logic — choices with effects, conditions, validation | ⬜ |
| 5 | Comfort — themes, zoom, undo, autosave, search, minimap | ⬜ |
| 6 | Preview — play your story inside Loom | ⬜ |
| 7 | Full export — branching, stats, assets, problem report | ⬜ |
| 8 | Polish — templates, statistics, installer | ⬜ |

## Development

Requires [Node.js](https://nodejs.org/) 20+.

```bash
npm install
npm run dev
```

`npm run dev` starts Vite and opens the Electron window against it. Other scripts:

- `npm run build` — build the renderer
- `npm run typecheck` — TypeScript check

## Project file

A project is a single JSON file (`.loom`) holding scenes, texts, connections, choices, characters, stats and asset paths. Assets themselves live next to it, not inside. See [docs/schema.md](docs/schema.md).

## Stack

Electron · React · TypeScript · Vite

## License

MIT
