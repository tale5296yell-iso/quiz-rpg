// イベントの列を「表示の区切り（cue）」の列にする（design.md 8.8、M3 の 2.6）。純粋関数。
// cue は、その時点の敵の HP・主人公の HP・MP を持ち、再生中はその値を表示する
// （HP バーが「せいかい！」より先に減らないように）。弱点の欄・コンボ・レベルも、再生中は cue の値を出す
// （「じゃくてんは いきもの！」より先に弱点の欄が変わったり、「たおした！」の間にレベルが上がって見えたりしないように）。
// ひっさつ のゲージと ため も同じ（「せいかい！」より先にゲージが動かないように。M7 の D13）。

import type { Save } from '../../data/saveSchema.ts'
import { at } from '../../game/array.ts'
import type { GameContext } from '../../game/context.ts'
import { isWeaknessKnown, playerStatus } from '../../game/save.ts'
import { isRareMonster } from '../../game/stages.ts'
import type { AttackKind, PreparedKind } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { encounterLineOf, FIELD, walkLinesOf } from '../../text/field.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { hinotamaBoost } from '../view/battleView.ts'
import { walkLineIndex } from '../view/fieldView.ts'

export type CueKind =
  // 道中（M10 の D2）：次の戦闘の頭に、歩く → 出会う（ボスは すみかに ふみこむ）
  | 'walkIn'
  | 'walk'
  | 'walkBoss'
  | 'encounter'
  | 'lair'
  | 'appear'
  | 'bossAppear'
  | 'correct'
  | 'wrong'
  | 'special'
  | 'hinotamaHit'
  | 'specialPrepared'
  | 'hinotamaCast'
  | 'preparedLost'
  | 'attack'
  | 'weaknessHit'
  | 'weaknessRevealed'
  | 'enemyAttack'
  // ボスの ためる攻撃とたて（M15 の D2）：ためる番・つよい こうげき・たてで防いだ・たてを張った
  | 'enemyCharge'
  | 'enemyStrong'
  | 'shieldBlock'
  | 'shieldCast'
  | 'yobinaoshi'
  | 'heal'
  | 'miyaburu'
  | 'futatsukeshi'
  | 'defeated'
  | 'playerDefeated'

/** 演出の効果（CSS のアニメーションに対応する） */
export type CueEffect = 'enemyHit' | 'playerHit' | 'flash' | 'heal' | 'none'

export type Cue = {
  readonly kind: CueKind
  /** ふりがな記法つきのメッセージ */
  readonly text: string
  readonly effect: CueEffect
  /** ダメージや回復の数字（浮かせて出す） */
  readonly amount: number | null
  readonly enemyHp: number
  readonly hp: number
  readonly mp: number
  /** 弱点が判明しているか（判明の cue から true） */
  readonly weaknessKnown: boolean
  readonly combo: number
  /** ひっさつ のゲージと ため */
  readonly gauge: number
  readonly prepared: PreparedKind | null
  /** まもりのたてが立っている・ボスが ためている（札と主人公の欄の印。M15 の D2） */
  readonly shield: boolean
  readonly charging: boolean
  /** レベルと最大値（再生中は行動の前の値。レベルアップの cue から後の値） */
  readonly level: number
  readonly maxHp: number
  readonly maxMp: number
  /** 攻撃の種類（attack の cue だけ。斬り線・火の玉の出し分けに使う） */
  readonly attackKind: AttackKind | null
  /** コンボの ほめる表示（「N れんぞく せいかい！」。正解の cue で、しきい値のときだけ。M9 の D13） */
  readonly praise: number | null
  /** 文字送りで出す（見出しと手応えの中心の cue は一度に出す。M9 の D3） */
  readonly typed: boolean
  /** 相手がエリアのレアモンスター（金の「！」・きらめき・あらわれた の文と音。M16 の D3） */
  readonly rare: boolean
}

type Values = {
  enemyHp: number
  hp: number
  mp: number
  weaknessKnown: boolean
  combo: number
  gauge: number
  prepared: PreparedKind | null
  shield: boolean
  charging: boolean
  level: number
  maxHp: number
  maxMp: number
}

