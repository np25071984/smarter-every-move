// Shows the screen the address asks for (`route.ts`), and the next one when it changes.

import { chessPlayScreen } from '../ui/chessPlay'
import { checkersHomeScreen, chessHomeScreen, homeScreen } from '../ui/home'
import type { Screen } from '../ui/layout'
import { CHESS_LESSONS } from '../chess/lessonCatalog'
import { LESSONS } from '../lessons/catalog'
import { chessLessonScreen } from '../ui/chessLessons'
import { chessPuzzleScreen } from '../ui/chessPuzzles'
import { lessonListScreen, lessonScreen } from '../ui/lessons'
import { opponentListScreen, practiceScreen } from '../ui/practice'
import { newProfileScreen, whoScreen } from '../ui/profiles'
import { puzzleScreen } from '../ui/puzzles'
import { pipArrives } from '../ui/panda'
import { stopSpeaking } from '../ui/voice'
import { parseRoute } from './route'
import { mustAskWhoIsPlaying } from './storage'

function screenFor(hash: string, render: () => void): Screen {
  const route = parseRoute(hash)
  // With two or more children on this browser, the first screen of a visit asks who is playing, then shows the one asked for.
  if (mustAskWhoIsPlaying() && route.screen !== 'who' && route.screen !== 'whoNew') return whoScreen(render, location.hash)
  switch (route.screen) {
    case 'who':
      return whoScreen(() => (location.hash = '#/'), '#/')
    case 'whoNew':
      return newProfileScreen()
    case 'checkers':
      return checkersHomeScreen()
    case 'checkersLessons':
      return lessonListScreen('checkers', LESSONS)
    case 'checkersLesson':
      return lessonScreen(route.id)
    case 'checkersOpponents':
      return opponentListScreen('checkers')
    case 'checkersPlay':
      return practiceScreen(route.level)
    case 'checkersPuzzle':
      return puzzleScreen(route.id) ?? checkersHomeScreen()
    case 'chess':
      return chessHomeScreen()
    case 'chessLessons':
      return lessonListScreen('chess', CHESS_LESSONS)
    case 'chessLesson':
      return chessLessonScreen(route.id) ?? lessonListScreen('chess', CHESS_LESSONS)
    case 'chessPuzzle':
      return chessPuzzleScreen(route.id) ?? chessHomeScreen()
    case 'chessOpponents':
      return opponentListScreen('chess')
    case 'chessPlay':
      return chessPlayScreen(route.level) ?? opponentListScreen('chess')
    case 'home':
      return homeScreen()
  }
}

export function startRouter(root: HTMLElement): void {
  let current: Screen | null = null
  const render = () => {
    current?.dispose?.()
    stopSpeaking()
    pipArrives()
    current = screenFor(location.hash, render)
    root.replaceChildren(current.element)
    window.scrollTo(0, 0)
  }
  window.addEventListener('hashchange', render)
  render()
}
