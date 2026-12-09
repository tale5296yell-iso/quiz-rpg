# 絵の制作の指示書（v0.2「はじまりの森」）

背景とモンスターは、ユーザーが画像生成ツール（Gemini）で作る。Claude は、切り抜き・加工（`pnpm art`）・組み込み・UI・演出を受け持つ（design.md 5.6、plan-v0.2.md 5章、M8.md）。

- 試しの4枚（キノコン、戦闘の背景、フィールドの入口、クマゴン）と、その動き用の絵（まばたき・腕のない版）は済み。この文書は、その試しの指示書（`prototype/v0.2/assets/PROMPTS.md` にあったもの）を移して直したもの
- **進め方**：**5章を上から順に進める**（手順は5章の冒頭）。できた絵は `content/art/raw/` に置いて、ファイル名をチャットで知らせる。Claude が `pnpm art` で加工して入れ、開発サーバーの `/?art`（絵の確認の画面）と戦闘画面で見せる。OK なら次へ。NG なら、直す点を指示文に足して作り直す

---

## 1. 守ること（利用規約。M8.md 6章）

- 指示文に、既存のゲーム・作品・作家・キャラクターの名前を書かない（「〇〇風」と書かない）。出てきた絵が既存のキャラクターに似ていたら使わない
- 絵に**見える透かし**（Gemini のマークなど）が入っていたら、消さずに、Gemini の設定の「Media Watermark」を切ってから作り直す（Claude は透かしを消さない）
- 作った絵を AI の学習に使わない
- ゲームの中で「絵は画像生成 AI（Gemini）で作った」と明記する（設定の「大人の 人へ」の欄。人が描いたと偽らない）

## 2. 元の絵の置き場所と名前

- `content/art/raw/<ファイル名>` に置く（拡張子は `.png` でも `.jpg` でもよい。Gemini から保存したそのままの絵）。**元の絵は Git に入れる**（作り直しても同じ絵は出ないため）
- チャットに添付するだけだと、Claude はファイルとして保存できない。PC で作るときは、必ずフォルダに置く

## 3. 共通の文と、選ぶときの目安（共通の文は参考。5章の文には、もう入っている）

### 共通の絵柄（5章の文に入っている）

```
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
```

### 見本をそろえる1行（5章の文に入っている）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
```

- 見本の絵：モンスターは **キノコン**（`kinokon.jpg`）、背景は **戦闘の背景**（`bg-battle-forest.jpg`）か **フィールドの入口**（`field-forest-1.jpg`）。各項に書く

### モンスターの背景（5章の文に入っている）

```
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

### 目を閉じた絵の文（5章の各モンスターの「-2」に、同じ文を載せてある）

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 選ぶときの目安

- 輪郭がはっきりしていて、スマホで小さく出しても形が分かる
- こわすぎない（子どもが見て「かわいい」か「かっこいい」）
- 文字・ロゴ・透かしが入っていない
- モンスター：背景が**ムラのない単色の青**（影や床が描かれたら作り直す）。体に青を使っていない（青い部分は透明に抜けてしまう）。全身が入っていて、まわりに余白がある
- まばたき用：目のほかが動いていない（`pnpm art` が差を測って知らせる。大きくずれたら作り直す）
- 弱点のジャンルを絵で明かしすぎない（「？」・音符・数字・本などを描かない）

---

## 4. 作る絵の一覧（作る順）

