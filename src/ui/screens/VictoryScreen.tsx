// 勝利の画面と「戦闘の間」（design.md 6.1、M3 の D2）。
// ザコに勝ったときは、ふだんは戦闘画面のまま自動で次へ進む（D31）。この画面に来るのは、呪文を覚えたときだけ：
// 呪文の説明をいちばん上に大きく出し、［次へ］（next）でタップを待つ。next の後はフィールドで止まる（M7 の D5）。
// フィールド（battle が null。v0.1 の「戦闘の間」）では、進み具合と、いやし・［すすむ］（advance）・［設定］を出す
// （撤退は設定から確かめつき。M4 の D9）。見た目は M10 で作り直す。
// ボスに勝ったら、エリアクリアの結果（記録・しんきろく・図鑑の1行）と［つぎへ］。

import { toPlainText } from '../../data/furigana.ts'
import type { Save } from '../../data/saveSchema.ts'
import type { ArtCatalog } from '../../data/schema.ts'
import type { GameContext } from '../../game/context.ts'
import type { ActionBody } from '../../game/run.ts'
import { playerStatus } from '../../game/save.ts'
import { canCast } from '../../game/spells.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT, SPELL_TEXT } from '../../text/names.ts'
import { COMMON, OUTCOME } from '../../text/screens.ts'
import { Button } from '../components/Button.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { LearnedSpells, OutcomeList } from '../components/OutcomeList.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { nextIsBoss, type OutcomeView, outcomeView } from '../view/outcomeView.ts'
import { type PlayProps, sendGame } from './shared.ts'

function Progress({ save, ctx }: { readonly save: Save; readonly ctx: GameContext }) {
  const run = save.run
  if (run === null) return null
  const area = ctx.index.areaById.get(run.areaId)
  if (area === undefined) return null
  const mode = save.profile.display
  const status = playerStatus(save, ctx.balance)
  return (
    <section className="panel flex flex-col gap-2 rounded-3xl p-3">
      <p className="text-ui font-bold">
        <Ruby text={say(OUTCOME.progress)} mode={mode} />
      </p>
      <ol
        className="flex items-center gap-2 text-2xl"
        aria-label={`${run.defeatedCount}/${area.stageCount}`}
      >
        {Array.from({ length: area.stageCount }, (_, i) => (
          // 倒したザコは ●、残りは ○（色だけにしない）
          // biome-ignore lint/suspicious/noArrayIndexKey: ステージの位置そのものが識別子
          <li key={i}>{i < run.defeatedCount ? '●' : '○'}</li>
        ))}
        <li className="text-ui text-base font-bold">
          → <Ruby text={say(OUTCOME.boss)} mode={mode} />
        </li>
      </ol>
      <p className="flex gap-4 text-sm font-bold">
        {/* Ruby は文字だけを返すので、span で包まないと gap が効かない */}
        <span>
          <Ruby text={say(COMMON.hp, { hp: run.hp, maxHp: status.maxHp })} mode={mode} />
        </span>
        <span>
          <Ruby text={say(COMMON.mp, { mp: run.mp, maxMp: status.maxMp })} mode={mode} />
        </span>
      </p>
    </section>
  )
}

function MonsterNote({
  view,
  catalog,
  mode,
}: {
  readonly view: OutcomeView
  readonly catalog: ArtCatalog
  readonly mode: Save['profile']['display']
}) {
  return (
    <section className="panel flex gap-3 rounded-2xl p-3 text-sm">
      <MonsterArt
        art={view.monster.art}
        catalog={catalog}
        label={toPlainText(view.monster.name)}
        className="h-14 w-14 shrink-0"
        emojiClassName="text-3xl"
      />
      <div className="flex flex-col gap-1">
        <span className="text-ui font-bold">
          {view.weakness === null ? (
            <Ruby text={say(OUTCOME.weaknessUnknown)} mode={mode} />
          ) : (
            <Ruby
              text={say(OUTCOME.weakness, {
                genre: `${GENRE_TEXT[view.weakness].icon} ${say(GENRE_TEXT[view.weakness].name)}`,
              })}
              mode={mode}
            />
          )}
        </span>
        <span className="text-content ruby-lines">
          <Ruby text={view.monster.description} mode={mode} />
        </span>
      </div>
    </section>
  )
}

