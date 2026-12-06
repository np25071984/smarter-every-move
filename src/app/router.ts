// The address picks the screen: #/ picks the game; #/checkers/lessons, #/checkers/lesson/<id>, #/checkers/play[/<level>],
// #/checkers/puzzle/<id>; #/chess, #/chess/play[/<level>].

import { chessPlayScreen } from '../ui/chessPlay'
import { checkersHomeScreen, chessHomeScreen, homeScreen } from '../ui/home'
import type { Screen } from '../ui/layout'
import { lessonListScreen, lessonScreen } from '../ui/lessons'
import { opponentListScreen, practiceScreen } from '../ui/practice'
import { puzzleScreen } from '../ui/puzzles'
import { stopSpeaking } from '../ui/voice'

function screenFor(hash: string): Screen {
  const [game = '', section = '', id = ''] = hash.replace(/^#\/?/, '').split('/')
  if (game === 'checkers') {
    switch (section) {
      case 'lessons':
        return lessonListScreen()
      case 'lesson':
        return lessonScreen(id)
      case 'play':
        return id ? practiceScreen(id) : opponentListScreen('checkers')
      case 'puzzle':
        return puzzleScreen(id) ?? checkersHomeScreen()
      default:
        return checkersHomeScreen()
    }
  }
  if (game === 'chess') {
    if (section === 'play') return (id && chessPlayScreen(id)) || opponentListScreen('chess')
    return chessHomeScreen()
  }
  return homeScreen()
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
