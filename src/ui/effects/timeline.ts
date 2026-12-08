// イベントの列を「表示の区切り（cue）」の列にする（design.md 8.8、M3 の 2.6）。純粋関数。
// cue は、その時点の敵の HP・主人公の HP・MP を持ち、再生中はその値を表示する
// （HP バーが「せいかい！」より先に減らないように）。弱点の欄・コンボ・レベルも、再生中は cue の値を出す
// （「じゃくてんは いきもの！」より先に弱点の欄が変わったり、「たおした！」の間にレベルが上がって見えたりしないように）。

import type { SaveV1 } from '../../data/saveSchema.ts'
import { at } from '../../game/array.ts'
import type { GameContext } from '../../game/context.ts'
import { isWeaknessKnown, playerStatus } from '../../game/save.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { OUTCOME } from '../../text/screens.ts'

export type CueKind =
  | 'appear'
  | 'bossAppear'
  | 'themeHint'
  | 'openingReady'
  | 'correct'
  | 'wrong'
  | 'special'
  | 'super'
  | 'opening'
  | 'attack'
  | 'weaknessHit'
  | 'weaknessRevealed'
  | 'enemyAttack'
  | 'comboReset'
  | 'heal'
  | 'miyaburu'
  | 'futatsukeshi'
  | 'defeated'
  | 'expGained'
  | 'levelUp'
  | 'monsterNote'
  | 'bossAhead'
  | 'playerDefeated'

/** 演出の効果（CSS のアニメーションに対応する） */
export type CueEffect = 'enemyHit' | 'playerHit' | 'flash' | 'heal' | 'none'

export type Cue = {
  readonly kind: CueKind
  /** ふりがな記法つきのメッセージ */
  readonly text: string
  /** 2行目（小さい字。経験値の cue の「次の レベルまで」、レベルアップの増えた最大値、説明文の弱点） */
  readonly sub: string | null
  readonly effect: CueEffect
  /** ダメージや回復の数字（浮かせて出す） */
  readonly amount: number | null
  readonly enemyHp: number
  readonly hp: number
  readonly mp: number
  /** 弱点が判明しているか（判明の cue から true） */
  readonly weaknessKnown: boolean
  readonly combo: number
  /** レベルと最大値（再生中は行動の前の値。レベルアップの cue から後の値） */
  readonly level: number
  readonly maxHp: number
  readonly maxMp: number
}

type Values = {
  enemyHp: number
  hp: number
  mp: number
  weaknessKnown: boolean
  combo: number
  level: number
  maxHp: number
  maxMp: number
}

/** コンボが途切れたことを cue にする、途切れる前のコンボの最小 */
const COMBO_RESET_CUE_MIN = 2

/**
 * 直前の行動の演出。prev は行動の前の save（null なら演出なし：再開やプレイヤーの切り替え）。
 * 戦闘のイベントがなければ空の列を返す。
 */
