// What the address asks for, as a value the router turns into a screen. Pure, so it is tested without a page.

export type Route =
  | { screen: 'home' }
  | { screen: 'checkers' }
  | { screen: 'checkersLessons' }
  | { screen: 'checkersLesson'; id: string }
  | { screen: 'checkersOpponents' }
  | { screen: 'checkersPlay'; level: string }
  | { screen: 'checkersPuzzle'; id: string }
  | { screen: 'chess' }
  | { screen: 'chessLessons' }
  | { screen: 'chessLesson'; id: string }
  | { screen: 'chessOpponents' }
  | { screen: 'chessPuzzle'; id: string }
  | { screen: 'chessPlay'; level: string }
  | { screen: 'who' }
  | { screen: 'whoNew' }

/** Reads `#/<game>/<section>/<id>`. The checkers addresses from before chess, such as `#/play/owl`, still lead to checkers. */
export function parseRoute(hash: string): Route {
  let parts = hash.replace(/^#\/?/, '').split('/')
  if (['lessons', 'lesson', 'play', 'puzzle'].includes(parts[0]!)) parts = ['checkers', ...parts]
  const [game = '', section = '', id = ''] = parts
  if (game === 'checkers') {
    if (section === 'lessons') return { screen: 'checkersLessons' }
    if (section === 'lesson') return { screen: 'checkersLesson', id }
    if (section === 'play') return id ? { screen: 'checkersPlay', level: id } : { screen: 'checkersOpponents' }
    if (section === 'puzzle') return { screen: 'checkersPuzzle', id }
    return { screen: 'checkers' }
  }
  if (game === 'chess') {
    if (section === 'lessons') return { screen: 'chessLessons' }
    if (section === 'lesson') return { screen: 'chessLesson', id }
    if (section === 'play') return id ? { screen: 'chessPlay', level: id } : { screen: 'chessOpponents' }
    if (section === 'puzzle') return { screen: 'chessPuzzle', id }
    return { screen: 'chess' }
  }
  if (game === 'who') return section === 'new' ? { screen: 'whoNew' } : { screen: 'who' }
  return { screen: 'home' }
}
