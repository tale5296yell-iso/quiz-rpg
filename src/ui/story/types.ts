// 物語（M22）の差し込み口の型。実体は src/story/（物語を入れた版だけが動的 import で読む。docs/plans/M22.md の D1）。
// 本番の版では StoryUi が null のままで、各画面は今までの形で出る。ここには型だけを置く。

import type { ComponentType } from 'react'
import type { Area } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import type { DisplayMode } from '../../game/types.ts'
import type { GuardOptions } from '../effects/useInputGuard.ts'
import type { MapBackdrop, MapLayout, SpotView } from '../view/mapView.ts'
import type { StoryScene, TalkerOf } from '../view/storyView.ts'

/** 入力止め（App の guard と同じ形） */
export type StoryGuard = (fn: () => void, options?: GuardOptions) => () => void

export type StorySceneProps = {
  readonly scene: StoryScene
  /** 物語の一覧には、会話の下に重ねる戦闘画面がない */
  readonly gallery?: boolean
  readonly sound?: boolean
  readonly startAt?: number
  /** 魔王の初勝利から続くときだけ。手元の絵が広間を覆ったら、背後の勝利画面を外す。 */
  readonly onVictoryShown?: () => void
  readonly ctx: GameContext
  readonly mode: DisplayMode
  readonly guard: StoryGuard
  /** 初戦前の手紙を閉じた時点で読了を保存する */
  readonly onLetterRead?: () => void
  /** その絵を見たか（途中でやめた続きから始める。渡さなければ最初から） */
  readonly seenArt?: (art: string) => boolean
  /** 物語の1枚絵が出た */
  readonly onArt?: (art: string) => void
  /** かけらが入る前と後の、笛の星の満ち具合（渡さなければ、見本の値） */
  readonly star?: { readonly from: number; readonly to: number }
  /** 最後まで見た・飛ばした（手紙のある場面は、手紙を閉じた後） */
  readonly onDone: () => void
}

export type MapArrivalProps = {
  /** 着いた土地（はじまりの森） */
  readonly area: Area
  readonly ctx: GameContext
  readonly mode: DisplayMode
  /** 演出が終わった・途中で押された */
  readonly onDone: () => void
}

export type MapJoinProps = {
  readonly backdrop: MapBackdrop
  readonly layout: MapLayout
  /** 入り口（道の順） */
  readonly spots: readonly SpotView[]
  /** もらった地図の土地 */
  readonly areaId: string
  /** 地図の幅（px） */
  readonly width: number
  /** つながり終わった・途中で押された */
  readonly onDone: () => void
}

export type WhistleStarProps = {
  /** 星が満ちている割合（0〜1。1 なら光る） */
  readonly fill: number
  /** 満ちる動きを始める割合（なければ動かさない） */
  readonly from?: number
  readonly className?: string
}

export type LetterBookProps = {
  /** 受け取った手紙（章の順） */
  readonly letters: readonly { readonly areaId: string; readonly unread: boolean }[]
  /** 次の1通を「？」の封筒で見せるか */
  readonly more: boolean
  readonly ctx: GameContext
  readonly mode: DisplayMode
  readonly guard: StoryGuard
  /** 手紙を読み終えた（閉じた） */
  readonly onRead: (areaId: string) => void
  readonly onClose: () => void
}

/** 物語の部品と文（src/story/index.tsx が作る） */
export type StoryUi = {
  readonly castleStrike?: string
  readonly storyPictures: Readonly<Record<string, readonly string[]>>
  /** プロローグの曲を先に作っておく（プレイヤーを作る画面で呼ぶ） */
  readonly prepare: () => void
  /** ぬしと初めて話す曲を先に作っておく（戦闘の間に呼ぶ） */
  readonly prepareMeet: () => void
  /** その場面の文があるか（なければ場面を出さない） */
  readonly has: (scene: StoryScene) => boolean
  /** 道中で話すモンスター（その子を最初の相手にし、勝った後に話す） */
  readonly talker: TalkerOf
  /** 手紙があるエリアか */
  readonly hasLetter: (areaId: string) => boolean
  /** 場面（プロローグ・エリアの入り口・道中・知恵比べ・ぬしの前） */
  readonly Scene: ComponentType<StorySceneProps>
  /** プロローグの終わりから地図へ */
  readonly MapArrival: ComponentType<MapArrivalProps>
  /** もらった地図の紙を、いまの地図につなげる（地図の絵の上に重ねる） */
  readonly MapJoin: ComponentType<MapJoinProps>
  /** 手紙の一覧 */
  readonly LetterBook: ComponentType<LetterBookProps>
  /** 笛の絵と、胸の星 */
  readonly WhistleStar: ComponentType<WhistleStarProps>
  /** ぬしと勝負する間の、部屋の絵（話の間に夜になった ぬしだけ。なければ null で、いつもの部屋） */
  readonly bossRoom: (areaId: string) => string | null
  /** 笛を思い出す窓の文（今の母の窓を置き換える） */
  readonly giftText: { readonly title: string; readonly line: string }
  /** 1回目の笛の結果の案内（星がまた光ったか・あと何こか） */
  readonly firstGuide: (full: boolean, need: number) => string
  /** はじめてのクリアの後、地図の上の札の見出しとボタン（もらった地図をつなげる。なければ null） */
  readonly mapCard: (areaId: string) => { readonly title: string; readonly button: string } | null
  /** 図鑑の「お父さんの書き込み」（なければ null） */
  readonly zukanNote: (baseId: string) => string | null
  /** 画面の小さな見出し */
  readonly labels: {
    readonly zukanNote: string
    readonly letters: string
    readonly unread: string
    readonly prologue: string
    readonly prologueSub: string
  }
}
