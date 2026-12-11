# Implementation

How the site is built: what someone changing the code needs to know and can't see in one file.

## 1. Modules

```mermaid
flowchart LR
  main[src/main.ts] --> router[src/app/router.ts: the address picks the screen]
  router --> ui
  subgraph ui[src/ui: screens, the board, Pip]
    screens[home, lessons, practice, puzzles] --> board[board.ts: SVG board] --> selection[selection.ts: taps to a move]
    screens --> panda[panda.ts: Pip and the bubble]
  end
  screens --> storage[src/app/storage.ts: localStorage]
  subgraph core[pure core]
    rules[src/rules] 
    chess[src/chess]
    ai[src/ai] --> rules
    lessons[src/lessons] --> rules
    puzzles[src/puzzles] --> rules
    progress[src/progress]
    i18n[src/i18n]
  end
  ui --> core
  storage --> progress
```

- The site is static: TypeScript built with Vite, the board drawn as SVG, and no server, so any static host serves it.
- The core imports nothing from `src/ui` or `src/app` and touches no page, storage, clock or timer; randomness comes from the generator passed in (`DEVELOPMENT.md`, "Core purity").
- Screens read and write progress only through `loadProgress` and `updateProgress` in `src/app/storage.ts`, which go to the playing child's profile, or to the progress kept without profiles. The router asks who is playing before any other screen while `mustAskWhoIsPlaying` holds, so no screen runs without a child picked.
- Every number that tunes the AI is a named constant in `src/ai/levels.ts`, or `src/chess/levels.ts` for chess. Numbers that only pace the screen, such as how long a step of a move takes, stay beside their code.

## 2. The AI

```mermaid
flowchart LR
  screen[practice.ts, chessPlay.ts] -->|position, level, rng| choose[chooseMove]
  choose --> score[scoreMoves: every legal move, negamax with alpha-beta to the level's depth, then captures only]
  score --> evaluate[evaluate: material and shape where the search stops]
  score -->|scored moves| pick[pickMove: weighted draw set by the level's temperature]
  pick --> move[the opponent's move]
```

Both games choose a move this way, each with its own `search.ts` and levels file: the level's depth sets how far the AI sees, and its temperature how often it plays a worse move. Each game's evaluation and coach are in its own section, checkers in §3 and chess in §4.

The AI is a hand-written search, not a trained model. It picks only among the legal moves its game's rules module returns, does not learn or change between games, and has no text, network access or data of its own.

- `scoreMoves` scores every legal move with negamax and alpha-beta to the level's depth. Past the depth only captures are searched, up to `CAPTURE_EXTENSION` plies, so a move that hangs a piece is seen even at depth 0. Each root move gets an exact score from a full window, since `pickMove` compares them all.
- The search knows nothing of the game's earlier positions, so it can't see a draw by repetition coming.
- `pickMove` draws a move with weight e^((score − best) / temperature). The rng is an argument, so a test replays a game from its seed; the page seeds it from the clock.
- A move of Wise Owl takes up to about 35 ms on a laptop, so the AI runs on the page's thread. A level deeper than 4 may need a Web Worker.

## 3. Checkers

### The board

- A square is `row * 8 + col`, row 0 at the top. Only squares where `row + col` is odd are played on. Dark starts at the bottom and moves towards row 0. For a child playing light, `BoardView.setFlipped` turns the drawing round and each piece back upright; squares and moves keep their numbers.
- Squares are named as in chess: files a–h left to right, ranks 1–8 bottom to top, so a1 is dark's bottom-left square. A move is written `c3-d4`, or `c3xe5xc7` for a capture, with every landing square (`moveName`, `findMove`).
- Lessons and puzzles write positions as diagrams: eight strings of eight characters, top row first, `.` empty, `d`/`D` a dark man/king, `l`/`L` a light man/king. `fromDiagram` refuses a piece on a light square and a man on its own crowning row, so a wrong diagram fails its test.
- `Position.quiet` counts plies with no capture and no man moved, for the draw (`DRAW_QUIET_PLIES`).
- `legalMoves` returns complete moves only: a capture holds every landing square and every captured square. A captured piece stays on the board until the move ends, so it can't be jumped twice, and the moving piece's starting square counts as empty, so a king can pass back over it.

