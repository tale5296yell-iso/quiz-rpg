// 開発用：絵の確認の画面（?art。M8 の D9）。本番のビルドには入らない（App.tsx から動的 import。check-dist が DEV_MARKERS で確かめる）。
// 全モンスターを、エリアの戦闘の背景の上に戦闘に近い大きさで並べる。動き／止める、座標を重ねる、やられた顔を切り替える。
// 絵の制作では、Claude が加工して入れたら、ユーザーがここで1体ずつ見て OK・NG を伝える（plan-v0.2 5.2）。

import { useState } from 'react'
import { artSetFiles } from '../data/art.ts'
import { toPlainText } from '../data/furigana.ts'
import { ART_URLS } from '../data/load.ts'
import type { Area, Backdrop, Monster } from '../data/schema.ts'
import type { GameContext } from '../game/context.ts'
import { areaMonsterIds, areaRareIds, areaTrainingIds } from '../game/stages.ts'
import { MonsterArt } from '../ui/components/MonsterArt.tsx'
import { backdropUrl } from '../ui/view/artView.ts'

type Props = { readonly ctx: GameContext }

/** モンスターが出るエリアと、ボスかどうか */
function placeOf(monster: Monster, areas: readonly Area[]): { area: Area | null; boss: boolean } {
  // レアは、そのエリアの背景で見比べる（M16 の D3）
  const area =
    areas.find((a) =>
      [...areaMonsterIds(a), ...areaRareIds(a), ...areaTrainingIds(a)].includes(monster.id),
    ) ?? null
  return { area, boss: area?.bossId === monster.id }
}

export default function ArtGallery({ ctx }: Props) {
  const [still, setStill] = useState(false)
  const [guides, setGuides] = useState(false)
  const [defeated, setDefeated] = useState(false)
  const catalog = ctx.content.art
  const toggle = (label: string, value: boolean, set: (v: boolean) => void) => (
    <label className="flex min-h-14 items-center gap-2 rounded-xl bg-white/80 px-3 text-sm font-bold">
      <input type="checkbox" checked={value} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  )

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-800 p-3 text-stone-900">
      <div className="mx-auto flex max-w-[400px] flex-col gap-3">
        <h1 className="text-lg font-black text-white">絵の確認（開発用。?art）</h1>
        <div className="flex flex-wrap gap-2">
          {toggle('止める', still, setStill)}
          {toggle('座標を 重ねる', guides, setGuides)}
          {import.meta.hot && toggle('負けを認めた顔', defeated, setDefeated)}
        </div>

        {ctx.content.monsters.map((monster) => {
          const { area, boss } = placeOf(monster, ctx.content.areas)
          const bg = backdropUrl(
            boss ? (area?.art?.boss ?? area?.art?.battle) : area?.art?.battle,
            ART_URLS,
          )
          const focus = (() => {
            const name = boss ? (area?.art?.boss ?? area?.art?.battle) : area?.art?.battle
            const b = name === undefined ? undefined : catalog.backdrops[name]
            return b?.kind === 'battle' ? b.focusY : 0.5
          })()
          const set =
            monster.art.image === undefined ? undefined : catalog.monsters[monster.art.image]
          const defeatedUrl =
            defeated && set?.defeated === true && monster.art.image !== undefined
              ? `${import.meta.env.BASE_URL}src/assets/art/${artSetFiles(monster.art.image, set).defeated}.webp`
              : undefined
          return (
            <section key={monster.id} className="overflow-hidden rounded-2xl bg-white">
              <div
                className="relative flex h-[300px] items-end justify-center bg-stone-300 bg-cover pb-6"
                style={
                  bg === null
                    ? undefined
                    : { backgroundImage: `url(${bg})`, backgroundPosition: `50% ${focus * 100}%` }
                }
              >
                {defeatedUrl !== undefined ? (
                  <img
                    src={defeatedUrl}
                    alt=""
                    className={
                      boss
                        ? 'h-[240px] w-[340px] object-contain object-bottom'
                        : 'h-[120px] w-[180px] object-contain object-bottom'
                    }
                  />
                ) : (
                  <MonsterArt
                    art={monster.art}
                    catalog={catalog}
                    label={toPlainText(monster.name)}
                    still={still}
                    showGuides={guides}
                    className={boss ? 'h-[240px] w-[340px]' : 'h-[120px] w-[180px]'}
                    emojiClassName="text-7xl"
                  />
                )}
              </div>
              <p className="px-3 py-2 text-sm">
                <b>{toPlainText(monster.name)}</b>（{monster.id}）{boss ? ' ボス' : ''} 絵：
                {monster.art.image ?? 'なし（絵文字）'}
                {set?.scale !== undefined ? ` 大きさ ${set.scale}` : ''}
              </p>
            </section>
          )
        })}

        <h2 className="text-base font-black text-white">背景</h2>
        {Object.entries(catalog.backdrops).map(([name, backdrop]) => (
          <BackdropCard key={name} name={name} backdrop={backdrop} guides={guides} />
        ))}
      </div>
    </div>
  )
}

function BackdropCard({
  name,
  backdrop,
  guides,
}: {
  readonly name: string
  readonly backdrop: Backdrop
  readonly guides: boolean
}) {
  const url = backdropUrl(name, ART_URLS)
  const dot = (x: number, y: number, color: string) => (
    <span
      className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
      style={{ left: `${x * 100}%`, top: `${y * 100}%`, background: color }}
    />
  )
  return (
    <section className="overflow-hidden rounded-2xl bg-white">
      <div className="relative">
        {url === null ? (
          <p className="p-3 text-sm">ファイルがない</p>
        ) : (
          <img src={url} alt="" className="block w-full" />
        )}
        {guides && backdrop.kind === 'battle' ? (
          <span
            className="absolute right-0 left-0 border-t-2 border-dashed border-cyan-300"
            style={{ top: `${backdrop.focusY * 100}%` }}
          />
        ) : null}
        {guides && backdrop.kind === 'field' ? (
          <>
            {dot(backdrop.vanish[0], backdrop.vanish[1], '#00e5ff')}
            {dot(backdrop.encounter[0], backdrop.encounter[1], '#ff00c8')}
            {backdrop.sign !== undefined ? (
              <span
                className="absolute -translate-x-1/2 -translate-y-1/2 border-2 border-yellow-300 text-center text-[10px] font-bold text-white"
                style={{
                  left: `${backdrop.sign.x * 100}%`,
                  top: `${backdrop.sign.y * 100}%`,
                  width: `${backdrop.sign.w * 100}%`,
                  transform: `translate(-50%, -50%) rotate(${backdrop.sign.rot}deg)`,
                }}
              >
                看板
              </span>
            ) : null}
          </>
        ) : null}
      </div>
      <p className="px-3 py-2 text-sm">
        <b>{name}</b>（{backdrop.kind === 'battle' ? '戦闘' : 'フィールド'}）
        {guides
          ? backdrop.kind === 'battle'
            ? ' 線：見せる位置'
            : ' 水色：消失点、桃色：出会いの位置、黄色：看板'
          : ''}
      </p>
    </section>
  )
}
