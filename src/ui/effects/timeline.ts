// イベントの列を「表示の区切り（cue）」の列にする（design.md 8.8、M3 の 2.6）。純粋関数。
// cue は、その時点の敵の HP・仲間ごとの HP とスキルの貯まりを持ち、再生中はその値を表示する
// （HP バーが「せいかい！」より先に減らないように）。弱点・とくいの欄・コンボも、再生中は cue の値を出す
// （「じゃくてんは いきもの！」より先に弱点の欄が変わらないように）。
// 仲間の スキルの輪は、攻撃の cue の後に満ちる（M19 の U3：正解の攻撃の後に、輪が順に貯まる）。

import type { GameEvent, RunState, Save } from '../../data/saveSchema.ts'
import { at } from '../../game/array.ts'
import { breakCharge, breakLimit, hasBossBreak } from '../../game/bossBreak.ts'
import type { GameContext } from '../../game/context.ts'
import { enemyStats } from '../../game/enemy.ts'
import { companionInfo } from '../../game/party.ts'
import { isFavoriteKnown, isWeaknessKnown } from '../../game/save.ts'
import { visiblePanels } from '../../game/shufflePanel.ts'
import { isRareMonster, stageNumber, stageOfRun, trainingFormOf } from '../../game/stages.ts'
import type { AttackKind, AttackStyle, CompanionSkillId, PreparedKind } from '../../game/types.ts'
import { skillNameOf } from '../../text/allyArts.ts'
import { BATTLE, BOSS_SWEEP } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { encounterLineOf, FIELD, walkLinesOf } from '../../text/field.ts'
import { companionSkillName, GENRE_TEXT, preparedSkillOf } from '../../text/names.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'
import { enduredIds } from '../view/battleView.ts'
import { walkLineIndex } from '../view/fieldView.ts'
import { mitooshiMessage } from '../view/mitooshiView.ts'
import { type AllyCast, allyCast } from './allyCast.ts'
import { type AttackSequence, attackSequence, attackTime } from './attackSequence.ts'
import { specialHitMs } from './enemyVisual.ts'

/** cue の時点の仲間（顔の欄の HP と スキルの貯まり） */
export type CueMember = RunState['members'][number]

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
  // 仲間の スキル（M19 の D7）：使った・ため が きいた・ため が消えた
  | 'skill'
  | 'preparedHit'
  | 'preparedLost'
  | 'attack'
  // 旧来の1匹ずつの攻撃・弱点の単独表示。現在は attack に全打点と弱点をまとめる
  | 'attackNext'
  | 'weaknessHit'
  | 'resisted'
  | 'weaknessRevealed'
  | 'favoriteRevealed'
  // 知恵比べ（M19 の D9）：あと ○問・まいった・仲間に なった
  | 'tutorialPoint'
  | 'tutorialGiveUp'
  | 'joined'
  | 'enemyAttack'
  // 敵の番（M19 の D5）：全体攻撃・かばった・気絶した
  | 'sweep'
  | 'sweepWarning'
  | 'covered'
  | 'fainted'
  // ボスの ためる攻撃とたて（M15 の D2）：ためる番・つよい こうげき・たてで防いだ・たてを張った
  | 'enemyCharge'
  | 'enemyStrong'
  | 'shieldBlock'
  | 'shieldCast'
  | 'yobinaoshi'
  | 'heal'
  | 'miyaburu'
  | 'futatsukeshi'
  | 'betsunomichi'
  // M24：あったか スープ・いろりばた で起きた・ふんばり で HP 1 で残った
  | 'soup'
  | 'revived'
  | 'endured'
  // M25：サービス もんだい（候補の★が下がった）
  | 'saabisu'
  // M26：こうたい（顔ぶれの1匹が 連れていない仲間と入れ替わった）
  | 'koutai'
  // M27：えらびぼし（候補の1つを 選んだ ジャンルに替えた）
  | 'erabiboshi'
  // M28：みとおし（敵の次の番を知らせた）
  | 'mitooshi'
  | 'wakeai'
  | 'shionoaizu'
  | 'playerDefeated'

/** 演出の効果（CSS のアニメーションに対応する） */
export type CueEffect = 'enemyHit' | 'memberHit' | 'flash' | 'heal' | 'none'

