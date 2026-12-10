# Development

## Running

Node 22.12 or later.

```bash
npm install
npm run dev        # the site at http://localhost:5283
                   # and every sound, to listen to while tuning, at http://localhost:5283/sounds.html
npm run check      # typecheck, lint and tests, as before a commit
npm test           # tests only
npm run build      # production build into dist/, servable from any static host and folder
```

Changes reach `main` through a pull request, merged once CI (`.github/workflows/ci.yml`) has run `npm run check` and the build on it. Each merge to `main` publishes the build to GitHub Pages (`.github/workflows/pages.yml`), at https://smartereverymove.com/. The domain is set in the repository's Settings → Pages, not by a `CNAME` file, which a workflow deployment ignores. Its DNS is at Cloudflare, where every record stays DNS only: a proxied record stops GitHub from issuing the HTTPS certificate.

The address picks the screen: `#/` picks the game; `#/checkers`, `#/checkers/lessons`, `#/checkers/lesson/capture`, `#/checkers/play/owl`, `#/checkers/puzzle/p03`; `#/chess`, `#/chess/lessons`, `#/chess/lesson/rook`, `#/chess/play/sloth`, `#/chess/puzzle/c03`; `#/who` asks who is playing and `#/who/new` adds a player. `localStorage` keeps the profiles under `smarter-every-move.profiles`, the progress kept without profiles under `smarter-every-move.progress`, and the sound switches under `smarter-every-move.settings`; delete them to start over. Who is playing this visit is in `sessionStorage` under `smarter-every-move.playing`.

## Source layout

- `src/rules/`: the board, positions and diagrams (`board.ts`), move generation and results (`moves.ts`), and a game's record for take-backs and repetition (`game.ts`).
- `src/chess/`: the chess rules: the board, positions and FEN (`board.ts`), move generation and results (`moves.ts`) and a game's record (`game.ts`); the chess AI (`search.ts`) with its levels (`levels.ts`), Pip's warnings and help (`coach.ts`), the lessons (`lessons.ts`, `lessonCatalog.ts`) and the puzzles (`puzzles.ts`, `puzzleCatalog.ts`).
- `src/ai/`: the AI's search and move choice (`search.ts`), its levels and weights (`levels.ts`), and the seeded generator.
- `src/lessons/`: the lesson and goal types (`lessons.ts`) and the lessons (`catalog.ts`).
- `src/puzzles/`: the puzzle types and judging (`puzzles.ts`) and the puzzles (`catalog.ts`).
- `src/progress/`: what each child has done, the profiles and the sound switches, as values, and reading them back from storage text.
- `src/i18n/`: every text the child sees (`en.ts`): screen labels and Pip's lines.
- `src/voice/en/`: Pip's generated lines, one `.m4a` per line, and `voice.json`, what each was generated from.
- `src/voice/chirps/`: Sleepy Sloth's and Curious Fox's chirps, one `.mp3` per animal and chirp, and `chirps.json`, what each was generated from.
- `src/ui/`: the screens, the SVG board, Pip, its voice, the board's sounds and the styles.
- `src/dev/`: the sound board behind `sounds.html`, served by `npm run dev` and left out of the build.
- `src/app/`: reading the address (`route.ts`), the router and `localStorage`.
- `public/`: files served as they are: the site's icon, the link preview picture and the sitemap.
- `scripts/`: tools run by hand: the puzzle finder, the voice generator with the reference Pip's voice is cloned from (`voice/`), the voice script, and the link preview's drawing (`preview.svg`). `tsconfig.scripts.json` typechecks them with Node's types.

Tests sit next to the code they test, as `*.test.ts`.

## Core purity

Two checks keep the core (`IMPLEMENTATION.md` §1) pure:
- `tsconfig.core.json` compiles it without the DOM library, so a browser API fails the typecheck.
- `eslint.config.js` forbids imports from `src/ui/` and `src/app/`, the page, storage, clocks, timers and `Math.random` in it. Tests are exempt.

## Puzzles

```bash
npx tsx scripts/findCheckersPuzzles.ts 7 20 > candidates.txt   # seed 7, 20 candidates, about 10 seconds each
```

It prints catalog entries with empty ids, easiest first, skipping boards already in the catalog. Runs with different seeds can go in parallel, one per core; their joined output needs sorting again and its repeated boards removed. Set the puzzles up on the board, keep the ones a child can read, give them the next ids and add them to `src/puzzles/catalog.ts`; `npm test` then checks each one (`IMPLEMENTATION.md` §3).

