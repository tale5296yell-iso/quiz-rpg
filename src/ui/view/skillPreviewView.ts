// 確定する前に、実際に早まる相手・回復する相手・入れ替わる札だけを見せる。
// 乱数や短縮上限は戦闘処理と同じ関数を使い、表示のためには進めない。
import type { GenreOption, RunState, Save } from '../../data/saveSchema.ts'
import { tidePlan } from '../../game/allySupport.ts'
import type { GameContext } from '../../game/context.ts'
import { skillPreview } from '../../game/skills.ts'
import { SPELL_IDS } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT, SPELL_TEXT } from '../../text/names.ts'
import { SKILL_BATTLE } from '../../text/partySkills.ts'

export type SkillChange = {
  readonly key: string
  readonly from: string
  readonly to: string
}

function optionText(o: GenreOption, ctx: GameContext): string {
  const name = say(GENRE_TEXT[o.genre].name)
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

export function tideChanges(run: RunState, ctx: GameContext): SkillChange[] {
  return memberChanges(run, tidePlan(run, ctx) ?? [], ctx)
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
  preview.options?.forEach((option, i) => {
    const before = run.battle?.genreOptions[i]
    if (!before) return
    const oldLabel = optionText(before, ctx)
    const newLabel = optionText(option, ctx)
    if (oldLabel !== newLabel) lines.push({ key: String(i), from: oldLabel, to: `→ ${newLabel}` })
  })
  return lines
}
