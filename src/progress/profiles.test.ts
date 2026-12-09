import { describe, expect, it } from 'vitest'
import { addProfile, ANIMALS, cleanName, freeAnimals, mustAsk, noProfiles, parseProfiles, playing, removeProfile, serializeProfiles, setProgress, whoLine, type Profiles } from './profiles'
import { completeLesson, emptyProgress } from './progress'

const played = completeLesson(emptyProgress(), 'board')

const add = (profiles: Profiles, name: string, animal: string): Profiles => addProfile(profiles, name, animal, played).profiles
const two = (): Profiles => add(add(noProfiles(), 'Mia', '🐱'), 'Leo', '🐶')

describe('profiles', () => {
  it('give the first child the progress kept before profiles, and later ones a fresh start', () => {
    const [mia, leo] = two().list
    expect(mia).toMatchObject({ id: 'p1', name: 'Mia', animal: '🐱', progress: played })
    expect(leo).toMatchObject({ id: 'p2', name: 'Leo', progress: emptyProgress() })
  })

  it('tidy a name and refuse an empty one', () => {
    expect(cleanName('  Ada   Rose ')).toBe('Ada Rose')
    expect(cleanName('Bartholomew the Great')).toBe('Bartholomew')
    expect(addProfile(noProfiles(), '   ', '🐱', played)).toEqual({ profiles: noProfiles(), added: null })
  })

  it('never give an id twice, even after the newest profile is deleted', () => {
    const left = removeProfile(two(), 'p2')
    expect(addProfile(left, 'Ada', '🐰', played).added?.id).toBe('p3')
    expect(addProfile(parseProfiles(serializeProfiles(left)), 'Ada', '🐰', played).added?.id).toBe('p3')
  })

  it('offer the animals nobody has, or all once every one is taken', () => {
    expect(freeAnimals(two())).not.toContain('🐱')
    expect(freeAnimals(two())).toHaveLength(ANIMALS.length - 2)
    let all = noProfiles()
    for (const a of ANIMALS) all = add(all, 'Kid', a)
    expect(freeAnimals(all)).toEqual([...ANIMALS])
  })

  it('ask who is playing only when two or more children share the browser', () => {
    expect(mustAsk(noProfiles(), null)).toBe(false)
    const one = add(noProfiles(), 'Mia', '🐱')
    expect(mustAsk(one, null)).toBe(false)
    expect(playing(one, null)?.name).toBe('Mia')
    expect(mustAsk(two(), null)).toBe(true)
    expect(mustAsk(two(), 'p9')).toBe(true)
    expect(playing(two(), 'p2')?.name).toBe('Leo')
  })

  it('keep each child’s progress apart', () => {
    const changed = setProgress(two(), 'p2', completeLesson(emptyProgress(), 'kings'))
    expect(changed.list[0]!.progress).toEqual(played)
    expect(changed.list[1]!.progress.lessons).toEqual(['kings'])
  })

  it('survive a round trip and damaged storage', () => {
    expect(parseProfiles(serializeProfiles(two()))).toEqual(two())
    expect(parseProfiles(null)).toEqual(noProfiles())
    expect(parseProfiles('{oops')).toEqual(noProfiles())
    expect(parseProfiles('[1,2]')).toEqual(noProfiles())
    const list = [{ id: 'p4', name: 'Mia', animal: '🐱' }, { id: 'p4', name: 'Twin', animal: '🐶' }, { id: 'p5', name: ' ', animal: '🐶' }, 7]
    expect(parseProfiles(JSON.stringify({ next: 2, list }))).toEqual({ next: 5, list: [{ id: 'p4', name: 'Mia', animal: '🐱', progress: emptyProgress() }] })
  })

  it('ask a child to tap their picture, or to add themselves when nobody is here yet', () => {
    expect(whoLine(noProfiles())).toBe('profiles.who.none')
    expect(whoLine(add(noProfiles(), 'Mia', '🐱'))).toBe('profiles.who')
    expect(whoLine(two())).toBe('profiles.who')
  })
})
