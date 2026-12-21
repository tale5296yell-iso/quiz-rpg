# エリア10 火山の谷 の絵の指示文（`volcano`）

- 使い方・共通の決まりは [README.md](README.md)。顔ぶれ（名前・弱点・得意）は [../../monster-roster.md](../../monster-roster.md) の「エリア10」の表。ここの名前はすべて仮
- 主な色は、1組目が朱色と金／炭色と白／銀灰色と黒、2組目が岩の灰色／えんじとクリーム／深緑。3組目は灰と残り火／オレンジと黒／赤と岩。
- 緑の背景（#00FF00）で作る絵：なし（すべて青の背景）
- 枚数：ザコ 3枚×2（目閉じは一括）、ぬし 4枚、レア 2枚、背景 7枚

## M29 で採用した絵

採用原画は `content/art/raw/` の PNG 17枚。3組の通常と目閉じ、ゴウエンとホノオドリの通常と目閉じ、道4枚、闘技場、窓、岩の寄り絵。ザコ戦には道を使い、腕なしとやられ顔は作らない。道2は左に4本の刻み目、道3は石橋の岩柱に上下13本ずつ。章末の `story-volcano-marks` は同じ岩の下段右端に白い線が1本増える。元の岩が再び見えないよう、以後は橋のたもとに画角を移す。

### 仮公開後にいそが選んだ8体

3組とも `zako-volcano-1-v2.png` から `zako-volcano-3-v2.png` まで とそれぞれの `-blink.png` を使う。旧版も保管している。下の英語の指示文は初回の原案で、描き直すときは次の特徴を優先する。

| 名前 | 目と表情 | 色と姿 |
|---|---|---|
| ヒイモリ | 大きな丸い目で見上げる | 四つ足で、朱色の体と金の炎 |
| ヒノトゲ | 小さな黒いつぶらな目 | 炭色と白の針。先だけが赤く光る |
| クロヅノ | 遠くを見る淡い緑の目 | 銀灰色の毛、黒曜石の角、赤いマフラー |
| ゴツトカゲ | 昼寝から起きたような半目 | 低く構え、岩のよろいのすき間が光る |
| ヒバヤブサ | 斜め下を見る鋭い目 | えんじの翼に炎色の羽先 |
| ヨロイワニ | 縦長の瞳とおおらかな笑顔 | 深緑のうろこと橙の帯。腕を組んで立つ |
| ヒノキバ | 目を閉じて空に向かって遠吠え | 灰色の毛と残り火。前へ飛びかかるマグトラは元の絵を使う |
| カザンドン | 横を見すえる金色の目 | 背中に火山をのせた赤い竜。四つ足で踏ん張る |

ヒノキバは遠吠え中なので、目を閉じたまま少し強くつむる。まばたきは通常の絵に閉じた目の部分だけを重ねて原画を用意する。ヒバヤブサはくちばしの奥の小さな目も閉じる。2組目は翼としっぽの間で切る位置を変えるため、`manifest.json` の `clipXBelow` も使う。

## 1. ザコ（3体ずつ1枚。目を閉じた絵も一括で出る）

どれも **新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。2枚出たら、1枚目を `zako-volcano-<番号>`、2枚目（目を閉じた絵）を `zako-volcano-<番号>-blink` で保存する。

