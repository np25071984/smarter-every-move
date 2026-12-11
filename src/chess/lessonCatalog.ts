import { START_FEN } from './board'
import type { ChessLesson } from './lessons'

// The chess lessons in the order a child takes them. Every task's board is checked by lessonCatalog.test.ts.
export const CHESS_LESSONS: readonly ChessLesson[] = [
  {
    id: 'board',
    title: 'chess.lesson.board.title',
    about: 'chess.lesson.board.about',
    steps: [
      { text: 'chess.lesson.board.1', board: START_FEN },
      { text: 'chess.lesson.board.2' },
      { text: 'chess.lesson.board.3', highlight: ['a1', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1'] },
      { text: 'chess.lesson.board.4', glow: ['a2', 'b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'h2', 'b1', 'g1'], task: { goal: { kind: 'any' }, hint: 'chess.lesson.board.4.hint' } },
    ],
  },
  {
    id: 'rook',
    title: 'chess.lesson.rook.title',
    about: 'chess.lesson.rook.about',
    steps: [
      { text: 'chess.lesson.rook.1', board: '7k/8/8/8/3R4/8/8/K7 w - - 0', highlight: ['d8', 'd7', 'd6', 'd5', 'd3', 'd2', 'd1', 'a4', 'b4', 'c4', 'e4', 'f4', 'g4', 'h4'] },
      { text: 'chess.lesson.rook.2', highlight: ['d6'], task: { goal: { kind: 'reach', square: 'd6' }, hint: 'chess.lesson.rook.2.hint' } },
      { text: 'chess.lesson.rook.3', board: '7k/8/8/8/1R1r4/8/8/K7 w - - 0', highlight: ['d4'] },
      { text: 'chess.lesson.rook.4', task: { goal: { kind: 'capture' }, hint: 'chess.lesson.rook.4.hint' } },
      { text: 'chess.lesson.rook.5' },
    ],
  },
  {
    id: 'bishop',
    title: 'chess.lesson.bishop.title',
    about: 'chess.lesson.bishop.about',
    steps: [
      { text: 'chess.lesson.bishop.1', board: 'k7/8/8/8/3B4/8/8/7K w - - 0', highlight: ['a7', 'b6', 'c5', 'e5', 'f6', 'g7', 'h8', 'a1', 'b2', 'c3', 'e3', 'f2', 'g1'] },
      { text: 'chess.lesson.bishop.2' },
      { text: 'chess.lesson.bishop.3', highlight: ['f6'], task: { goal: { kind: 'reach', square: 'f6' }, hint: 'chess.lesson.bishop.3.hint' } },
    ],
  },
  {
    id: 'queen',
    title: 'chess.lesson.queen.title',
    about: 'chess.lesson.queen.about',
    steps: [
      { text: 'chess.lesson.queen.1', board: 'k7/8/8/8/3Q4/8/8/7K w - - 0', highlight: ['d8', 'd7', 'd6', 'd5', 'd3', 'd2', 'd1', 'a4', 'b4', 'c4', 'e4', 'f4', 'g4', 'h4', 'a7', 'b6', 'c5', 'e5', 'f6', 'g7', 'h8', 'a1', 'b2', 'c3', 'e3', 'f2', 'g1'] },
      { text: 'chess.lesson.queen.2', board: 'k7/8/5r2/8/3Q4/8/1b6/7K w - - 0', task: { goal: { kind: 'capture' }, hint: 'chess.lesson.queen.2.hint' } },
    ],
  },
  {
    id: 'king',
    title: 'chess.lesson.king.title',
    about: 'chess.lesson.king.about',
    steps: [
      { text: 'chess.lesson.king.1', board: '7k/8/8/8/3K4/8/8/8 w - - 0', highlight: ['c5', 'd5', 'e5', 'c4', 'e4', 'c3', 'd3', 'e3'] },
      { text: 'chess.lesson.king.2' },
      { text: 'chess.lesson.king.3', highlight: ['e5'], task: { goal: { kind: 'reach', square: 'e5' }, hint: 'chess.lesson.king.3.hint' } },
    ],
  },
  {
    id: 'knight',
    title: 'chess.lesson.knight.title',
    about: 'chess.lesson.knight.about',
    steps: [
      { text: 'chess.lesson.knight.1', board: 'k7/8/8/8/3N4/8/8/7K w - - 0', highlight: ['c6', 'e6', 'f5', 'f3', 'e2', 'c2', 'b3', 'b5'] },
      { text: 'chess.lesson.knight.2', board: 'k7/8/4q3/3RB3/2PNP3/3P4/8/7K w - - 0' },
      { text: 'chess.lesson.knight.3', task: { goal: { kind: 'capture' }, hint: 'chess.lesson.knight.3.hint' } },
    ],
  },
  {
    id: 'pawn',
    title: 'chess.lesson.pawn.title',
    about: 'chess.lesson.pawn.about',
    steps: [
      { text: 'chess.lesson.pawn.1', board: 'k7/8/8/8/8/4P3/8/7K w - - 0', highlight: ['e4'] },
      { text: 'chess.lesson.pawn.2', highlight: ['e4'], task: { goal: { kind: 'reach', square: 'e4' }, hint: 'chess.lesson.pawn.2.hint' } },
      { text: 'chess.lesson.pawn.3', board: 'k7/8/8/8/8/8/4P3/7K w - - 0', highlight: ['e4'], task: { goal: { kind: 'reach', square: 'e4' }, hint: 'chess.lesson.pawn.3.hint' } },
      { text: 'chess.lesson.pawn.4', board: 'k7/8/8/8/2n5/2P2P2/8/7K w - - 0', highlight: ['c4'] },
      { text: 'chess.lesson.pawn.5', glow: ['c3', 'f3'], task: { goal: { kind: 'reach', square: 'f4' }, hint: 'chess.lesson.pawn.5.hint' } },
      { text: 'chess.lesson.pawn.6', board: 'k7/8/8/3np3/4P3/8/8/7K w - - 0', highlight: ['d5'], task: { goal: { kind: 'capture' }, hint: 'chess.lesson.pawn.6.hint' } },
    ],
  },
  {
    id: 'promotion',
    title: 'chess.lesson.promotion.title',
    about: 'chess.lesson.promotion.about',
    steps: [
      { text: 'chess.lesson.promotion.1', board: 'k7/4P3/8/8/8/8/8/7K w - - 0', highlight: ['e8'] },
      { text: 'chess.lesson.promotion.2', task: { goal: { kind: 'promote' }, hint: 'chess.lesson.promotion.2.hint' } },
    ],
  },
  {
    id: 'check',
    title: 'chess.lesson.check.title',
    about: 'chess.lesson.check.about',
    steps: [
      { text: 'chess.lesson.check.1', board: 'k7/8/8/8/8/8/8/3R3K w - - 0' },
      { text: 'chess.lesson.check.2', task: { goal: { kind: 'check' }, hint: 'chess.lesson.check.2.hint' } },
      { text: 'chess.lesson.check.3', board: '4r2k/8/8/8/8/8/8/4K3 w - - 0', highlight: ['e8'] },
      { text: 'chess.lesson.check.4', task: { goal: { kind: 'any' }, hint: 'chess.lesson.check.4.hint' } },
    ],
  },
  {
    id: 'mate',
    title: 'chess.lesson.mate.title',
    about: 'chess.lesson.mate.about',
    steps: [
      { text: 'chess.lesson.mate.1', board: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0' },
      { text: 'chess.lesson.mate.2', task: { goal: { kind: 'mate' }, hint: 'chess.lesson.mate.2.hint' } },
      { text: 'chess.lesson.mate.3', board: 'k7/8/1K6/8/8/8/7Q/8 w - - 0', task: { goal: { kind: 'mate' }, hint: 'chess.lesson.mate.3.hint' } },
    ],
  },
  {
    id: 'castling',
    title: 'chess.lesson.castling.title',
    about: 'chess.lesson.castling.about',
    steps: [
      { text: 'chess.lesson.castling.1', board: '4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0', highlight: ['g1', 'c1'] },
      { text: 'chess.lesson.castling.2' },
      { text: 'chess.lesson.castling.3', highlight: ['g1', 'c1'], task: { goal: { kind: 'castle' }, hint: 'chess.lesson.castling.3.hint' } },
      { text: 'chess.lesson.castling.4' },
    ],
  },
  {
    id: 'enpassant',
    title: 'chess.lesson.enpassant.title',
    about: 'chess.lesson.enpassant.about',
    steps: [
      { text: 'chess.lesson.enpassant.1', board: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0', highlight: ['d5', 'd6'] },
      { text: 'chess.lesson.enpassant.2', task: { goal: { kind: 'enPassant' }, hint: 'chess.lesson.enpassant.2.hint' } },
      { text: 'chess.lesson.enpassant.3' },
    ],
  },
  {
    id: 'draws',
    title: 'chess.lesson.draws.title',
    about: 'chess.lesson.draws.about',
    steps: [
      { text: 'chess.lesson.draws.1', board: 'k7/2Q5/1K6/8/8/8/8/8 b - - 0', highlight: ['a8'] },
      { text: 'chess.lesson.draws.2' },
      { text: 'chess.lesson.draws.3', board: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0', task: { goal: { kind: 'mate' }, hint: 'chess.lesson.draws.3.hint' } },
    ],
  },
  {
    id: 'coordinates',
    title: 'chess.lesson.coordinates.title',
    about: 'chess.lesson.coordinates.about',
    coordinates: true,
    steps: [
      { text: 'chess.lesson.coordinates.1', board: 'k7/8/8/8/8/8/8/7K w - - 0' },
      { text: 'chess.lesson.coordinates.2', highlight: ['e4'] },
      { text: 'chess.lesson.coordinates.3', board: 'k7/8/8/1R6/8/8/8/7K w - - 0', task: { goal: { kind: 'reach', square: 'd5' }, hint: 'chess.lesson.coordinates.3.hint' } },
      { text: 'chess.lesson.coordinates.4', board: 'k7/8/8/8/8/8/8/6NK w - - 0', task: { goal: { kind: 'reach', square: 'f3' }, hint: 'chess.lesson.coordinates.4.hint' } },
      { text: 'chess.lesson.coordinates.5' },
    ],
  },
]

export const chessLessonById = (id: string): ChessLesson | undefined => CHESS_LESSONS.find((l) => l.id === id)