export function buildTimeline(prev: SaveV1 | null, next: SaveV1, ctx: GameContext): Cue[] {
  if (prev === null || next.events.length === 0) return []
  const run = next.run
  const playerName = next.profile.name
  const prevRun = prev.run
  const prevBattle = prevRun?.battle ?? null
  const monsterId = run?.battle?.monsterId ?? prevBattle?.monsterId
  const status = playerStatus(prev, ctx.balance)
  const values: Values = {
    enemyHp: prevBattle?.enemyHp ?? 0,
    hp: prevRun?.hp ?? run?.hp ?? 0,
    mp: prevRun?.mp ?? run?.mp ?? 0,
    weaknessKnown: monsterId === undefined ? false : isWeaknessKnown(prev, monsterId),
    combo: prevRun?.combo ?? 0,
    level: status.level,
    maxHp: status.maxHp,
    maxMp: status.maxMp,
  }
  const monster = monsterId === undefined ? undefined : ctx.index.monsterById.get(monsterId)
  const monsterName = monster?.name ?? ''
  const area = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  const cues: Cue[] = []
  const push = (
    kind: CueKind,
    text: string,
    effect: CueEffect = 'none',
    amount: number | null = null,
    sub: string | null = null,
  ) => cues.push({ kind, text, sub, effect, amount, ...values })
  const won = next.events.some((e) => e.type === 'enemyDefeated')
  const after = playerStatus(next, ctx.balance)
  const leveledUp = next.events.some((e) => e.type === 'levelUp')
  // ザコの勝利だけ、経験値・レベルアップ・説明文・ボスまでの残りを戦闘画面で見せる（D31）。
  // ボスの勝利と敗北は、勝利・敗北の画面に並べて出す（二重に出さない）
  const zakoWin = won && prevBattle !== null && !prevBattle.isBoss
  const genreName = (genre: keyof typeof GENRE_TEXT) => say(GENRE_TEXT[genre].name)

  for (const event of next.events) {
    switch (event.type) {
      case 'battleStart': {
        const started = ctx.index.monsterById.get(event.monsterId)
        values.enemyHp = started?.hp ?? 0
        values.hp = run?.hp ?? values.hp
        values.mp = run?.mp ?? values.mp
        values.weaknessKnown = isWeaknessKnown(prev, event.monsterId)
        values.combo = run?.combo ?? 0
        const name = started?.name ?? ''
        if (event.isBoss) push('bossAppear', say(BATTLE.bossAppear, { monster: name }), 'flash')
        else push('appear', say(BATTLE.appear, { monster: name }))
        const firstOfAttempt = run !== null && run.defeatedCount === 0
        const theme = area?.theme[0]
        if (!event.isBoss && !event.isTutorial && firstOfAttempt && theme !== undefined) {
          push('themeHint', say(BATTLE.themeHint, { genre: genreName(theme) }))
        }
        if (event.openingSpecial) push('openingReady', say(BATTLE.openingSpecial))
        break
      }
      case 'answered':
        // 正解ならコンボが増える。不正解のときは「コンボが とぎれた」で 0 にする
        if (event.correct) values.combo = event.comboAfter
        push(
          event.correct ? 'correct' : 'wrong',
          say(event.correct ? BATTLE.correct : BATTLE.wrong),
        )
        break
      case 'playerAttack': {
        if (event.kind === 'super') push('super', say(BATTLE.super), 'flash')
        else if (event.opening) push('opening', say(BATTLE.opening), 'flash')
        else if (event.kind === 'special') push('special', say(BATTLE.special), 'flash')
        values.enemyHp = event.enemyHpAfter
        push(
          'attack',
          say(BATTLE.attack, { name: playerName, damage: event.damage }),
          'enemyHit',
          event.damage,
        )
        if (event.weakness) push('weaknessHit', say(BATTLE.weaknessHit), 'flash')
        break
      }
      case 'weaknessRevealed':
        values.weaknessKnown = true
        if (event.by === 'answer' && monster !== undefined) {
          push(
            'weaknessRevealed',
            say(BATTLE.weaknessRevealed, { genre: genreName(monster.weakness) }),
          )
        }
        break
      case 'enemyAttack':
        values.hp = event.hpAfter
        push(
          'enemyAttack',
          say(BATTLE.enemyAttack, { monster: monsterName, damage: event.damage }),
          'playerHit',
          event.damage,
        )
        break
      case 'comboReset':
        values.combo = 0
        if (event.previous >= COMBO_RESET_CUE_MIN) push('comboReset', say(BATTLE.comboReset))
        break
      case 'spellCast': {
        const cost = ctx.balance.spells[event.spell].mpCost
        values.mp = Math.max(0, values.mp - cost)
        if (event.spell === 'iyashi') {
          values.hp += event.healed
          push('heal', say(BATTLE.heal, { hp: event.healed }), 'heal', event.healed)
        } else if (event.spell === 'miyaburu') {
          values.weaknessKnown = true
          push('miyaburu', say(BATTLE.miyaburu, { genre: genreName(event.genre) }), 'flash')
        } else {
          push('futatsukeshi', say(BATTLE.futatsukeshi))
        }
        break
      }
      case 'enemyDefeated': {
        const defeated = ctx.index.monsterById.get(event.monsterId)
        // 敵はとどめの結果表示で倒れた見た目になっているので、揺らさない（起き上がって見えないように）
        push('defeated', say(BATTLE.defeated, { monster: defeated?.name ?? '' }))
        break
      }
      case 'playerDefeated':
        push('playerDefeated', say(BATTLE.playerDefeated), 'playerHit')
        break
      case 'expGained':
        if (!zakoWin) break
        // レベルが上がるときは「次の レベルまで」を出さない（上がった後の値になり、直後のレベルアップと食い違う）
        push(
          'expGained',
          say(BATTLE.expGained, { exp: event.amount }),
          'none',
          null,
          leveledUp
            ? null
            : after.nextLevelExp === null
              ? say(OUTCOME.maxLevel)
              : say(OUTCOME.nextLevel, { exp: after.nextLevelExp - after.exp }),
        )
        break
      case 'levelUp': {
        if (!zakoWin) break
        // この cue からレベルと最大値が上がる。勝利のレベルアップは HP・MP も回復する（gainExp の heal）
        values.level = event.to
        values.maxHp += event.maxHpGain
        values.maxMp += event.maxMpGain
        values.hp = Math.min(values.maxHp, values.hp + event.maxHpGain)
        values.mp = Math.min(values.maxMp, values.mp + event.maxMpGain)
        push(
          'levelUp',
          say(BATTLE.levelUp, { level: event.to }),
          'flash',
          event.maxHpGain > 0 ? event.maxHpGain : null,
          say(OUTCOME.growth, { hp: event.maxHpGain, mp: event.maxMpGain }),
        )
        break
      }
      // 呪文・クリア（とボスの経験値・レベルアップ）は、勝利・敗北の画面に並べて出す。tip は吹き出しで出す
      default:
        break
    }
  }
  // ザコに勝ったとき：はじめて倒したなら説明文、そしてボスまでの残り（戦闘の間の画面の代わり。D31）
  if (zakoWin && monster !== undefined) {
    if ((prev.bestiary[monster.id]?.defeated ?? 0) === 0) {
      push(
        'monsterNote',
        monster.description,
        'none',
        null,
        isWeaknessKnown(next, monster.id)
          ? say(OUTCOME.weakness, { genre: genreName(monster.weakness) })
          : say(OUTCOME.weaknessUnknown),
      )
    }
    if (run !== null && area !== undefined) {
      const left = area.stageCount - run.defeatedCount
      push('bossAhead', left > 0 ? say(BATTLE.bossAhead, { n: left }) : say(BATTLE.bossNext))
    }
  }
  return cues
}

/** 再生の値（cue がなければ null） */
export function cueAt(cues: readonly Cue[], index: number): Cue | null {
  if (index < 0 || index >= cues.length) return null
  return at(cues, index)
}
