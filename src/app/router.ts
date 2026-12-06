// The address picks the screen: #/lessons, #/lesson/<id>, #/play, #/play/<level>, #/puzzle/<id>, #/chess/play/<level>.

import { chessPlayScreen } from '../ui/chessPlay'
import { homeScreen } from '../ui/home'
import type { Screen } from '../ui/layout'
import { lessonListScreen, lessonScreen } from '../ui/lessons'
import { opponentListScreen, practiceScreen } from '../ui/practice'
import { puzzleScreen } from '../ui/puzzles'
import { stopSpeaking } from '../ui/voice'

function screenFor(hash: string): Screen {
  const [section = '', id = '', more = ''] = hash.replace(/^#\/?/, '').split('/')
  switch (section) {
    case 'chess':
      return (id === 'play' && chessPlayScreen(more)) || homeScreen()
    case 'lessons':
      return lessonListScreen()
    case 'lesson':
      return lessonScreen(id)
    case 'play':
      return id ? practiceScreen(id) : opponentListScreen()
    case 'puzzle':
      return puzzleScreen(id) ?? homeScreen()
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
