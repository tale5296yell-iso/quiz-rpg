import { type CSSProperties, useEffect, useState } from 'react'
import { useDialogBack } from '../../effects/useDeviceBack.ts'
// 仲間の顔の欄（M19 の D11。なかまの帯の中に横に並べる。敵のすぐ下）と、顔を押したときの窓。
// 顔のまわりの輪は、仲間の スキルの貯まり（正解の数の粒。得意で2つ）。顔の左上に得意のジャンルのアイコン（案 d）。
// 顔の下の端は、発動できれば宝石、満タンでも使えなければ鍵。かばう・きぜつなどは文字で示す。
// Lv は顔を押した窓にだけ出す（U1）。
// 判断は battleView（純粋関数）。再生中は cue の HP と貯まりを出す（攻撃の後に輪が満ちる。U3）。

import { toPlainText } from '../../../data/furigana.ts'
import type { ArtCatalog } from '../../../data/schema.ts'
import type { DisplayMode } from '../../../game/types.ts'
import { BATTLE } from '../../../text/battle.ts'
import { say } from '../../../text/entry.ts'
import { GENRE_TEXT } from '../../../text/names.ts'
import { SKILL_BATTLE } from '../../../text/partySkills.ts'
import { Bar } from '../../components/Bar.tsx'
import { CmdButton } from '../../components/CmdButton.tsx'
import { GenreIcon, Icon } from '../../components/Icon.tsx'
import { MonsterFace } from '../../components/MonsterFace.tsx'
import { Ruby } from '../../components/Ruby.tsx'
import { Window } from '../../components/Window.tsx'
import { afterImpact } from '../../effects/afterImpact.ts'
import { flightMs } from '../../effects/attackSequence.ts'
import { attackVisual } from '../../effects/attackVisual.ts'
import { enemyImpact } from '../../effects/enemyVisual.ts'
import type { Cue } from '../../effects/timeline.ts'
import { aimLabel, type BattleView, type MemberView, memberChip } from '../../view/battleView.ts'

type RowProps = {
  readonly members: readonly MemberView[]
  readonly catalog: ArtCatalog
  readonly cue: Cue | null
  readonly cueIndex: number
  readonly mode: DisplayMode
  readonly onFace: (id: string) => () => void
  /** 次の敵の番は全体攻撃（かばう している子の札を「まとめて」にする。いその指摘 2026-12-11） */
  readonly sweepComing: boolean
  /** みとおし で見た、次に ねらわれる子とダメージの幅（M28。答えるまで札に残す。再生中は null） */
  readonly foreseen: BattleView['foreseen']
}

