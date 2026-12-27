// 物語の1枚絵（M22 の D6）。絵は src/story/assets/ に置く（src/assets/art/ に置くと本番に入る）。
// 届くまでは url を null にして、代わりの絵（stand：届いている物語の絵など）で出す。
// 絵が届いたら：content/art/manifest.json の story に足して `pnpm art <名前>` → ここで import して url に入れる。

import forestHall from '../assets/art/backdrops/darkforest-lair.webp'
import factoryLair from '../assets/art/backdrops/factory-lair.webp'
import festivalSteps from '../assets/art/backdrops/festival-field-4.webp'
import iceHall from '../assets/art/backdrops/ice-lair.webp'
import libraryLair from '../assets/art/backdrops/library-lair.webp'
import observatoryLair from '../assets/art/backdrops/observatory-lair.webp'
import seatempleBeach from '../assets/art/backdrops/seatemple-field-1.webp'
import seatempleHall from '../assets/art/backdrops/seatemple-lair.webp'
import skyMorning from '../assets/art/backdrops/skytemple-field-1.webp'
import skyHall from '../assets/art/backdrops/skytemple-lair.webp'
import toylandWorkshop from '../assets/art/backdrops/toyland-lair.webp'
import volcanoBridge from '../assets/art/backdrops/volcano-field-3.webp'
import type { StoryArt, StoryView, StoryWho } from '../text/story.ts'
import p1Cake from './assets/prologue-1-cake.webp'
import p1Three from './assets/prologue-1-three.webp'
import p3 from './assets/prologue-3.webp'
import p5 from './assets/prologue-5.webp'
import skyBlanket from './assets/story-blanket.webp'
import campfire from './assets/story-campfire.webp'
import cane from './assets/story-cane.webp'
import caneMarks from './assets/story-cane-marks.webp'
import desertNight from './assets/story-desert-night.webp'
import doorway from './assets/story-doorway.webp'
import faceMother from './assets/story-face-mother.webp'
import factoryBox from './assets/story-factory-box.webp'
import factoryPasting from './assets/story-factory-pasting.webp'
import festivalLantern from './assets/story-festival-lantern.webp'
import festivalTags from './assets/story-festival-tags.webp'
import flight from './assets/story-flight.webp'
import iceFootprints from './assets/story-footprints.webp'
import forestLid from './assets/story-forest-lid.webp'
import iceDawn from './assets/story-ice-dawn.webp'
import islandDusk from './assets/story-island-dusk.webp'
import isoDrawing from './assets/story-iso-drawing.webp'
import libraryJournal from './assets/story-library-journal.webp'
import libraryJournalLast from './assets/story-library-journal-last.webp'
import mapNight from './assets/story-map-night.webp'
import nightSea from './assets/story-night-sea.webp'
import observatoryBox from './assets/story-observatory-box.webp'
import observatoryRoof from './assets/story-observatory-roof.webp'
import reviewBird from './assets/story-review-bird.webp'
import reviewBookmark from './assets/story-review-bookmark.webp'
import reviewBoxPlan from './assets/story-review-box-plan.webp'
import reviewCoral from './assets/story-review-coral.webp'
import reviewEnvelope from './assets/story-review-envelope.webp'
import reviewFestival from './assets/story-review-festival.webp'
import reviewFlower from './assets/story-review-flower.webp'
import reviewHatTable from './assets/story-review-hat-table.webp'
import reviewHearth from './assets/story-review-hearth.webp'
import reviewHill from './assets/story-review-hill.webp'
import reviewMoon from './assets/story-review-moon.webp'
import reviewOasisCane from './assets/story-review-oasis-cane.webp'
import reviewPond from './assets/story-review-pond.webp'
import reviewPorch from './assets/story-review-porch.webp'
import reviewPouch from './assets/story-review-pouch.webp'
import reviewSew from './assets/story-review-sew.webp'
import reviewWaiting from './assets/story-review-waiting.webp'
import reviewWindowWave from './assets/story-review-window-wave.webp'
import sewing from './assets/story-sewing.webp'
import sunrise from './assets/story-sunrise.webp'
import toylandHagiguma from './assets/story-toyland-hagiguma.webp'
import toylandMorning from './assets/story-toyland-morning.webp'
import toylandTop from './assets/story-toyland-top.webp'
import volcanoMarks from './assets/story-volcano-marks.webp'
import windowMother from './assets/story-window-mother.webp'
import type { SceneStep } from './sceneSteps.ts'