// いそのスキルだけに付ける。仲間の回復や、みとおしの追加メッセージでは再発動しない。
export type IsoCast = {
  event: Extract<GameEvent, { type: 'spellCast' }>
  members: readonly CueMember[]
  options: ReturnType<typeof visiblePanels>
}

export type Cue = {
  readonly breakBefore?: number
  readonly landed?: number
  readonly iso?: IsoCast
  readonly ally?: AllyCast
  readonly kind: CueKind
  /** ふりがな記法つきのメッセージ */
  readonly text: string
  readonly effect: CueEffect
  /** ダメージや回復の数字（浮かせて出す） */
  readonly amount: number | null
  readonly enemyHp: number
  /** 仲間の HP と スキルの貯まり（つれている順） */
  readonly members: readonly CueMember[]
  /** 敵の技が飛んでいる間だけ出す、命中前の仲間の HP とスキルの貯まり */
  readonly beforeImpact?: readonly CueMember[]
  /** memberHit で揺らす仲間（ねらわれた子。全体攻撃なら全員） */
  readonly targets: readonly string[]
  /** targets と同じ並びで、1匹ずつ受けたダメージ（全体攻撃は それぞれ違う） */
  readonly targetAmounts: readonly number[]
  /** 弱点・敵の得意が判明しているか（判明の cue から true） */
  readonly weaknessKnown: boolean
  readonly favoriteKnown: boolean
  readonly combo: number
  /** 次の正解に乗る ため と、出した仲間 */
  readonly prepared: {
    readonly kind: PreparedKind
    readonly by: string
    readonly left: number
    readonly power: number
  } | null
  /** まもりのたてが立っている・ボスが ためている（札の印。M15 の D2） */
  readonly shield: boolean
  readonly charging: boolean
  /** とどめまでを1つの cue で再生する。合計、打点、弱点表示をすべてこの列に合わせる */
  readonly blockedSweep?: boolean
  readonly attack?: AttackSequence
  /** 敵の通常・強・全体攻撃で、絵・音・文字・再生時間に共通の倍率 */
  readonly enemyScale?: number
  /** 敵の技が仲間に当たるまでの時間（速度補正前。指定のない技は共通の時刻） */
  readonly enemyHitMs?: number
  /** 攻撃の種類（attack の cue だけ） */
  readonly attackKind: AttackKind | null
  /** 最初の攻撃がその子の得意だった。連撃は各自の attack.hits を参照 */
  readonly favorite: boolean
  /** 最初に攻撃した仲間と、その子の攻撃の演出 */
  readonly attacker: string | null
  readonly attackStyle: AttackStyle | null
  /** コンボの ほめる表示（「N れんぞく せいかい！」。正解の cue で、しきい値のときだけ。M9 の D13） */
  readonly praise: number | null
  /** 文字送りで出す（見出しと手応えの中心の cue は一度に出す。M9 の D3） */
  readonly typed: boolean
  /** 相手がエリアのレアモンスター（金の「！」・きらめき・あらわれた の文と音。M16 の D3） */
  readonly rare: boolean
}

type Values = {
  breakBefore?: number
  enemyHp: number
  members: CueMember[]
  weaknessKnown: boolean
  favoriteKnown: boolean
  combo: number
  prepared: {
    readonly kind: PreparedKind
    readonly by: string
    readonly left: number
    readonly power: number
  } | null
  shield: boolean
  charging: boolean
}

/** 道中の cue（全面に道を出す。1回のタップでまとめて飛ばす。M10 の D2・D3） */
export const FIELD_CUES: readonly CueKind[] = ['walkIn', 'walk', 'walkBoss', 'encounter', 'lair']

export function isFieldCue(kind: CueKind): boolean {
  return FIELD_CUES.includes(kind)
}

/**
 * ぬしと初めて話す前の演出（M22。いその指摘 2026-12-14「戦闘画面は最初は映らないように」）：すみかに踏み込む所までで止め、
 * そのまま ぬしの部屋の会話へ入る。登場の「ボスが 来る！」は出さない（話した後に出すと、目の前の ぬしが出直して見える）
 */
