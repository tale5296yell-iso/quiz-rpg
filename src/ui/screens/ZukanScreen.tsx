// モンスター図鑑（M10 の D10・C6。design.md 4.9・5.5）：エリアの見出しと埋まり具合、4列の一覧、詳細の窓。
// 未遭遇は、絵の透明な部分から作る影絵（mask-image。filter は使わない）。説明文は、弱点が分かった後だけ読める。
// 判断は zukanView（純粋関数）。地図の上の帯の［図鑑］から開き、［戻る］で地図へ。

import { useState } from 'react'
import { toPlainText } from '../../data/furigana.ts'
import type { ArtCatalog } from '../../data/schema.ts'
import { bondOf } from '../../game/party.ts'
import type { DisplayMode } from '../../game/types.ts'
import { BATTLE } from '../../text/battle.ts'
import { say } from '../../text/entry.ts'
import { GENRE_TEXT } from '../../text/names.ts'
import { BOOK } from '../../text/quizBook.ts'
import { COMMON, COMPANIONS, OUTCOME, TRAINING, ZUKAN } from '../../text/screens.ts'
import { breakSentences } from '../../text/sentences.ts'
import { CmdButton } from '../components/CmdButton.tsx'
import { GenreIcon, Icon } from '../components/Icon.tsx'
import { MonsterArt } from '../components/MonsterArt.tsx'
import { MonsterShadow } from '../components/MonsterShadow.tsx'
import { Ruby } from '../components/Ruby.tsx'
import { Window } from '../components/Window.tsx'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import { trainingZukan } from '../view/trainingView.ts'
import { type ZukanEntry, zukanAreas } from '../view/zukanView.ts'
import { MenuScreen } from './MenuScreen.tsx'
import { BookTabs, QuizBook } from './QuizBook.tsx'
import type { PlayProps } from './shared.ts'

function Tile({
  entry,
  catalog,
  mode,
  onOpen,
}: {
  readonly entry: ZukanEntry
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly onOpen: () => void
}) {
  const unseen = entry.state === 'unseen'
  return (
    <button
      type="button"
      className={`zk-tile ${unseen ? 'zk-tile-unseen' : ''} ${entry.isBoss ? 'zk-tile-boss' : ''} ${entry.isRare ? 'zk-tile-rare' : ''}`}
      onClick={onOpen}
    >
      <span className="zk-art">
        {unseen ? (
          <MonsterShadow art={entry.monster.art} catalog={catalog} />
        ) : (
          <MonsterArt
            art={entry.monster.art}
            catalog={catalog}
            label={toPlainText(entry.monster.name)}
            still
          />
        )}
      </span>
      <span className="zk-name ruby-lines">
        <Ruby text={unseen ? say(ZUKAN.unseen) : entry.monster.name} mode={mode} />
      </span>
      {/* レアの札（出会う前から出す。色だけにしない。M16 の D3） */}
      {entry.isRare ? (
        <span className="zk-rare-tag">
          <Ruby text={say(ZUKAN.rareTag)} mode={mode} />
        </span>
      ) : null}
      {unseen ? null : (
        // 弱点の印：分かっていればジャンルのアイコン、まだなら「？」（色だけにしない）
        <span className={`zk-wk ${entry.weakness === null ? '' : 'zk-wk-known'}`}>
          {entry.weakness === null ? '?' : <GenreIcon genre={entry.weakness} />}
        </span>
      )}
      {/* 仲間の札：小さすぎて読めないので、ここだけ ふりがなを付けない（見出しの数のほうに付く） */}
      {entry.isMate ? (
        <span className="zk-mate">
          <Icon name="mate" />
          <Ruby text={say(COMPANIONS.zukanTag)} mode="kanji" />
        </span>
      ) : null}
    </button>
  )
}

/** 出会う前の一言を出す所の名前（金の ひなのページ。エリアの ID と重ならない） */
const TRAINING_PAGE = 'training:'