export type StoryPicture = {
  readonly url: string | null
  /** 絵が届くまでの代わり */
  readonly stand?: string
  /** 代わりの絵を夜の色にする */
  readonly night?: boolean
  /** 縦長の画面で左右が切れるとき、どこを残すか（object-position の横の %。0 が左端。なければ真ん中） */
  readonly focusX?: number
  /** 背の低い画面で上下が切れるとき、どこを残すか（縦の %。100 が下端。なければ真ん中） */
  readonly focusY?: number
  /** 文に見る所の決まりがないときの見せ方（なければ絵の全体） */
  readonly rest?: StoryView
  /** 絵の中に姿が描いてある人。同じ人が2人に見えないよう、窓の上に顔を出さない */
  readonly shows?: readonly StoryWho[]
  /**
   * 床に立たせる子（sceneSteps.ts の FLOOR_ARTS）を、ぬしの大きさでなく、少し離れた所に立つ大きさで出す。
   * 床が絵の下の3分の1で、文の窓より上に見える床が細い絵（屋根の上。望遠鏡と丸屋根の間に立たせ、星を隠さない）
   */
  readonly far?: true
  /** 会話の窓の上に収める挿絵。横長の絵は story.css で絵ごとに拡大の上限を決める */
  readonly wide?: true
}

/** その窓の絵で、床に立つ子を離れた所の大きさで出すか */
export const standsFar = (step: SceneStep | undefined): boolean =>
  // 文のない間（rest）なども同じ絵の上なので、話す窓だけでなく絵のある窓すべてで見る（間の窓で ぬしの位置に
  // 一瞬 戻って、瞬間移動して見えた。いその指摘 2026-12-18）
  step !== undefined &&
  step.kind !== 'card' &&
  step.art !== null &&
  STORY_ART[step.art].far === true

