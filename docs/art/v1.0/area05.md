# エリア5 雪山の村 の絵の指示文（`snow`）

- 使い方・共通の決まりは [README.md](README.md)。顔ぶれ（名前・弱点・得意）は [../../monster-roster.md](../../monster-roster.md) の「エリア5」の表。ここの名前はすべて仮
- 主な色（3体1枚の組の中で重ならないように決めた）：白と赤／茶とわら色／灰茶と赤 → 白と金／金茶とオレンジ／こげ茶と水色 → こげ茶と赤／黒茶とクリーム／クリームと黒のもよう
- 緑の背景（#00FF00）で作る絵：`zako-snow-2`、`rare-snow`（青を使う子がいるため。緑は使わない。取り込みでは緑を抜く。README の「緑の背景」）
- 枚数：ザコ 3枚×2（目閉じは一括）、ぬし 4枚、レア 2枚、背景 7枚

## 完成（2026-12-11）

19枚すべてそろった。PC の `content/art/raw/` とプロジェクトファイル `art/raw/` に置いてある（2026-12-13 にコミットした。**manifest 未登録**）。取り込み（manifest への登録・`clipX` の測定）は、エリア5を入れるマイルストーンで行う（[../../area-howto.md](../../area-howto.md) の 1章）。

| 種類 | 保存名 | メモ |
|---|---|---|
| ザコ | `zako-snow-1`・`-blink` | |
| ザコ | `zako-snow-2`・`-blink` | 緑の背景。ヤマネルをヤマネらしく直した版。`-blink` は尾を直した版 |
| ザコ | `zako-snow-3`・`-blink` | |
| ぬし | `yukiosa`・`-blink`・`-noarms`・`-defeated` | `-noarms` は袖ごと腕を消した版。`-defeated` は共通の「負けたー」の文 |
| レア | `rare-snow`・`-blink` | 緑の背景（ギンミミ） |
| 背景 | `bg-battle-snow`・`bg-battle-snow-lair` | 戦闘は「村はずれの雪の山道」に直した（下の 4-1 は直した文） |
| 背景 | `field-snow-1`〜`4` | 3枚目は木の枠をやめて開けた湯の谷に直した（下の 4-5 は直した文） |
| 窓 | `sheet-snow` | |


## 1. ザコ（3体ずつ1枚。目を閉じた絵も一括で出る）

どれも **新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。2枚出たら、1枚目を `zako-snow-<番号>`、2枚目（目を閉じた絵）を `zako-snow-<番号>-blink` で保存する。

