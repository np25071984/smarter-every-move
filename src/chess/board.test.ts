import { describe, expect, it } from 'vitest'
import { edgeLabels, parseSquare } from './board'

describe('the edge labels', () => {
  it('name the files along rank 1 and the ranks up the a-file', () => {
    const labels = edgeLabels()
    const on = (name: string) => labels.filter((l) => l.sq === parseSquare(name)).map((l) => l.text)
    expect(labels).toHaveLength(16)
    expect(on('a1').sort()).toEqual(['1', 'a'])
    expect(on('h1')).toEqual(['h'])
    expect(on('a8')).toEqual(['8'])
    expect(on('e4')).toEqual([])
  })

  it('follow the board turned round for black: files along rank 8, ranks up the h-file', () => {
    const labels = edgeLabels(true)
    const on = (name: string) => labels.filter((l) => l.sq === parseSquare(name)).map((l) => l.text)
    expect(on('h8').sort()).toEqual(['8', 'h'])
    expect(on('a8')).toEqual(['a'])
    expect(on('h1')).toEqual(['1'])
    expect(on('a1')).toEqual([])
  })
})