| # | ファイル名 | 中身 | 添付する絵 | 状態 |
|---|---|---|---|---|
| 済 | `kinokon` ・ `kinokon-blink` | キノコン（絵柄の見本） | — | 済み |
| 済 | `kumagon` ・ `kumagon-blink` ・ `kumagon-noarms` | クマゴン（ボス） | キノコン | 済み |
| 済 | `bg-battle-forest` | 戦闘の背景（森の広場） | キノコン | 済み |
| 済 | `field-forest-1` | フィールド（入口） | キノコン | 済み |
| 1 | `kumagon-defeated` | クマゴンの やられた顔 | クマゴン（`content/art/raw/kumagon.jpg`） | |
| 2 | `bg-battle-lair` | ボス戦の背景（ぬしの すみか） | 戦闘の背景 | |
| 3 | `mokomoko` ・ `-blink` | モコモコ | キノコン | |
| 4 | `donguri` ・ `-blink` | ドングリン | キノコン | |
| 5 | `hanapyon` ・ `-blink` | ハナピョン | キノコン | |
| 6 | `maimain` ・ `-blink` | マイマイン | キノコン | |
| 7 | `fukuron` ・ `-blink` | フクロン | キノコン | |
| 8 | `nossori` ・ `-blink` | ノッソリ | キノコン | |
| 9 | `bunbun` ・ `-blink` | ブンブン | キノコン | |
| 10 | `piyokoro` ・ `-blink` | ピヨコロ | キノコン | |
| 11 | `field-forest-2` | フィールド（小川と橋） | フィールドの入口 | |
| 12 | `field-forest-3` | フィールド（こけの岩） | フィールドの入口 | |
| 13 | `field-forest-4` | フィールド（ボスの手前） | フィールドの入口 | |
| 14 | `map-world` | 地図（8エリアの目印） | 戦闘の背景 | |
| 15 | `title` | タイトルの1枚絵（M10 で作ると決めた） | フィールドの入口 | 済み（M10） |
| 16 | `logo` | ゲーム名のロゴ「ISO QUEST」とサブタイトル（M10 でユーザーが決めた） | タイトル（`content/art/raw/title.png`） | |
| 17 | `sheet-forest` | 森のエリアの窓（地図で入り口を押したときの窓。M10 でユーザーが決めた） | タイトル（`content/art/raw/title.png`） | 済み（M10） |

---

## 5. 1枚ずつの手順

**上から順に、1つずつ進める。** どの手順も同じ流れ：

1. Gemini を開く（「新しいチャット」か「同じチャットの続き」かは、手順ごとに書いてある）
2. 「添付」に書いてある絵を、Gemini に添付する
3. 灰色の枠の文を、右上のコピーのボタンで丸ごとコピーし、Gemini に貼り付けて送る（英語のままでよい。読まなくてよい）
4. できた絵を保存し、「保存する名前」のとおりに名前を付けて `content/art/raw/` に置く
5. Claude のチャットに「〇〇を置いた」と送る（何枚かまとめてでもよい）

- 気に入らない絵が出たら、同じ文でもう一度作り直してよい（3章の「選ぶときの目安」）
- モンスターは2枚1組：**ふつうの絵**と、**目を閉じた絵**（まばたきの動きに使う。ふつうの絵から目だけを閉じたもの）

### 1. クマゴンの やられた顔（`kumagon-defeated`）

- Gemini：新しいチャット
- 添付：クマゴン（`content/art/raw/kumagon.jpg`）
- 保存する名前：`content/art/raw/kumagon-defeated.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, cape, crown and the same flat blue background. Change only the face: make it look defeated in a funny, kid-friendly way: dizzy swirly eyes, mouth open in a wobbly "oops" shape, one small sweat drop. Do not move, redraw or add anything else.
```

- 目安：怖くない・痛そうでない（目が回っている、くらい）。顔のほかが動いていない

### 2. ボス戦の背景（ぬしの すみか。`bg-battle-lair`）

- Gemini：新しいチャット
- 添付：戦闘の背景（`content/art/raw/bg-battle-forest.jpg`）
- 保存する名前：`content/art/raw/bg-battle-lair.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The lair of the forest's guardian, seen from eye level, at dusk. Vertical 3:4 image, the same camera height and the same layout as the attached image. Deep in the forest, a huge ancient tree with thick twisting roots and a large hollow stands at the back, its roots forming an arch; mossy stones, glowing mushrooms and fireflies, warm orange-purple evening light through the leaves. An open mossy stage in the center where a big monster will stand, so keep the center empty. The ground line is at about 65% from the top. A little mysterious but not scary. No characters, no creatures, no text.
```

### 3. モコモコ（`mokomoko`）

**3-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/mokomoko.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A single cute, fluffy monster for a kids' RPG: a round puffball body of thick cream-white wool like a soft cloud, a small friendly face peeking out of the wool, two tiny curled horns, short stubby legs with little dark hooves, big shiny eyes and a happy, slightly sleepy smile. It looks proud of its fluffiness. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

**3-2 目を閉じた絵**

- Gemini：3-1 と**同じチャットの続き**
- 添付：3-1 でできた絵（`mokomoko.png`）
- 保存する名前：`content/art/raw/mokomoko-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 4. ドングリン（`donguri`）

**4-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/donguri.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A single cute acorn monster for a kids' RPG: a glossy, round brown acorn body with a bumpy textured cap worn like a little beret, a tiny stem on top, short arms and legs, big shiny eyes and an energetic grin, leaning forward as if it is about to roll away. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

**4-2 目を閉じた絵**

- Gemini：4-1 と**同じチャットの続き**
- 添付：4-1 でできた絵（`donguri.png`）
- 保存する名前：`content/art/raw/donguri-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 5. ハナピョン（`hanapyon`）

