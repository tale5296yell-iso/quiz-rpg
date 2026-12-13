// どの曲を鳴らすか（M11 の D3）。純粋。
// 画面と、演出の再生中の cue から決める。勝ち負けで無音にするのは phase ではなく cue の種類で決める
// （phase は行動を決めた瞬間に won/lost になり、最初の cue の「せいかい！」のときにもう変わっているので、
// phase で決めると曲が先に消えて結果が分かってしまう。エンジニア役の必須）。
// エリアの曲（道中）とザコの戦闘の曲は分ける（M11 でユーザーが決めた。戦闘の曲は全エリアで共通）。

import type { Save } from '../../../data/saveSchema.ts'
import type { Cue } from '../../effects/timeline.ts'
import type { Screen } from '../../state/screen.ts'
import { AREA_TRACKS, type TrackId } from './tracks.ts'

export type BgmChoice = {
  readonly id: TrackId
  /** 入りを遅らせる（ボスの登場のうなり、クリアのファンファーレの後に入る） */
  readonly delayMs: number
} | null

/** ボスの登場の効果音（低いうなり 0.7 秒）の後に、ボスの曲を入れる */
export const BOSS_BGM_DELAY_MS = 800
/** ボスの勝利のファンファーレ（約 1.05 秒）の後に、クリアの曲を入れる */
export const CLEAR_BGM_DELAY_MS = 1300

const play = (id: TrackId, delayMs = 0): BgmChoice => ({ id, delayMs })

export function bgmOf(
  screen: Screen,
  save: Save | null,
  cue: Cue | null,
  /** ステージ一覧のエリア（AppState の stageAreaId） */
  stageAreaId: string | null = null,
): BgmChoice {
  switch (screen) {
    case 'title':
    case 'select':
    case 'create':
      return play('title')
    case 'map':
    case 'afterClear':
    case 'status':
    case 'zukan':
    case 'companions':
      return play('map')
    // ステージ一覧は、そのエリアの曲（エリアに入った気分を出す。いその指摘 2026-12-11。M13 の D4 では地図の曲だった）。
    case 'stages': {
      const area = stageAreaId === null ? undefined : AREA_TRACKS[stageAreaId]
      return play(area ?? 'map')
    }
    // ステージクリアからは、そのエリアの曲。この画面の上に次の道中や笛の会話が出るので、戦闘の曲のままだと
    // 道を歩きだすまで残ってしまう（いその指摘 2026-12-14。M13 の D4 では戦闘の曲のままだった）
    case 'stageClear': {
      const area = AREA_TRACKS[save?.run?.areaId ?? '']
      return play(area ?? 'map')
    }
    case 'defeat':
      return null
    case 'victory':
    case 'interlude':
    case 'battle': {
      const run = save?.run ?? null
      if (run === null) return null
      const area = AREA_TRACKS[run.areaId]
      const battle = run.battle
      const isBoss = battle?.isBoss === true
      if (screen === 'victory') {
        if (isBoss) return play('clear', CLEAR_BGM_DELAY_MS)
        // ザコに勝って呪文を覚えた画面は、戦闘の曲のまま
        return play('battle')
      }
      // 道中の再開の画面はエリアの曲
      if (screen === 'interlude' || battle === null) return area === undefined ? null : play(area)
      if (cue !== null) {
        switch (cue.kind) {
          // 歩く間はエリアの曲（道中。M11 でユーザーが決めた：歩きを 3 秒にし、出会いから戦闘の曲。ボスの手前の歩きも同じ）
          case 'walkIn':
          case 'walk':
          case 'walkBoss':
            return area === undefined ? null : play(area)
          // 出会いの「！」から戦闘の曲
          case 'encounter':
            return play('battle')
          // すみかに ふみこむ瞬間は無音（ボスの登場の前の「ため」）
          case 'lair':
            return null
          case 'bossAppear':
            return play('boss', BOSS_BGM_DELAY_MS)
          // ボスを倒した・負けた cue で消す（勝利・敗北の音を聞かせる）。ザコを倒したときは戦闘の曲のまま
          case 'defeated':
            if (isBoss) return null
            break
          case 'playerDefeated':
            return null
          default:
            break
        }
      }
      return play(isBoss ? 'boss' : 'battle')
    }
  }
}