/** 道中の cue（全面に道を出す。1回のタップでまとめて飛ばす。M10 の D2・D3） */
export const FIELD_CUES: readonly CueKind[] = ['walkIn', 'walk', 'walkBoss', 'encounter', 'lair']

export function isFieldCue(kind: CueKind): boolean {
  return FIELD_CUES.includes(kind)
}

/** 文字送りで出さない cue（見出しと、手応えの中心の大きな文字） */
const UNTYPED: ReadonlySet<CueKind> = new Set<CueKind>([
  // 道の cue は1回のタップでまとめて飛ばすので、文字送りにしない（M10 の D3）
  ...FIELD_CUES,
  'correct',
  'wrong',
  'special',
  'hinotamaHit',
  'specialPrepared',
  'weaknessHit',
  'bossAppear',
])

/** コンボの ほめる表示を出すしきい値（3・5・10、10 から先は5ごと。M9 の D13） */
export const COMBO_PRAISE_AT: readonly number[] = [3, 5, 10]
export const COMBO_PRAISE_EVERY = 5

/** そのコンボで ほめる表示を出すか */
export function isComboPraise(combo: number): boolean {
  if (COMBO_PRAISE_AT.includes(combo)) return true
  const last = COMBO_PRAISE_AT[COMBO_PRAISE_AT.length - 1] ?? 0
  return combo > last && (combo - last) % COMBO_PRAISE_EVERY === 0
}

/**
 * 直前の行動の演出。prev は行動の前の save（null なら演出なし：再開やプレイヤーの切り替え）。
 * 戦闘のイベントがなければ空の列を返す。
 */