**5-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/hanapyon.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A single cute hopping flower sprite for a kids' RPG: a small round leaf-green body, a big white-and-yellow daisy blooming on top of its head, two long leaf-shaped ears like a bunny, tiny feet in mid-hop, big shiny eyes and a cheerful smile, rosy cheeks. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

**5-2 目を閉じた絵**

- Gemini：5-1 と**同じチャットの続き**
- 添付：5-1 でできた絵（`hanapyon.png`）
- 保存する名前：`content/art/raw/hanapyon-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 6. マイマイン（`maimain`）

**6-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/maimain.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A single cute snail monster for a kids' RPG: a soft peach-colored body, a big swirly shell in warm orange and cream on its back, two long antennae with round tips, big shiny eyes and a curious, slightly restless expression, looking up at the sky. Do not use any blue colors on the character. Full body, side three-quarter view, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

**6-2 目を閉じた絵**

- Gemini：6-1 と**同じチャットの続き**
- 添付：6-1 でできた絵（`maimain.png`）
- 保存する名前：`content/art/raw/maimain-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 7. フクロン（`fukuron`）

**7-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/fukuron.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A single cute owl monster for a kids' RPG: a round, plump body of soft brown and cream feathers, two small ear tufts, big round golden eyes, a tiny beak curled into a mischievous grin, small wings folded in front like it is hiding a secret. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

**7-2 目を閉じた絵**

- Gemini：7-1 と**同じチャットの続き**
- 添付：7-1 でできた絵（`fukuron.png`）
- 保存する名前：`content/art/raw/fukuron-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 8. ノッソリ（`nossori`）

**8-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/nossori.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A single cute old tortoise monster for a kids' RPG: a big rounded shell covered in soft green moss with a few tiny sprouts and one small flower growing on it, a gentle olive-green face with droopy white eyebrows, calm half-smiling eyes, short sturdy legs, walking very slowly. It looks very old and wise but friendly. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

**8-2 目を閉じた絵**

- Gemini：8-1 と**同じチャットの続き**
- 添付：8-1 でできた絵（`nossori.png`）
- 保存する名前：`content/art/raw/nossori-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 9. ブンブン（`bunbun`）

**9-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/bunbun.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A single cute bumblebee monster for a kids' RPG: a round, fuzzy body with warm yellow and brown stripes, two small translucent wings (light yellowish, not blue), short antennae, tiny arms, big shiny eyes and a busy, determined expression, hovering. No stinger visible. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

**9-2 目を閉じた絵**

- Gemini：9-1 と**同じチャットの続き**
- 添付：9-1 でできた絵（`bunbun.png`）
- 保存する名前：`content/art/raw/bunbun-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 10. ピヨコロ（`piyokoro`）

**10-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/piyokoro.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A single cute chick monster for a kids' RPG: a perfectly round, fluffy yellow body like a ball, a small tuft of feathers on top, tiny wings spread out happily, a small orange beak open as if it is chirping loudly in the morning, big shiny eyes, rosy cheeks, tiny orange feet. Full body, facing the viewer with a slight three-quarter turn, centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

**10-2 目を閉じた絵**

- Gemini：10-1 と**同じチャットの続き**
- 添付：10-1 でできた絵（`piyokoro.png`）
- 保存する名前：`content/art/raw/piyokoro-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 11. フィールド（小川と橋。`field-forest-2`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-forest-2.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the dirt path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. Deeper in the same sunny forest: in the middle distance, a small clear stream crosses the path and a little wooden bridge carries the path over it, with smooth stones and reeds along the banks. Tall trees frame both sides, leafy canopy at the top with soft sunbeams. Keep the bottom third simple (only path and grass) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 12. フィールド（こけの岩。`field-forest-3`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-forest-3.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the dirt path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. Deeper and quieter part of the forest: big rounded rocks covered with soft green moss along both sides of the path, a ring of small mushrooms on the grass, ferns, slightly cooler green light with gentle haze. Tall trees frame both sides. Keep the bottom third simple (only path and grass) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 13. フィールド（ボスの手前。`field-forest-4`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-forest-4.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the dirt path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. The deepest part of the forest at dusk: the path leads to an arch of huge twisting roots of a giant ancient tree in the distance, a dark opening beyond it, warm orange-purple evening light, fireflies, tall dark trees on both sides. A little mysterious and exciting, not scary. Keep the bottom third simple (only path and grass) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 14. 地図（`map-world`）