export function VictoryScreen({ save, ctx, dispatch, guard }: PlayProps) {
  const mode = save.profile.display
  const view = outcomeView(save, ctx)
  // フィールド（battle が null）なら advance、勝利の画面なら next だけ（フィールドで止まる。M7 の D5）
  const proceed: readonly ActionBody[] = view === null ? [{ type: 'advance' }] : [{ type: 'next' }]
  const status = playerStatus(save, ctx.balance)
  const iyashi = view === null && status.spells.includes('iyashi')

  if (view?.isBoss) {
    const cleared = view.cleared
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-3 p-4">
        <h1 className="text-ui ruby-lines text-3xl font-bold">
          <Ruby text={say(OUTCOME.areaCleared, { area: view.area.name })} mode={mode} />
        </h1>
        {cleared?.firstClear ? (
          <p className="text-ui fx-pop text-2xl font-bold text-amber-600">
            <Ruby text={say(OUTCOME.firstClear)} mode={mode} />
          </p>
        ) : null}
        <LearnedSpells view={view} mode={mode} />
        <OutcomeList view={view} mode={mode} />
        {cleared !== null ? (
          <ul className="panel text-ui flex flex-col gap-1 rounded-3xl p-3 text-base font-bold">
            <RecordLine
              text={say(OUTCOME.recordCombo, { n: cleared.combo })}
              isNew={cleared.newRecords.includes('bestCombo')}
              mode={mode}
            />
            <RecordLine
              text={say(OUTCOME.recordFewest, { n: cleared.questions })}
              isNew={cleared.newRecords.includes('fewestQuestions')}
              mode={mode}
            />
            {cleared.noDamage ? (
              <RecordLine
                text={say(OUTCOME.recordNoDamage)}
                isNew={cleared.newRecords.includes('noDamageClear')}
                mode={mode}
              />
            ) : null}
          </ul>
        ) : null}
        <p className="text-ui text-base font-bold">
          <Ruby
            text={say(OUTCOME.bestiary, {
              met: view.bestiary.met,
              total: view.bestiary.total,
              known: view.bestiary.known,
            })}
            mode={mode}
          />
        </p>
        <MonsterNote view={view} catalog={ctx.content.art} mode={mode} />
        <Button onClick={guard(() => sendGame(dispatch, save, [{ type: 'next' }]))}>
          <Ruby text={say(COMMON.next)} mode={mode} />
        </Button>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-3 p-4">
      {view !== null ? (
        <>
          <LearnedSpells view={view} mode={mode} />
          <h1 className="text-ui ruby-lines text-2xl font-bold">
            <Ruby text={say(OUTCOME.defeated, { monster: view.monster.name })} mode={mode} />
          </h1>
          <OutcomeList view={view} mode={mode} />
        </>
      ) : null}
      <Progress save={save} ctx={ctx} />
      {iyashi ? (
        // フィールドで いやし（HP が減っているときだけ押せる。M7 の D4）
        <Button
          variant="secondary"
          disabled={!canCast(save, 'iyashi', ctx)}
          glow={canCast(save, 'iyashi', ctx)}
          onClick={guard(() =>
            sendGame(dispatch, save, [{ type: 'castSpell', spell: 'iyashi' }], 'menu'),
          )}
        >
          <Ruby text={say(SPELL_TEXT.iyashi.name)} mode={mode} />{' '}
          <Ruby text={say(BATTLE.mpCost, { mp: ctx.balance.spells.iyashi.mpCost })} mode={mode} />
        </Button>
      ) : null}
      <Button onClick={guard(() => sendGame(dispatch, save, proceed))}>
        <Ruby
          text={say(nextIsBoss(save, ctx) ? OUTCOME.advanceBoss : OUTCOME.advance)}
          mode={mode}
        />
      </Button>
      {view === null ? (
        // 戦闘の間から再開したとき：撤退は設定から、確かめつき（design.md 4.14、M4 の D9）
        <Button
          variant="secondary"
          onClick={guard(() => dispatch({ type: 'settings', open: true, now: Date.now() }))}
        >
          <Ruby text={say(COMMON.settings)} mode={mode} />
        </Button>
      ) : null}
    </main>
  )
}

function RecordLine({
  text,
  isNew,
  mode,
}: {
  readonly text: string
  readonly isNew: boolean
  readonly mode: Save['profile']['display']
}) {
  return (
    <li>
      <Ruby text={text} mode={mode} />
      {isNew ? (
        <span className="ml-2 rounded bg-amber-400 px-1 text-sm">
          <Ruby text={say(OUTCOME.newRecord)} mode={mode} />
        </span>
      ) : null}
    </li>
  )
}