export function buildTimeline(prev: Save | null, next: Save, ctx: GameContext): Cue[] {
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
    gauge: prevRun?.gauge ?? run?.gauge ?? 0,
    prepared: prevBattle?.prepared ?? null,
    shield: prevBattle?.shield ?? false,
    charging: prevBattle?.charging ?? false,
    level: status.level,
    maxHp: status.maxHp,
    maxMp: status.maxMp,
  }
  const monster = monsterId === undefined ? undefined : ctx.index.monsterById.get(monsterId)
  const monsterName = monster?.name ?? ''
  const runArea = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  const rareOf = (id: string) => runArea !== undefined && isRareMonster(runArea, id)
  let rare = monsterId !== undefined && rareOf(monsterId)
  const cues: Cue[] = []
  const push = (
    kind: CueKind,
    text: string,
    effect: CueEffect = 'none',
    amount: number | null = null,
    extra: { readonly attackKind?: AttackKind; readonly praise?: number } = {},
  ) =>
    cues.push({
      kind,
      text,
      effect,
      amount,
      ...values,
      attackKind: extra.attackKind ?? null,
      praise: extra.praise ?? null,
      typed: !UNTYPED.has(kind),
      rare,
    })
  // ザコに勝ったら演出は流さず、戦闘画面のメッセージ欄に結果をまとめて出す（倒した・経験値・レベルアップ・
  // ボスまでの残り。M3 の D31・10.10。1つずつ流れるより、一度に見て［次へ］で進む方が分かりやすい）
  const zakoWin =
    prevBattle !== null && !prevBattle.isBoss && next.events.some((e) => e.type === 'enemyDefeated')
  if (zakoWin) return []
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
        values.gauge = run?.gauge ?? 0
        values.prepared = null
        values.shield = false
        values.charging = false
        rare = rareOf(event.monsterId)
        const name = started?.name ?? ''
        // 道中（M10 の D2）：battleStart は、いつもフィールドを歩いてきた後（自動の［すすむ］か、再開の［すすむ］）
        const walkedIndex = run?.defeatedCount ?? 0
        const areaName = run === null ? '' : (ctx.index.areaById.get(run.areaId)?.name ?? '')
        if (event.isBoss) {
          push('walkBoss', say(FIELD.walkBoss))
          push('lair', say(FIELD.lair), 'flash')
        } else {
          const areaId = run?.areaId ?? ''
          const lines = walkLinesOf(areaId)
          const stageIndex = run?.stageIndex ?? 0
          const stageName =
            run === null ? '' : (ctx.index.areaById.get(run.areaId)?.stages[stageIndex]?.name ?? '')
          // 最初の歩き：ステージ1は「エリアに やってきた」、2 からは「ステージの名前に たどりついた」（M16 の実機の指摘）
          if (walkedIndex === 0)
            push(
              'walkIn',
              stageIndex === 0 || stageName === ''
                ? say(FIELD.walkIn, { area: areaName })
                : say(FIELD.walkStage, { stage: stageName }),
            )
          else
            push(
              'walk',
              say(lines[walkLineIndex(walkedIndex, stageIndex, lines.length)] ?? FIELD.walk0),
            )
          push('encounter', say(encounterLineOf(areaId)), 'flash')
        }
        if (event.isBoss) push('bossAppear', say(BATTLE.bossAppear, { monster: name }), 'flash')
        else push('appear', say(rare ? BATTLE.rareAppear : BATTLE.appear, { monster: name }))
        // エリアのテーマの一言（「○○に 弱い モンスターが 多いらしい…」）は出さない（ユーザーの指摘で外した、2026-12-09）
        break
      }
      case 'answered':
        // 正解ならコンボが増える。不正解のときは「コンボが とぎれた」で 0 にする
        if (event.correct) values.combo = event.comboAfter
        push(
          event.correct ? 'correct' : 'wrong',
          say(event.correct ? BATTLE.correct : BATTLE.wrong),
          'none',
          null,
          event.correct && isComboPraise(event.comboAfter) ? { praise: event.comboAfter } : {},
        )
        break
      case 'playerAttack': {
        if (event.kind === 'special') push('special', say(BATTLE.special), 'flash')
        else if (event.kind === 'hinotama') push('hinotamaHit', say(BATTLE.hinotamaHit), 'flash')
        values.prepared = null
        values.enemyHp = event.enemyHpAfter
        push('attack', say(BATTLE.attack, { name: playerName }), 'enemyHit', event.damage, {
          attackKind: event.kind,
        })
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
        values.charging = false
        if (event.shielded) {
          // たてで防いだ（敵は前に出るが、HP は減らない。毎回出す。M15 の D2）
          values.shield = false
          push('shieldBlock', say(BATTLE.shieldBlock))
        } else {
          push(
            event.charged ? 'enemyStrong' : 'enemyAttack',
            say(event.charged ? BATTLE.enemyStrong : BATTLE.enemyAttack, { monster: monsterName }),
            'playerHit',
            event.damage,
          )
        }
        break
      case 'enemyCharge':
        values.charging = true
        push('enemyCharge', say(BATTLE.enemyCharge, { monster: monsterName }))
        break
      case 'gaugeChanged':
        values.gauge = event.to
        break
      case 'specialPrepared':
        values.prepared = 'special'
        push('specialPrepared', say(BATTLE.specialPrepared), 'flash')
        break
      case 'preparedLost':
        values.prepared = null
        push(
          'preparedLost',
          say(event.prepared === 'special' ? BATTLE.specialLost : BATTLE.hinotamaLost),
        )
        break
      case 'comboReset':
        // 戦闘中はコンボの数字を出さないので、途切れたことも言わない（M9 の D13）
        values.combo = 0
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
        } else if (event.spell === 'hinotama') {
          values.prepared = 'hinotama'
          push(
            'hinotamaCast',
            say(BATTLE.hinotamaCast, { boost: hinotamaBoost(ctx.balance) }),
            'flash',
          )
        } else if (event.spell === 'mamorinotate') {
          values.shield = true
          push('shieldCast', say(BATTLE.shieldCast), 'flash')
        } else if (event.spell === 'yobinaoshi') {
          push('yobinaoshi', say(BATTLE.yobinaoshi), 'flash')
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
      // 経験値・レベルアップ・呪文・クリアは、勝利・敗北の画面（ザコはメッセージ欄）に並べて出す。tip は吹き出しで出す
      default:
        break
    }
  }
  return cues
}

/** 再生の値（cue がなければ null） */
export function cueAt(cues: readonly Cue[], index: number): Cue | null {
  if (index < 0 || index >= cues.length) return null
  return at(cues, index)
}
