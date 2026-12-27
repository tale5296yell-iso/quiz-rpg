import { expect, it } from 'vitest'
import { veteran } from '../../tests/fixtures/play.ts'
import { loadContent } from '../data/load.ts'
import { clearNextArea, skipToBoss } from '../dev/debugOps.ts'
import { BALANCE } from '../game/balance.ts'
import { createGameContext } from '../game/context.ts'
import { step } from '../game/run.ts'
import { areaZakoIds } from '../game/stages.ts'
import { withTalker } from '../ui/view/storyView.ts'
import { roadTalker, sceneSteps } from './sceneSteps.ts'

const ctx = createGameContext(await loadContent(), BALANCE)

it.each([
  ['cave', 'yadorin', 3, [4, 5, 6]],
  ['cave', 'chouchin', 5, [6]],
  ['factory', 'nejichu', 3, [4, 5]],
  ['seatemple', 'kaigaraika', 5, [6, 7, 8]],
  ['skytemple', 'kumoryu', 7, [8]],
  ['ice', 'yoroipen', 1, [2]],
  ['ice', 'tateazarashi', 3, [4]],
  ['darkforest', 'yamineko', 1, [2]],
  ['darkforest', 'kinoshishi', 5, [6, 7, 8]],
  ['castle', 'rappagaeru', 2, [1]],
] as const)(
  '%s の %s は会話の面に残し、同行・待ち合わせ中や初対面の前には出さない',
  (areaId, baseId, meeting, away) => {
    const area = ctx.index.areaById.get(areaId)
    if (!area) throw new Error(areaId)
    const id = `${baseId}-${areaId}`
    expect(area.stages[meeting - 1]?.monsterIds).toContain(id)
    for (const n of away) {
      const stage = area.stages[n - 1]
      if (!stage) throw new Error(String(n))
      expect([...stage.monsterIds, area.rareMonsterId]).not.toContain(id)
      expect(new Set(stage.monsterIds).size).toBeGreaterThanOrEqual(stage.zakoCount)
    }
  },
)

it('新しい24種は予定した2面で会話相手を押しのけず、通常の抽選で出会える', () => {
  const additions = [
    ['hisashimaru-snow', 4, 6],
    ['wanagedako-festival', 3, 5],
    ['hankogani-factory', 2, 4],
    ['hoshiwatari-observatory', 4, 6],
    ['tanahebi-library', 3, 5],
    ['tojitsubasa-library', 7, 9],
    ['iwapyon-volcano', 1, 3],
    ['ifrit-volcano', 5, 7],
    ['mozahirame-seatemple', 4, 6],
    ['shionone-seatemple', 7, 9],
    ['kendawani-toyland', 1, 3],
    ['tekagezaru-toyland', 7, 9],
    ['nijibire-skytemple', 2, 5],
    ['rinkomori-skytemple', 4, 7],
    ['hanebashiri-skytemple', 6, 8],
    ['gizapafi-ice', 2, 5],
    ['shimotsubasa-ice', 4, 7],
    ['tsuraratego-ice', 6, 8],
    ['tsuyuhada-darkforest', 2, 5],
    ['tsukikage-darkforest', 4, 7],
    ['tanemajiro-darkforest', 6, 8],
    ['tomoshingo-castle', 2, 5],
    ['kazemia-castle', 4, 7],
    ['shikigorira-castle', 6, 8],
  ] as const
  const party = ['kinokon-forest', 'mokomoko-forest']
  let ready = veteran(5000, party)
  for (const area of ctx.content.areas) {
    const expected = area.order <= 4 ? 10 : area.order <= 8 ? 12 : area.order <= 12 ? 13 : 12
    expect(areaZakoIds(area), area.id).toHaveLength(expected)
    const save = skipToBoss(ready, area)
    for (const [id, first, next] of additions) {
      if (!id.endsWith(`-${area.id}`)) continue
      expect(
        area.stages.flatMap((s, i) => (s.monsterIds.includes(id) ? [i + 1] : [])),
        id,
      ).toEqual([first, next])
      for (const stageIndex of [first - 1, next - 1]) {
        let found = false
        for (let seed = 1; seed <= 32 && !found; seed++) {
          const [action] = withTalker(
            save,
            [{ type: 'startStage', areaId: area.id, stageIndex, party, seed }],
            ctx,
            (scene) => sceneSteps(scene).length > 0,
            roadTalker,
          )
          if (action?.type !== 'startStage') throw new Error(id)
          const { run } = step(save, { ...action, seq: save.eventSeq }, ctx)
          if (!run) throw new Error(id)
          expect(new Set(run.zakoIds).size).toBe(area.stages[stageIndex]?.zakoCount)
          if (action.firstZako) expect(run.zakoIds[0]).toBe(action.firstZako)
          found = run.zakoIds.includes(id)
        }
        expect(found, `${id} の ${stageIndex + 1} 面`).toBe(true)
      }
    }
    ready = clearNextArea(ready, ctx.content.areas)
  }
})
