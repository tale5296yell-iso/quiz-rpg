import maou from '../assets/art/monsters/maou.webp'
import type { DisplayMode } from '../game/types.ts'
import { STORY_LABEL } from '../text/story.ts'
import { Ruby } from '../ui/components/Ruby.tsx'
import './castleChallenge.css'

// 曲の入りは帯が浮かぶ瞬間。短縮時も読む時間は残す。
const firstDuel = { duration: 3800, cue: 1330, short: false }
const again = { duration: 2400, cue: 480, short: true }
const still = { duration: 1900, cue: 0, short: true }

export function duelTiming(first: boolean, reduced: boolean) {
  return reduced ? still : first ? firstDuel : again
}

export function prepareChallenge(room: string | undefined) {
  for (const url of [room, maou]) if (url) new Image().src = url
}

type Props = {
  readonly mode: DisplayMode
  readonly title: string
  readonly room: string | undefined
}

export function CastleChallenge({ mode, title, room }: Props) {
  return (
    <div className="cq-challenge">
      <img className="cq-hall" src={room} alt="" />
      <div className="cq-stance">
        <img src={maou} alt="" />
      </div>
      <div className="cq-standard">
        <i aria-hidden="true">✦</i>
        <strong>
          <Ruby text={`${title}が`} mode={mode} />
        </strong>
        <b>
          <Ruby text={STORY_LABEL.challenge} mode={mode} />
        </b>
      </div>
    </div>
  )
}