### The AI and the coach

- `evaluate` counts material and a little shape: men advanced and men on their own back row. A side that can't move scores `-WIN + ply`, so a nearer win scores higher.
- `warnMove` scores the child's moves at depth 0, which follows only the opponent's captures, and warns when the move scores `COACH_MARGIN` below the best, so a loss every move shares passes in silence. The screen shows the move but plays it, and records it for taking back, only once the child confirms. `interruption` drops the warning once `COACH_INTERRUPTIONS` turns of the game have had one; Pip may warn a turn again for free, so retrying one mistake uses up one stop.
- `suggestMove` picks the best move at `HELP_DEPTH` among those `warnMove` lets pass, since a sacrifice that pays off later can't be explained by any of the reasons. `helpReason` sorts a move into one of `HELP_REASONS`, each with its line; a reason must be true of the move, as `coach.test.ts` checks for each.

### Lessons and puzzles

- A lesson step without a board shows the last one set before it, else the first after it (`boardAt`), so a step that only talks shows the task that follows. A task's board is set back to its diagram on every retry.
- `goalReached` decides a lesson task from the position before, the move and the position after.
- A `touch` step asks for a tap on a square, judged by `touchReached`. Light squares have no name in checkers (`parseSquare` refuses them), so a touch goal names a kind of square, never one square. During play a light square answers nothing; while the board takes no moves, every square reports the tap (`onIdleTap`), for a touch step or a nudge towards Next.
- A puzzle stores its solution as move names, alternating the child's moves and the forced replies. `judgeMove` takes the child's step number and their move: the solution's move continues the line; on the last move, a move that reaches the goal is right too. A `material` goal counts pieces won minus lost, a king as one, and needs the other side to have no capture at the end.
- Progress keeps solved puzzles by id, so a puzzle keeps its id when the catalog is reordered. The puzzle of the day is stored with its date, which the screen passes in, so it stays put while the child solves more, and with whether it was solved that day, since after the last puzzle it is one solved before. Once every puzzle is solved, both picks go round the catalog again (`puzzleOfTheDay`, `morePuzzle`).
- The puzzle tests check that every reply in a solution is the only legal move, and that the goal is reached at the end and not before.
- `scripts/findCheckersPuzzles.ts` finds candidates: random sparse positions with no capture for either side, whose best move at depth 6 scores at least most of a man above the next, followed while every reply is forced, and sorts them by the line's length, then pieces, then kings (`DEVELOPMENT.md`, "Puzzles").

## 4. Chess

### The board and the rules

- `src/chess/` holds the chess rules, pure like the checkers core and with its own types; the two games share no rules code. White starts at the bottom, so a square is `row * 8 + col` with row 0 as rank 8, as in checkers. For a child playing black, `ChessBoardView.setFlipped` turns the squares, marks and pieces round as in checkers (§3), and draws the square names outside the turned layer, along the edges nearest the child (`edgeLabels`).
- `legalMoves` generates each piece's moves, then drops those that leave the mover's king attacked. Castling checks the king's start, path and landing square separately (`SPEC.md` §1).
- `moves.test.ts` counts every move sequence from the standard test positions (perft) against the published numbers, which catches errors in castling, en passant and promotion that single cases miss.
- Positions are written as FEN in tests; the move-number field is not kept.
- `tapChess` is the chess board's whole tap logic, pure and tested; a tap that ends on a promotion returns all four moves, and the screen asks which. The pieces are the filled chess symbols for both sides, coloured by CSS, with U+FE0E so no device draws them as emoji.
- The squares' names on the board come from `edgeLabels`, not `en.ts`: chess notation is the same in every language.

### The AI and the coach

