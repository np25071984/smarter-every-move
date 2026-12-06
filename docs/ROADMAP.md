# Roadmap

The remaining tasks of each milestone and their order. What each milestone is for is in `VISION.md` §5.

## M1: Learn and play

1. Play the site through with a child of 6–10 on a tablet, and fix what confuses them.
2. Move the piece along a capture as each landing square is tapped, and fade the pieces jumped so far; today the piece stays put until the move is complete.
3. Generate the rest of Pip's lines (`npm run voice`; the free tier allows 10 a day). Check Google's terms for publishing the generated audio in an open-source project, and pick the license for the audio.
4. Publish it on a static host, with the repository public on GitHub.

## M2: Polish

1. Lessons on simple tactics: the two-for-one shot, guarding the back row, and trading when ahead.
2. Forty puzzles or more, in groups by difficulty, found with `scripts/findPuzzles.ts`.
3. A second language, its generated lines, and a way to pick it.
4. Tune the three levels from play tests: how often a child of each age wins against each.