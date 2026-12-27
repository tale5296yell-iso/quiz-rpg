// 絵の加工とビルドの上限（M8 の D4・D5）。ゲームの数値ではないので BALANCE には入れない（check-dist の MAX_CHUNK_BYTES と同じ扱い）。

/** モンスターの絵の長い辺の既定値（px。試作と同じ） */
export const MONSTER_MAX_SIZE = 720
/** 背景の長い辺の既定値（px。試作のフィールドと同じ） */
export const BACKDROP_MAX_SIZE = 1400
/** 切り抜きの範囲の余白（元の絵の px。試作の keyout.ps1 と同じ） */
export const CROP_MARGIN = 12

/** WebP の品質（モンスターは透明つき） */
export const MONSTER_WEBP_QUALITY = 82
export const MONSTER_WEBP_ALPHA_QUALITY = 90
export const BACKDROP_WEBP_QUALITY = 78

/** 加工した絵の1枚の上限（バイト）。validate-content と check-dist が確かめる */
export const MAX_IMAGE_BYTES = 300_000
/** 録音したBGMは最長48秒、96kbpsで約577kB。初回と合計の上限は共通。 */
export const MAX_BGM_BYTES = 600_000
/** 地図のタイル1枚の上限（バイト。M14 の D3）。幅 1530 の4枚が 36〜47万バイト */
export const MAX_MAP_TILE_BYTES = 500_000
/**
 * 地図のタイルの名前の頭。check-dist は dist のハッシュ付きの名前（assets/world-map-1@960-xxxx.webp）でタイルを見分ける。
 * validate-content は、タイルの名前がこの頭で始まることを確かめる（M14 の D3）
 */
export const MAP_TILE_PREFIX = 'world-map-'
/**
 * dist の画像と音の合計の上限（バイト）。配る量の上限で、一度に読む量ではない。
 * M14 で 4MB → 6MB（森の絵 約2.3MB ＋ 地図 約2.7MB）。M16 で 8MB（洞窟の絵とレア 約2.3MB を足して 約7.2MB）。
 * M17 で 10MB（遺跡の絵とキラリザ 約2.2MB を足して 約9.5MB）。
 * M21 で 12MB（修行の子3段 約0.5MB を足して 約10MB。いその決定 Q6）。
 * M22 で 14MB（物語を本番にも出す。プロローグと物語の絵・手紙の書体 約3.4MB を足して 約13.4MB。M22 の Q7）。
 * M23 で 16MB（果物の島の絵 約2.2MB を足して 約15.9MB。いその決定 M23 の Q5）、物語の4章の絵2枚で 17MB（いその決定 2026-12-16）。
 * 絵は使う画面で読むので、エリアが増えても一度に読む量は増えない。1エリアごとに 約2.2MB 増えるので、
 * v1.0 で残りのエリアを足す前に、上限の考え方を見直す（M17.md の 7章）。
 * M24 で 20MB（雪山の村の絵 約2.6MB を足して 約18.6MB。仮。M24 の Q6 で夜に いその確認。見直しの案も夜に出す）。
 * M25 で 30MB（M24 の Q6：森より後のエリアの背景を先に保存から外したので、配る全部と、端末に先に入れる量を分けて見る。
 * 先に入れる量は MAX_PRECACHE_BYTES。エリアを足すたびに見直す数）
 * M30 で 32MB（神殿の絵を含む）。先に保存する量は従来の上限を維持。
 * M31 で 34MB（おもちゃの国まで。挿絵を含む）。初回と各エリアの上限は据え置く。
 */
// 第1〜12章の92面分（新しい背景44枚、広場の昼差分、新20体と描き直し33体の立ち絵・まばたき）。初回の22.4MBは据え置く。
// 第16章までの全124面の背景と帰宅までの挿絵を含めて約58MB。初回保存の上限は22.4MBのまま。
// 全16エリアのステージ地図・木札を含めて67MB。初回保存は22.4MBのまま。
// 第5〜16章の道中24種の絵を追加（約1.45MB）。初回保存とエリアごとの上限は据え置く。
export const MAX_MEDIA_TOTAL_BYTES = 69_000_000