export const STORY_ART: Readonly<Record<StoryArt, StoryPicture>> = {
  reviewWaiting: { url: reviewWaiting },
  reviewPorch: { url: reviewPorch },
  reviewHill: { url: reviewHill },
  reviewBird: { url: reviewBird },
  reviewCoral: { url: reviewCoral },
  reviewEnvelope: { url: reviewEnvelope, shows: ['mother'] },
  reviewHatTable: { url: reviewHatTable },
  reviewFlower: { url: reviewFlower, shows: ['nossori'] },
  reviewPouch: { url: reviewPouch },
  reviewWindowWave: { url: reviewWindowWave, shows: ['father'] },
  reviewSew: { url: reviewSew, shows: ['mother'] },
  reviewOasisCane: { url: reviewOasisCane },
  reviewFestival: { url: reviewFestival, shows: ['yoyon'] },
  reviewBoxPlan: { url: reviewBoxPlan },
  reviewMoon: { url: reviewMoon },
  reviewPond: { url: reviewPond },
  reviewBookmark: { url: reviewBookmark, shows: ['pendori'] },
  festivalSteps: { url: festivalSteps },
  homeCake: { url: p1Cake },
  homeThree: { url: p1Three },
  // 左のランプの火を残す
  mapNight: { url: mapNight, focusX: 38 },
  memo: { url: p3 },
  // 右のランプを残す
  sewing: { url: sewing, focusX: 58 },
  leave: { url: p5, shows: ['mother'] },
  // 背の低い画面で、たき火が会話の窓に隠れないように
  campfire: { url: campfire, focusY: 100, rest: 'fireLow' },
  // 夜明け前の真っ暗な海：洞窟の戦闘の背景を夜の色にし、チョウチンを浮かべたもの
  nightSea: { url: nightSea },
  // 夜明け前：絵はなく、暗い画面の細い線が、窓ごとに明るくなる（Scene の Daybreak）
  dawn: { url: null },
  sunrise: { url: sunrise },
  // 左のコブコブの体を残す
  desertNight: { url: desertNight, focusX: 0, rest: 'desertLow' },
  // 2026-12-15 に足した絵（docs/art/v1.0/prologue.md の7・8枚目）
  doorway: { url: doorway, shows: ['father'] },
  windowMother: { url: windowMother, shows: ['mother'] },
  // 4章（M23。docs/art/v1.0/story-scenes-ch4.md）
  isoDrawing: { url: isoDrawing },
  islandDusk: { url: islandDusk, rest: 'duskLow' },
  snowHearth: { url: reviewHearth },
  // 6章（M25。docs/art/v1.0/story-scenes-ch6.md）
  festivalLantern: { url: festivalLantern },
  // 左の古い札の端が絵の左から 約7.5% にあるので、狭い画面で切れないよう左寄りを残す
  festivalTags: { url: festivalTags, focusX: 30 },
  factoryPasting: { url: factoryPasting },
  // 朝の工房は、ぬしのすみかの背景をそのまま使う（高い木の天井・作業台・丸窓）
  factoryWorkshop: { url: factoryLair },
  // 7章（M26。docs/art/v1.0/story-scenes-ch7.md）
  factoryBox: { url: factoryBox },
  // 8章（M27。docs/art/v1.0/story-scenes-ch8.md）
  // 屋根の上の見晴らし台：左に三脚の真ちゅうの望遠鏡、右に白い丸屋根。明るい星と隣の小さな星は上から約23%・真ん中より少し右。
  // 下の3分の1は何もない石の床で、テンモンの立ち絵が立つ（sceneSteps.ts の FLOOR_ARTS）
  observatoryRoof: { url: observatoryRoof, far: true },
  // 机の上の小箱（上から見下ろす。ふたの5段目の左に図書館の地図。小箱の手前の側面が絵の高さの約68%まで）
  observatoryBox: { url: observatoryBox },
  // 朝の丸屋根の中は、ぬしのすみかの背景をそのまま使う（丸い天井のガラスの向こうに星空。床にテンモンが立つ）
  observatoryDome: { url: observatoryLair },
  // 9章（M28。docs/art/v1.0/story-scenes-ch9.md）。日誌に寄っている間は、読書台と見開きだけを見せる
  libraryJournal: { url: libraryJournal, focusY: 100 },
  libraryJournalLast: { url: libraryJournalLast, focusY: 100 },
  // 読書の部屋は、ぬしのすみかの背景をそのまま使う
  libraryLair: { url: libraryLair },
  // 10章は道と同じ石橋に戻る。岩の印は橋の向こうの左側。
  volcanoBridge: { url: volcanoBridge, focusX: 40 },
  // 白い線は下の段の右端（横幅の約82%）。
  volcanoMarks: { url: volcanoMarks, focusX: 60 },
  seatempleHall: { url: seatempleHall },
  seatempleBeach: { url: seatempleBeach },
  toylandWorkshop: { url: toylandWorkshop },
  toylandMorning: { url: toylandMorning },
  toylandHagiguma: { url: toylandHagiguma, shows: ['tsugihagi'], focusY: 100 },
  toylandTop: { url: toylandTop },
  skyHall: { url: skyHall },
  skyMorning: { url: skyMorning },
  iceHall: { url: iceHall },
  forestHall: { url: forestHall },
  forestLid: { url: forestLid, wide: true },
  skyBlanket: { url: skyBlanket, wide: true },
  flight: { url: flight, wide: true },
  iceFootprints: { url: iceFootprints, wide: true },
  iceDawn: { url: iceDawn, wide: true },
  caneMarks: { url: caneMarks, wide: true },
  cane: { url: cane, wide: true },
}

/** 話す人の顔（右向き。胸から上、地は透明）。窓の左上に小さく出す。いそは描かない（story.md 3章）。
 * お父さんの顔も出さない（いその指摘 2026-12-14：探している相手なので、想像の余白を残す）。絵は assets/story-face-father.webp に残してある */
const STORY_FACE: Readonly<Partial<Record<StoryWho, string>>> = {
  mother: faceMother,
}

/** その窓に出す顔。絵の中に本人がいる・顔を見ていない場面・絵のまだない人なら null */
export function faceOf(step: SceneStep): string | null {
  if (step.kind !== 'talk' || step.noFace === true) return null
  if (step.art !== null && STORY_ART[step.art].shows?.includes(step.line.who) === true) return null
  return STORY_FACE[step.line.who] ?? null
}