### 1-1. ユキッコ・ミノタヌ・ユザル（`zako-snow-1`。左から `yukikko` `minotanu` `yuzaru`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original animal monsters from a snowy mountain village for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. All designs are original. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a stoat in white winter fur with a black tail tip, wearing a long red knitted scarf, pushing a big snowball with its front paws, cheerful sporty grin.
Center: a raccoon dog with warm brown fur, wearing a traditional straw raincoat and a wide round straw hat, chuckling as if it just told a funny pun.
Right: a Japanese macaque with a pink-red face and fluffy gray-brown fur, a small white towel folded on its head, white steam curling up around it, holding a little bamboo basket of hot-spring eggs, happy relaxed face.
Strength level: these monsters live in the fifth area of a sixteen-area adventure, so they look a little tougher and more confident than the monsters of the area before: half cute and half cool (bolder shapes, a bit more gear, confident faces), never scary. They are the weakest monsters of this area: the lightest bodies and the least gear.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-2. フユバネ・ヤマネル・ツノシカ（`zako-snow-2`。左から `fuyubane` `yamaneru` `tsunoshika`）：**緑の背景**

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original animal monsters from a snowy mountain village for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. All designs are original. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a rock ptarmigan bird in pure white winter feathers with a small red eyebrow patch, a string of little golden sleigh bells around its neck, standing proudly on its two feet with its wings a little open.
Center: a dormouse with golden-brown fur and a big fluffy tail, wearing a striped orange-and-cream knitted hat with a pompom, hugging a big acorn-shaped pillow, eyes open with a dreamy, sleepy smile.
Right: a Japanese serow (a mountain goat-antelope) with thick dark gray-brown fur and short pointed horns decorated with sparkling pale icy-blue and white snowflake ornaments, a light blue knitted scarf, standing tall on its four legs with a calm, artistic look.
Strength level: these monsters live in the fifth area of a sixteen-area adventure, so they look a little tougher and more confident than the monsters of the area before: half cute and half cool (bolder shapes, a bit more gear, confident faces), never scary. They are the middle monsters of this area: a little bigger and better equipped than the first group.
Do not use any green, lime or yellow-green colors on the monsters (blue, teal, gold, white and warm colors are fine). Keep the edges clean, with no green glow or green tint on the outlines.
Background: one flat, solid, pure green color (#00FF00) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-3. ソリクズリ・モチヤク・ユキヒョン（`zako-snow-3`。左から `sorikuzuri` `mochiyaku` `yukihyon`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original animal monsters from a snowy mountain village for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. All designs are original. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a sturdy wolverine with dark brown and golden fur, wearing a red leather sled harness with brass buckles, leaning forward as if pulling hard, determined face.
Center: a big yak with long shaggy dark brown fur and curved cream horns, a wooden rice-cake mortar and a big wooden mallet strapped on its back, strong and steady.
Right: a snow leopard with pale cream fur and dark rosette spots and a thick long tail, wearing a red-and-white knitted hat, crouched and ready to pounce, sharp confident eyes.
Strength level: these monsters live in the fifth area of a sixteen-area adventure, so they look a little tougher and more confident than the monsters of the area before: half cute and half cool (bolder shapes, a bit more gear, confident faces), never scary. They are the strongest small monsters of this area: the biggest bodies and the most gear, clearly stronger-looking than the other monsters of this area.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

## 2. ぬし（4枚1組）

> **描き直し（2026-12-13）**：構図に躍動感がないので、[boss-04-06-redraw.md](boss-04-06-redraw.md) の文で作り直す（3枚1組、`-noarms` なし）。下は前の記録

### 2-1. ユキオサ（`yukiosa`・`yukiosa-blink`）

**新しいチャット**で、見本に `content/art/raw/kumagon.jpg`（クマゴン） を添付する。2枚出たら1枚目を `yukiosa`、2枚目を `yukiosa-blink` で保存する。

```
Use the attached image ONLY as a reference for the drawing style (outline, shading, colors, level of detail). The character must be completely different from the attached one: do not copy its body shape, pose, framing or composition. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The guardian (boss monster) of a snowy mountain village: the kind old chief of the snowy village, who always gave travelers a warm place to stay. A huge, old, gentle mountain rescue dog with long warm brown-and-white fur, droopy ears, bushy white eyebrows and a kind, caring elderly face.
Outfit and gear: a thick dark red quilted winter jacket with a gold pattern, a small wooden barrel hanging on a rope around the neck, a warm cream scarf. The upper body is fully clothed (no bare chest or belly).
Pose: standing tall on its hind legs, body turned three-quarters to the left, holding up a glowing round paper lantern high in one front paw, the other front paw raised high in a big friendly welcoming wave. Both arms are clearly away from the body, with blue background visible between the arms and the body.
Strength level: this is the guardian of the fifth area of a sixteen-area adventure, so it looks bigger, more impressive and more powerful than the guardian of the area before, and clearly bigger and more imposing than every small monster of its own area. Still friendly for kids, never scary. It looks like a caring, dependable elder.
Do not use any blue, cyan or purple colors on the character or its gear. Full body, centered, about 85% of the image height, with empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

### 2-2. 腕のない絵（`yukiosa-noarms`）

同じチャットの続きで、**2-1 の1枚目（目を開けた絵）を添付**する。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Remove only the two raised front legs completely (from the shoulders), together with the paper lantern, and fill the shoulders and the sides of the body naturally, as if those front legs were not there. Everything else (the face, the jacket, the barrel, the scarf and the hind legs) stays exactly as it is. Do not move, redraw or add anything else.
```

### 2-3. やられた顔（`yukiosa-defeated`）

同じチャットの続きで、**2-1 の1枚目を添付**する。全ぬし共通の文（「負けたー」と目をぎゅっとつぶった顔。汗は白）。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, all of its clothes, items and accessories and the same flat blue background. Change only the face: a classic "I lost!" defeated face: both eyes squeezed tightly shut (drawn as simple curved lines), eyebrows tilted up in a troubled way, mouth open in a wobbly, frustrated "aww" shape. It looks like it lost a fair match: not hurt, not crying, not scary, and no swirly eyes. Add one small sweat drop on the forehead, drawn in pure white (not light blue, not blue). Do not move, redraw or add anything else.
```

## 3. レア：ギンミミ（`rare-snow`・`rare-snow-blink`）：**緑の背景**

**取り込み（いその指示 2026-12-13）**：絵2枚は `content/art/raw/` にある（コミット済み、**背景は緑**）。manifest には、ギンミミをモンスターに足すときに入れる。今の `pnpm art` は青しか抜けないので、緑を抜く処理（README の「緑の背景」）が先に要る。光のふちがある絵なので、manifest に `"glow": "#ffe296"` を書く（area-howto.md の 1.2。光が crop で切れていれば `pnpm art` がエラーで知らせる）

**新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。1体を1枚（1:1）。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One rare, lucky monster from a snowy mountain village that players are excited to find: a small silver-white rabbit with long ears whose tips sparkle with tiny pale icy-blue ice-crystal ornaments, a soft fluffy tail, big shiny eyes and a cheerful greeting smile, one paw raised to say hello. It looks precious like a little treasure, with a clearly visible warm golden glow outlining its whole body, a soft golden shimmer on its fur, feathers or scales, and 8 to 12 bigger, brighter golden sparkles floating close around its body. Rare monsters stay small, cute and delicate in every area. It has the correct number of legs, arms and wings for its kind.
Full body, centered, about 70% of the image height, with empty space around it. Square 1:1 image.
Do not use any green, lime or yellow-green colors on the monster (blue, teal, gold, white and warm colors are fine). Keep the edges clean, with no green glow or green tint on the outlines.
Background: one flat, solid, pure green color (#00FF00) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

## 4. 背景（7枚）

### 4-1. 戦闘の背景（`bg-battle-snow`）

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same camera height and the same layout as the attached image, but on a snowy mountain path outside a village in the morning. A wide open snowy clearing in the center, surrounded by snowy pine trees and soft snowdrifts, a few rocks capped with snow, an old wooden signpost with snow on top at one side. Far in the back, a tiny snowy village with a few small roofs and thin chimney smoke, and white mountains under a clear warm sky. No houses near the clearing. Vertical 3:4 image. The ground line is at about 65% from the top. Keep the center empty because a monster will stand there. No characters, no creatures, no text.
```

### 4-2. ぬし戦の背景（`bg-battle-snow-lair`）

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
Inside the village chief's big warm wooden house, seen from eye level: an open sunken fireplace with a hanging iron kettle and warm glowing embers on one side, thick wooden beams, paper lanterns, woven straw mats, and open sliding doors at the back showing falling snow outside. An open wooden floor in the center. Vertical 3:4 image, the same camera height and the same layout as the attached image. An open stage in the center where a big monster will stand, so keep the center empty. The ground line is at about 65% from the top. Exciting, a little mysterious at most, never scary. No characters, no creatures, no text, no letters.
```

### 4-3. フィールド1（`field-snow-1`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A snowy mountain path at the foot of the mountain: the path between snowy pine trees, soft snow banks on both sides, white mountains ahead and a bright warm sky. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-4. フィールド2（`field-snow-2`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. Inside the village: the path between old wooden houses with snowy thatched roofs and long icicles, stacks of firewood, warm light in the windows. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-5. フィールド3（`field-snow-3`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. An open hot-spring valley with almost no trees near the path: the path is a stone-paved walkway that runs between two large, wide hot-spring pools on the left and right, each pool filling most of the middle part of its side, with turquoise water, big rounded snowy rocks around the edges, and thick, fluffy white steam clouds rising high into the air. A small wooden bathhouse with a snowy roof and a warm lantern stands at the edge of one pool, and a bamboo water spout pours hot water into the other. Gentle snowy hills and white mountains in the back, seen through soft steam. Do not frame the image with big trees on both sides. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-6. フィールド4（`field-snow-4`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. At dusk while snow is falling: the path leads up to the chief's big old house on the hill, with glowing windows and paper lanterns along the path, a warm orange and pink evening sky. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-7. エリアの窓（`sheet-snow`）

新しいチャット、見本 `content/art/raw/title.png`。

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as a snowy mountain village. Very wide horizontal image, aspect ratio 2:1 (for example 2048 x 1024). The panel fills almost the whole image, with only a thin empty margin around it.
The panel: a rounded rectangle board with a THIN frame. The left and right sides of the frame are thin, straight poles, each only about 3% of the image width. The top and bottom sides are also thin poles, each about 6% of the image height. The straight middle parts of all four poles are plain smooth dark wood with a thin line of white snow on top, with no objects on them. Put the decorations only at the four corners, and keep each one compact (within about 12% of the image width and 20% of the image height from its corner): a few snowy pine branches with small red berries on the two top corners, and a small pile of snow with a red knitted mitten on the two bottom corners (no insects or animals). A small white-and-gold snowflake emblem sits at the top center of the frame; keep it small and low (it sticks up no more than about 5% of the image height).
The inside of the panel (about 92% of the width and 80% of the height) is a calm, very dark surface like dark warm wood, with a very soft texture and a faint warm light from the top, mostly plain and even, because white text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only dark wood brown, warm white, red, gold and pine green. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```
