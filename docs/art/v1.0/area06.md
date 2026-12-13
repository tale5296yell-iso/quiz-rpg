# エリア6 お祭りの町 の絵の指示文（`festival`）

- 使い方・共通の決まりは [README.md](README.md)。顔ぶれ（名前・弱点・得意）は [../../monster-roster.md](../../monster-roster.md) の「エリア6」の表。ここの名前はすべて仮
- 主な色（3体1枚の組の中で重ならないように決めた）：ピンクと白／オレンジと白／灰と水色 → 茶と赤／茶と赤白／黒白と金 → 白黒と赤／赤と緑と金／黒茶と赤白
- 緑の背景（#00FF00）で作る絵：`zako-festival-1`、`rare-festival`（青を使う子がいるため。緑は使わない。取り込みでは緑を抜く。README の「緑の背景」）
- 枚数：ザコ 3枚×2（目閉じは一括）、ぬし 4枚、レア 2枚、背景 7枚

## 完成（2026-12-11）

19枚すべてそろった。PC の `content/art/raw/` とプロジェクトファイル `art/raw/` に置いてある（2026-12-13 にコミットした。**manifest 未登録**）。取り込み（manifest への登録・`clipX` の測定）は、エリア6を入れるマイルストーンで行う（[../../area-howto.md](../../area-howto.md) の 1章）。

| 種類 | 保存名 | メモ |
|---|---|---|
| ザコ | `zako-festival-1`・`-blink` | 緑の背景 |
| ザコ | `zako-festival-2`・`-blink` | スクイオのポイの膜が少し青みがかっていて、切り抜きで半分透ける（k≥50 が約4,700px）。薄い紙なので、そのまま使う |
| ザコ | `zako-festival-3`・`-blink` | |
| ぬし | `mikeondo`・`-blink`・`-noarms`・`-defeated` | 1回目は扇子の柄が旭日旗に似ていたので、同じチャットの続きで「柄を花火と青海波（せいがいは）の模様に変える」編集をした版。扇子の柄は、放射状の線を避けるよう指示に書くとよい |
| レア | `rare-festival`・`-blink` | 緑の背景（キンギョン） |
| 背景 | `bg-battle-festival`・`bg-battle-festival-lair` | |
| 背景 | `field-festival-1`〜`4` | 2枚目は屋台の通りをやめて盆踊りのやぐらの広場にし、「殺風景」と言われて にぎやかさを足す編集をした版（下の 4-4）。3・4枚目も最初から小物を多めに書いた文（下の 4-5・4-6） |
| 窓 | `sheet-festival` | |

## 1. ザコ（3体ずつ1枚。目を閉じた絵も一括で出る）

どれも **新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。2枚出たら、1枚目を `zako-festival-<番号>`、2枚目（目を閉じた絵）を `zako-festival-<番号>-blink` で保存する。