function SkillMark({ active }: { readonly active: boolean }) {
  return (
    <svg className="skill-mark" aria-hidden="true" viewBox="0 0 72 28">
      {active ? (
        <>
          <path d="M36 1 49 14 36 27 23 14Z" fill="#754413" stroke="#ffcf6e" strokeWidth="1.3" />
          <path d="M36 2 48 14 36 26 24 14Z" fill="url(#gGold)" />
          <path d="M36 4 46 14 36 24 26 14Z" fill="#00768a" stroke="#512e10" />
          <path d="M36 4 46 14 36 12 26 14Z" fill="#71fff6" />
          <path d="M26 14 36 12 36 24Z" fill="#14c4ca" />
          <path d="M36 6Q37 13 44 14Q37 15 36 22Q35 15 28 14Q35 13 36 6" fill="#fff" />
        </>
      ) : (
        <>
          <circle cx="36" cy="14" r="11" fill="#0c2332" stroke="#a1b5be" strokeWidth="1.8" />
          <path
            d="M32.5 13v-2a3.5 3.5 0 0 1 7 0v2"
            stroke="#d4e1e7"
            strokeWidth="2.2"
            fill="none"
          />
          <rect x="30" y="12" width="12" height="9" rx="1.8" fill="#d4e1e7" />
          <path d="M36 15v2.5" stroke="#0b2536" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

export function PartyRow({
  members,
  catalog,
  cue,
  cueIndex,
  mode,
  onFace,
  sweepComing,
  foreseen,
}: RowProps) {
  // 敵の攻撃が届くまでは直前の HP。攻撃の再生自体を作り直さず、札だけを更新する。
  const [landed, setLanded] = useState<Cue | null>(null)
  useEffect(() => {
    if (!cue?.beforeImpact) return
    return afterImpact(enemyImpact(cue), () => setLanded(cue))
  }, [cue])
  const displayed = cue?.beforeImpact && landed !== cue ? cue.beforeImpact : cue?.members
  if (members.length === 0) return null
  const playing = cue !== null
  // ぬし戦の連撃だけ、中央の合計と同時に各自の数字を見比べられるようにする。
  // 着弾済みの分を再生位置から直接求め、早送りやスキップで数字を残さない。
  const attack = cue?.attack
  const landedHits =
    attack?.combined && attack.hits.length > 1 && attack.total > 0
      ? attack.hits.slice(0, cue?.landed ?? 0)
      : []
  return (
    <div className={`party party-${members.length}`}>
      {members.map((m, index) => {
        // 再生中は cue の HP と貯まり（攻撃の cue の後に輪が満ちる）。
        // 顔のまわりの粒は外した（光の輪と、顔を押したときの「あと ○回」で足りる。いその指摘 2026-12-11）
        const live = displayed?.find((x) => x.id === m.id)
        const hp = live?.hp ?? m.hp
        const wait = Math.min(live?.cooldown ?? m.need - m.filled, m.need)
        const filled = m.need - wait
        const fainted = hp <= 0
        const hit = cue?.effect === 'memberHit' && cue.targets.includes(m.id)
        // 1匹ずつ攻撃する：攻撃した子だけが跳ねる（得意なら大きく。M19 の N17）
        const strike = attack?.hits.find((h) => h.attacker === m.id)
        const damage = landedHits.find((h) => h.attacker === m.id)?.amount
        const jump = strike ? (strike.favorite ? 'face-jump-big' : 'face-jump') : ''
        const aim = fainted ? null : aimLabel(m, foreseen)
        const showAim = aim !== null
        // 戦闘結果ではすでに気絶していても、札と読み上げには着弾後に反映する。
        const priority = fainted ? say(BATTLE.faintedLabel) : m.state === 'fainted' ? '' : aim
        const chip = priority ?? memberChip(m, wait, sweepComing)
        const status = priority ?? memberChip(m, wait, sweepComing, 'aria')
        // 知恵比べで仲間に なった瞬間：帯に ぽんと入る（M19 の D9）
        const joining = cue?.kind === 'joined'
        const ready = !fainted && m.need > 0 && wait === 0
        const showMark =
          ready && !m.wallLeft && !m.activeEffect && !showAim && m.state === 'ready' && !playing
        const skillName = m.skillName
        return (
          <div
            key={m.id}
            data-member={m.id}
            data-own-tap=""
            className={`face-col ${joining ? 'face-join' : ''} ${fainted ? 'face-out' : ''} ${m.danger && !playing ? 'face-danger' : ''}`}
          >
            <button
              type="button"
              className={`face ${ready ? 'face-ready' : ''}`}
              data-ally-received={cue?.ally?.recipientIndices.includes(index) || undefined}
              disabled={playing || fainted}
              onClick={onFace(m.id)}
              aria-label={`${toPlainText(m.monster.name)} ${showMark ? toPlainText(skillName) : ''} ${toPlainText(status)} HP ${hp}/${m.maxHp}`}
              aria-description={
                damage === undefined ? undefined : say(BATTLE.damageValue, { n: damage })
              }
            >
              <span
                className={`face-bust ${hit ? 'face-hit' : ''} ${jump}`}
                // 演出の key を変えて、跳ね・揺れを cue ごとに始めから
                key={`${m.id}-${hit || jump !== '' ? cueIndex : 'idle'}`}
                data-ally-caster={cue?.ally?.caster === m.id || undefined}
                data-attack={strike ? attackVisual(strike) : undefined}
                style={
                  strike && cue?.attack
                    ? ({
                        '--cast-at': `${strike.impactMs - flightMs(cue.attack)}ms`,
                      } as CSSProperties)
                    : undefined
                }
              >
                <span className="face-pic">
                  <MonsterFace
                    art={m.monster.art}
                    catalog={catalog}
                    label={toPlainText(m.monster.name)}
                    className="face-art face-emoji"
                  />
                </span>
                {m.need > 0 ? (
                  // スキルの溜まりのゲージ（いその要望）：1問ぶんずつの弧を、溜まった順に出す（粒と同じ時機）。
                  // 満ちたら白い輪が一度光る。動かすのは opacity だけ（古い端末で重くしない。plan-v0.2 8章）
                  <svg
                    className={`face-meter ${ready ? 'face-meter-full' : ''}`}
                    viewBox="0 0 60 60"
                    aria-hidden="true"
                  >
                    <circle className="face-meter-track" cx="30" cy="30" r="27" pathLength={100} />
                    {Array.from({ length: m.need }, (_, i) => (
                      // 1問ぶんの弧。太い半透明の弧を重ねて、ぼんやり光って見せる（filter は使わない）
                      <g
                        // biome-ignore lint/suspicious/noArrayIndexKey: 弧の位置そのものが識別子
                        key={i}
                        className={`face-meter-seg ${i < filled ? 'on' : ''}`}
                        strokeDasharray={`${100 / m.need} 100`}
                        strokeDashoffset={-(100 / m.need) * i}
                        style={{ '--d': `${(i - (filled - 2)) * 220}ms` } as CSSProperties}
                      >
                        <circle
                          className="face-meter-halo"
                          cx="30"
                          cy="30"
                          r="27"
                          pathLength={100}
                        />
                        <circle
                          className="face-meter-glow"
                          cx="30"
                          cy="30"
                          r="27"
                          pathLength={100}
                        />
                        <circle
                          className="face-meter-core"
                          cx="30"
                          cy="30"
                          r="27"
                          pathLength={100}
                        />
                      </g>
                    ))}
                    <circle className="face-meter-flash" cx="30" cy="30" r="27" />
                  </svg>
                ) : null}
                {cue?.targets.includes(m.id) && (hit || cue.kind === 'shieldBlock') ? (
                  <i
                    aria-hidden="true"
                    className="face-impact"
                    data-impact={
                      cue.kind === 'shieldBlock'
                        ? 'guard'
                        : cue.kind === 'sweep'
                          ? 'sweep'
                          : 'direct'
                    }
                  />
                ) : null}
                {/* ねらわれた子の上にダメージの数（敵が前に出た後。M19 の D11） */}
                {hit && cue?.amount !== null && cue?.amount !== undefined ? (
                  <b className="bfx-dmg bfx-dmg-me face-dmg" aria-hidden="true">
                    {cue.targetAmounts[cue.targets.indexOf(m.id)] ?? cue.amount}
                  </b>
                ) : null}
                <span className="face-fav" title={toPlainText(say(GENRE_TEXT[m.favorite].name))}>
                  <GenreIcon genre={m.favorite} />
                </span>
              </span>
              <span className="face-name" aria-hidden="true">
                <Ruby text={m.monster.name} mode={mode} />
              </span>
              {showMark ? (
                <span className={`face-chip face-skill ${m.usable ? 'skill-lit' : 'skill-sealed'}`}>
                  <SkillMark active={m.usable} />
                </span>
              ) : chip === '' ||
                (playing &&
                  ready &&
                  !showAim &&
                  (m.state === 'ready' || m.state === 'wait')) ? null : (
                <span
                  className={`face-chip ${(m.state === 'covering' && sweepComing) || showAim ? 'face-chip-warn' : ''}`}
                >
                  <Ruby text={chip} mode={mode} />
                </span>
              )}
              <span className="face-hp">
                <Bar value={hp} max={m.maxHp} tone="hp" danger={m.danger && !playing} />
                <span className="face-num">
                  {hp}
                  <small>/{m.maxHp}</small>
                </span>
              </span>
            </button>
            {damage !== undefined ? (
              <b key={cueIndex} className="face-strike-damage" aria-hidden="true">
                <Icon name="power" />
                {damage}
              </b>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

type SheetProps = {
  readonly member: MemberView
  readonly catalog: ArtCatalog
  readonly mode: DisplayMode
  readonly boss: boolean
  readonly onUse: () => void
  readonly onClose: () => void
}

/**
 * 顔を押したときの窓（M19 の D11。いその指摘で作り直した）：3段に分ける。
 * 見出し（顔・名前・Lv・HP）→「とくい」の欄（ジャンルと、その意味）→「スキル」の欄（名前・効き目・使えるまでの粒）。
 * 欄ごとに見出しの札を付け、「2ばい」がスキルの名前だと分かるようにする。いそ の スキルの窓とそろえる（U5）
 */
export function MemberSheet({ member, catalog, mode, boss, onUse, onClose }: SheetProps) {
  useDialogBack(onClose)
  const genre = say(GENRE_TEXT[member.favorite].name)
  return (
    <Window className="sheet msheet" boss={boss} role="dialog">
      <div className="sheet-body">
        <div className="mhead">
          <span className="mhead-pic">
            <MonsterFace
              art={member.monster.art}
              catalog={catalog}
              label={toPlainText(member.monster.name)}
              className="face-art face-emoji"
            />
          </span>
          <span className="mhead-body">
            <b className="mhead-name">
              <Ruby text={member.monster.name} mode={mode} />
              <small>
                <Ruby text={say(BATTLE.level, { n: member.level })} mode={mode} />
              </small>
              <small className="ruby-lines">
                <Ruby text={say(BATTLE.attackRate, { rate: member.attackRate })} mode={mode} />
              </small>
            </b>
            <span className="face-hp">
              <Bar value={member.hp} max={member.maxHp} tone="hp" danger={member.danger} />
              <span className="face-num">
                {member.hp}
                <small>/{member.maxHp}</small>
              </span>
            </span>
          </span>
        </div>

        <section className="msec">
          <h3 className="msec-head">
            <Ruby text={say(BATTLE.favorite)} mode={mode} />
          </h3>
          <div className="msec-row">
            <span className="face-fav msec-icon">
              <GenreIcon genre={member.favorite} />
            </span>
            <span className="msec-text">
              <b>
                <Ruby text={genre} mode={mode} />
              </b>
              <small className="ruby-lines">
                <Ruby text={say(BATTLE.favoriteNote, { genre })} mode={mode} />
              </small>
            </span>
          </div>
        </section>

        <section className="msec">
          <h3 className="msec-head">
            <Ruby text={say(BATTLE.skillHead)} mode={mode} />
          </h3>
          <div className="msec-text">
            <b className="msec-skill">
              <Ruby text={member.skillName} mode={mode} />
            </b>
            <small className="ruby-lines">
              <Ruby text={member.skillNote} mode={mode} />
            </small>
            {member.skillRule ? (
              <small className="ruby-lines skill-rule">
                <Ruby text={member.skillRule} mode={mode} />
              </small>
            ) : null}
          </div>
          {member.pausePower ? (
            <p className="msec-pause ruby-lines">
              <Ruby text={say(SKILL_BATTLE.pauseNote, { n: member.pausePower })} mode={mode} />
            </p>
          ) : null}
          {member.changes.length > 0 ? (
            <div className="msec-preview">
              <b>
                <Ruby text={say(SKILL_BATTLE.preview)} mode={mode} />
              </b>
              {member.changes.map((change) => (
                <div className="msec-change" key={change.key}>
                  <span>
                    <Ruby text={change.from} mode={mode} />
                  </span>
                  <strong>
                    <Ruby text={change.to} mode={mode} />
                  </strong>
                </div>
              ))}
            </div>
          ) : null}
          {member.need > 0 ? (
            <div className={`msec-ready ${member.usable ? 'msec-ready-ok' : ''}`}>
              <span className="msec-dots" aria-hidden="true">
                {Array.from({ length: member.need }, (_, i) => (
                  <i
                    // biome-ignore lint/suspicious/noArrayIndexKey: 粒の位置そのものが識別子
                    key={i}
                    className={i < member.filled ? 'on' : ''}
                  />
                ))}
              </span>
              <span className="ruby-lines">
                <Ruby
                  text={
                    member.pausePower
                      ? say(SKILL_BATTLE.resume)
                      : member.usable
                        ? say(BATTLE.memberReadyNote)
                        : (member.reason ?? say(BATTLE.memberReadyNote))
                  }
                  mode={mode}
                />
              </span>
            </div>
          ) : member.reason !== null ? (
            <p className="msec-ready ruby-lines">
              <Ruby text={member.reason} mode={mode} />
            </p>
          ) : null}
        </section>
      </div>
      <div className="sheet-actions">
        <CmdButton variant="quiet" onClick={onClose}>
          <Ruby text={say(BATTLE.back)} mode={mode} />
        </CmdButton>
        {member.usable ? (
          <CmdButton variant="primary" onClick={onUse}>
            <Ruby text={say(BATTLE.use)} mode={mode} />
          </CmdButton>
        ) : null}
      </div>
    </Window>
  )
}
