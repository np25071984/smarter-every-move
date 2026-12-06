// The address picks the screen: #/lessons, #/lesson/<id>, #/play, #/play/<level>, #/puzzles, #/puzzle/<id>.

import { homeScreen } from '../ui/home'
import type { Screen } from '../ui/layout'
import { lessonListScreen, lessonScreen } from '../ui/lessons'
import { opponentListScreen, practiceScreen } from '../ui/practice'
import { puzzleHomeScreen, puzzleScreen } from '../ui/puzzles'
import { stopSpeaking } from '../ui/voice'

function screenFor(hash: string): Screen {
  const [section = '', id = ''] = hash.replace(/^#\/?/, '').split('/')
  switch (section) {
    case 'lessons':
      return lessonListScreen()
    case 'lesson':
      return lessonScreen(id)
    case 'play':
      return id ? practiceScreen(id) : opponentListScreen()
    case 'puzzles':
      return puzzleHomeScreen()
    case 'puzzle':
      return puzzleScreen(id)
    default:
      return homeScreen()
  }
}

export function startRouter(root: HTMLElement): void {
  let current: Screen | null = null
  const render = () => {
    current?.dispose?.()
    stopSpeaking()
    current = screenFor(location.hash)
    root.replaceChildren(current.element)
    window.scrollTo(0, 0)
  }
  window.addEventListener('hashchange', render)
  render()
}
