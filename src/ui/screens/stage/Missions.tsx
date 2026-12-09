// ミッションの王冠（M13 の 7.2）。ステージ一覧のカード・選んだカードの下のミッション、ステージクリア・エリアクリアの画面で使う。
// ミッションはステージごとに3つ（テーマは9つから当てはめる。コンテンツの areas.json）。
// 取った王冠は金、まだの王冠は暗い輪郭だけ（色だけでなく、塗りと輪郭の形でも分ける）。

import type { CSSProperties } from 'react'
import type { Save } from '../../../data/saveSchema.ts'
import type { Mission } from '../../../data/schema.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { STAGE } from '../../../text/screens.ts'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import type { MissionView } from '../../view/stageView.ts'

type Mode = Save['profile']['display']

/** ミッションの文 */
export function missionText(mission: Mission): string {
  switch (mission.kind) {
    case 'noMiss':
      return say(STAGE.missionNoMiss)
    case 'quick':
      return say(STAGE.missionQuick, { n: mission.questions })
    case 'combo':
      return say(STAGE.missionCombo, { n: mission.combo })
    case 'weakness':
      return say(STAGE.missionWeakness, { n: mission.count })
    case 'stars':
      return say(STAGE.missionStars, { s: mission.stars, n: mission.count })
    case 'genre':
      return say(STAGE.missionGenre, {
        genre: say(GENRE_TEXT[mission.genre].name),
        n: mission.count,
      })
    case 'variety':
      return say(STAGE.missionVariety, { n: mission.count })
    case 'special':
      return say(STAGE.missionSpecial, { n: mission.count })
    case 'keepHp':
      return say(STAGE.missionKeepHp)
  }
}

/** 王冠1つ */
export function Crown({ done }: { readonly done: boolean }) {
  return (
    <span className={`crown ${done ? 'crown-done' : 'crown-empty'}`}>
      <Icon name="crown" />
    </span>
  )
}

/** カードの右の王冠3つ */
export function CrownRow({ missions }: { readonly missions: readonly MissionView[] }) {
  return (
    <span className="crown-row" aria-hidden="true">
      {missions.map((m, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: ミッションの並びは変わらない
        <Crown key={i} done={m.done} />
      ))}
    </span>
  )
}

/** 王冠の数の読み上げ */
export function crownsLabel(missions: readonly MissionView[]): string {
  return say(STAGE.crownsLabel, { n: missions.filter((m) => m.done).length })
}

/**
 * ミッションの一覧（王冠と文を1行ずつ）。選んだカードの下と、クリアの画面で使う。
 * クリアの画面では、新しく取った王冠に「ゲット！」
 */
export function MissionList({
  missions,
  mode,
  className = '',
  style,
}: {
  readonly missions: readonly MissionView[]
  readonly mode: Mode
  readonly className?: string
  readonly style?: CSSProperties
}) {
  return (
    <ul className={`mission-list ${className}`} style={style}>
      {missions.map((m, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: ミッションの並びは変わらない
        <li key={i} className={m.done ? 'mission-done' : ''}>
          <Crown done={m.done} />
          <span className="mission-text ruby-lines">
            <Ruby text={missionText(m.mission)} mode={mode} />
          </span>
          {m.isNew ? (
            <em className="clr-new">
              <Ruby text={say(STAGE.missionNew)} mode={mode} />
            </em>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
