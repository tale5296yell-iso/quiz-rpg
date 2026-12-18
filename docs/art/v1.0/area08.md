# エリア8 星の天文台 の絵の指示文（`observatory`）

- 使い方・共通の決まりは [README.md](README.md)。顔ぶれ（名前・弱点・得意）は [../../monster-roster.md](../../monster-roster.md) の「エリア8」の表。ここの名前はすべて仮
- 主な色（3体1枚の組の中で重ならないように決めた）：クリームと金／薄茶と真ちゅう／砂色と真ちゅう → 温かい灰と金／紺と白と金の星／黒白黄と金 → クリームと金／青と金／黒とクリーム
- 緑の背景（#00FF00）で作る絵：`zako-observatory-2`、`zako-observatory-3`、`tenmon`（青を使う子がいるため。緑は使わない。取り込みでは緑を抜く。README の「緑の背景」）
- 枚数：ザコ 3枚×2（目閉じは一括）、ぬし 2枚、レア 2枚、背景 6枚（2026-12-17 に改めた：ぬしの腕のない絵・やられた顔と、戦闘の背景は作らない）

## 完成（2026-12-18）

12枚と物語の1枚絵2枚がそろった（戦闘の背景・ぬしの腕のない絵・やられた顔は作らない）。ブランチ `art/observatory-raw` の `content/art/raw/` に置いてコミットした。**manifest 未登録**。取り込みはエリア8を入れるマイルストーン（M27）で行う。届いた絵は大きさがまちまち（ザコ 2576×1449、ぬし 2048×2048、レア 1024×1024、ぬし戦の背景 864×1152、道・物語 756×1344、窓 1408×704 ほど）。スマホのアプリが縮めて渡したと考える。

| 種類 | 保存名 | メモ |
|---|---|---|
| ザコ | `zako-observatory-1`・`-blink` | ツキミン・ナマケボシ・ミアスター。エリア7の1組目を見本に。ウサギとミーアキャットは動きが少なめ（いその判断で採用） |
| ザコ | `zako-observatory-2`・`-blink` | ツキボエ・ユメバク・リングペン。緑の背景。**オオカミの目閉じが「^」の笑い目のまま**（直しを2回頼んで変わらず、いその判断で採用）。バクとペンギンは幼め |
| ザコ | `zako-observatory-3`・`-blink` | ホシウマ・ホシクジャク・ツキノワ。緑の背景。3体の間のすき間は約4%（重なりなし） |
| ぬし | `tenmon`・`-blink` | **神話の生き物「白澤」に変えた**（2章）。正面を向いて伏せた姿、紺の肩掛け・金の飾り・足の金の雲の模様。緑の背景。角の上の金の星に少し光の輪（取り込みで `glow` を測る）。目閉じは口元とひげも少し描き直されたが、重ねるのは目のまわりだけ |
| レア | `rare-observatory`・`-blink` | ナガレリス。しっぽの先が金の光の粒にほどける流れ星、背中としっぽに星座の模様、額に三日月。1024×1024 |
| 背景 | `bg-battle-observatory-lair` | 丸屋根の中。骨組みが真上の一点に集まる形に作り直した版（1回目は天井が魚眼のように反った）。望遠鏡は左、床に金の円 |
| 背景 | `field-observatory-1`〜`4` | 星空の丘・星の灯りの石の道・流れ星の草原と立石・丘の上の天文台（満月）。4枚とも夜 |
| 窓 | `sheet-observatory` | 上の角に三日月と星、下の角に望遠鏡と地球儀、上の真ん中に金の星 |

物語の1枚絵（M27 の依頼）：`story-observatory-box`（8章の終わり。7章の小箱と同じ箱で、5段目の左に図書館の地図。1回目は誤って天文台を頼んだ）、`story-observatory-roof`（8章の山場。屋根の上、明るい星と隣の小さな星、望遠鏡。天の川・町の灯り・ランプを足す編集をした版）。

## 1. ザコ（3体ずつ1枚。目を閉じた絵も一括で出る）

