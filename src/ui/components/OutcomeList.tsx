// 勝利・敗北の画面で共通の欄：経験値、レベルアップ、覚えた呪文（説明つき）（M3 の 2.4）。
// 呪文を覚えたときは、その説明をいちばん上に大きく出す（D2）。

import type { DisplayMode } from '../../game/types.ts'
import { say } from '../../text/entry.ts'
import { SPELL_TEXT } from '../../text/names.ts'
import { OUTCOME } from '../../text/screens.ts'
import type { OutcomeView } from '../view/outcomeView.ts'
import { Ruby } from './Ruby.tsx'

export function LearnedSpells({
  view,
  mode,
}: {
  readonly view: OutcomeView
  readonly mode: DisplayMode
}) {
  if (view.spellsLearned.length === 0) return null
  return (
    <>
      {view.spellsLearned.map((spell) => (
        <section
          key={spell}
          className="fx-glow flex flex-col gap-1 rounded-3xl border-2 border-amber-400 bg-amber-100 p-4"
        >
          <p className="text-ui ruby-lines text-xl font-bold">
            <Ruby
              text={say(OUTCOME.spellLearned, { spell: say(SPELL_TEXT[spell].name) })}
              mode={mode}
            />
          </p>
          <p className="text-ui ruby-lines text-base">
            <Ruby text={say(SPELL_TEXT[spell].learned)} mode={mode} />
          </p>
          <p className="text-ui ruby-lines text-base font-bold">
            <Ruby text={say(OUTCOME.noAttack)} mode={mode} />
          </p>
        </section>
      ))}
    </>
  )
}

export function OutcomeList({
  view,
  mode,
}: {
  readonly view: OutcomeView
  readonly mode: DisplayMode
}) {
  return (
    <ul className="text-ui flex flex-col gap-1 text-lg font-bold">
      {view.exp > 0 ? (
        <li>
          <Ruby text={say(OUTCOME.exp, { exp: view.exp })} mode={mode} />
        </li>
      ) : null}
      {view.levelUp !== null ? (
        <li className="text-emerald-700">
          <Ruby text={say(OUTCOME.levelUp, { level: view.levelUp.to })} mode={mode} />
          <span className="block text-base">
            <Ruby
              text={say(OUTCOME.growth, { hp: view.levelUp.maxHpGain, mp: view.levelUp.maxMpGain })}
              mode={mode}
            />
          </span>
        </li>
      ) : null}
      <li className="text-base font-normal">
        <Ruby
          text={
            view.toNextLevel === null
              ? say(OUTCOME.maxLevel)
              : say(OUTCOME.nextLevel, { exp: view.toNextLevel })
          }
          mode={mode}
        />
      </li>
    </ul>
  )
}
