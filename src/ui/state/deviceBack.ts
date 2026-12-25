import type { AppAction } from './appState.ts'
import type { Screen } from './screen.ts'

/** 窓がないときだけ使う。戦闘を進めたり、撤退や勝敗を確定したりしない。 */
export function deviceBackAction(screen: Screen, now: number): AppAction | null {
  switch (screen) {
    case 'select':
    case 'create':
      return { type: 'navigate', route: 'title', now }
    case 'map':
      return { type: 'navigate', route: 'select', now }
    case 'stages':
    case 'status':
    case 'zukan':
    case 'companions':
      return { type: 'navigate', route: 'map', now }
    case 'battle':
    case 'interlude':
      return { type: 'settings', open: true, now }
    case 'title':
    case 'afterClear':
    case 'stageClear':
    case 'victory':
    case 'defeat':
      return null
  }
}