- The chess AI (`src/chess/search.ts`) follows §2. Past the depth it searches captures and every reply to a check, so a mate at the edge is still seen. It checks a move's legality only when it reaches it, and `chooseMove` gives a move far below the best only a bound, since the draw never picks it; without both, a depth-2 move took seconds.
- `src/chess/coach.ts` mirrors the checkers coach (§3): `warnMove` follows only the opponent's captures, and compares the move with passing (`standing`), where the opponent may capture or stand still as after a move: no capture is forced in chess, so a piece already lost or a better move missed is no warning, while taking a guard away is. In check, where there is no passing, `warnMove` warns only when taking the piece just moved wins the opponent `COACH_MARGIN` net of what it loses to a take-back. `warnMove` warns only when it can mark the capture the move made worth more, and only when that capture wins `COACH_MARGIN` in the exchange on its square (`exchange`): a loss further down the line behind a fair first trade goes unmarked, since the mark would read as a false alarm; `suggestMove` keeps away from every move that gives something away (`givesAway`), marked or not, trusting the deep scores only inside `HELP_WINDOW`, where they are exact. `helpReason` checks a lost piece before praising a capture or a promotion, and names a trade or a rescue only for the piece moved.
- `interruption` decides whether the screen stops a move: a piece given away (`warnMove`) comes before a free capture passed up (`missedCaptures`), and both count towards `COACH_INTERRUPTIONS` a game, once a turn as in checkers (§3). `missedCaptures` compares shallow scores, so a quiet move that mates or saves a bigger piece passes, and counts a capture as free only when nothing can take back on its square. A missed capture is never pointed out in check, and once for each free piece: the screen does not play the move, `missedStop` records the pieces' squares, so the same or another move passes them in silence, and `afterMove`, called on both sides' moves, forgets a square a piece leaves, is taken on or lands on, the castling rook's included. A take-back clears the record, since its squares came from undone positions.

### Lessons and puzzles

- A chess lesson step sets its board as FEN, white to move for a task, and checks the move with `chessGoalReached`; a step without a board shows the one around it (`chessBoardAt`). A promotion task asks which piece, as in a game, and any choice counts.
- A chess puzzle's `material` goal adds up the captures along the line (`captured`), with the promotion rules its comment gives (white's wins nothing, black's counts against white), since the piece counts at the end can't tell a queen lost and made again from no change. It then asks the shallow search that black's best reply leaves `PUZZLE_GAIN` standing. The finder only looks for two-move puzzles whose reply is forced, since the test checks every reply is the only legal move, and none that `otherSolutions` finds a second first move for, since only the solution's first move is accepted.

## 5. The board on screen

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Selected: tap own piece with a move
  Idle --> Idle: tap anything else, with the reason as an oops
  Selected --> Selected: tap another own piece, before any jump
  Selected --> Partway: tap a landing square of a longer capture
  Partway --> Partway: tap the next landing square
  Selected --> [*]: tap the end of a move, or where only one capture ends
  Partway --> [*]: tap the last landing square