- Gemini：新しいチャット
- 添付：戦闘の背景（`content/art/raw/bg-battle-forest.jpg`。絵柄の見本）
- 保存する名前：`content/art/raw/map-world.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A whole fantasy world map seen from above at a gentle angle, like an illustrated picture-book map. Vertical 9:16 image. A winding road zigzags from the bottom to the top and connects eight landmarks, spaced evenly, alternating left and right: 1 (bottom left) a sunny forest with one giant tree that has a little round door; 2 a seaside cave in rocks with glowing crystals and torches; 3 a desert with a stepped pyramid; 4 a snowy mountain village with round snow houses and a snowman; 5 a brick factory with big gears and chimneys; 6 a tall domed magic tower; 7 a white temple floating on clouds; 8 (top) a dark castle on a rocky mountain, a little spooky but not scary. Around them: green hills, a river and a waterfall, a lake, small villages, a lighthouse on the coast, an oasis, a rainbow, clouds and birds. Keep a little empty space around each landmark. No text, no labels, no characters.
```

- 目安：8つの目印が、スマホの縦の画面でそれぞれ押せる大きさで見分けられる。目印の上に文字がない（名前は画面で重ねる）

### 15. タイトル（`title`）

M10 で作ると決めた（2026-12-09、ユーザー）。M10 で届き、`title` の背景（`kind: title`）として組み込んだ。

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`。絵柄の見本）
- 保存する名前：`content/art/raw/title.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A title screen illustration for an adventure game. Vertical 9:16 image. Seen from a grassy hilltop at sunrise: in the foreground, the edge of a sunny forest with one giant friendly tree that has a little round door and a lantern; a dirt path starts at the bottom and winds away into a wide fantasy world. In the far distance, small and soft in the haze: rolling hills, a river shining in the sun, a white temple on clouds and a castle on a faraway mountain. A few cute small creatures peek from the grass and the tree (a little mushroom creature, a round fluffy creature), not looking at the viewer. Big warm sky with soft clouds and a few birds. Keep the upper 35% mostly open sky (a game logo will be placed there), and keep the bottom 25% simple (only path and grass, a button will be placed there). No characters other than the small creatures, no text.
```

- 目安：上の空が広く、ロゴを重ねても読める。下はボタンを重ねても絵がうるさくない。小さな生き物が森のモンスター（キノコン・モコモコ）の絵柄とそろっている

### 16. ロゴ（`logo`）

M10 でユーザーが決めた（2026-12-09）：ゲーム名は「ISO QUEST」、サブタイトルは「クイズで たたかう 大冒険」（仮）。サブタイトルも絵に含めて、ロゴと絵柄をそろえる。青い背景で作り、モンスターと同じく `pnpm art` で切り抜く。

- Gemini：新しいチャット
- 添付：タイトル（`content/art/raw/title.png`。絵柄と色合いの見本）
- 保存する名前：`content/art/raw/logo.png`

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create a game title logo only. Wide horizontal image (about 16:9). The logo is centered with a generous empty margin on every side.
Main title: the English words "ISO QUEST" in big, bold, chunky fantasy letters. Golden metallic fill with a soft vertical gradient (pale cream at the top, rich gold in the middle, warm amber at the bottom), a thick dark-brown outline, and a subtle 3D bevel. Give the letters a solid dark-brown extruded edge directly under them (part of the letters, not a soft shadow on the background). Add a few small white sparkles on the letters. A tiny friendly decoration is welcome (for example a small green leaf sprout on the "I" or a little star near the "Q"), but the letters must stay very easy to read.
Subtitle: directly under the title, a red ribbon banner with folded ends. On the ribbon, the Japanese text "クイズで たたかう 大冒険" in clean, bold, cream-white letters with a thin dark-red outline. Write the Japanese text exactly as given, character by character, with the two spaces.
Use only gold, cream, warm brown, red and a little green in the logo. Do not use any blue or cyan in the logo itself.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no frame, no soft shadow or glow on the background, no other objects, no other text, no watermark.
```

- 目安：「ISO QUEST」がはっきり読める。日本語の字がくずれていない（くずれたら同じ指示文で作り直す。何度もくずれるなら、サブタイトルなしで作り、サブタイトルは画面の文字で重ねる）。ロゴの外に青以外のものがない
- 届くまでは、画面の CSS の金文字で仮に出す

### 17. 森のエリアの窓（`sheet-forest`）

