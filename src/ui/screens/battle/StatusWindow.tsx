// なかまの帯（M19 の D11。いその要望で、敵のすぐ下・メッセージの窓の上に置く）：仲間の顔と、いその［スキル］。
// 敵は上の舞台をひとりじめし、帯は舞台に重ねない。いそ は HP・MP・レベルを持たない（N1・N3・N6）。
// ［スキル］には、いま使える いそのスキルの数を札で添える（待ちの残りは窓の中で見せる。U2）。
// スキルの窓・顔を押した窓は、帯の下（メッセージの窓とボタンの上）に重ねて開く。

import type { ReactNode } from 'react'
import { toPlainText } from '../../../data/furigana.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { Icon } from '../../components/Icon.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import type { Cue } from '../../effects/timeline.ts'
import type { BattleView } from '../../view/battleView.ts'
import { StatusFx } from './BattleFx.tsx'

type Props = {
  readonly view: BattleView
  /** 仲間の顔の欄（PartyRow） */
  readonly party: ReactNode
  readonly cue: Cue | null
  readonly cueIndex: number
  readonly mode: DisplayMode
  readonly boss: boolean
  readonly spellsGlow: boolean
  readonly onSpells: () => void
  /** スキルの窓・顔を押した窓（開いているとき。帯の下に重ねる） */
  readonly sheet: ReactNode
}

export function StatusWindow({
  view,
  party,
  cue,
  cueIndex,
  mode,
  boss,
  spellsGlow,
  onSpells,
  sheet,
}: Props) {
  const playing = cue !== null
  // まもりのたて（再生中は cue の値。張った cue・防いだ cue に合わせて出し入れする。M15 の D2）
  const shield = cue?.shield ?? view.shield
  const ready = view.spells.filter((s) => s.castable).length
  return (
    <div className="status-wrap">
      <Window className={`status pband ${shield ? 'status-shield' : ''}`} boss={boss}>
        {party}
        <button
          type="button"
          className={`abtn pband-skill ${spellsGlow ? 'q-glow q-glow-green' : ''}`}
          data-ally-received={cue?.ally?.spellBoost || undefined}
          disabled={playing || view.spells.length === 0}
          onClick={onSpells}
          aria-label={`${toPlainText(say(BATTLE.spells))} ${toPlainText(say(BATTLE.skillCount, { n: ready }))}`}
        >
          <Icon name="spell" />
          <Ruby text={say(BATTLE.spells)} mode={mode} />
          {ready > 0 ? (
            <b className="pband-count" aria-hidden="true">
              {ready}
            </b>
          ) : null}
        </button>
        <StatusFx cue={cue} cueIndex={cueIndex} />
      </Window>
      {view.retryRate !== null ? (
        <span className="retry-rate chip" role="status">
          <Icon name="power" />
          <Ruby text={say(BATTLE.attackRate, { rate: view.retryRate })} mode={mode} />
        </span>
      ) : null}
      {sheet}
    </div>
  )
}
