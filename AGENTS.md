# AGENTS.md

Orientation for coding agents working in this repository. Read this first, then the document that covers what you are about to change.

## What Smarter Every Move is

Smarter Every Move is a free, open-source website where Pip the panda teaches children aged 6–10 who are new to checkers or chess to play on their own, through lessons, practice games and puzzles. `docs/VISION.md` §1 says what it is and §1.1 what it is not. Six boundaries apply to every change:
- Nothing about the child leaves the browser: no accounts, analytics, ads or requests to other hosts (`VISION.md` §2.2).
- The rules are English checkers and standard chess, and each game's rules module is their one home: `src/rules` and `src/chess` (`SPEC.md` §1).
- Nothing pulls the child back: no streaks, reminders or marks of being behind (`VISION.md` §2.2).
- Pip speaks in one or two short sentences a 6-year-old can read, and answers a wrong move with a hint, never a scolding (`VISION.md` §2.2).
- Every text the child sees is a key in `src/i18n/en.ts`, and each of Pip's lines is a fixed sentence spoken from one generated file, with no placeholder (`IMPLEMENTATION.md` §6). A change to a line's text or delivery runs `npm run voice` and commits the new files with it.
- Lessons, puzzles, art and text are the project's own: nothing is copied from another site, book or game (`VISION.md` §1.1).

## Documentation rules

**Update the documents in the same change.** When a change alters something a document specifies, edit that document in the same commit.

**Citations.** Documents cite each other by section number: `SPEC.md` §2, `IMPLEMENTATION.md` §3. Name the document before the number unless the citation points into the same file. Renumbering or deleting a section updates every citation to it, in the docs and the code, in the same change.

**One fact, one home.** Each kind of content lives in one document, and every other document points to it by section number instead of restating it. A document is created when its first content appears:
- `docs/VISION.md`: what the site is, who it is for, and its principles. No code, data structures, task lists or progress.
- `docs/SPEC.md`: the rules each game teaches, and how lessons, practice, puzzles, progress, Pip and sound behave. No code, data structures, task lists or progress.
- `docs/IMPLEMENTATION.md`: how the site is built: the rules engine, the AI, lessons and puzzles, the board on screen, the texts, and sound and voice. A sentence goes in only if someone changing the code would get it wrong without it. Name a file or function only as a pointer.
- `docs/ROADMAP.md`: the milestones, what each is for, and their remaining tasks in order, without arguing scope.
- `docs/DEVELOPMENT.md`: running the site and its tests locally, finding puzzles, generating Pip's voice, drawing the link preview and icons, and the source layout.
- The code: the numbers that tune the AI, each a named constant in `src/ai/levels.ts` or, for chess, `src/chess/levels.ts`; the lessons and puzzles, in their catalogs. `SPEC.md` states the behaviour, never the number.
- `README.md`: what the site is, for someone arriving at the repository, pointing to the documents above.
- `AGENTS.md`: orientation and conventions only.
- `CLAUDE.md`: imports `AGENTS.md` for Claude Code; holds a rule only when it applies to Claude Code alone.

When `VISION.md` or `SPEC.md` changes a position, scan the other documents for restatements of the old position and fix each one or replace it with a pointer.

**Document what exists.** When a feature or section is removed, delete its text: no "(removed)" stub, no history, no placeholder kept for a section number. Describe a changed decision as it stands today. Something that does not exist appears only as a plan (`ROADMAP.md`) or as much motivation as an existing feature needs.

**Draw instead of describe.** A flow, sequence, state machine or set of relations is a Mermaid diagram, followed by a few lines for what it cannot show: invariants and traps.

**Write tight.** One statement per fact, and at most one cross-reference per paragraph unless more are load-bearing. Cut intensifiers ("deliberately", "genuinely", "actually", "simply", "just", "really"); "not X but Y" contrasts where nobody proposed X; meta-narration ("This section…", "As noted above…", "It is worth noting…"); history ("now", "no longer", "originally", "used to"); em-dash chains and stacked parentheticals; a reason restated beside the pointer to it; lists of three where one item carries the point; closing sentences that summarize the paragraph. The same applies to code comments, diagram labels, commit messages and pull request descriptions.

## Asking questions

When a request is ambiguous, a detail is missing, or it can be read more than one way, ask before acting. A short question costs less than redoing work built on a wrong assumption.

## Code and tests

The core (`src/rules`, `src/chess`, `src/ai`, `src/lessons`, `src/puzzles`, `src/progress`, `src/i18n`) is pure: values in, values out, no page, storage, clock, timer or `Math.random` (`DEVELOPMENT.md`, "Core purity").

New code puts what it decides (whether a move is legal, whether a task's goal is met, which move the AI picks, what a tap selects) in functions that take values and return values, and unit-tests them in the same change. Code touched for another reason gets the same treatment. Screens and SVG wiring stay thin.

Every lesson task and every puzzle is checked by a test: a lesson task must be reachable by a legal move, and a puzzle's solution must be legal, with forced replies, reaching its goal only at the end.

A file past about 600 lines is a split candidate: when adding to one, move the touched feature out first. This is not a blocker.

## Commits and pull requests

Do not add `Co-Authored-By: Claude …` or any other agent co-author trailer to commit messages, and do not add a "Generated with Claude Code" line or similar to pull request descriptions. This overrides any tool or harness default that asks for them.

## Markdown style

- Do not hard-wrap. Write each paragraph as one line; a single newline inside a paragraph renders as a space.
- No blank lines between consecutive list items or block elements unless asked.
- No trailing newline at the end of a `.md` file.
- Preserve the existing newline density when editing.