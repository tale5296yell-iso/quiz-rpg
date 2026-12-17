# 物語の7章（からくり工場）に足す絵 2枚の指示文（M26）

- 形と決まりは [story-scenes.md](story-scenes.md) と同じ（9:16 縦長、下の3分の1は会話の窓のために静かに、大事な物は左右の端から1割より内側・上から65%より上、虫なし、いそは描かない、父の顔は見せない）。指示文の書き方も同じ文書の「指示文の書き方」に従う
- **新しいチャット**で作る。添付する見本は `content/art/raw/` にある
- 届いた絵は Claude が `content/art/raw/<保存名>.jpg` に保存し、取り込む（いそはチャットに貼るだけ）
- **時刻は昼**（2026-12-17。届いた1回目の絵が ぬし戦の背景を見本にして丸窓の外が青空だったので、文を絵に合わせた。いそに描き直しは頼まない）
- 絵が来るまでは、ぬし戦の背景（`factory-lair`。それも無い間はお祭りの絵）で仮に出す。文は、どちらの絵でも通るように書く（下の表の「文が言う物」は、確定した文に合わせて PR B で直す）

| 順 | 絵 | 使う所 | 保存名 | 添付する見本 |
|---|---|---|---|---|
| 1 | B 作業台の上の からくりの小箱 | 7章の終わり（地図を はめる・手紙を読む） | `story-factory-box` | `bg-battle-factory-lair.jpg`（場所と画風）・`story-map-night.jpg`（地図の切れはしの画風） |
| 2 | P 地図を板に貼る手元 | 7章の終わり（小箱の絵の前。暗い画面が続きすぎないように、いその指摘 2026-12-17） | `story-factory-pasting` | `bg-battle-factory-lair.jpg`（場所と画風）・`story-map-night-2.jpg`（地図の画風） |

## 1. B からくりの小箱（`story-factory-box`）

7章の終わり。からくり職人の大きな工房の、作業台の上（ぬし戦の背景と同じ、昼の明るい工房）。父が去年の夏に職人に頼んでいった**からくりの小箱**が置いてある。ふたには、父の旅の地図（縦長の1枚を16に分けた物）を はめる**16の四角いくぼみ**がある。いそは、これまでにもらった地図を1枚ずつ はめた。**16枚そろわないと開かない**。主役は、**丸窓の明るい光に照らされた小箱のふた**と、はまった地図の切れはし。

**ふたの並び（いその決定 2026-12-17。story.md 6章の7章）**：

- くぼみは **縦長の2列×8段**（ゲームの縦長の地図と同じ並び）。くぼみ1つは**横長の四角（横2：縦1）**で、ふた全体は**縦横 約1：2**（細長すぎない、文箱くらいの形）
- **下の4段（8つ）のうち、いちばん下の左の1つだけが空いていて、残りの7つに地図がはまっている**。上の4段（8つ）はみな空いたくぼみ
- **下の4段の中身**（下から上へ旅の順に左右交互。7章の時点で、ぬしが渡した「次の土地の地図」7枚がはまる）：1段目 左＝空き（森の家）・右＝海辺の洞窟、2段目 左＝砂漠の遺跡（ピラミッド）・右＝果物の島、3段目 左＝雪山の村・右＝お祭りの町、4段目 左＝からくり工場・右＝星の天文台
- 地図の切れはしは、物語の「父の地図」（`story-map-night.jpg`）と同じ、色の付いた絵地図の画風。字は書かない（2026-12-17、いその指摘：1回目は茶色1色の地図で食い違った）。見本は `bg-battle-factory-lair.jpg`（場所・画風）と `story-map-night.jpg`（地図の画風）の2枚

この窓で文が言う物（絵に必ず入れる物）：

| 文 | 絵に要る物 |
|---|---|
| からくりの 小箱、ふたの 16の くぼみ | 木と真ちゅうの小箱。ふたに 2列×8段 の四角いくぼみ |
| 7枚 はまった・いちばん下の 1つ（森の家）だけ 空いている | 下の4段に7枚の地図の切れはし。いちばん下の左だけ空き |
| 作業台・昼の工房 | 大きな木の作業台の端、道具が少し、奥に歯車の丸窓（外は青空。ぬし戦の背景と同じ） |

**小箱は、上から3分の2までに入れる**（下の3分の1は文の窓で隠れる）。

描かない物：人（いそ・父・タクミン）、手、手紙、字、鍵穴（16枚はまれば開く仕掛けなので、鍵は無い）。

```
Create one finished full-page illustration for a picture book. Portrait 9:16.

REFERENCES
Image 1 = the drawing style to match exactly (hand-painted storybook look, warm dark-brown outlines, soft cel shading, light painterly texture) and the place: the great workshop of a master craftsman in a friendly clockwork factory, with a big wooden workbench, tools, shelves and a round gear-shaped window.

THE MOMENT
Daytime in the workshop. On the end of the big wooden workbench lies a small, beautifully made clockwork box: dark polished wood with brass corners, small brass gears and fine rivets on its sides. It is a puzzle box with no keyhole. Its lid is a little taller than it is wide (about 1 wide to 2 tall), like a slim book.

THE LID (IMPORTANT)
The lid has sixteen shallow rectangular recesses arranged in a grid of 2 columns and 8 rows. Each recess is a wide rectangle, about twice as wide as it is tall, all the same size, with thin brass frames between them.
In the bottom four rows (eight recesses), seven recesses are filled with small hand-painted pieces of an old adventure map (soft parchment colors, bits of coastlines, paths, little mountains and rivers; the lines continue from one piece to the next, so together they look like parts of one map). Only the bottom-left recess is still empty.
All eight recesses in the top four rows are empty, showing bare wood.
No letters, no numbers, no writing on the map pieces or anywhere.

CAMERA
Seen from slightly above, at the eye level of a young teenager standing at the workbench, so the whole lid and its grid are clearly visible.

BACKGROUND
Behind the box, a few tools on the workbench (a small hammer, a brass wrench, a little oil can), and further back, soft and out of focus, shelves with half-built clockwork toys and the big round gear-shaped window with blue sky outside.

LIGHT AND COLOR
Bright, warm daylight from the round window and a hanging lamp. The box lid is the brightest and clearest thing in the picture.

MOOD
Warm and a little quiet: a precious gift waiting to be completed.

COMPOSITION
The box with its whole lid is in the upper two thirds of the image (it must not reach into the bottom third) and at least 12 percent away from the left and right edges. The bottom third is only the calm wooden surface of the workbench, because a text box will cover it.

No people, no hands, no animals, no letters, no writing, no keyhole, no insects.
```

