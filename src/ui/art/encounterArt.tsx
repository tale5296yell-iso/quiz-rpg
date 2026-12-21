// 戦闘の写し（M28 の前の案B。docs/plans/M28-precache.md の 4.4）。
// 戦闘が始まったときに読めていなかった、先に保存しない絵は、その出会いの間は絵文字のまま（演出の途中で替わらない）。
// 出会いの間に失敗した物は足していき（増えるだけ）、次の出会いで取り直す。何を写すかは artLoadView.ts の純粋関数。
// 戦闘の外（地図・図鑑・仲間の窓）は、失敗の一覧をそのまま使い、電波が戻れば すぐ絵に戻る。

import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import { ART_URLS } from '../../data/load.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { GameContext } from '../../game/context.ts'
import { encounterBlocked, encounterKey, growBlocked } from '../view/artLoadView.ts'
import { deferredMonsterUrls } from '../view/deferredArt.ts'
import { decodedArtUrls, failedArtUrls, subscribeArt } from './preload.ts'

const BlockedContext = createContext<readonly string[] | null>(null)

/** 読めない物として扱う URL（戦闘の中は写し、外は失敗の一覧）。失敗の一覧が変わると描き直す */
export function useBlockedArt(): readonly string[] {
  const failed = useSyncExternalStore(subscribeArt, failedArtUrls, failedArtUrls)
  const inBattle = useContext(BlockedContext)
  return inBattle ?? failed
}

/** 戦闘（とその直後の画面）を包み、中の MonsterArt・MonsterFace に写しを渡す */
export function EncounterArt({
  save,
  ctx,
  children,
}: {
  readonly save: Save
  readonly ctx: GameContext
  readonly children: ReactNode
}) {
  // 失敗の一覧が変わったら写しに足す（写しは増えるだけ）
  const failed = useSyncExternalStore(subscribeArt, failedArtUrls, failedArtUrls)
  const deferred = useMemo(
    () => deferredMonsterUrls(ctx.content.areas, ctx.index.monsterById, ctx.content.art, ART_URLS),
    [ctx],
  )
  const key = encounterKey(save)
  // 戦闘と勝利画面は同じ位置のこの部品を使う。敗北などで離れた後は同じ敵との再戦でも取り直す
  const take = () => ({ key, blocked: encounterBlocked(deferred, decodedArtUrls(), failed) })
  const [snapshot, setSnapshot] = useState(take)
  const current = key !== null && key !== snapshot.key ? take() : snapshot
  const blocked = growBlocked(current.blocked, failed)
  if (current !== snapshot || blocked !== snapshot.blocked)
    setSnapshot({ key: current.key, blocked })
  return <BlockedContext.Provider value={blocked}>{children}</BlockedContext.Provider>
}