export function ZukanScreen({ save, ctx, dispatch, guard, story }: PlayProps) {
  const [quizzes, setQuizzes] = useState(false)
  const mode = save.profile.display
  const areas = zukanAreas(ctx.content.areas, ctx.index.monsterById, save)
  // 金の ひな（修行の子。会ってから、いちばん最後に1ページ。図鑑の数には入れない。M21 の K2）
  const training = trainingZukan(save, ctx)
  const [open, setOpen] = useState<string | null>(null)
  // 出会う前のモンスターを押したときの一言（ふつう・レア）。出したエリアの下に出す
  const [note, setNote] = useState<{ readonly area: string; readonly rare: boolean } | null>(null)
  const entry =
    [...areas.flatMap((a) => [...a.entries, ...a.rare]), ...(training ?? [])].find(
      (e) => e.monster.id === open,
    ) ?? null
  useDialogBack(entry === null ? null : () => setOpen(null))
  const back = guard(() => dispatch({ type: 'navigate', route: 'map', now: Date.now() }))
  const mate =
    entry === null ? undefined : save.progress.companions.find((c) => c.id === entry.monster.id)
  // お父さんの書き込み（M22 の D8）：説明文が読めるとき（弱点が分かった後）だけ、説明文の代わりに出す
  const fatherNote =
    entry === null || entry.description === null
      ? null
      : (story?.zukanNote(entry.monster.baseId) ?? null)
  const bond = mate === undefined ? null : bondOf(mate.visits, ctx.balance)
  if (quizzes)
    return (
      <QuizBook
        save={save}
        ctx={ctx}
        guard={guard}
        onBack={back}
        onSwitch={() => setQuizzes(false)}
      />
    )
  return (
    <MenuScreen
      catalog={ctx.content.art}
      progress={{ areas: ctx.content.areas, save }}
      heading={say(BOOK.heading)}
      mode={mode}
      footer={
        <CmdButton variant="primary" wide onClick={back}>
          <Ruby text={say(COMMON.back)} mode={mode} />
        </CmdButton>
      }
    >
      <BookTabs save={save} quizzes={false} guard={guard} onSwitch={() => setQuizzes(true)} />
      {areas.map((area) => (
        <Window key={area.area.id} className="zk-win">
          <p className="zk-area">
            <span className="ruby-lines">
              <Ruby text={area.area.name} mode={mode} />
            </span>
            <b>
              {area.met}
              <small>/{area.total}</small>
            </b>
            {area.rare.length > 0 ? (
              <span className="zk-rare-count">
                <Ruby
                  text={say(ZUKAN.rareCount, { met: area.rareMet, total: area.rare.length })}
                  mode={mode}
                />
              </span>
            ) : null}
            {/* 仲間の数（1匹もいない間は出さない） */}
            {area.mates > 0 ? (
              <span className="zk-mate-count">
                <Icon name="mate" />
                <Ruby
                  text={say(ZUKAN.mateCount, { n: area.mates, total: area.mateTotal })}
                  mode={mode}
                />
              </span>
            ) : null}
          </p>
          <div className="zk-grid">
            {[...area.entries, ...area.rare].map((e) => (
              <Tile
                key={e.monster.id}
                entry={e}
                catalog={ctx.content.art}
                mode={mode}
                onOpen={guard(() => {
                  if (e.state === 'unseen') {
                    setNote({ area: area.area.id, rare: e.isRare })
                    setOpen(null)
                  } else {
                    setNote(null)
                    setOpen(e.monster.id)
                  }
                })}
              />
            ))}
          </div>
          {note !== null && note.area === area.area.id ? (
            <p className="zk-note ruby-lines" role="status">
              <Ruby text={say(note.rare ? ZUKAN.rareUnseenTap : ZUKAN.unseenTap)} mode={mode} />
            </p>
          ) : null}
        </Window>
      ))}

      {training !== null ? (
        <Window className="zk-win zk-training">
          <p className="zk-area">
            <span className="ruby-lines">
              <Ruby text={say(TRAINING.zukanHead)} mode={mode} />
            </span>
          </p>
          <div className="zk-grid">
            {training.map((e) => (
              <Tile
                key={e.monster.id}
                entry={e}
                catalog={ctx.content.art}
                mode={mode}
                onOpen={guard(() => {
                  const unseen = e.state === 'unseen'
                  setNote(unseen ? { area: TRAINING_PAGE, rare: true } : null)
                  setOpen(unseen ? null : e.monster.id)
                })}
              />
            ))}
          </div>
          {note?.area === TRAINING_PAGE ? (
            <p className="zk-note ruby-lines" role="status">
              <Ruby text={say(ZUKAN.rareUnseenTap)} mode={mode} />
            </p>
          ) : null}
          <p className="zk-father ruby-lines">
            <Ruby text={say(TRAINING.zukanNote)} mode={mode} />
            <small>
              <Ruby text={say(TRAINING.zukanFrom)} mode={mode} />
            </small>
          </p>
        </Window>
      ) : null}

      {entry !== null ? (
        <div className="sheetm-wrap zk-detail-wrap">
          <button
            type="button"
            className="sheetm-back"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen(null)}
          />
          <Window className="sheetm zk-detail" role="dialog" ariaModal boss={entry.isBoss}>
            <div className="zk-detail-art">
              <MonsterArt
                art={entry.monster.art}
                catalog={ctx.content.art}
                label={toPlainText(entry.monster.name)}
              />
            </div>
            <h2 className="sheetm-title ruby-lines">
              <Ruby text={entry.monster.name} mode={mode} />
              {entry.isBoss ? (
                <span className="zk-boss-tag">
                  <Ruby text={say(OUTCOME.boss)} mode={mode} />
                </span>
              ) : null}
              {entry.isRare ? (
                <span className="zk-boss-tag zk-rare-detail-tag">
                  <Ruby text={say(ZUKAN.rareTag)} mode={mode} />
                </span>
              ) : null}
              {/* 仲間になっている子：「仲間」の札と仲よし★（M20 の D10） */}
              {bond !== null ? (
                <span className="zk-boss-tag zk-mate-tag">
                  <Icon name="mate" />
                  <Ruby text={say(COMPANIONS.zukanTag)} mode={mode} />
                  {bond > 1 ? ` ${'★'.repeat(bond)}` : ''}
                </span>
              ) : null}
            </h2>
            {/* 弱点と勝った数：同じ箱・同じ字体で縦に並べる（仲間の窓とそろえる。UI レビューの補足 2026-12-12） */}
            <div className="cp-stats zk-stats">
              <p className="zk-detail-row ruby-lines">
                <Ruby text={say(BATTLE.weakness)} mode={mode} />{' '}
                {entry.weakness === null ? (
                  <b>?</b>
                ) : (
                  <>
                    <GenreIcon genre={entry.weakness} />
                    <Ruby text={say(GENRE_TEXT[entry.weakness].name)} mode={mode} />
                  </>
                )}
              </p>
              <p className="ruby-lines">
                <Ruby text={say(ZUKAN.defeatedCount, { n: entry.defeated })} mode={mode} />
              </p>
            </div>
            <p
              className={`zk-desc ruby-lines ${entry.description === null ? 'zk-desc-locked' : ''}`}
            >
              {fatherNote !== null && story !== null ? (
                <b className="st-note-head">
                  <Ruby text={story.labels.zukanNote} mode={mode} />
                </b>
              ) : null}
              <Ruby
                text={breakSentences(fatherNote ?? entry.description ?? say(ZUKAN.descLocked))}
                mode={mode}
              />
            </p>
            <CmdButton wide onClick={guard(() => setOpen(null))}>
              <Ruby text={say(COMMON.close)} mode={mode} />
            </CmdButton>
          </Window>
        </div>
      ) : null}
    </MenuScreen>
  )
}