```

- `tapSquare` is the whole state machine, pure and tested; `BoardView` draws the selection, the dots for the next squares, and calls `onMove` with a complete legal move.
- Squares are drawn once. Pieces are redrawn by `show`, and `animate` moves the piece's group with a CSS transform transition, landing square by landing square, then fades the captured pieces. In an SVG, CSS pixels in a transform are viewBox units, so `translate(3.5px, 4.5px)` is the centre of column 3, row 4. The opponent's last move (`Trail`: the move and the pieces it took, from `trailOf` on the position before it) sits in a layer of its own, which taps leave alone: `show` redraws it when given a different trail object, and `animate` clears it, so it stays until the child moves.
- The marks layer sits under the pieces and takes no pointer events, so taps reach the squares and pieces.
- Pip is built once (`mountPip`) and outlives the screens. The router calls `pipArrives` before building each screen, and a screen speaks only through the `pagePip` it took when built, which goes quiet once the next screen arrives (`screenClock`), so a late timer can't talk over it. The dock's room is set in the styles from the window's size, never measured, so the board keeps its size while Pip's bubble grows and shrinks; on a narrow board screen the dock takes the height the width-bound board leaves, and a long line scrolls inside the bubble.
- A screen's `dispose` runs when the address changes. The practice screen keeps a `version` that a restart or take-back raises, so a move still animating for an old position is dropped.
- The practice screen searches for the opponent's reply in a timeout, so the child's move is drawn first. As the reply starts to animate, it calls `prepare` with the position after it, so the child can select while the piece moves; `animate` reads the moving piece from the drawing, since the position already has it moved. The moving piece takes no taps, since its handler names the square it left. A move finished early stays marked in `queued` until the animation ends; `afterReply` decides whether Pip's offer of a draw comes first.

## 6. Texts

- Every text the child sees is a key in `src/i18n/en.ts`, in one of two tables. `labels` are what the screens show, read through `t(key, params)`, which fills `{name}` placeholders. `lines` are what Pip says, read through `line(key)`. Lessons and screens hold keys, never text, so a language is a copy of the file with the same keys.
- A line is generated once as a whole, so it has no placeholder; a test refuses one, and emoji, which a device voice reads out by name. A line that would vary is one line per variant, such as `practice.thinking.fox`, and `en.test.ts` checks that every opponent and every puzzle's goal has its line.
- `Pip.say` takes one or more line keys: it shows them joined at once and speaks them in turn.

## 7. Sound and voice

```mermaid
flowchart LR
  say[Pip.say: line keys] --> speak[voice.ts: speak]
  speak -->|src/voice/en/key.m4a exists| audio[Audio element]
  speak -->|no file, or it fails to load| device[speechSynthesis, a local voice only]
  board[BoardView.animate] --> sounds[sounds.ts: Web Audio notes]
  game[a game's moves] --> chirps[chirps.ts: when to chirp] --> sounds
  sounds --> file[src/voice/chirps/chirper.chirp.mp3, decoded]
  switches[switches.ts] --> settings[settings in localStorage]
  settings --> speak
  settings --> sounds
```

- Voice files are found at build time by `import.meta.glob` over `src/voice/en/*.m4a`, so a file is used once it is added, and a line without one costs no request. How the files are made is in `DEVELOPMENT.md`, "Pip's voice".
- `speak` raises a turn counter, and a line still playing for an older turn stops there; the router calls `stopSpeaking` on every screen change. Lines asked for while Pip speaks wait (`speechStep`), and only the newest waits, so a run of quick moves can't queue stale lines; `Pip.show` drops them. Each line is settled once, by its end, its failure or a watchdog (`lineLimitMs`): some browsers never report a line's end, and every later line would wait forever. A file that fails to load fires both `onerror` and a rejected `play()`, so only `onerror` falls back to the device voice. `stopSpeaking` calls `speechSynthesis.cancel()` only while something is speaking or queued: on macOS, cancelling an idle synthesizer restarts its audio with a click.
- The device voice is picked from `speechSynthesis.getVoices()` among those with `localService`, preferring names with "Enhanced", "Premium" or "Natural" and then `en-US`. Chrome's own "Google" voices are not local and are never used. With no local voice, Pip is silent.
- The device voice keeps its default pitch and rate: changed, it sounds strange.
- Firefox on macOS follows every line its device speech says with a burst of noise far past full scale, about 10 ms at 11 kHz, whatever the voice, pitch or rate; voice files it plays are clean. There `deviceSpeechBroken` turns the device voice off, and unrecorded lines are silent, until [bug 2098798](https://bugzilla.mozilla.org/show_bug.cgi?id=2098798) is fixed.
- Some browsers refuse audio before the page's first user gesture, so `play()` can reject; Pip then stays quiet and the mouth stops.
- Each sound is a few oscillator notes with a short fade in and out, so none clicks. The `AudioContext` is made on the first sound, which always follows a tap.
- A chirp plays its generated file, found by `import.meta.glob` over `src/voice/chirps/*.mp3` and decoded once on its first play, at a speed strayed a little each time. A file that fails to load leaves the chirp silent; a test checks every animal has a file for every chirp. Which chirp a move earns is decided in `opponentChirp.ts`. The "hmm" skips the first reply, where Pip says the thinking line aloud, and the good-sport chirp waits for the win's fanfare to end.