### 1-1. ヒイモリ・ヒノトゲ・クロヅノ（`zako-volcano-1`。左から `hiimori` `hinotoge` `kurozuno`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original monsters from a fiery volcano valley for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one has the body shape of a real animal: some are living animals with a fun twist from this place, and some are animal-shaped clockwork machines or mythical creatures, exactly as written below. Never an everyday object with a face. All designs are original. Every monster has the correct number of legs, arms and wings for the animal shape it is based on, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a legendary fire newt (a mythical salamander said to live inside fire), bright red-orange skin with flowing yellow flame patterns, a flickering flame on the tip of its tail, standing on its hind legs, bold grin.
Center: a porcupine with dark brown body and long quills whose tips glow red-orange like embers, quills raised, brave look.
Right: a goat with charcoal-gray fur and glossy black obsidian horns with sharp shining edges, standing on a high step of rock, cool proud look.
Strength level: these monsters live in the tenth area of a sixteen-area adventure, so cool now wins over cute: sharp confident eyes, armor, horns or gear, strong poses, clearly tougher than the monsters of the area before, but still friendly for kids and never scary. They are the weakest monsters of this area: the lightest bodies and the least gear.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-2. ゴツトカゲ・ヒバヤブサ・ヨロイワニ（`zako-volcano-2`。左から `gotsutokage` `hibayabusa` `yoroiwani`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original animal monsters from a fiery volcano valley for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. All designs are original. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a lizard covered with gray rock armor plates with glowing orange cracks between them, a thick tail, standing firm on its hind legs.
Center: a falcon with dark brown and cream feathers with orange tips, riding the hot air with wings spread wide, sharp cool eyes.
Right: a crocodile with dark olive skin covered with black volcanic-rock armor on its back, standing on its hind legs, a big confident toothy grin.
Strength level: these monsters live in the tenth area of a sixteen-area adventure, so cool now wins over cute: sharp confident eyes, armor, horns or gear, strong poses, clearly tougher than the monsters of the area before, but still friendly for kids and never scary. They are the middle monsters of this area: a little bigger and better equipped than the first group.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-3. ヒノキバ・マグトラ・カザンドン（`zako-volcano-3`。左から `hinokiba` `magutora` `kazandon`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original monsters from a fiery volcano valley for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one has the body shape of a real animal: some are living animals with a fun twist from this place, and some are animal-shaped clockwork machines or mythical creatures, exactly as written below. Never an everyday object with a face. All designs are original. Every monster has the correct number of legs, arms and wings for the animal shape it is based on, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a wolf with ash-gray fur whose tips glow like embers, sparks drifting from its mane, a fierce but friendly look, strong running pose.
Center: a big tiger with orange fur and black stripes that glow like cooling lava at the edges, a powerful leap, confident snarl-smile.
Right: a young fire dragon (a mythical creature, original design, no wings) with dark red and lava-orange scales, glowing orange cracks between the scales, two short curved horns, a rocky volcano on its back puffing a little smoke and glowing orange, standing on its hind legs, mighty roar pose (not scary).
Strength level: these monsters live in the tenth area of a sixteen-area adventure, so cool now wins over cute: sharp confident eyes, armor, horns or gear, strong poses, clearly tougher than the monsters of the area before, but still friendly for kids and never scary. They are the strongest small monsters of this area: the biggest bodies and the most gear, clearly stronger-looking than the other monsters of this area.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

## 2. ぬし（4枚1組）

### 2-1. ゴウエン（`gouen`・`gouen-blink`）

**新しいチャット**で、見本に `content/art/raw/kumagon.jpg`（クマゴン） を添付する。2枚出たら1枚目を `gouen`、2枚目を `gouen-blink` で保存する。

```
Use the attached image ONLY as a reference for the drawing style (outline, shading, colors, level of detail). The character must be completely different from the attached one: do not copy its body shape, pose, framing or composition. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The guardian (boss monster) of a fiery volcano valley: the hot-blooded champion of the volcano valley, the lifelong rival of the hero's father. A huge, powerful kangaroo with reddish-brown fur, strong legs and tail, and a fiery, fired-up grin.
Outfit and gear: a red flame-patterned headband with long tails, big boxing gloves that glow like molten lava, a sleeveless black-and-red champion vest covering the chest, a golden champion belt. The upper body is fully clothed (no bare chest or belly).
Pose: standing tall on its legs and tail, body turned three-quarters to the right, both gloved fists raised high in a fighting stance, ready for the match of a lifetime. Both arms are clearly away from the body, with blue background visible between the arms and the body.
Strength level: this is the guardian of the tenth area of a sixteen-area adventure, so it looks bigger, more impressive and more powerful than the guardian of the area before, and clearly bigger and more imposing than every small monster of its own area. Still friendly for kids, never scary. It must look the most seriously strong and fired-up of all the guardians so far, but heroic, not mean.
Do not use any blue, cyan or purple colors on the character or its gear. Full body, centered, about 85% of the image height, with empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

### 2-2. 腕のない絵（`gouen-noarms`）

同じチャットの続きで、**2-1 の1枚目（目を開けた絵）を添付**する。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Remove only the two raised arms completely (from the shoulders), together with the boxing gloves, and fill the shoulders and the sides of the body naturally, as if those arms were not there. Everything else (the face, the headband, the vest, the champion belt, the tail and the legs) stays exactly as it is. Do not move, redraw or add anything else.
```