## 2. P 地図を板に貼る手元（`story-factory-pasting`。いその指摘で足した）

7章の終わり、小箱の絵の前。紙の地図のままでは旅の間に擦り切れると、タクミン（アライグマの年を取った職人）が、薄い木の板を16枚出して、いその地図を1枚ずつ、手早く板に貼っていく。昼の工房、丸窓から明るい日が差している。主役は**職人の手と、板に貼られていく地図**。

この窓で文が言う物（絵に必ず入れる物）：

| 文 | 絵に要る物 |
|---|---|
| 紙の地図（ここまでに もらった物） | 色の付いた絵地図の切れはし（`story-map-night.jpg` の画風。字なし）が、作業台に数枚 |
| 木の板 16枚、地図を1枚ずつ手早く貼る | 薄い四角い木の板の束。何枚かは もう地図が貼ってある。職人の手が、刷毛で のりを塗った板に地図を押さえている |
| 余りの板と のり | のりの小さな壺と刷毛 |
| 丸窓から 明るい日 | 奥に歯車の丸窓（外は青空）、手元に日が当たる |

板は、小箱のくぼみ（横2：縦1）と同じ**横長の四角**にする。小箱は描かない（小箱の絵は、はまった後の1枚だけにする。いその決定 2026-12-17）。

**手は描かない**（2026-12-17、1回目の絵：アライグマの手が爪の長いリアルな獣の手で怖く、地図の板も1枚が大きすぎた。手と体を外し、作業の途中の作業台だけにした）。板は**はがきより小さい**大きさにし、作業台に たくさん並ぶ数で、大きさを伝える。添付は見本の1・2枚目だけ（`takumin.jpg` は添付しない）。

```
Create one finished full-page illustration for a picture book. Portrait 9:16.

REFERENCES
Image 1 = the drawing style to match exactly (hand-painted storybook look, warm dark-brown outlines, soft cel shading, light painterly texture) and the place: the great workshop of a master craftsman in a friendly clockwork factory, with a big wooden workbench and a round gear-shaped window.
Image 2 = the style of the map pieces: a colorful old adventure map, hand-painted.

THE MOMENT
Daytime in the workshop. A craftsman has just been gluing small map pieces onto small wooden tiles, and stepped away for a moment. We see his work in progress on the big wooden workbench. No one is in the picture.

THE TILES (IMPORTANT: SMALL)
Each tile is small and thin, smaller than a postcard, about twice as wide as it is tall. All tiles are the same size.
- In the middle of the bench, seven finished tiles lie neatly in a row or a small grid. Each has a small piece of the colorful map glued on it (bits of coastline, paths, little mountains, forests and rivers), so together they look like parts of one big map.
- Next to them, a neat stack of about nine blank tiles.
- One more tile lies alone in front, half done: a map piece placed on it, one corner still curled up.
- A small pot of glue with a flat brush, a small bone folder for smoothing paper, and a few paper scraps.
The glue pot is about as wide as one tile, so the tiles look small.

CAMERA
Seen from slightly above, a little away from the bench, so many tiles and the whole arrangement are visible at once.

BACKGROUND
Soft and out of focus: a few tools on the wall, shelves, and the big round gear-shaped window with blue sky outside.

LIGHT AND COLOR
Bright, warm daylight from the round window falls across the tiles. Calm and warm.

MOOD
Careful, skilled work; quiet kindness.

COMPOSITION
The tiles and the glue pot are in the upper two thirds of the image (they must not reach into the bottom third) and at least 12 percent away from the left and right edges. The bottom third is only the calm wooden surface of the workbench, because a text box will cover it.

No people, no hands, no animals, no box, no letters, no writing, no insects.
```

## 直すときの文（同じチャットで）

```
Edit the attached image. Keep the same scene, composition, colors and style. Only change: <直したいこと>. Do not move, redraw or add anything else.
```

## 絵が届いたら

- 2（`story-factory-pasting`）：`content/art/manifest.json` の story に足して `pnpm art story-factory-pasting` → `src/story/sceneArt.ts` で import して `factoryPasting` の `url` に入れる（2026-12-17 に取り込んだ。3回目の絵：小箱の絵を見本に付けて板を横長・1枚に1つの土地にし、手前の板の地図を外して7枚にした）。窓の文（待て。紙の ままじゃ 〜 丸窓から 明るい 日）と照らす

- `content/art/manifest.json` の story に足して `pnpm art story-factory-box` → `src/story/sceneArt.ts` に足す
- ふたが 2列×8段 で、細長すぎず小箱に見えるかを、いそに見てもらう（いその気がかり 2026-12-17：「相当細長くなるのが気になる」）
- 7章の終わりの窓の文（`src/text/story.ts` の `factory.ending`）を全部読み、文が言う物（小箱・16のくぼみ・7枚・空いた森の枠・作業台・昼の丸窓）が絵にあるかを1つずつ照らし直す
