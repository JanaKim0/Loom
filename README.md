


![The story map in Loom](docs/screenshots/en/story-map.png)

# Loom

A visual editor for making visual novels in Ren'Py without writing code. You build the story as a map of blocks (scenes, dialogue, choices, conditions, endings) and Loom turns it into working Ren'Py code. Ren'Py still handles menus, saves and settings.

I made it because I wanted a way for people who can't code to make their own visual novels.

## How to run

You need Node.js 20+.

```bash
npm install
npm run dev
```

This opens the editor window. To build a Windows installer, run `npm run dist`. The installer will be in the release folder.

## Architecture

The app is built with Electron, React and TypeScript.

A project is saved as one JSON file with the .loom extension. It stores the scenes, texts, connections between blocks, choices, characters and stats. Images and sounds are kept next to the file, not inside it. The file format is described in docs/schema.md.

On export, Loom writes all generated files into a loom folder inside the Ren'Py project's game folder: characters, variables, images, options, effects and the story itself. It does not touch other files. If the project has no script.rpy yet, Loom creates one. If it already has one, Loom tells you which line to add. Everything in the loom folder is generated again on every export, so changes made there by hand will be lost.

This was a self-study project. I used Claude (AI) as a helper for learning and debugging.