M10 でユーザーが決めた（2026-12-09）：地図で入り口を押したときに出る「エリアの窓」を、エリアの特色に合わせたリッチな絵にする。まずは森の1枚。ほかのエリアは、そのエリアを作るマイルストーンで同じ形で足す。窓の中の文字・記録の枠・ボタンは、画面の側で上に重ねる（絵には描かない）。青い背景で作り、`pnpm art` で切り抜く（上の角から垂れる枝が、窓の外にはみ出してよい）。

- Gemini：新しいチャット
- 添付：タイトル（`content/art/raw/title.png`。絵柄と色合いの見本）
- 保存する名前：`content/art/raw/sheet-forest.png`

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as a sunny forest. Wide horizontal image (about 16:9). The panel fills most of the image, with a small empty margin around it.
The panel: a rounded rectangle board. Its frame is made of smooth natural wood and thin twisting branches, with soft green moss and small leaves along the edges, a few tiny white flowers and small red mushrooms at the two bottom corners, and leafy vine sprigs hanging down from the two top corners (they may stick out a little beyond the frame). A small golden leaf emblem sits at the top center of the frame.
The inside of the panel (about 85% of the width and 75% of the height) is a calm, dark forest-green surface with a very soft texture and a faint dappled light from the top, mostly plain and even, because text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only greens, warm wood browns, a little gold and cream. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```

- 目安：窓の中が暗い緑で、ほぼ無地（文字が読める）。枠と飾りは窓のふちだけ。窓の外は青だけ
- 届くまでは、今の CSS の窓（緑の地と葉の枝）で出す

#### 17 の作り直し（M10 の実機の指摘、2026-12-09）

実機で見ると、窓の中の幅が狭く、文字が詰まっていた。最初の絵は、左右の枠（木と葉）が絵の幅の約8%ずつあり、窓の中身は枠の内側にしか置けない。作り直しでは、横長（2:1）にし、**左右の枠を細く（絵の幅の約3%）**、飾りは4隅だけに寄せる。窓は中身に合わせて縦に伸ばす（4隅は形を保ち、まっすぐな木の棒だけが伸びる）ので、棒の途中には飾りを置かない。

- Gemini：新しいチャット（前の絵の会話は使わない）
- 添付：タイトル（`content/art/raw/title.png`）
- 保存する名前：`content/art/raw/sheet-forest.png`（上書き）。置いたら知らせる（切る位置を測り直す）

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as a sunny forest. Very wide horizontal image, aspect ratio 2:1 (for example 2048 x 1024). The panel fills almost the whole image, with only a thin empty margin around it.
The panel: a rounded rectangle board with a THIN frame. The left and right sides of the frame are thin, smooth, straight wooden poles, each only about 3% of the image width. The top and bottom sides are also thin wooden poles, each about 6% of the image height. The straight middle parts of all four poles are plain wood with only a little moss, with no leaves, flowers or objects on them.
Put the decorations only at the four corners, and keep each one compact (within about 12% of the image width and 20% of the image height from its corner): leafy vine sprigs on the two top corners (they may hang a little outside the frame, but must not cover the inside of the panel), and a few small red mushrooms, tiny white flowers and moss on the two bottom corners. A small golden leaf emblem sits at the top center of the frame; keep it small and low (it sticks up no more than about 5% of the image height).
The inside of the panel (about 92% of the width and 80% of the height) is a calm, dark forest-green surface with a very soft texture and a faint dappled light from the top, mostly plain and even, because text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only greens, warm wood browns, a little gold and cream. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```

- 目安：左右の木の棒が細い（窓の中が横に広い）。飾りが4隅に収まり、棒の途中にない。2:1 が選べないときは 16:9 でよい
- 済み（2026-12-09）：2576×1288 で届いた。切り抜いて 1200×586

---

## 6. 加工（Claude）

- `content/art/manifest.json` に、絵の組（土台・まばたき・腕のない版・やられた顔）と背景を書く
- `pnpm art`（全部）、`pnpm art <名前>`（指定）、`pnpm art --check`（書き出さず、範囲とずれだけ報告）
- 切り抜き：青の強さ（`b − max(r, g)`）から透明度を作り、ふちの青みを抜く。組の絵は同じ範囲で切る。長い辺をそろえ、WebP にして `src/assets/art/` に書く
- 座標（目のだ円、腕の多角形と軸、背景の消失点・看板・出会いの位置）は `src/data/art.json` に、絵の幅・高さに対する 0〜1 の割合で書く。`/?art` の画面で重ねて確かめる