### 1-1. ワタパカ・コンメン・ヨーヨン（`zako-festival-1`。左から `watapaka` `konmen` `yoyon`）：**緑の背景**

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original animal monsters from a Japanese summer festival town for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. All designs are original. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a baby alpaca with fluffy pink-and-white fur like cotton candy, holding a big stick of pink cotton candy, a little red festival ribbon on its ear, happy bouncy pose.
Center: a little fox with orange-and-white fur, a white festival mask with simple red patterns pushed up on top of its head, standing on one leg with a sly, mysterious smile.
Right: a baby harbor seal with cream-gray spotted fur, wearing a light blue summer kimono-style vest with white wave patterns, bouncing a bright blue-and-white patterned water-balloon yo-yo on a rubber band, playful face.
Strength level: these monsters live in the sixth area of a sixteen-area adventure, so they look a little tougher and more confident than the monsters of the area before: half cute and half cool (bolder shapes, a bit more gear, confident faces), never scary. They are the weakest monsters of this area: the lightest bodies and the least gear.
Do not use any green, lime or yellow-green colors on the monsters (blue, teal, gold, white and warm colors are fine). Keep the edges clean, with no green glow or green tint on the outlines.
Background: one flat, solid, pure green color (#00FF00) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-2. スクイオ・ハッピーヌ・ハナビグマ（`zako-festival-2`。左から `sukuio` `happinu` `hanabiguma`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original animal monsters from a Japanese summer festival town for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. All designs are original. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: an otter with glossy brown fur, crouching and holding a small wooden tub with two red goldfish in one paw and a round paper scoop in the other, focused happy face.
Center: a shiba dog with tan-and-white fur wearing a red-and-white festival coat and a twisted headband, waving a round paper fan, cheering with its mouth open.
Right: a badger with black, white and gray fur carrying a big red firework tube on its shoulder, a few tiny golden firework sparks close above it, proud grin.
Strength level: these monsters live in the sixth area of a sixteen-area adventure, so they look a little tougher and more confident than the monsters of the area before: half cute and half cool (bolder shapes, a bit more gear, confident faces), never scary. They are the middle monsters of this area: a little bigger and better equipped than the first group.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-3. フエヅル・シシメェ・ワッショイ（`zako-festival-3`。左から `fuezuru` `shishimee` `wasshoi`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different original animal monsters from a Japanese summer festival town for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. All designs are original. Every animal has the correct number of legs, arms and wings for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (tails, wings, horns, tools) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a red-crowned crane with white feathers, a black neck and a red cap, playing a long bamboo transverse flute, standing tall and elegant on its two legs.
Center: a goat wearing a festival lion-dance costume: a red lion-dance head mask with gold eyes on top of its head and a deep green cloth with white swirl patterns over its back, leaping high in a dance.
Right: a big strong ox with dark brown fur, wearing a red-and-white festival coat and a twisted headband, standing on its hind legs and carrying a small golden portable shrine on its shoulders, shouting with energy.
Strength level: these monsters live in the sixth area of a sixteen-area adventure, so they look a little tougher and more confident than the monsters of the area before: half cute and half cool (bolder shapes, a bit more gear, confident faces), never scary. They are the strongest small monsters of this area: the biggest bodies and the most gear, clearly stronger-looking than the other monsters of this area.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

## 2. ぬし（4枚1組）

> **描き直し（2026-12-13）**：構図に躍動感がないので、[boss-04-06-redraw.md](boss-04-06-redraw.md) の文で作り直す（3枚1組、`-noarms` なし）。下は前の記録

### 2-1. ミケオンド（`mikeondo`・`mikeondo-blink`）

**新しいチャット**で、見本に `content/art/raw/kumagon.jpg`（クマゴン） を添付する。2枚出たら1枚目を `mikeondo`、2枚目を `mikeondo-blink` で保存する。

```
Use the attached image ONLY as a reference for the drawing style (outline, shading, colors, level of detail). The character must be completely different from the attached one: do not copy its body shape, pose, framing or composition. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The guardian (boss monster) of a Japanese summer festival town: the lively host of the festival town's great quiz contest. A big, cheerful calico cat with white, orange and black patches, a bright wide grin and sparkling eyes.
Outfit and gear: a red-and-gold festival coat with a white collar, a twisted red-and-white headband, a wide golden sash. The upper body is fully clothed (no bare chest or belly).
Pose: standing tall on its hind legs, body turned three-quarters to the right, a big open folding fan with a red-and-gold pattern raised high in one front paw, a big golden bell raised high in the other front paw, calling out to the crowd. Both arms are clearly away from the body, with blue background visible between the arms and the body.
Strength level: this is the guardian of the sixth area of a sixteen-area adventure, so it looks bigger, more impressive and more powerful than the guardian of the area before, and clearly bigger and more imposing than every small monster of its own area. Still friendly for kids, never scary. It looks noisy, festive and full of fun.
Do not use any blue, cyan or purple colors on the character or its gear. Full body, centered, about 85% of the image height, with empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

### 2-2. 腕のない絵（`mikeondo-noarms`）

同じチャットの続きで、**2-1 の1枚目（目を開けた絵）を添付**する。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Remove only the two raised front legs completely (from the shoulders), together with the folding fan and the golden bell, and fill the shoulders and the sides of the body naturally, as if those front legs were not there. Everything else (the face, the headband, the festival coat, the sash, the tail and the hind legs) stays exactly as it is. Do not move, redraw or add anything else.
```

### 2-3. やられた顔（`mikeondo-defeated`）

同じチャットの続きで、**2-1 の1枚目を添付**する。全ぬし共通の文（「負けたー」と目をぎゅっとつぶった顔。汗は白）。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, all of its clothes, items and accessories and the same flat blue background. Change only the face: a classic "I lost!" defeated face: both eyes squeezed tightly shut (drawn as simple curved lines), eyebrows tilted up in a troubled way, mouth open in a wobbly, frustrated "aww" shape. It looks like it lost a fair match: not hurt, not crying, not scary, and no swirly eyes. Add one small sweat drop on the forehead, drawn in pure white (not light blue, not blue). Do not move, redraw or add anything else.
```

## 3. レア：キンギョン（`rare-festival`・`rare-festival-blink`）：**緑の背景**

**新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。1体を1枚（1:1）。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One rare, lucky monster from a Japanese summer festival town that players are excited to find: a small golden goldfish with long flowing golden-orange fins, floating in the air inside a clear round water bubble with a soft light-blue tint and white highlights, big shiny eyes and a curious smile. It looks precious like a little treasure, with a clearly visible warm golden glow outlining its whole body, a soft golden shimmer on its fur, feathers or scales, and 8 to 12 bigger, brighter golden sparkles floating close around its body. Rare monsters stay small, cute and delicate in every area. It has the correct number of legs, arms and wings for its kind.
Full body, centered, about 70% of the image height, with empty space around it. Square 1:1 image.
Do not use any green, lime or yellow-green colors on the monster (blue, teal, gold, white and warm colors are fine). Keep the edges clean, with no green glow or green tint on the outlines.
Background: one flat, solid, pure green color (#00FF00) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

## 4. 背景（7枚）

### 4-1. 戦闘の背景（`bg-battle-festival`）

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same camera height and the same layout as the attached image, but in a Japanese summer festival street at evening. A wide open stone-paved street in the center, wooden food stalls with striped cloth roofs on both sides, rows of glowing red and white paper lanterns on strings above, a red shrine gate far in the back, an orange evening sky. Vertical 3:4 image. The ground line is at about 65% from the top. Keep the center empty because a monster will stand there. No characters, no creatures, no text.
```

### 4-2. ぬし戦の背景（`bg-battle-festival-lair`）

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The great quiz contest stage in the shrine grounds at night, seen from eye level: a wide wooden stage with red-and-white striped curtains on both sides, rows of glowing paper lanterns, big festival drums at the sides, a big round empty wooden frame on the back wall, colorful fireworks in the night sky. Vertical 3:4 image, the same camera height and the same layout as the attached image. An open stage in the center where a big monster will stand, so keep the center empty. The ground line is at about 65% from the top. Exciting, a little mysterious at most, never scary. No characters, no creatures, no text, no letters.
```

### 4-3. フィールド1（`field-festival-1`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. The town entrance in the afternoon: the path passes under a wooden gate decorated with paper lanterns, old wooden shop houses with cloth curtains on both sides, strings of colorful flags, a warm sky. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-4. フィールド2（`field-festival-2`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A bon-dance festival plaza at dusk: the path leads to a tall wooden bon-dance tower with red-and-white striped cloth in the center of an open grassy plaza, many strings of glowing red and warm-white paper lanterns stretched from the tower to wooden poles. On the left side of the path, a shallow wooden goldfish-scooping pool with small orange goldfish and paper scoops; on the right side, a round wooden tub of colorful water balloons. Open and airy (do not wall in the sides of the path). Pink and orange dusk sky. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

1枚目が「殺風景」だったので、**同じチャットの続きで1枚目を添付**して、にぎやかさを足した（これを採用）。

```
Edit the attached image. Keep the same camera, the same path shape and position, the vanishing point, the goldfish pool on the left, the water-balloon pool on the right, the bon-dance tower and the lantern strings exactly as they are. Make the plaza feel lively and festive by adding: a far-distance low row of small festival food stalls with warm lights and striped roofs, and a few town rooftops behind them (do not line the sides of the path); a red bench with a big red parasol, a stand of colorful spinning pinwheels, a few wooden barrels and a stack of festival drums; scattered colorful paper confetti and small flowers on the grass; two or three small early fireworks in the pink dusk sky. Keep the bottom third simple (only the path and the ground). No characters, no creatures, no text.
```

### 4-5. フィールド3（`field-festival-3`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A festive riverside at dusk: the path runs forward along the right bank of a wide, calm river on the left, open and airy (do not wall in the sides of the path). Many small glowing paper lanterns in red, orange and warm white float on the river and reflect on the water. A little arched red wooden bridge crosses the river in the middle distance, with a string of paper lanterns along its railing. Two or three soft willow trees on the banks, a few river stones, a small wooden boat dock with a wooden bucket of extra floating lanterns, tall grass and small flowers. In the far distance: a low row of tiny festival stalls with warm lights and a few town rooftops. Orange and pink dusk sky with two or three small early fireworks. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

できた絵は、奥で道が右へ曲がって少し右寄りに消えたが、手前の道は見本と同じ形なので採用した。

### 4-6. フィールド4（`field-festival-4`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A festival night, bright and warm, not dark or scary: the path leads straight ahead to wide, gentle stone steps going up a small hill to a shrine, open and airy (do not wall in the sides of the path). Glowing red and warm-white paper lanterns on wooden poles line both sides of the steps, a big red shrine gate stands at the top of the steps, and a small shrine roof with a warm light peeks out behind it. Around the bottom of the steps: a pair of friendly round stone lantern posts, a few small festival stalls with warm lights set back far to the sides, a wooden barrel, small flowers and tall grass. The deep navy-purple night sky is full of big, colorful fireworks (red, gold, pink, green) that light up the scene warmly, with a few soft clouds. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-7. エリアの窓（`sheet-festival`）

新しいチャット、見本 `content/art/raw/title.png`。

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as a Japanese summer festival. Very wide horizontal image, aspect ratio 2:1 (for example 2048 x 1024). The panel fills almost the whole image, with only a thin empty margin around it.
The panel: a rounded rectangle board with a THIN frame. The left and right sides of the frame are thin, straight poles, each only about 3% of the image width. The top and bottom sides are also thin poles, each about 6% of the image height. The straight middle parts of all four poles are plain smooth red lacquered wood with a thin gold line, with no objects on them. Put the decorations only at the four corners, and keep each one compact (within about 12% of the image width and 20% of the image height from its corner): a small glowing red-and-white paper lantern with a green maple leaf on the two top corners, and a round paper fan and a small festival drum on the two bottom corners (no insects or animals). A small golden bell emblem sits at the top center of the frame; keep it small and low (it sticks up no more than about 5% of the image height).
The inside of the panel (about 92% of the width and 80% of the height) is a calm, very dark surface like dark red-brown lacquered wood, with a very soft texture and a faint warm light from the top, mostly plain and even, because white text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only red, dark red-brown, gold, white, a little green and cream. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```
