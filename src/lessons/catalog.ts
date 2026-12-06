import { isPlayable, squareName, START_DIAGRAM, startPosition } from '../rules/board'
import type { Lesson } from './lessons'

/** Every dark square, where the game is played. */
const DARK_SQUARES = Array.from({ length: 64 }, (_, sq) => sq).filter(isPlayable).map(squareName)
/** The child's twelve pieces at the start. */
const DARK_PIECES = startPosition().board.flatMap((p, sq) => (p?.side === 'dark' ? [squareName(sq)] : []))

// The lessons in the order a child takes them. Every task's board is checked by catalog.test.ts.
export const LESSONS: readonly Lesson[] = [
  {
    id: 'board',
    title: 'lesson.board.title',
    about: 'lesson.board.about',
    steps: [
      { text: 'lesson.board.1', board: START_DIAGRAM },
      { text: 'lesson.board.2', touch: { want: 'emptyDark', hint: 'lesson.board.2.hint' } },
      { text: 'lesson.board.3', touch: { want: 'light', hint: 'lesson.board.3.hint' } },
      { text: 'lesson.board.4', highlight: DARK_SQUARES, glow: DARK_PIECES },
      { text: 'lesson.board.5' },
    ],
  },
  {
    id: 'moving',
    title: 'lesson.moving.title',
    about: 'lesson.moving.about',
    steps: [
      {
        text: 'lesson.moving.1',
        board: ['........', '........', '........', '........', '........', '..d.....', '........', '........'],
        highlight: ['b4', 'd4'],
      },
      { text: 'lesson.moving.2' },
      { text: 'lesson.moving.3', highlight: ['d4'], task: { goal: { kind: 'reach', square: 'd4' }, hint: 'lesson.moving.3.hint' } },
      {
        text: 'lesson.moving.4',
        board: ['........', '........', '........', 'l.......', '.l......', '..d.....', '........', '........'],
        task: { goal: { kind: 'any' }, hint: 'lesson.moving.4.hint' },
      },
    ],
  },
  {
    id: 'capture',
    title: 'lesson.capture.title',
    about: 'lesson.capture.about',
    steps: [
      {
        text: 'lesson.capture.1',
        board: ['........', '........', '........', '........', '...l....', '..d.....', '........', '........'],
      },
      { text: 'lesson.capture.2', highlight: ['e5'], task: { goal: { kind: 'capture', count: 1 }, hint: 'lesson.capture.2.hint' } },
      {
        text: 'lesson.capture.3',
        board: ['........', '........', '........', '....l...', '...l....', '..d.....', '........', '........'],
        highlight: ['e5'],
      },
      {
        text: 'lesson.capture.4',
        board: ['........', '........', '........', '..l.....', '...l.l..', '....d...', '........', '........'],
        task: { goal: { kind: 'capture', count: 1 }, hint: 'lesson.capture.4.hint' },
      },
    ],
  },
  {
    id: 'must',
    title: 'lesson.must.title',
    about: 'lesson.must.about',
    steps: [
      { text: 'lesson.must.1' },
      {
        text: 'lesson.must.2',
        board: ['........', '........', '........', '........', '.....l..', 'd.....d.', '........', '........'],
        task: { goal: { kind: 'capture', count: 1 }, hint: 'lesson.must.2.hint' },
      },
      { text: 'lesson.must.3' },
      {
        text: 'lesson.must.4',
        board: ['........', '........', '........', '........', '.l.l....', '..d.....', '........', '........'],
        task: { goal: { kind: 'capture', count: 1 }, hint: 'lesson.must.4.hint' },
      },
    ],
  },
  {
    id: 'double',
    title: 'lesson.double.title',
    about: 'lesson.double.about',
    steps: [
      { text: 'lesson.double.1' },
      {
        text: 'lesson.double.2',
        board: ['........', '........', '...l....', '........', '...l....', '..d.....', '........', '........'],
        task: { goal: { kind: 'capture', count: 2 }, hint: 'lesson.double.2.hint' },
      },
      {
        text: 'lesson.double.3',
        board: ['........', '........', '.....l..', '........', '...l....', '........', '.l......', 'd.......'],
        task: { goal: { kind: 'capture', count: 3 }, hint: 'lesson.double.3.hint' },
      },
    ],
  },
  {
    id: 'king',
    title: 'lesson.king.title',
    about: 'lesson.king.about',
    steps: [
      { text: 'lesson.king.1' },
      {
        text: 'lesson.king.2',
        board: ['........', '..d.....', '........', '........', '........', '........', '........', '........'],
        task: { goal: { kind: 'crown' }, hint: 'lesson.king.2.hint' },
      },
      {
        text: 'lesson.king.3',
        board: ['........', '........', '........', '........', '...D....', '........', '........', '........'],
        highlight: ['c3', 'e3', 'c5', 'e5'],
      },
      {
        text: 'lesson.king.4',
        board: ['........', '........', '...D....', '..l.....', '........', '........', '........', '........'],
        task: { goal: { kind: 'capture', count: 1 }, hint: 'lesson.king.4.hint' },
      },
    ],
  },
  {
    id: 'win',
    title: 'lesson.win.title',
    about: 'lesson.win.about',
    steps: [
      { text: 'lesson.win.1' },
      {
        text: 'lesson.win.2',
        board: ['........', '........', '........', '........', '.....l..', '....d...', '........', '........'],
        task: { goal: { kind: 'win' }, hint: 'lesson.win.2.hint' },
      },
      { text: 'lesson.win.3' },
      {
        text: 'lesson.win.4',
        board: ['........', '........', '........', '........', '........', 'l.D.....', '........', '..d.....'],
        task: { goal: { kind: 'win' }, hint: 'lesson.win.4.hint' },
      },
      { text: 'lesson.win.5' },
    ],
  },
]

export const lessonById = (id: string): Lesson | undefined => LESSONS.find((l) => l.id === id)