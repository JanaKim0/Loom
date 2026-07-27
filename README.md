# Loom

**A visual editor for Ren'Py visual novels.**
Draw your story as a map of blocks — dialogue, choices, conditions, endings — then export it as working Ren'Py code.

🇷🇺 [Читать по-русски](README.ru.md)

![The story map in Loom](docs/screenshots/en/story-map.png)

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

## What it looks like

**Block properties.** Select a line and everything in it opens on the right: who
speaks, the text, whether it is speech or a thought, and who stands left, centre and right.

![The block editor](docs/screenshots/en/block-editor.png)

**Preview.** Press `F5` and play your own story without leaving the editor. The
live stat readout in the corner shows exactly which branch a given value reaches.

![Playing the story inside the editor](docs/screenshots/en/preview.png)

**Statistics.** Word and line counts, reading time, what the story is made of, and
the shortest number of lines to each ending.

![Story statistics](docs/screenshots/en/statistics.png)

## Roadmap

| Stage | | Status |
|---|---|---|
| 0 | Foundation — app shell, project format, bilingual UI | ✅ done |
| 1 | Story map — nodes, dragging, connections, save/load | ✅ done |
| 2 | Content — characters, stats, assets, block editor | ✅ done |
| 3 | Thin export — a linear story runs in Ren'Py; first `.exe` build | ✅ done |
| 4 | Logic — choices with effects, conditions, validation | ✅ done |
| 5 | Comfort — themes, zoom, undo, autosave, search, minimap | ✅ done |
| 6 | Preview — play your story inside Loom | ✅ done |
| 7 | Game settings — title, window size, icon, font | ✅ done |
| 8 | Polish — project template, statistics, installer | ✅ done |

## What export produces

Loom writes into its own folder inside the Ren'Py project and never touches anything else:

```
game/
├ script.rpy          ← only if it does not exist yet
└ loom/
  ├ characters.rpy    define nora = Character("Nora", color="#f2a5c4")
  ├ variables.rpy     default sympathy_k = 0
  ├ images.rpy        image bg_park = "loom/backgrounds/park.png"
  ├ options.rpy       game title, window size, icon, font
  ├ effects.rpy       flash and blackout for Action blocks
  ├ story.rpy         the story itself: label, scene, show, menu, jump
  ├ backgrounds/ sprites/ cg/ music/ sounds/ fonts/
```

Everything under `loom/` is rewritten on every export, so editing it by hand is pointless.
`script.rpy` is only created in an empty folder; if one already exists, Loom leaves it alone
and tells you which single line to add.

Sprites stay on screen until you change them: a block with nobody selected repeats
whatever the previous block showed.

To drop a stat straight into a line, write its code name in square brackets:
`Hi, [player_name]!`. Any other brackets in the text stay as plain characters.

## Development

Requires [Node.js](https://nodejs.org/) 20+.

```bash
npm install
npm run dev
```

`npm run dev` starts Vite and opens the Electron window against it. Other scripts:

- `npm run build` — build the renderer
- `npm run typecheck` — TypeScript check
- `npm run pack` — build the app without an installer
- `npm run dist` — build the installer, it lands in `release/`

The build runs in a temp folder and only the finished installer is copied into
`release/`. That is not arbitrary: electron-builder unpacks ~300 MB and then renames
the folder, while antivirus still holds the fresh files — inside the project folder
that rename fails with `EPERM`.

## Project file

A project is a single JSON file (`.loom`) holding scenes, texts, connections, choices, characters, stats and asset paths. Assets themselves live next to it, not inside. See [docs/schema.md](docs/schema.md).

## Stack

Electron · React · TypeScript · Vite

## How this was built

The project is by Jana Kim. The idea, the set of tools, the staging and every
decision about how the mechanics work are hers; she tested each stage on real use
and found what did not work (such as connection dots being impossible to hit).

The code was written by **Claude Opus 5** through
[Claude Code](https://claude.com/claude-code), following her briefs and corrections.

## License

MIT
