// 確定する前に、実際に早まる相手・回復する相手・入れ替わる札だけを見せる。
// 乱数や短縮上限は戦闘処理と同じ関数を使い、表示のためには進めない。
import type { GenreOption, RunState, Save } from '../../data/saveSchema.ts'
import { tidePlan } from '../../game/allySupport.ts'
import type { GameContext } from '../../game/context.ts'
import {
  allyPanels,
  canKeepShuffleBonus,
  changedPanels,
  SHUFFLE_MULTIPLIER,
  visiblePanels,
} from '../../game/shufflePanel.ts'
import { skillPreview } from '../../game/skills.ts'
import { saabisuOptions } from '../../game/spells.ts'
import { SPELL_IDS, type SpellId } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT, SPELL_TEXT } from '../../text/names.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'

export type SkillChange = {
  readonly key: string
  readonly from: string
  readonly to: string
}

function optionText(
  o: ReturnType<typeof visiblePanels>[number],
  ctx: GameContext,
  restored = false,
): string {
  const name = restored
    ? say(BATTLE.normalPanel)
    : o.genre === null
      ? say(BATTLE.shuffle)
      : say(GENRE_TEXT[o.genre].name)
  return o.stars === undefined || !ctx.balance.starPreview ? name : `${name} ★${o.stars}`
}

function memberChanges(run: RunState, members: RunState['members'], ctx: GameContext) {
  const lines: SkillChange[] = []
  for (const next of members) {
    const before = run.members.find((member) => member.id === next.id)
    const name = ctx.index.monsterById.get(next.id)?.name
    if (!before || !name) continue
    const changes = []
    if (next.cooldown < before.cooldown)
      changes.push(say(SKILL_BATTLE.allyChange, { from: before.cooldown, to: next.cooldown }))
    if (next.hp > before.hp) changes.push(`HP ＋${next.hp - before.hp}`)
    if (changes.length) lines.push({ key: next.id, from: name, to: changes.join('　') })
  }
  return lines
}

// 候補不足で普通の札に戻る場合も、操作の確定前は元のジャンルを伏せる。
function panelChanges(
  save: Save,
  run: RunState,
  options: readonly GenreOption[],
  ctx: GameContext,
  ally = false,
) {
  const battle = run.battle
  if (!battle) return []
  const before = visiblePanels(battle)
  const after = (ally ? allyPanels : changedPanels)(save, run, battle, [...options], ctx)
  return visiblePanels(after).flatMap((option, i) => {
    const old = before[i]
    if (!old) return []
    const restored =
      old.genre === null &&
      option.genre !== null &&
      (!ally || options[i] === battle.genreOptions[i]) &&
      options[i]?.genre === battle.genreOptions[i]?.genre
    const from = optionText(old, ctx)
    const to = optionText(option, ctx, restored)
    return from === to ? [] : [{ key: String(i), from, to: `→ ${to}` }]
  })
}

export function spellPreview(
  save: Save,
  spell: SpellId,
  run: RunState,
  ctx: GameContext,
): { changes?: SkillChange[] } {
  if (spell === 'shionoaizu') return { changes: memberChanges(run, tidePlan(run, ctx) ?? [], ctx) }
  if (
    spell === 'betsunomichi' &&
    run.battle?.current?.shuffleBonus &&
    !canKeepShuffleBonus(save, ctx)
  ) {
    return {
      changes: [
        {
          key: spell,
          from: say(BATTLE.shuffle),
          to: say(BATTLE.shuffleLost, { rate: SHUFFLE_MULTIPLIER }),
        },
      ],
    }
  }
  if (run.battle?.shuffleIndex !== undefined) {
    if (spell === 'yobinaoshi')
      return {
        changes: [{ key: spell, from: say(BATTLE.shuffle), to: `→ ${say(BATTLE.normalPanel)}` }],
      }
    if (spell === 'saabisu') {
      const preview = saabisuOptions(save, ctx)
      if (preview)
        return {
          changes: panelChanges(save, run, preview.options, ctx).filter(
            (line) => line.key === String(run.battle?.shuffleIndex),
          ),
        }
    }
  }
  return {}
}

export function skillChanges(
  save: Save,
  id: string,
  run: RunState,
  ctx: GameContext,
): SkillChange[] {
  const preview = skillPreview(save, id, ctx)
  if (!preview) return []
  const lines: SkillChange[] = []
  if (preview.spellCooldowns) {
    for (const spell of SPELL_IDS) {
      const before = run.spellCooldowns[spell] ?? 0
      const after = preview.spellCooldowns[spell] ?? 0
      if (after < before)
        lines.push({
          key: spell,
          from: say(SPELL_TEXT[spell].name),
          to: say(SKILL_BATTLE.spellChange, { from: before, to: after }),
        })
    }
  }
  if (preview.members) lines.push(...memberChanges(run, preview.members, ctx))
  if (preview.options) lines.push(...panelChanges(save, run, preview.options, ctx, true))
  return lines
}