```bash
npx tsx scripts/findChessPuzzles.ts 7 1500 > candidates.txt   # chess: seed 7, 1500 candidates, about 20 seconds in all
```

It sets a few pieces at random and prints, easiest first, every position where exactly one move mates or wins a piece, or exactly one move leaves black a single reply after which one does (`IMPLEMENTATION.md` §4). Most candidates win a piece in one move; keep a mix, and add them to `src/chess/puzzleCatalog.ts` with ids `c01` on.

## Pip's voice

```bash
npm run voice -- --dry                   # what would be generated or deleted
npm run voice                            # generate every new or changed line
npm run voice -- --only=a,b              # generate only those lines
npm run voice -- --redo=a,b              # take those lines again with fresh seeds, to replace a weak take
npm run voice-script > voice-script.md   # every line, its file name, when Pip says it, and whether it exists
```

`npm run voice` speaks each line on this computer with Qwen3-TTS (`Qwen3-TTS-12Hz-1.7B-Base`) in the voice cloned from `scripts/voice/pip.wav`, whose words are `pip.txt`, and writes `src/voice/en/<key>.m4a`: AAC at 48 kbps, converted from the model's WAV by macOS's `afconvert`, or `ffmpeg` elsewhere. Whisper hears each take back, and a take whose words differ from the text is taken again with the next seed, up to four; a line still heard differently is named at the end. The model takes no direction on mood: a line sounds as its words read. `voice.json` records the text, voice, model and round of seeds behind each file, so a run generates only lines that are new or changed, makes the same take each time, and deletes files of lines that are gone. Edit a line in `src/i18n/en.ts`, run the command, listen, and commit the files with the change. A new `pip.wav` changes Pip's voice and regenerates every line.

`scripts/voice/speak.py` does the speaking, run by the Python in `PIP_VOICE_PYTHON`, else `scripts/voice/.venv`. It needs an Apple Silicon Mac, for the model on the GPU and Whisper on MLX, and downloads about 6 GB of models into the Hugging Face cache on its first run:

```bash
python3.12 -m venv scripts/voice/.venv
scripts/voice/.venv/bin/pip install -r scripts/voice/requirements.txt
```

A line without a file is read by the device's voice (`IMPLEMENTATION.md` §7).

## The opponents' chirps

```bash
npm run chirps -- --dry                          # what would be generated
npm run chirps                                   # generate every new or changed chirp
npm run chirps -- --only=fox.pleased,sloth.thinking   # generate those again, a new take each time
```

`npm run chirps` makes each chirp with ElevenLabs sound effects (`eleven_text_to_sound_v3`) from the animal's character and the prompt and length `scripts/chirpDirections.ts` gives it, and writes `src/voice/chirps/<chirper>.<chirp>.mp3`. `chirps.json` records what each file was made from, so a run generates only chirps that are new or changed.

Every take differs: listen on `sounds.html` and redo a weak one with `--only`. It reads the API key from `ELEVENLABS_API_KEY` in the environment, else from the macOS keychain entry of that name (`security add-generic-password -s ELEVENLABS_API_KEY -a "$USER" -w` stores it).

## Link preview and icons

`index.html` holds the page's description, its link preview and its structured data, each with the site's address, as does `public/sitemap.xml`; a new address changes them all. The preview picture, `public/preview.png`, is drawn in `scripts/preview.svg`, Pip as in `src/ui/panda.ts`; after a change to it:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --window-size=1200,630 --screenshot=public/preview.png "file://$PWD/scripts/preview.svg"
```

The site's icon, `public/icon.svg`, is Pip's head from `scripts/preview.svg` on the site's light green, and the browser tab's icon. `public/icon.png`, the icon a phone keeps for its home screen and the tab's icon where SVG is not shown, is drawn from it as a full square, since iOS fills transparent corners with black and rounds them itself:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --default-background-color=f4f9ecff --window-size=512,512 --screenshot=public/icon.png "file://$PWD/public/icon.svg"
```

The README's icon is the same head without the green, in `docs/img/`: `readme-icon-light.svg`, and `readme-icon-dark.svg` for GitHub's dark theme, where a white outline keeps the dark ears and paw visible.