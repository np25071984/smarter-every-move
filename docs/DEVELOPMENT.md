# Development

## Running

Node 22.12 or later.

```bash
npm install
npm run dev        # the site at http://localhost:5283
npm run check      # typecheck, lint and tests, as before a commit
npm test           # tests only
npm run build      # production build into dist/, servable from any static host and folder
```

The address picks the screen: `#/lessons`, `#/lesson/capture`, `#/play`, `#/play/owl`, `#/puzzles`, `#/puzzle/p03`. Progress is kept in `localStorage` under `beatiful-mind.progress`, and the sound switches under `beatiful-mind.settings`; delete them to start over.

## Source layout

- `src/rules/`: the board, positions and diagrams (`board.ts`), and move generation and results (`moves.ts`).
- `src/ai/`: the AI's search and move choice (`search.ts`), its levels and weights (`levels.ts`), and the seeded generator.
- `src/lessons/`: the lesson and goal types (`lessons.ts`) and the lessons (`catalog.ts`).
- `src/puzzles/`: the puzzle types and judging (`puzzles.ts`) and the puzzles (`catalog.ts`).
- `src/progress/`: what the child has done and the sound switches, as values, and reading them back from storage text.
- `src/i18n/`: every text the child sees (`en.ts`): screen labels and Pip's lines.
- `src/voice/en/`: the voice actor's recordings of Pip's lines.
- `src/ui/`: the screens, the SVG board, Pip, its voice, the board's sounds and the styles.
- `src/app/`: the router and `localStorage`.
- `scripts/`: tools run by hand: the puzzle finder and the voice script. `tsconfig.scripts.json` typechecks them with Node's types.

Tests sit next to the code they test, as `*.test.ts`.

## Core purity

Two checks keep the core (`IMPLEMENTATION.md` §1) pure:
- `tsconfig.core.json` compiles it without the DOM library, so a browser API fails the typecheck.
- `eslint.config.js` forbids imports from `src/ui/` and `src/app/`, the page, storage, clocks, timers and `Math.random` in it. Tests are exempt.

## Puzzles

```bash
npx tsx scripts/findPuzzles.ts 7 20 > candidates.txt   # seed 7, 20 candidates; takes a few minutes
```

It prints catalog entries with empty ids. Set each puzzle up on the board, keep the ones a child can read, give them the next ids and add them to `src/puzzles/catalog.ts`, easiest first; `npm test` then checks each one (`IMPLEMENTATION.md` §4).

## Pip's voice

```bash
npm run voice-script > voice-script.md   # every line, its file name, when Pip says it, and whether it is recorded
```

Give the list to the voice actor. Each line is one file named after its key, such as `lesson.capture.2.mp3`, in `src/voice/en/`: MP3, mono, 44.1 kHz, about 128 kbps, with the silence before and after trimmed and every file at the same loudness (about −16 LUFS). A line without a file is read by the device's voice (`IMPLEMENTATION.md` §7). When a line's text changes, record it again.