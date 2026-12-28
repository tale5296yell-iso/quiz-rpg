import data, { rematch } from '../text/castleStory.ts'
import type { StoryLetter } from '../text/story.ts'
import type { StoryScene } from '../ui/view/storyView.ts'

export const castleLetter: StoryLetter = { chapter: 16, stage: 'strong', lines: data.letter }
export const questions = data.questions
// 面の会話相手と、実際に姿を見せる台本の範囲。風景を見せる前後の行は空けておく。
const guards = [
  null,
  ['rappagaeru', 9, 20],
  ['hihiban', 21, 31],
  ['hatanoshishi', 34, 39],
  ['mantowashi', 42, 45],
  ['tatesai', 48, 57],
  ['shirozou', 63, 68],
  ['kanmurijishi', 70, 78],
] as const
export const castleTalker = (stage: number) => guards[stage]?.[0] ?? null

// 再開・読み返しでも同じ位置に出す。いその返事やラッパだけの間も、相手を残す。
export function castleActor(id: number) {
  for (const guard of guards) {
    if (guard && id >= guard[1] && id <= guard[2]) return guard[0]
  }
  if (id >= 279 && id <= 284) return castleTalker(7)
  if (id >= 288 && id <= 292) return 'shizumori'
  if (id >= 295 && id <= 302) return 'shizukazuno'
  if ((id >= 304 && id <= 310) || (id >= 313 && id <= 318)) return 'kabaron'
  return null
}

export type Page = {
  readonly id: number
  readonly art: string
  readonly who: string
  readonly text: string
  readonly scene: string
  readonly kind: 'line' | 'pause' | 'letter' | 'light' | 'end' | 'address'
  readonly question?: number
  readonly sound?: string
  readonly delay?: number
}
// 帰り道の区切り。前の台詞を消し、景色を残してから次の場所へ移る。
// 島で絵を開き、浜辺に視線を戻すところは少し短くする。
const departures: Readonly<Partial<Record<number, number>>> = {
  279: 1060,
  285: 730,
  286: 1020,
  295: 1280,
  303: 1120,
  311: 680,
  313: 680,
  319: 1400,
}
export function departureMs(from: Page | undefined, to: Page | undefined, reduced: boolean) {
  if (reduced || !from || !to || from.art === to.art) return 0
  return departures[to.id] ?? 0
}

// 広間から手元へ溶かす間と、最初のひと言が現れる間は、勝利画面の連打を受け流す。
export const HAND_FADE_MS = 1580
export function castleGuardMs(page: Page | undefined, reduced: boolean, entering: boolean) {
  if (!page) return 270
  const { id, kind } = page
  if (entering && !reduced) return HAND_FADE_MS
  if (id === 106 && kind === 'line') return 750
  if (kind === 'address') return reduced ? 400 : 900
  if (kind === 'light') return reduced ? 650 : 3400
  if (id === 249) return 650
  if (!reduced && id === 276) return 1350
  if (kind === 'pause' && id === 340) return 1450
  if (kind === 'pause' || id === 158 || id === 160 || (id >= 337 && id <= 343)) return 650
  return 270
}

// 読むもののないカットだけ自動で送る。家の灯りが城に届き、ふたが開くのを待つ。
// 入口の最後の景色は、地図への移り変わりも含めた時間。
export function interludeMs(page: Page, reduced: boolean): number | null {
  if (page.kind === 'light') return reduced ? 1200 : 4200
  if (page.kind !== 'pause') return null
  if (reduced) return 650
  switch (page.id) {
    case 8:
      return 2600
    case 19:
      return 2400
    case 79:
    case 367:
      return 2000
    case 106:
      return HAND_FADE_MS + 900
    case 372:
      return 1920
    case 249:
      return 2800
    case 350:
      return 2200
    case 340:
      return 3000
    default:
      return 1450
  }
}