export function untilMeeting(cues: readonly Cue[]): readonly Cue[] {
  return cues.filter((cue) => isFieldCue(cue.kind))
}

/** 文字送りで出さない cue（見出しと、手応えの中心の大きな文字） */
const UNTYPED: ReadonlySet<CueKind> = new Set<CueKind>([
  // 道の cue は1回のタップでまとめて飛ばすので、文字送りにしない（M10 の D3）
  ...FIELD_CUES,
  'correct',
  'wrong',
  // 攻撃の名前や効果抜群の知らせは一度に出す
  'attack',
  'attackNext',
  'preparedHit',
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
export function buildTimeline(
  prev: Save | null,
  next: Save,
  ctx: GameContext,
  fastBattle = false,
): Cue[] {
  // 仲間の スキルの名前（Lv25 で進化した子は進化した名前。M20 の K9。数は段から。M24 の D3）
  const skillOf = (id: string, skill: CompanionSkillId) => {
    const info = companionInfo(next, id, ctx)
    return info === null ? say(companionSkillName(skill, false)) : skillNameOf(info)
  }
  if (prev === null || next.events.length === 0) return []
  const run = next.run
  const prevRun = prev.run
  const prevBattle = prevRun?.battle ?? null
  const monsterId = run?.battle?.monsterId ?? prevBattle?.monsterId
  const values: Values = {
    breakBefore:
      prevRun && prevBattle && hasBossBreak(prevBattle)
        ? breakCharge(prevRun, ctx.balance)
        : undefined,
    enemyHp: prevBattle?.enemyHp ?? 0,
    members: [...(prevRun?.members ?? run?.members ?? [])],
    weaknessKnown: monsterId === undefined ? false : isWeaknessKnown(prev, monsterId),
    favoriteKnown: monsterId === undefined ? false : isFavoriteKnown(prev, monsterId),
    combo: prevRun?.combo ?? 0,
    prepared: prevBattle?.prepared ?? null,
    shield: prevBattle?.shield ?? false,
    charging: prevBattle?.charging ?? false,
  }
  /** 行動の後の仲間（スキルの貯まり・回復の後の HP を写すとき） */
  const after = run?.members ?? []
  const nameOf = (id: string) => ctx.index.monsterById.get(id)?.name ?? ''
  const monster = monsterId === undefined ? undefined : ctx.index.monsterById.get(monsterId)
  const monsterName = monster?.name ?? ''
  const maou = monster?.baseId === 'maou'
  /** ぬしの全体攻撃の予告と技の名前（いその要望 2026-12-11） */
  const sweepMove = monster === undefined ? undefined : BOSS_SWEEP[monster.baseId]
  const runArea = run === null ? undefined : ctx.index.areaById.get(run.areaId)
  const rareOf = (id: string) => runArea !== undefined && isRareMonster(runArea, id)
  let rare = monsterId !== undefined && rareOf(monsterId)
  const cues: Cue[] = []
  const push = (
    kind: CueKind,
    text: string,
    effect: CueEffect = 'none',
    amount: number | null = null,
    extra: {
      readonly ally?: AllyCast
      readonly blockedSweep?: boolean
      readonly beforeImpact?: readonly CueMember[]
      readonly attack?: AttackSequence
      readonly attackKind?: AttackKind
      readonly praise?: number
      readonly targets?: readonly string[]
      readonly targetAmounts?: readonly number[]
      readonly favorite?: boolean
      readonly attacker?: string
      readonly attackStyle?: AttackStyle
    } = {},
  ) =>
    cues.push({
      kind,
      text,
      effect,
      amount,
      ...values,
      members: [...values.members],
      beforeImpact: extra.beforeImpact,
      targets: extra.targets ?? [],
      targetAmounts: extra.targetAmounts ?? [],
      ally: extra.ally,
      blockedSweep: extra.blockedSweep,
      attack: extra.attack,
      enemyScale: effect === 'memberHit' ? attackTime(1000, fastBattle) / 1000 : undefined,
      enemyHitMs: effect === 'memberHit' ? specialHitMs(monster?.baseId, kind) : undefined,
      attackKind: extra.attackKind ?? null,
      favorite: extra.favorite ?? false,
      attacker: extra.attacker ?? null,
      attackStyle: extra.attackStyle ?? null,
      praise: extra.praise ?? null,
      typed: !UNTYPED.has(kind),
      rare,
    })
  // ザコに勝ったら演出は流さず、戦闘画面のメッセージ欄に結果をまとめて出す（倒した・経験値・レベルアップ・
  // ボスまでの残り。M3 の D31・10.10。1つずつ流れるより、一度に見て［次へ］で進む方が分かりやすい）
  const zakoWin =
    prevBattle !== null && !prevBattle.isBoss && next.events.some((e) => e.type === 'enemyDefeated')
  // 例外：知恵比べで仲間に なるときは「なかまに なった！」を流す（舞台の子が下の なかまの帯へ入る。M19 の D9）
  const joinedNow = next.events.some((e) => e.type === 'companionJoined')
  if (zakoWin && !joinedNow) return []
  const genreName = (genre: keyof typeof GENRE_TEXT) => say(GENRE_TEXT[genre].name)

  for (const event of next.events) {
    switch (event.type) {
      case 'battleStart': {
        const started = ctx.index.monsterById.get(event.monsterId)
        const battle = run?.battle
        values.enemyHp =
          battle?.isTutorial === true
            ? ctx.balance.tutorial.correctToWin
            : started === undefined || battle === null || battle === undefined
              ? 0
              : enemyStats(started, battle.difficulty, ctx.balance).hp
        values.members = [...after]
        // 会った後の保存から読む（修行の子は、会ったときに同じ姿の判明を引き継ぐ。M21 の D1）
        values.weaknessKnown = isWeaknessKnown(next, event.monsterId)
        values.favoriteKnown = isFavoriteKnown(next, event.monsterId)
        values.combo = run?.combo ?? 0
        values.prepared = null
        values.shield = false
        values.charging = false
        rare = rareOf(event.monsterId)
        const name = started?.name ?? ''
        // 道中（M10 の D2）：battleStart は、いつもフィールドを歩いてきた後（自動の［すすむ］か、再開の［すすむ］）
        const walkedIndex = run?.defeatedCount ?? 0
        const areaName = run === null ? '' : (ctx.index.areaById.get(run.areaId)?.name ?? '')
        if (event.isBoss) {
          const castle = run?.areaId === 'castle'
          push('walkBoss', say(castle ? FIELD.castleDoor : FIELD.walkBoss))
          push('lair', say(castle ? FIELD.castleHall : FIELD.lair), 'flash')
        } else {
          const areaId = run?.areaId ?? ''
          const number = run === null ? 0 : stageNumber(run)
          const training = number === null
          const stageIndex = number ?? 0
          const field = training ? undefined : runArea?.stages[stageIndex]?.fields?.[0]
          const lines = walkLinesOf(areaId, field)
          const stageName =
            run === null || runArea === undefined ? '' : (stageOfRun(runArea, run)?.name ?? '')
          // 最初の歩き：ステージ1は「エリアに やってきた」、2 からは「ステージの名前に たどりついた」（M16 の実機の指摘）
          if (walkedIndex === 0)
            push(
              'walkIn',
              training
                ? say(FIELD.walkTraining)
                : stageIndex === 0 || stageName === ''
                  ? say(FIELD.walkIn, { area: areaName })
                  : say(FIELD.walkStage, { stage: stageName }),
            )
          else
            push(
              'walk',
              say(
                lines[walkLineIndex(walkedIndex, stageIndex, lines.length, field)] ?? FIELD.walk0,
              ),
            )
          push(
            'encounter',
            say(training ? FIELD.encounterTraining : encounterLineOf(areaId, field)),
            'flash',
          )
        }
        if (event.isBoss) push('bossAppear', say(BATTLE.bossAppear, { monster: name }), 'flash')
        else {
          const form = runArea === undefined ? null : trainingFormOf(runArea, event.monsterId)
          const line = rare
            ? BATTLE.rareAppear
            : form !== null && form > 0
              ? BATTLE.evolvedAppear
              : BATTLE.appear
          push('appear', say(line, { monster: name }), form !== null && form > 0 ? 'flash' : 'none')
        }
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
        if (event.by !== null && event.kind !== 'normal') {
          const by = run?.members.find((m) => m.id === event.by) ?? null
          const skill = by === null ? undefined : ctx.index.monsterById.get(by.id)?.skill
          if (skill !== undefined)
            push(
              'preparedHit',
              say(BATTLE.preparedHit, { skill: by === null ? '' : skillOf(by.id, skill) }),
              'flash',
            )
        }
        values.prepared = run?.battle?.prepared ?? null
        const attack = attackSequence(
          event,
          values.enemyHp,
          ctx,
          fastBattle,
          prevBattle !== null && hasBossBreak(prevBattle),
        )
        if (attack !== null) {
          const first = at(attack.hits, 0)
          const afterCharge = attack.combined && run ? breakCharge(run, ctx.balance) : undefined
          const limit = prevRun ? breakLimit(prevRun, ctx.balance) : undefined
          const burst = limit !== undefined && values.breakBefore === limit
          const breakReady = limit !== undefined && afterCharge === limit && !event.finishing
          push(
            'attack',
            attack.combined && attack.weakness
              ? say(BATTLE.weaknessHit)
              : burst
                ? say(BATTLE.breakAttack, { rate: ctx.balance.bossBreak.multiplier })
                : attack.hits.length === 1
                  ? say(BATTLE.attack, { name: nameOf(first.attacker) })
                  : say(BATTLE.partyAttack),
            'enemyHit',
            attack.total,
            {
              attack: attack.combined
                ? {
                    ...attack,
                    breakAfter: afterCharge,
                    breakReady,
                    burst: burst ? ctx.balance.bossBreak.multiplier : undefined,
                  }
                : attack,
              attackKind: event.kind,
              favorite: first.favorite,
              attacker: first.attacker,
              attackStyle: first.attackStyle,
            },
          )
        }
        values.breakBefore = undefined
        values.enemyHp = event.enemyHpAfter
        if (event.resisted) push('resisted', say(BATTLE.resisted))
        // 攻撃の後に、仲間の スキルの輪が満ちる（U3）
        values.members = values.members.map((m) => ({
          ...m,
          cooldown: after.find((a) => a.id === m.id)?.cooldown ?? m.cooldown,
        }))
        break
      }
      case 'tutorialPoint':
        values.enemyHp = event.left
        if (event.left > 0) push('tutorialPoint', say(BATTLE.tutorialPoint, { n: event.left }))
        else push('tutorialGiveUp', say(BATTLE.tutorialGiveUp, { monster: monsterName }), 'flash')
        break
      case 'weaknessRevealed':
        values.weaknessKnown = true
        if (event.by === 'answer' && monster !== undefined) {
          push(
            'weaknessRevealed',
            say(BATTLE.weaknessRevealed, { genre: genreName(monster.weakness) }),
          )
        }
        break
      case 'favoriteRevealed':
        values.favoriteKnown = true
        if (event.by === 'answer' && monster !== undefined) {
          push(
            'favoriteRevealed',
            say(BATTLE.favoriteRevealed, { genre: genreName(monster.favorite) }),
          )
        }
        break
      case 'enemyAttack': {
        values.charging = false
        if (event.shielded) {
          // たてで防いだ（敵は前に出るが、HP は減らない。毎回出す。M15 の D2）
          values.shield = false
          push('shieldBlock', say(BATTLE.shieldBlock), 'none', null, {
            targets: event.hits.map((h) => h.targetId),
            blockedSweep: event.sweep,
          })
          break
        }
        const targets = event.hits.map((h) => h.targetId)
        if (event.covered) push('covered', say(BATTLE.covered, { name: nameOf(targets[0] ?? '') }))
        // 通常攻撃も、飛んでいる間は直前の HP を出す。たてで防いだ場合は上で除外済み。
        const beforeImpact = values.members
        values.members = values.members.map((m) => {
          const hit = event.hits.find((h) => h.targetId === m.id)
          return hit === undefined ? m : { ...m, hp: hit.hpAfter }
        })
        const kind = event.sweep ? 'sweep' : event.charged ? 'enemyStrong' : 'enemyAttack'
        const moves = {
          sweep: sweepMove?.attack ?? BATTLE.sweep,
          enemyStrong: maou ? BATTLE.maouFist : BATTLE.enemyStrong,
          enemyAttack: maou ? BATTLE.maouArrow : BATTLE.enemyAttack,
        }
        push(kind, say(moves[kind], { monster: monsterName }), 'memberHit', event.damage, {
          beforeImpact,
          targets,
          targetAmounts: event.hits.map((h) => h.damage),
        })
        for (const hit of event.hits) {
          if (hit.fainted) push('fainted', say(BATTLE.fainted, { name: nameOf(hit.targetId) }))
        }
        // ふんばり で HP 1 で残った子（M24 の D2。判断は battleView の enduredIds）
        for (const id of enduredIds(prevBattle, prevRun?.members ?? [], event.hits, ctx)) {
          push('endured', say(SKILL_BATTLE.endured, { name: nameOf(id) }), 'flash')
        }
        break
      }
      case 'sweepWarning':
        push('sweepWarning', say(sweepMove?.warn ?? BATTLE.sweepWarning, { monster: monsterName }))
        break
      case 'enemyCharge':
        values.charging = true
        push(
          'enemyCharge',
          say(maou ? BATTLE.maouCharge : BATTLE.enemyCharge, { monster: monsterName }),
        )
        break
      case 'companionSkill': {
        values.prepared = run?.battle?.prepared ?? null
        values.members = values.members.map((m) => ({
          ...m,
          cooldown: after.find((a) => a.id === m.id)?.cooldown ?? m.cooldown,
        }))
        push(
          'skill',
          event.skill === 'surpriseBox' && values.prepared
            ? say(BATTLE.surpriseBox, {
                skill: say(companionSkillName(preparedSkillOf(values.prepared.kind), false)),
              })
            : say(BATTLE.skillUsed, {
                name: nameOf(event.companionId),
                skill: skillOf(event.companionId, event.skill),
              }),
          'flash',
          null,
          { ally: allyCast(prevRun ?? null, next, event, ctx, fastBattle) },
        )
        // 早めた仲間や盾の追加回復を、短縮とは別に見せる。
        for (const member of values.members) {
          const hp = after.find((a) => a.id === member.id)?.hp ?? member.hp
          if (member.hp === 0 || hp <= member.hp) continue
          const healed = hp - member.hp
          values.members = values.members.map((v) => (v.id === member.id ? { ...v, hp } : v))
          push(
            'heal',
            say(SKILL_BATTLE.allyHeal, { name: nameOf(member.id), hp: healed }),
            'heal',
            healed,
            { targets: [member.id], targetAmounts: [healed] },
          )
        }
        // いろりばた（M24 の D2）・おこす（M28 の D2）：起きた子と HP は、前後の状態から出す（イベントに欄を足さない）
        if (event.skill === 'hearth' || event.skill === 'revive') {
          const revived = values.members.filter(
            (m) => m.hp === 0 && (after.find((a) => a.id === m.id)?.hp ?? 0) > 0,
          )
          for (const m of revived) {
            const hp = after.find((a) => a.id === m.id)?.hp ?? 0
            values.members = values.members.map((v) => (v.id === m.id ? { ...v, hp } : v))
            push('revived', say(SKILL_BATTLE.revived, { name: nameOf(m.id) }), 'heal', hp, {
              targets: [m.id],
              targetAmounts: [hp],
            })
          }
        }
        break
      }
      case 'preparedLost': {
        const by = values.prepared?.by
        const skill = by === undefined ? undefined : ctx.index.monsterById.get(by)?.skill
        values.prepared = null
        if (skill !== undefined)
          push(
            'preparedLost',
            say(BATTLE.preparedLost, { skill: by === undefined ? '' : skillOf(by, skill) }),
          )
        break
      }
      case 'companionJoined':
        values.members = [...after]
        push('joined', say(BATTLE.joined, { monster: nameOf(event.companionId) }), 'flash')
        break
      case 'comboReset':
        // 戦闘中はコンボの数字を出さないので、途切れたことも言わない（M9 の D13）
        values.combo = 0
        break
      case 'spellCast': {
        const first = cues.length
        if (event.spell === 'iyashi' || event.spell === 'wakeai') {
          values.members = values.members.map((m) => ({
            ...m,
            hp: after.find((a) => a.id === m.id)?.hp ?? m.hp,
          }))
          if (event.spell === 'wakeai') {
            push('wakeai', say(SKILL_BATTLE.wakeai), 'flash')
          } else {
            push('heal', say(BATTLE.heal, { hp: event.healed }), 'heal', event.healed)
          }
        } else if (event.spell === 'miyaburu') {
          values.weaknessKnown = true
          values.favoriteKnown = true
          push('miyaburu', say(BATTLE.miyaburu, { genre: genreName(event.genre) }), 'flash')
        } else if (event.spell === 'mamorinotate') {
          values.shield = true
          push('shieldCast', say(BATTLE.shieldCast), 'flash')
        } else if (event.spell === 'yobinaoshi') {
          push('yobinaoshi', say(BATTLE.yobinaoshi), 'flash')
        } else if (event.spell === 'betsunomichi') {
          push('betsunomichi', say(BATTLE.betsunomichi), 'flash')
        } else if (event.spell === 'saabisu') {
          // サービス もんだい（M25 の D3）：候補の札の★は、再生の後の画面で下がって見える
          push('saabisu', say(SKILL_BATTLE.saabisu), 'flash')
        } else if (event.spell === 'koutai') {
          // こうたい（M26 の D3）：出ていった子の場所に、来た子（満タン・スキルは ステージの頭と同じ）
          const incoming = after.find((a) => a.id === event.in)
          if (incoming !== undefined) {
            values.members = values.members.map((m) => (m.id === event.out ? incoming : m))
          }
          push(
            'koutai',
            say(SKILL_BATTLE.koutai, { out: nameOf(event.out), in: nameOf(event.in) }),
            'flash',
          )
        } else if (event.spell === 'shionoaizu') {
          // 波が通るときに、実際に貯まった仲間だけ輪を進める。
          values.members = [...after]
          push('shionoaizu', say(SKILL_BATTLE.shionoaizu), 'flash')
        } else if (event.spell === 'mitooshi') {
          // みとおし（M28 の D4）：敵の次の番（状態は変わらない）
          push('mitooshi', mitooshiMessage(event, nameOf), 'flash')
          if (prevBattle?.iceHeart && event.intent !== 'none')
            push('mitooshi', say(SKILL_BATTLE.icePrediction), 'flash')
        } else if (event.spell === 'erabiboshi') {
          // えらびぼし（M27 の D3）：替わった札は、再生の後の画面で見える
          push(
            'erabiboshi',
            say(SKILL_BATTLE.erabiboshi, {
              from: event.from === null ? say(BATTLE.shuffle) : genreName(event.from),
              genre: genreName(event.genre),
            }),
            'flash',
          )
        } else if (event.spell === 'attakasupu') {
          // あったか スープ（M24 の D6）：1匹を最大HP まで
          values.members = values.members.map((m) =>
            m.id === event.targetId
              ? { ...m, hp: after.find((a) => a.id === m.id)?.hp ?? m.hp }
              : m,
          )
          push(
            'soup',
            say(SKILL_BATTLE.soup, { name: nameOf(event.targetId), hp: event.healed }),
            'heal',
            event.healed,
            { targets: [event.targetId], targetAmounts: [event.healed] },
          )
        } else {
          push('futatsukeshi', say(BATTLE.futatsukeshi))
        }
        const cue = cues[first]
        if (cue)
          cues[first] = {
            ...cue,
            iso: {
              event,
              members: prevRun?.members ?? [],
              options: prevBattle ? visiblePanels(prevBattle) : [],
            },
          }
        break
      }
      case 'playerDefeated':
        push('playerDefeated', say(BATTLE.playerDefeated))
        break
      // 経験値・レベルアップ・スキル・クリアは、勝利・敗北の画面（ザコはメッセージ欄）に並べて出す。tip は吹き出しで出す
      default:
        break
    }
  }
  return cues
}

/** 再生の値（cue がなければ null） */
export function cueAt(cues: readonly Cue[], index: number, landed = 0): Cue | null {
  if (index < 0 || index >= cues.length) return null
  const cue = at(cues, index)
  const hit = cue.attack?.hits[landed - 1]
  return hit === undefined ? cue : { ...cue, landed, enemyHp: hit.enemyHp }
}