**文を書き直した（2026-12-17）**：エリア7で分かった決まり（README）に合わせた。見本は**前のエリアの同じ組の1枚だけ**（`zako-factory-1`〜`3`。エリア7の組は 1＝ビーバー・犬・カピバラ、2＝ネズミたち、3＝キリンたち）。「この絵と同じ描き方で、少し強く大人びて」と頼む。目を閉じた絵は「ふつうのまばたき」。

どれも **新しいチャット**で作る。2枚出たら、1枚目を `zako-observatory-<番号>`、2枚目（目を閉じた絵）を `zako-observatory-<番号>-blink` で保存する。

### 1-1. ツキミン・ナマケボシ・ミアスター（`zako-observatory-1`。左から `tsukimin` `namakeboshi` `miastar`）

見本：`zako-factory-1.jpg`（エリア7の1組目）1枚。

```
Draw a new image in exactly the same art style as the attached image: the same outline thickness and warm dark-brown line color, the same rounded, slightly simplified cartoon shapes, the same eye style with a white highlight, the same rich warm colors, soft cel shading and painterly texture. It must look like it belongs to the same game as the attached monsters. Do not make it more realistic than the attached image. Do not copy the attached animals or their poses. Ignore the background color of the attached image.
A character sheet of three different original animal monsters from a starry hilltop observatory at night for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, at the same scale. Give each monster its own pose, body direction and silhouette. The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
They are grown-up and look a little stronger and more confident than the monsters in the attached image, but just as friendly and appealing: no baby faces, no blush on the cheeks, a small, sure smile.
Left: a rabbit with cream-white fur and soft golden crescent-moon patterns on its back, sitting up and gazing at the sky, holding a small round rice dumpling, dreamy and calm.
Center: a sloth with light brown fur hanging upside down from a long brass telescope by its long claws, like hanging from a branch, relaxed and sure of itself.
Right: a meerkat with sandy fur standing straight up on its hind legs, wearing brass telescope goggles pushed up on its head and looking up at the sky, alert and excited.
They are the weakest monsters of this area: the lightest bodies and the least gear, but still grown-up and capable, never scary.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut). Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-2. ツキボエ・ユメバク・リングペン（`zako-observatory-2`。左から `tsukiboe` `yumebaku` `ringupen`）：**緑の背景**

見本：`zako-factory-2.jpg`（エリア7の2組目）1枚。見本は青い背景だが、文で「背景の色は無視して」と頼んである。

```
Draw a new image in exactly the same art style as the attached image: the same outline thickness and warm dark-brown line color, the same rounded, slightly simplified cartoon shapes, the same eye style with a white highlight, the same rich warm colors, soft cel shading and painterly texture. It must look like it belongs to the same game as the attached monsters. Do not make it more realistic than the attached image. Do not copy the attached animals or their poses. Ignore the background color of the attached image.
A character sheet of three different original monsters from a starry hilltop observatory at night for a kids' RPG, side by side in one wide horizontal 16:9 image. Two are living animals with a fun twist from this place, and one is a mythical creature from old tales, exactly as written below. Never an everyday object with a face. Every monster has the correct number of legs and arms for the animal shape it is based on, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, at the same scale. Give each monster its own pose, body direction and silhouette. The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
They are grown-up and look a little stronger and more confident than the monsters in the attached image, but just as friendly and appealing: no baby faces, no blush on the cheeks, a small, sure smile.
Left: a wolf with warm silver-gray and cream fur, a small golden crescent-moon pendant on its chest, head raised high and howling with its eyes open and shining.
Center: a legendary dream-eating tapir (a mythical creature from old tales, said to eat bad dreams), with a deep midnight-blue front half and a white back half, tiny golden stars sprinkled on its midnight-blue fur like a night sky, a calm, gentle face.
Right: a penguin with black, white and yellow feathers wearing a golden ring around its waist like a swim ring, shaped like the ring of a planet, flapping proudly.
They are the middle monsters of this area: a little bigger and better equipped than the first group, never scary.
Do not use any green, lime or yellow-green colors on the monsters (blue, teal, gold, white and warm colors are fine). Keep the edges clean, with no green glow or green tint on the outlines.
Background: one flat, solid, pure green color (#00FF00) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut). Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-3. ホシウマ・ホシクジャク・ツキノワ（`zako-observatory-3`。左から `hoshiuma` `hoshikujaku` `tsukinowa`）：**緑の背景**

見本：`zako-factory-3.jpg`（エリア7の3組目）1枚。

```
Draw a new image in exactly the same art style as the attached image: the same outline thickness and warm dark-brown line color, the same rounded, slightly simplified cartoon shapes, the same eye style with a white highlight, the same rich warm colors, soft cel shading and painterly texture. It must look like it belongs to the same game as the attached monsters. Do not make it more realistic than the attached image. Do not copy the attached animals or their poses. Ignore the background color of the attached image.
A character sheet of three different original animal monsters from a starry hilltop observatory at night for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, at the same scale. Give each monster its own pose, body direction and silhouette. The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
They are grown-up and look a little stronger and more confident than the monsters in the attached image, but just as friendly and appealing: no baby faces, no blush on the cheeks, a small, sure smile.
Left: a horse with a cream-white coat and golden star-shaped spots, a flowing golden mane and tail, rearing up proudly.
Center: a peacock with royal blue and turquoise feathers, its big open tail fan in deep blue with golden star patterns instead of eye spots, proud pose.
Right: a big Asian black bear with a bright cream crescent-moon mark on its chest, a brass star-chart bag over its shoulder, standing on its hind legs, strong and steady.
They are the strongest small monsters of this area: the biggest bodies and the most gear, bold shapes and strong silhouettes, clearly stronger-looking than the other monsters of this area, never scary.
Do not use any green, lime or yellow-green colors on the monsters (blue, teal, gold, white and warm colors are fine). Keep the edges clean, with no green glow or green tint on the outlines.
Background: one flat, solid, pure green color (#00FF00) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut). Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

## 2. ぬし：テンモン（`tenmon`・`tenmon-blink`）：**緑の背景**

**神話の生き物「白澤（はくたく）」に変えた（2026-12-17、いその決定）**：前は「年寄りのヤギの天文学者」だったが、作ると「よくある魔法使いのおじいさん」になり、ヤギらしさもゲームらしさも弱かった（3回作った。1回目＝腰を落として望遠鏡を振る・若く見える、2回目＝望遠鏡の杖を突いて空を指す・目がそっぽ、3回目＝目をこちらに向けた版・微妙）。エリア8から先は不思議な土地なので、ぬしにも神話の生き物を入れることにした。白澤は「この世のことを何でも知っている」中国の言い伝えの神獣で、ヤギや牛に似た姿で描かれることが多いので、物知りの天文台の主の役を引き継げる。言い伝えの「目がたくさんある」姿はこわいので使わず、額に星の印を1つだけにした。顔ぶれ表・story.md の「ぬしは機械や神話の子にしない」と 8章の文は、M27 のセッションが直す。

**新しいチャット**で、見本に `content/art/raw/takumin.jpg`（エリア7のぬし。画風と強さの見本）1枚を添付する。

```
Use the attached image ONLY as a reference for the drawing style, the line quality, the shading and the energy. Draw a completely different, original character: do NOT copy the raccoon, its clothes, its hammer or its pose. Ignore the background color of the attached image.
Style: hand-painted digital illustration for a family storybook RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: an original character for our own game: an ancient sacred beast inspired by the old Chinese legend of the Hakutaku, a wise, gentle holy creature who knows everything in the world, the master of a starry hilltop observatory. He looks majestic, wise, powerful and a little magical, like a legendary guardian. Kind at heart, never scary.
Body: a big, noble four-legged holy beast with a goat-like and ox-like shape: a strong, deep chest, sturdy legs with golden hooves, pure white fur shaded with warm cream. A long flowing white beard, big curled golden horns with a tiny glowing golden star at the tip of each horn, and a long flowing mane and tail of deep midnight blue, sprinkled with tiny golden stars like the night sky. On his forehead, one small golden star-shaped mark (no extra eyes anywhere).
Gear (few and bold): small round brass glasses on his nose; a small brass telescope hanging from a cord around his neck.
Pose: a dynamic three-quarter view, NOT facing straight to the front and NOT symmetrical. He rears up proudly on his hind legs, front legs raised and bent, his starry mane and tail streaming in the wind, his head turned toward the viewer.
Camera: low angle looking up at him, strong foreshortening, so he looks big and mighty. His head and chest are closest to the viewer and the largest.
Head: very big and dominant, the head with the horns takes up about 40% of the figure height. Wise, shining golden-amber eyes behind the round glasses look straight at the viewer, a calm, confident half-smile with the mouth closed.
Strength level: the guardian of the eighth area of a sixteen-area adventure, clearly mightier and more imposing than the raccoon in the attached image.
Overall silhouette: about as wide as it is tall (no wider than 1.15 times its height). The head, the face, the horns and the raised front legs are all in the upper two thirds of the figure; the bottom third is only his hind legs and the tail. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any green, lime or yellow-green colors on the character (blue, gold, white and warm colors are fine), and keep the edges clean with no green glow.
Background: one flat, solid, pure green color (#00FF00) only, the same color right up to the edges of the character. No glow or halo around the character, no gradient, no floor, no clouds, no cast shadow, no loose stars or sparkles in the background, no effects, no other objects.
Make one single picture of one character, not a grid of several versions.
```

**採用した絵の作り方（2026-12-17）**：上の文で作ると、後ろ足で立ち上がる白いヤギに紺のたてがみ、という絵になり、「服を着て神聖な感じがもっと欲しい」（いそ）。同じチャットの続きで、①衣装と飾りを足す文（紺に金の星と月の刺しゅうの肩掛けと金の房・星の形の金の胸飾り・角の金の輪・足の金の雲の模様・毛の金の巻き模様。光の輪なし）を送り、続けて いそが日本語で次の2つを送った：「・額の星無くして ・前足は降ろして、神聖、神々しいようなポーズを複数パターン検討して欲しい」「もっと大幅に構図は変えて。4パターン作って。」。その中の、正面を向いて伏せた姿を採った（`tenmon.jpg`。幅÷高さ 1.03）。**分かったこと**：同じチャットでも「構図を大幅に変えて、4パターン」と頼むと、ポーズが変わった。神獣らしさは、衣装・金の飾り・雲の模様で出る。

**目を閉じた絵**：選んだ1枚を、同じチャットの続きで添付し直して、次を貼る。保存名は `tenmon-blink`。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat green background. Change only the eyes: close them naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes. Keep the eyebrows, the glasses, the mouth and the rest of the face exactly as they are. Not smiling curved eyes, not squeezed shut. Do not move, redraw or add anything else.
```

## 3. レア：ナガレリス（`rare-observatory`・`rare-observatory-blink`）

**新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。1体を1枚（1:1）。レアは小さくかわいく、が決まりなので、強さの見本は付けない。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One rare, lucky monster from a starry hilltop observatory at night that players are excited to find: a small golden squirrel whose big fluffy tail streams behind it like the glowing trail of a shooting star, made of golden sparkles, leaping through the air with a joyful face. It looks precious like a little treasure, with a clearly visible warm golden glow outlining its whole body, a soft golden shimmer on its fur, and 8 to 12 bigger, brighter golden sparkles floating close around its body. Rare monsters stay small, cute and delicate in every area. It has the correct number of legs and arms for its kind.
Full body, centered, about 70% of the image height, with empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the monster. Shade white or pale fur with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut). Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

## 4. 背景（6枚）

- **戦闘の背景（`bg-battle-observatory`）は作らない**（エリア7から。README）
- このエリアは**いつも夜**（story.md 8章）。ぬし戦の背景と道4の時刻はそろっている
- 道の絵は、エリア6・7で分かった「テーマの小物を多めに・道の左右を囲まない」に合わせて書き直した（2026-12-17）。夜でも明るく、こわくしない。虫（ホタル）は使わない

### 4-2. ぬし戦の背景（`bg-battle-observatory-lair`）

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, rich but soft colors, a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
Inside the great dome of the observatory at night, seen from eye level, bright and warm, not dark: a giant brass telescope pointing up through the open dome to the starry sky, golden star maps painted on the dome ceiling, brass globes and star charts on wooden desks, bookshelves, warm lamp light. Vertical 3:4 image, the same camera height and the same layout as the attached image. An open stage in the center where a big monster will stand, so keep the center empty. The ground line is at about 65% from the top. Exciting, a little mysterious at most, never scary. No characters, no creatures, no text, no letters.
```

### 4-3. フィールド1（`field-observatory-1`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`（4-3〜4-6 すべて同じ見本）。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A clear starry night, bright and friendly, not dark or scary, open and airy (do not wall in the sides of the path, do not frame the image with big trees). The path climbs a gentle grassy hill. Softly glowing white flowers and little glowing mushrooms line the path, small floating golden star-sparkles in the air. A wooden fence, a small wooden bench, a brass lantern on a post. The white observatory dome stands small on the hilltop far ahead with warm golden windows. A deep navy sky full of twinkling stars and a soft milky way, a big round moon. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-4. フィールド2（`field-observatory-2`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A clear starry night, bright and friendly, not dark or scary, open and airy (do not wall in the sides of the path). A stone path lined with glowing star-shaped lanterns on posts. Beside the path: small brass telescopes on tripods, a brass sundial, a stone bench, a small brass globe on a pedestal, flower beds. A big golden moon above, many stars, a few small clouds lit by moonlight. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-5. フィールド3（`field-observatory-3`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A clear starry night, bright and friendly, not dark or scary, open and airy (do not wall in the sides of the path). A wide meadow where the path passes a big brass telescope on a tall stand on one side and a ring of old standing stones with carved star patterns (no letters) on the other side. Tall grass and small glowing flowers, a little pond reflecting the stars. A sky full of shooting stars and a soft milky way. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-6. フィールド4（`field-observatory-4`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A clear starry night, bright and friendly, not dark or scary, open and airy (do not wall in the sides of the path, do not frame the image with big trees). The path leads straight up to the big white observatory on the hilltop, the last stop before the master astronomer's home: its round dome is open with a big brass telescope pointing out and warm golden light inside, warm windows, stone steps to the door. Around the path: brass lanterns, a small brass globe on a pedestal, flower beds, a low stone wall. A huge glowing moon behind the dome and a deep starry sky. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-7. エリアの窓（`sheet-observatory`）

新しいチャット、見本 `content/art/raw/title.png`。

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as a starry observatory. Very wide horizontal image, aspect ratio 2:1 (for example 2048 x 1024). The panel fills almost the whole image, with only a thin empty margin around it.
The panel: a rounded rectangle board with a THIN frame. The left and right sides of the frame are thin, straight poles, each only about 3% of the image width. The top and bottom sides are also thin poles, each about 6% of the image height. The straight middle parts of all four poles are plain smooth dark wood with a thin brass line, with no objects on them. Put the decorations only at the four corners, and keep each one compact (within about 12% of the image width and 20% of the image height from its corner): a golden crescent moon with two small golden stars on the two top corners, and a small brass telescope and a small brass globe on the two bottom corners (no insects or animals). A small golden star emblem sits at the top center of the frame; keep it small and low (it sticks up no more than about 5% of the image height).
The inside of the panel (about 92% of the width and 80% of the height) is a calm, very dark surface like dark night-brown wood, with a very soft texture and a faint warm light from the top, mostly plain and even, because white text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only dark brown, brass, gold, cream and a little dark red. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```
