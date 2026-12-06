import { describe, expect, it } from 'vitest'
import { parseRoute } from './route'

describe('the address', () => {
  it('picks the screen', () => {
    expect(parseRoute('')).toEqual({ screen: 'home' })
    expect(parseRoute('#/')).toEqual({ screen: 'home' })
    expect(parseRoute('#/checkers')).toEqual({ screen: 'checkers' })
    expect(parseRoute('#/checkers/lesson/capture')).toEqual({ screen: 'checkersLesson', id: 'capture' })
    expect(parseRoute('#/checkers/play')).toEqual({ screen: 'checkersOpponents' })
    expect(parseRoute('#/checkers/puzzle/p03')).toEqual({ screen: 'checkersPuzzle', id: 'p03' })
    expect(parseRoute('#/chess/play/owl')).toEqual({ screen: 'chessPlay', level: 'owl' })
    expect(parseRoute('#/chess/lessons')).toEqual({ screen: 'chessLessons' })
    expect(parseRoute('#/chess/puzzle/c03')).toEqual({ screen: 'chessPuzzle', id: 'c03' })
    expect(parseRoute('#/chess/lesson/rook')).toEqual({ screen: 'chessLesson', id: 'rook' })
    expect(parseRoute('#/chess/whatever')).toEqual({ screen: 'chess' })
    expect(parseRoute('#/who')).toEqual({ screen: 'who' })
    expect(parseRoute('#/who/new')).toEqual({ screen: 'whoNew' })
    expect(parseRoute('#/nowhere')).toEqual({ screen: 'home' })
  })

  it('still leads the addresses from before chess to checkers', () => {
    expect(parseRoute('#/play/owl')).toEqual({ screen: 'checkersPlay', level: 'owl' })
    expect(parseRoute('#/puzzle/p03')).toEqual({ screen: 'checkersPuzzle', id: 'p03' })
    expect(parseRoute('#/lessons')).toEqual({ screen: 'checkersLessons' })
  })
})