/**
 * Service Worker が先に保存する量（sw.js の一覧のファイルの合計。JS・CSS・書体・絵。バイト）の上限（M25 の D5）。
 * 1回開くと、これだけを端末に入れる。M25 の始め（雪山の村まで。物語入りの本番のビルド）に測った値：
 * 外す前 約28.08MB → 森より後の背景（約3.19MB）を外して 約24.89MB（絵 約15.44MB・書体 約6.14MB・JS 約2.55MB・CSS 約0.65MB）。
 * お祭りの町のモンスターの絵（約1.6MB）と物語の絵1枚（約0.25MB）が入る余裕で 27MB。
 * 背景を外しても、1エリアごとに 約1.7MB 増える（モンスターの絵が主）ので、次のエリアの前に次の手
 * （ザコの絵もエリアごとに読む など）を決める。
 * M26 で 32MB（いその決定 M26 の Q1 の C。測った値 26.66MB に、からくり工場のモンスターの絵 約1.6MB で越えるため）。
 * 案 B（森より後のモンスターの絵もエリアごとに読む）は選ばず、上限を上げた。1エリアごとに 約1.7MB 増え続け、
 * 16エリアで 約43MB の見込み。次に越えたら、上げる前に また いそに聞く（作り方の案は docs/plans/M26.md の D6）
 * M28 の前（星の天文台まで。30,466kB／32MB で、魔法の図書館で越えるため）に案 B を入れた（いその決定、
 * docs/plans/M28-precache.md）：森より後のモンスターの絵（77組・159ファイル・10,105kB）を先に保存から外し、
 * 裏で読む。外した後の実測 20,361kB（check-dist の数え方）＋ 約2MB で 22.4MB（P4 の案 i：増え方に早く気づくため。
 * 物語の絵・窓の絵は 1エリア 約0.3〜0.6MB ずつ増え続ける。越えたら、上げる前に また いそに聞く）。
 * 戻すとき（4.9）は、全件の実測 ＋ 余裕にする（エリア9 の後は 32MB を越えるので、32MB には戻せない）
 */
export const MAX_PRECACHE_BYTES = 22_400_000

/**
 * 1エリアの背景（戦闘・すみか・道1〜4）の合計の上限（バイト。M25 の D5。仮）。先に保存しない背景は、初めて入るときに
 * 電波で読むので、1エリアの分を抑える。M25 の始めは 洞窟 約0.78MB・遺跡 約0.74MB・果物の島 約0.95MB・雪山の村 約0.71MB
 */
export const MAX_AREA_BACKDROP_BYTES = 1_600_000

/**
 * 1エリアのモンスターの絵（ザコ・ぬし・レア。目閉じ・腕なし・やられ顔を含む）の合計の上限（バイト。M28 の前の案B、
 * いその決定 P4）。先に保存しないので、そのエリアに行けるようになったら電波で読む。M28 の始めは 1.23〜1.57MB
 */
export const MAX_AREA_MONSTER_BYTES = 2_000_000

/** 組の絵の比（aspect）と WebP の幅÷高さの食い違いの許し（割合） */
export const ASPECT_TOLERANCE = 0.01

/**
 * 切り抜き（青の強さ k = b − max(r, g) から透明度を作る。試作の keyout.ps1 と同じ値）。
 * k が KEY_LOW 以下は不透明、KEY_LOW + KEY_RANGE 以上は透明
 */
export const KEY_LOW = 50
export const KEY_RANGE = 80
/** 「不透明」とみなす透明度（0〜255）。範囲の計算に使う */
export const OPAQUE_ALPHA = 128

/**
 * 光のふちの付いた絵の切り抜き（manifest の glow。レアの金の光）。背景と光の色を混ぜた色からの離れ方が
 * GLOW_TOLERANCE 以下の画素を光とみなす。GLOW_MIN より薄い光は、圧縮のむらなので消す（0〜1）
 */
export const GLOW_TOLERANCE = 48
export const GLOW_MIN = 0.06
/** 光のある絵の範囲の計算で「見える」とみなす透明度（0〜255）。光が切れないように、薄い所まで含める */
export const GLOW_ALPHA = 12
/** 背景の色を測る左上の四角の一辺（px） */
export const GLOW_BACKGROUND_SAMPLE = 16

/** ずれの確認：画素が「違う」とみなす差（透明度・色の 0〜255 の差） */
export const DIFF_ALPHA_TOLERANCE = 64
export const DIFF_COLOR_TOLERANCE = 48
/** ずれの確認：除く範囲の外で、違う画素がこの割合を超えたら警告 */
export const DIFF_WARN_RATIO = 0.005
/** ずれの確認：目のだ円を広げる倍率、腕の多角形を広げる幅（切り出した絵の短い辺に対する割合） */
export const DIFF_EYES_GROW = 1.5
export const DIFF_ARMS_GROW = 0.03
