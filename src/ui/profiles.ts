// "Who is playing?" and the new player form, for children sharing one browser (docs/SPEC.md §5).

import { createProfile, deleteProfile, loadProfiles, mustAskWhoIsPlaying, pickProfile } from '../app/storage'
import { t } from '../i18n/text'
import { freeAnimals, NAME_MAX, whoLine, type Profile } from '../progress/profiles'
import { h } from './dom'
import { card, forgetGreetings } from './home'
import { button, page, type Screen } from './layout'
import { pagePip } from './panda'

/** Where a new player goes once added: the address the question interrupted, else home. */
let resume = '#/'

/** The children on this browser and a card to add one; picking a child calls `then`, adding one goes to `after`. */
export function whoScreen(then: () => void, after: string): Screen {
  resume = after
  const pip = pagePip()
  const element = h('div')
  let said: string | null = null
  const draw = () => {
    const profiles = loadProfiles()
    // Deleting the last child leaves no picture to tap, so Pip's line changes with it.
    const line = whoLine(profiles)
    if (line !== said) pip.say((said = line))
    const cards = h('nav', { class: 'cards players' }, ...profiles.list.map((p) => playerCard(p, then, draw)), card('#/who/new', '➕', t('profiles.add'), t('profiles.add.about')))
    // While the question must be answered, there is nowhere to go back to.
    const back = mustAskWhoIsPlaying() ? null : '#/'
    element.replaceChildren(page(t('profiles.title'), back, null, h('div', { class: 'home' }, cards)))
  }
  draw()
  return { element }
}

/** A child's card: tapping it picks the child; its small button asks before deleting them. */
function playerCard(profile: Profile, then: () => void, redraw: () => void): HTMLElement {
  const pick = h('button', { class: 'card', type: 'button' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, profile.animal), h('b', {}, profile.name))
  pick.addEventListener('click', () => {
    pickProfile(profile.id)
    forgetGreetings()
    then()
  })
  const remove = h('button', { class: 'remove', type: 'button', title: t('profiles.delete', { name: profile.name }), 'aria-label': t('profiles.delete', { name: profile.name }) }, '✕')
  const wrap = h('div', { class: 'player' }, pick, remove)
  remove.addEventListener('click', () => {
    wrap.replaceChildren(
      h(
        'div',
        { class: 'card ask' },
        h('span', { class: 'icon', 'aria-hidden': 'true' }, profile.animal),
        h('b', {}, t('profiles.delete.ask', { name: profile.name })),
        h(
          'div',
          { class: 'actions' },
          button('profiles.delete.no', redraw, 'primary'),
          button('profiles.delete.yes', () => {
            deleteProfile(profile.id)
            redraw()
          }),
        ),
      ),
    )
  })
  return wrap
}

/** The new player form: an animal no one has yet, and a name. */
export function newProfileScreen(): Screen {
  const pip = pagePip()
  pip.say('profiles.new')
  const animals = freeAnimals(loadProfiles())
  let animal = animals[0]!
  const choices = animals.map((a) => {
    const b = h('button', { class: 'animal', type: 'button', 'aria-pressed': String(a === animal) }, a)
    b.addEventListener('click', () => {
      animal = a
      for (const c of choices) c.setAttribute('aria-pressed', String(c === b))
    })
    return b
  })
  const name = h('input', { class: 'name', type: 'text', maxlength: NAME_MAX, autocomplete: 'off', 'aria-label': t('profiles.new.name') })
  const save = button(
    'profiles.new.save',
    () => {
      if (!createProfile(name.value, animal)) return name.focus()
      forgetGreetings()
      location.hash = resume
    },
    'primary',
  )
  name.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') save.click()
  })
  queueMicrotask(() => name.focus())
  const form = h(
    'div',
    { class: 'new-player' },
    h('h2', {}, t('profiles.new.animal')),
    h('div', { class: 'animals' }, ...choices),
    h('h2', {}, t('profiles.new.name')),
    name,
    h('div', { class: 'actions' }, save),
  )
  return { element: page(t('profiles.new.title'), '#/who', null, h('div', { class: 'home' }, form)) }
}
