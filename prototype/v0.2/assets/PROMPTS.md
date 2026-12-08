# 絵柄の指示書（v0.2 の試し：森の4枚）

背景とモンスターは、ユーザーが画像生成ツール（Gemini など）で作る。Claude は、切り抜き・変換・試作への組み込み・UI・演出を受け持つ。まず4枚で試し、手間と仕上がりを見て、残りを作るか、SVG の案に戻るかを決める。

## 作る順番と、絵柄のそろえ方

1. **キノコン**を作る。これを「絵柄の見本」にする。気に入る1枚が出るまで、何回作り直してもよい
2. 2枚目からは、**キノコンの画像を添付して**、指示文の頭に次の1行を付ける
   `Use exactly the same art style as the attached image (outline, shading, colors, level of detail).`
3. 戦闘の背景 → フィールドの背景 → クマゴン（森の ぬし）の順に作る

### 選ぶときの目安

- 輪郭がはっきりしていて、スマホで小さく出しても形が分かる
- こわすぎない（子どもが見て「かわいい」か「かっこいい」）
- 文字・ロゴ・透かしが入っていない
- モンスターは、背景が**ムラのない単色の青**になっている（切り抜きに使う。影や床が描かれたら作り直す）

## 共通の絵柄（すべての指示文の頭に付ける）

既存のゲーム・作品・作家の名前は書かない（「〇〇風」と書かない）。

```
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
```

## 1. キノコン（ザコ。絵柄の見本）

ファイル名：`kinokon.png`

```
[共通の絵柄]
A single cute mushroom monster for a kids' RPG: a round red cap with big white spots, a short cream-colored stem as its body, tiny stubby feet, big shiny friendly eyes, a small smile and rosy cheeks. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

## 2. 戦闘の背景（森の広場）

ファイル名：`bg-battle-forest.png`

```
[見本をそろえる1行]
[共通の絵柄]
A sunny forest clearing seen from eye level. Vertical 3:4 image. An open grassy stage in the center where a monster will stand, so keep the center empty. The ground line is at about 65% from the top. Trees and bushes frame the left and right edges, soft dappled light, small flowers and mushrooms in the grass, gentle haze in the distance. No characters, no creatures, no text.
```

## 3. フィールドの背景（一人称の森の道・入口）

ファイル名：`field-forest-1.png`

```
[見本をそろえる1行]
[共通の絵柄]
First-person view of walking along a dirt path into a sunny forest. Vertical 9:16 image. The path starts wide at the bottom center and narrows to a vanishing point at about 35% from the top. Tall trees with thick trunks frame both sides, a leafy canopy across the top with sunbeams shining through, soft hazy depth in the distance, bushes and small flowers along the path edges, a small wooden signpost on the left with a blank board (no writing). Keep the bottom third simple (only path and grass) because game buttons will cover it. No characters, no creatures, no text.
```

## 4. クマゴン（森の ぬし。ボス）

ファイル名：`kumagon.png`

```
[見本をそろえる1行]
[共通の絵柄]
The boss monster of the forest: a big, sturdy bear who guards the forest. Cool and a little imposing, but still friendly for kids (not scary). Brown fur, a mossy cape of leaves and vines over its shoulders, a small wreath of leaves and acorns on its head like a crown, glowing amber eyes, standing upright with its arms slightly raised. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

## 動きのための追加の絵（2026-12-08 に決定：ザコは まばたき、ボスは まばたき＋手足）

### まばたき用（モンスターごとに1枚）

元の絵を添付して（作ったチャットの続きでもよい）、次を送る。ファイル名は `<名前>-blink.png`（例：`kinokon-blink.png`）。目のまわりだけを使うので、ほかが少しずれても かまわない。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### ボスの手足用

クマゴンができてから、頼み方を足す（腕のない版など）。

## できた画像の渡し方

- PC で作業できるときは、`prototype/v0.2/assets/raw/` に上のファイル名で置く（raw は Git に入れない）
- スマホからなら、チャットに添付してもよい（画質が少し落ちることがある。切り抜きのふちが荒れたら、PC から置き直してもらう）

切り抜きは `keyout.ps1`（Windows の .NET だけで動く。青の強さで透明にし、ふちの青みを抜いて、余白を切り、長い辺を 720px にそろえる）。

Claude が、モンスターの青い背景を抜いて透過にし、大きさをそろえて `prototype/v0.2/assets/` に置き、試作のフィールドと戦闘の画面に組み込む。