const splits: Record<number, string> = {
  69: 'それから、',
  149: '{空|そら}の{神殿',
  219: '{二人|ふたり}で{話',
  330: '……お{母',
  337: 'ずっと',
  340: 'お{父',
  342: '……',
}
const questionsAt = [124, 130, 135]
// 読み手を待たせるのは、視線が移るときと言葉が返ってこないときだけ。
// ミリ秒。無言の絵・選択肢には付けない。再戦の一言も待たせない。
const beats: Readonly<Partial<Record<number, number>>> = {
  // 見上げる。いそが過去形を繰り返し、ひと呼吸おいて手が伸びる。
  79: 2050,
  80: 850,
  82: 900,
  83: 370,
  84: 1050,
  86: 560,
  87: 1280,
  88: 450,
  90: 500,
  94: 420,
  95: 900,
  97: 680,
  99: 760,
  101: 580,
  103: 1050,
  105: 680,
  // 勝利。仲間を振り返り、三問のあと初めて目の高さがそろう。
  108: 660,
  110: 620,
  111: 760,
  119: 530,
  122: 420,
  126: 470,
  136: 400,
  139: 1150,
  143: 370,
  144: 720,
  // 庭。名を読み切るまで、答えを急がない。
  148: 830,
  154: 500,
  158: 860,
  159: 1350,
  160: 1040,
  161: 1400,
  169: 580,
  170: 830,
  174: 780,
  178: 990,
  183: 1600,
  193: 830,
  200: 600,
  // こま、帽子、白紙。窓辺で声が返るまで。
  207: 520,
  217: 730,
  218: 1100,
  219: 730,
  221: 1200,
  226: 820,
  229: 650,
  246: 650,
  248: 460,
  252: 950,
  253: 900,
  254: 790,
  256: 830,
  257: 860,
  258: 750,
  263: 360,
  264: 780,
  266: 870,
  270: 710,
  271: 810,
  273: 700,
  274: 590,
  276: 980,
  279: 1190,
  285: 690,
  286: 1250,
  288: 580,
  293: 1580,
  294: 840,
  303: 1280,
  307: 640,
  309: 950,
  311: 720,
  313: 750,
  314: 360,
  319: 1650,
  321: 620,
  326: 550,
  330: 880,
  334: 830,
  335: 720,
  336: 580,
  341: 700,
  344: 1040,
  347: 810,
  348: 1050,
  356: 380,
  358: 600,
  361: 580,
  369: 850,
}
const introBeats: Readonly<Partial<Record<number, number>>> = {
  88: 1420,
  101: 570,
  219: 560,
  263: 1350,
  295: 1300,
  313: 970,
  314: 720,
  358: 650,
  334: 860,
  335: 580,
  336: 370,
}
const sounds: Record<number, string> = {
  96: 'step',
  264: 'distant',
  285: 'farewell',
  276: 'call',
  287: 'owl',
  292: 'call',
  294: 'reply',
  248: 'click',
}
const pages: Page[] = []
for (const original of data.lines) {
  const { id, art, scene, text, intro } = original
  // 親子の絵を見せた後、トロピケラの返事で浜辺に戻る。
  const backdrop = art === 'drawing' && id >= 313 ? 'island' : art
  const row = { id, scene, who: original.who, text, art: id >= 367 && id <= 371 ? 'tea' : backdrop }
  const sceneOnly = (art: string, sound?: string, kind: Page['kind'] = 'pause') => {
    pages.push({ ...row, art, sound, kind, text: '', who: '-' })
  }
  if (id === 1) sceneOnly('black', 'steps')
  if (id === 19) sceneOnly(art, 'horn')
  if (id === 79) sceneOnly('b9', 'steps')
  if (id === 106 || id === 140 || id === 328) sceneOnly(art)
  if (id === 146) {
    sceneOnly('black', 'climb')
    sceneOnly('garden')
  }
  if (id === 168) sceneOnly(art)
  if (id === 155) sceneOnly('garden')
  if (id === 219) sceneOnly('k11')
  if (id === 247) sceneOnly('box', 'click', 'light')
  if (id === 249) sceneOnly('seal')
  if (id === 251) sceneOnly('seal', undefined, 'address')
  if (id === 252) sceneOnly('letter', undefined, 'letter')
  if (id === 340) sceneOnly('homeHug')
  if (id === 346) sceneOnly('hat')
  if (id === 350) sceneOnly('tea', 'cup')
  if (id === 367) sceneOnly('tea')
  if (id === 372) sceneOnly('stars')
  // 姿を見せてから話し始める。再開位置は共通にし、同じ立ち絵を残す。
  if (intro)
    pages.push({
      ...row,
      kind: 'line',
      who: original.introWho ?? '-',
      art: original.introArt ?? row.art,
      text: intro,
      delay: introBeats[id],
    })
  if (id === 358) sceneOnly('tea')
  const q = questionsAt.indexOf(id)
  const cut = splits[id]
  const at = cut ? text.indexOf(cut) : -1
  const fragments = at > 0 ? [text.slice(0, at), text.slice(at)] : [text]
  for (const fragment of fragments)
    pages.push({
      ...row,
      scene,
      text: fragment,
      kind: 'line',
      delay: beats[id],
      question: q >= 0 ? q : undefined,
      sound: sounds[id],
    })
  if (original.outro)
    pages.push({
      ...row,
      who: '-',
      // いその姿は描かず、二人が返事をした窓に夕日を残す。
      art: id === 278 ? 'reply' : row.art,
      sound: undefined,
      text: original.outro,
      kind: 'line',
      delay: id === 278 || id === 366 ? 940 : 450,
    })
  if (id === 8) sceneOnly('b1', 'climb')
  if (id === 372) sceneOnly('stars', undefined, 'end')
}
export function castlePages(scene: StoryScene): Page[] {
  if (!('areaId' in scene) || scene.areaId !== 'castle') return []
  switch (scene.kind) {
    case 'entry':
      return pages.filter((p) => p.scene === 's16-1')
    case 'road':
      return scene.stageIndex === 0
        ? []
        : pages.filter((p) => p.scene === `s16-${scene.stageIndex + 1}`)
    case 'boss':
      // 初勝利前の再挑戦は従来の一言。クリア後は開戦直前の絵と位置だけを共有する。
      if (scene.cleared)
        return rematch.map((line) => ({
          id: 105,
          scene: 'rematch',
          art: 'k2',
          kind: 'line',
          ...line,
        }))
      return pages.filter((p) => (scene.first ? p.scene === 'duel' : p.id === 105))
    case 'won':
    case 'ending':
      return pages.filter((p) => p.id >= 106)
    default:
      return []
  }
}

// 階段を上ったところから、帽子を差し出す直前まで。絵が替わっても鳥の声は続ける。
export function gardenBirds(page: Page | undefined) {
  return page && page.id >= 146 && page.id < 221 && page.art !== 'black' ? 'songbirds' : undefined
}

// 父の小袋を見つけてから、小箱を取り出すまで、勝利後の曲を遠くで響かせる。
export function finaleMusic(id: number) {
  if (id >= 109 && id <= 145) return 'bond'
  if (id >= 184 && id < 245) return 'garden'
  // 白紙を見つけたところで星の天文台の曲。窓辺の呼び交わしに入る前に引く。
  if (id >= 257 && id <= 263) return 'starlight'
  // 見送りと帰り道を、モリホウが耳をすますよう促すところだけで区切る。
  if ((id >= 278 && id <= 290) || (id >= 295 && id <= 306)) return 'journey'
  if (id >= 311 && id <= 324) return 'garden'
  if (id >= 342 && id <= 366) return 'home'
  return null
}
