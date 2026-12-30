// 再計測は pnpm tsx scripts/sim-shuffle.ts --runs 100 --seed 1。各行で同じ範囲のシードを使う。
// 正解・ダメージ・勝敗は実戦の step で判定。プレイヤーの知識差は仮定で、実際の利用者の成績ではない。
import { resolve } from 'node:path'
import { parseContent } from '../src/data/parseContent.ts'
import type { Save } from '../src/data/saveSchema.ts'
import { BALANCE } from '../src/game/balance.ts'
import { createGameContext, type GameContext, isGeneratedGenre } from '../src/game/context.ts'
import { newSave } from '../src/game/save.ts'
import { SHUFFLE_MULTIPLIER, visiblePanels } from '../src/game/shufflePanel.ts'
import { type SimPolicy, simulateArea } from '../src/game/simulate.ts'
import { DIFFICULTIES } from '../src/game/types.ts'
import { parseArgs } from './lib/cli.ts'
import { readRawContent } from './lib/fs-content.ts'
import { DIFFICULTY_LABELS, knowledgeOf, policyOf, SIM_DEFAULTS } from './lib/sim-config.ts'
import { firstAreaWeaknessGenres } from './lib/sim-content.ts'
import { GUIDE_PLAYERS } from './lib/sim-guide.ts'
import { withAddedCompanions } from './lib/sim-report.ts'

const args = parseArgs(process.argv.slice(2), { valueOptions: ['runs', 'seed'], flagOptions: [] })
if (!args.ok) throw new Error(args.error)
const runs = Number(args.args.values.get('runs') ?? 100)
const seed = Number(args.args.values.get('seed') ?? SIM_DEFAULTS.seed)
if (![runs, seed].every((n) => Number.isSafeInteger(n) && n > 0))
  throw new Error('回数とシードには正の整数を指定してください')

const read = readRawContent(resolve('src/data'))
const { content } = parseContent(read.raw, { balance: BALANCE })
if (read.errors.length || !content) throw new Error('本番の問題を読み込めません')
const ctx = createGameContext(content, BALANCE)
const control = { ...ctx, balance: { ...BALANCE, shuffleChance: 0 } }
const familiar = new Set(firstAreaWeaknessGenres(content))
familiar.add('sansu')

const rate = (n: number, total: number) => (total ? `${((100 * n) / total).toFixed(1)}%` : 'ー')

function measure(game: GameContext, save: Save, policy: SimPolicy) {
  let clears = 0,
    first = 0,
    turns = 0,
    eligible = 0,
    offered = 0,
    chosen = 0,
    handmade = 0,
    unseen = 0,
    regularRight = 0,
    shuffleRight = 0,
    mismatches = 0
  for (let i = 0; i < runs; i++) {
    let before = save
    const result = simulateArea({
      ctx: game,
      save,
      policy,
      areaId: 'forest',
      seed: seed + i,
      maxQuestions: SIM_DEFAULTS.maxQuestions,
      onStep: (next) => {
        const battle = before.run?.battle
        before = next
        if (!battle || battle.isTutorial || battle.isBoss) return next
        for (const e of next.events) {
          if (e.type === 'answered' && e.correct) {
            if (battle.current?.shuffleBonus) shuffleRight++
            else regularRight++
          }
          if (e.type !== 'questionShown') continue
          eligible++
          const panels = visiblePanels(battle)
          const current = next.run?.battle?.current
          if (!current) throw new Error('出題がありません')
          const shuffle = panels.find((o) => o.genre === null)
          if (shuffle) offered++
          const shown = next.questions.stats[current.question.id]?.shown
          if (current.shuffleBonus) {
            chosen++
            if (!shuffle || shuffle.stars !== e.stars || shown !== 1)
              throw new Error('？の表示★または初見条件が不一致です')
          } else {
            if (panels.find((o) => o.genre === e.genre)?.stars !== e.stars) mismatches++
            if (!isGeneratedGenre(e.genre)) {
              handmade++
              if (shown === 1) unseen++
            }
          }
        }
        return next
      },
    })
    if (result.cleared) clears++
    if (result.firstTryClear) first++
    turns += result.questions
  }
  return [
    rate(clears, runs),
    rate(first, runs),
    (turns / runs).toFixed(2),
    rate(offered, eligible),
    rate(chosen, offered),
    chosen,
    rate(regularRight, eligible - chosen),
    rate(shuffleRight, chosen),
    rate(unseen, handmade),
    mismatches,
  ]
}

console.log(
  `森、各${runs}回、シード${seed}〜${seed + runs - 1}、上限${SIM_DEFAULTS.maxQuestions}問。配札抽選${rate(BALANCE.shuffleChance, 1)}、正解時×${SHUFFLE_MULTIPLIER}。`,
)
console.log(
  '通常は判明済みの弱点、なければ最低★。差ありは森の弱点と算数以外で「知っている」確率を35ポイント下げる（下限0）。',
)
console.log(
  '平均ターンは再挑戦・打切り込み。提示率以降は道中で選択時に計測。選択率は提示回数、通常初見率は手作りの通常問題が分母。',
)
console.log(
  '難易度\t編成\t知識差\t方針\tクリア\t無敗\t平均ターン\t提示率\t選択率\t選択数\t通常正答\t？正答\t通常初見\t通常★ずれ数',
)
for (const difficulty of DIFFICULTIES) {
  const player = GUIDE_PLAYERS[difficulty]
  const knows = knowledgeOf(player)
  const fresh = newSave({ id: 'sim', now: 0, name: 'sim', difficulty, display: 'kanji' })
  const two = withAddedCompanions(fresh, ctx, ['forest'], 'forest')
  const three = withAddedCompanions(two, ctx, ['forest', 'cave'], 'cave')
  for (const save of [two, three]) {
    for (const gap of [0, 0.35]) {
      const base: SimPolicy = {
        ...policyOf(player),
        genreChoice: 'weaknessElseLowest',
        reroll: 'none',
        knowledge: (q) => Math.max(0, knows(q) - (familiar.has(q.genre) ? 0 : gap)),
      }
      for (const [label, game, shuffle] of [
        ['配札なし', control, 'none'],
        ['見送り', ctx, 'none'],
        ['弱点優先', ctx, 'noWeakness'],
        ['毎回', ctx, 'always'],
      ] as const) {
        const row = measure(game, save, { ...base, shuffle })
        console.log(
          [
            DIFFICULTY_LABELS[difficulty],
            save.progress.party.length,
            gap ? 'あり' : 'なし',
            label,
            ...row,
          ].join('\t'),
        )
      }
    }
  }
}
