# エリア4 果物の島：レアの絵の指示文（`fruit`）

- エリア4のザコ・ぬし・背景の17枚は作り終えている（[../prompts-v0.3.md](../prompts-v0.3.md) の 4.5）。ここはレアの1枚だけ
- 名前は仮。顔ぶれは [../../monster-roster.md](../../monster-roster.md) の「エリア4」

## レア：ハナドリ（`rare-fruit`・`rare-fruit-blink`）

**取り込み（いその指示 2026-12-13）**：絵2枚は `content/art/raw/` にある（コミット済み、背景は青）。manifest には、ハナドリをモンスターに足すときに入れる。光のふちがある絵なので、manifest に `"glow": "#ffe296"` を書く（area-howto.md の 1.2。光が crop で切れていれば `pnpm art` がエラーで知らせる）

**新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One rare, lucky monster from a tropical fruit island that players are excited to find: a small hummingbird with emerald-green and ruby-red feathers (no blue), wearing a little crown made of a pink-red hibiscus flower, hovering with fast blurred wings and a long thin beak, big shiny eyes and a cheerful face. It looks precious like a little treasure, with a clearly visible warm golden glow outlining its whole body, a soft golden shimmer on its fur, feathers or scales, and 8 to 12 bigger, brighter golden sparkles floating close around its body. Rare monsters stay small, cute and delicate in every area. It has the correct number of legs, arms and wings for its kind.
Full body, centered, about 70% of the image height, with empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the monster. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```