### 2-3. やられた顔（`gouen-defeated`）

同じチャットの続きで、**2-1 の1枚目を添付**する。全ぬし共通の文（「負けたー」と目をぎゅっとつぶった顔。汗は白）。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, all of its clothes, items and accessories and the same flat blue background. Change only the face: a classic "I lost!" defeated face: both eyes squeezed tightly shut (drawn as simple curved lines), eyebrows tilted up in a troubled way, mouth open in a wobbly, frustrated "aww" shape. It looks like it lost a fair match: not hurt, not crying, not scary, and no swirly eyes. Add one small sweat drop on the forehead, drawn in pure white (not light blue, not blue). Do not move, redraw or add anything else.
```

## 3. レア：ホノオドリ（`rare-volcano`・`rare-volcano-blink`）

**新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。1体を1枚（1:1）。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One rare, lucky monster from a fiery volcano valley that players are excited to find: a baby fire bird (a mythical phoenix chick, original design) with flame-colored feathers in red, orange and gold, its tail feathers flickering like a candle flame, hopping happily with bright shiny eyes. It looks precious like a little treasure, with a clearly visible warm golden glow outlining its whole body, a soft golden shimmer on its fur, feathers or scales, and 8 to 12 bigger, brighter golden sparkles floating close around its body. Rare monsters stay small, cute and delicate in every area. It has the correct number of legs, arms and wings for its kind.
Full body, centered, about 70% of the image height, with empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the monster. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

## 4. 背景（7枚）

### 4-1. 戦闘の背景（`bg-battle-volcano`）

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same camera height and the same layout as the attached image, but in a volcano valley. A wide open area of dark warm rock in the center, glowing orange lava streams far at both sides, black rock spires, smoke and warm sparks in the air, a smoking volcano in the back under an orange sky. Vertical 3:4 image. The ground line is at about 65% from the top. Keep the center empty because a monster will stand there. No characters, no creatures, no text.
```

### 4-2. ぬし戦の背景（`bg-battle-volcano-lair`）

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A great fighting ring inside a volcano crater, seen from eye level: a round stone ring with ropes of thick chain, lava waterfalls glowing on the crater walls behind, big stone braziers with flames at the corners, warm sparks floating. Vertical 3:4 image, the same camera height and the same layout as the attached image. An open stage in the center where a big monster will stand, so keep the center empty. The ground line is at about 65% from the top. Exciting, a little mysterious at most, never scary. No characters, no creatures, no text, no letters.
```

### 4-3. フィールド1（`field-volcano-1`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. The valley entrance: the path leads between dark rocks with steaming hot springs, a smoking volcano ahead, a warm orange-tinted sky. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-4. フィールド2（`field-volcano-2`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A rocky path between glowing orange lava streams, black volcanic rocks and sparks in the air. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-5. フィールド3（`field-volcano-3`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A stone bridge crossing a slow river of glowing lava, warm light from below, smoke and rock pillars around. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-6. フィールド4（`field-volcano-4`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. At dusk: the path leads up to the crater arena with lit torches along the path, the volcano glowing at the top, a red and orange evening sky. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-7. エリアの窓（`sheet-volcano`）

新しいチャット、見本 `content/art/raw/title.png`。

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as a volcano valley. Very wide horizontal image, aspect ratio 2:1 (for example 2048 x 1024). The panel fills almost the whole image, with only a thin empty margin around it.
The panel: a rounded rectangle board with a THIN frame. The left and right sides of the frame are thin, straight poles, each only about 3% of the image width. The top and bottom sides are also thin poles, each about 6% of the image height. The straight middle parts of all four poles are plain smooth dark basalt stone with thin glowing orange cracks, with no objects on them. Put the decorations only at the four corners, and keep each one compact (within about 12% of the image width and 20% of the image height from its corner): a few black obsidian crystals with a small flame on the two top corners, and a small pile of dark rocks with glowing orange cracks on the two bottom corners (no insects or animals). A small golden flame emblem sits at the top center of the frame; keep it small and low (it sticks up no more than about 5% of the image height).
The inside of the panel (about 92% of the width and 80% of the height) is a calm, very dark surface like dark warm basalt, with a very soft texture and a faint warm light from the top, mostly plain and even, because white text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only dark gray-brown, black, orange, red and gold. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```
