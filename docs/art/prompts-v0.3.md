# 絵の制作の指示書（v0.3：エリア2・3と広い地図）

v0.3（[plan-v0.3.md](../plan-v0.3.md)）で いそが Gemini で作る絵の指示文の一覧。森の絵（v0.2）の指示書 [content/art/PROMPTS.md](../../content/art/PROMPTS.md) と同じ形・同じ絵柄の文で書いた。M14（広い地図）・M16（エリア2）・M17（エリア3）を、絵を待たずに進められるように、先に作っておく。

- 作成：2026-12-09（プロジェクトのスレッドで作った。手元の M13 とぶつからないよう、新しいファイルだけ）
- **モンスターの名前・性格・弱点、エリアの名前は、すべて仮案**。いそが自由に変えてよい（名前は絵に描かないので、絵を作った後でも変えられる。名前の重なりは M16・M17 で調べる）
- 決まったこと（2026-12-09、いそ）：16エリアの顔ぶれ・順番・名前は plan-v0.3 4章の仮案のまま（W7）。名前はふりがな記法で書き、漢字モードで漢字になるようにする（7.1）

---

## 1. 進め方

1. **地図（5章）を最初に**（M14 で使う）。次に **エリア2（3章）**、最後に **エリア3（4章）**
2. 1枚ずつの手順は森のときと同じ（[PROMPTS.md](../../content/art/PROMPTS.md) 5章の冒頭）：Gemini を開く → 添付の絵を付ける → 灰色の枠の文を丸ごとコピーして送る（英語のままでよい）→ できた絵を「保存する名前」で `content/art/raw/` に置く → Claude のチャットに「〇〇を置いた」と送る
3. Claude が `pnpm art` で切り抜き、`/?art` の画面と戦闘画面で見せる。OK なら次へ。NG なら直す点を指示文に足して作り直す

### 守ること（森と同じ。PROMPTS.md 1章）

- 指示文に、既存のゲーム・作品・作家・キャラクターの名前を書かない。出てきた絵が既存のキャラクターに似ていたら使わない
- 見える透かしが入っていたら、消さずに Gemini の設定「Media Watermark」を切って作り直す
- 作った絵を AI の学習に使わない

### 選ぶときの目安（森の目安に、洞窟と遺跡で気をつける点を足した）

- 輪郭がはっきりしていて、スマホで小さく出しても形が分かる。こわすぎない
- モンスター：背景がムラのない単色の青。**体に青・水色・紫を使っていない**（青い部分は透明に抜けてしまう。海や洞窟のモンスターは青くなりやすいので、どの文にも「青・水色・紫を使わない」を入れた。それでも青が出たら作り直す）。全身が入っていて、まわりに余白がある
- 弱点のジャンルを絵で明かしすぎない（「？」・音符・数字・本・文字を描かない）
- **見た目の強さをそろえる**：表の上（ステージの手前）ほど小さく弱そう、下（奥）ほど大きく強そう。ボスがいちばん強そう。並べてみて順番がおかしければ知らせてほしい（ステージの割り当てを入れ替える）
- 背景：文字・象形文字・看板が入っていない

## 1.5 モンスターの強さの決まり（全エリア共通。いそが決めた、2026-12-09）

**エリアが進むほど、ザコもボスも強そうな見た目にしていく。** これからのエリア（4〜16）でモンスターを作るときも、この決まりに従う。

- **エリアの間**：後のエリアのザコは、前のエリアのザコより強そうに。ボスも、前のエリアのボスより大きく強そうに。ただし、となりのエリアどうしで大きな差は付けない（少しずつ上げる）。どのエリアでも、こわすぎず、子どもが「かわいい」か「かっこいい」と感じる範囲に収める
- **エリアの中**：ステージの手前に出るザコほど小さく弱そうに、奥に出るザコほど大きく強そうに（各エリアの表の「弱そうな順」）
- **1体ごとの描き分け**では、弱そうな子はかわいさを、強そうな子はかっこよさを優先する。下の表はエリア全体の目安。同じエリアの中でも、手前から奥へ進むにつれてかっこよさの比重を上げる。レアはどのエリアでも小さくかわいく、ぬしは堂々とかっこよく描く。
- **指示文に書くこと**：モンスターの文には必ず「Strength level: …」の1文を入れ、何番目のエリアのモンスターで、前のエリアよりどれくらい強そうかを書く。ボスの文には、前のエリアのボスより強そうに、と書く
- **見た目の段階の目安**（plan-v0.3 4章の「見た目の傾向」）：

| エリア | 見た目の段階 | 指示文での強さの書き方（例） |
|---|---|---|
| 1 はじまりの森 | とてもかわいい | 小さく、やわらかく、弱そう |
| 2 海辺の洞窟 | かわいい | 森より少し大胆で、がっしり |
| 3 砂漠の遺跡 | かわいい〜中間 | 少し冒険的で、たくましい（とがった部分、自信のある顔） |
| 4 果物の島 | かわいい〜中間 | 3より少しだけ強そうに（いそと決めた、2026-12-10。「同じくらい」は上の決まりと食い違うため） |
| 5〜8 | 中間 | かわいさを残しつつ、かっこよさが半分 |
| 9〜12 | 中間〜かっこいい | かっこよさが勝つ。よろい・角・鋭い目つきなど |
| 13〜16 | かっこいい | 力強く、迫力がある（ただし、こわすぎない） |

- **全エリアの新規作画・描き直し**では[モンスターの描き分け](v1.0/README.md#モンスターの描き分け)を優先する。下の作例を再利用するときも、各自の顔つき・視線・体の向き・重心・動作を指示文に書き込む。
- **向きとポーズ**：見本として添付するキノコン（ボスはクマゴン）の向き・ポーズをまねさせない。指示文には「添付の見本とちがう向き・ポーズで」と必ず書く（いその工夫。入れないと、同じ向きのモンスターばかりになった）

---

## 2. 作る絵の一覧

| まとまり | 中身 | 枚数 | 使うマイルストーン |
|---|---|---|---|
| 地図 | 16エリアの広い地図（4枚。済み） | 4 | M14 |
| エリア2 | ザコ9種（3体ずつ1枚 × 3）× 2枚（ふつう・目を閉じた絵） | 6 | M16 |
| | ボス × 4枚（ふつう・目を閉じた・腕のない・やられた顔） | 4 | M16 |
| | 背景：戦闘・すみか・フィールド4・エリアの窓 | 7 | M16 |
| エリア3 | エリア2と同じ形 | 17 | M17 |
| 合計（地図は4枚） | | **38** | 1枚5分で約3時間 |

- 見本として添付する絵は、森の絵（`content/art/raw/` にある）：モンスターは キノコン、ボスは クマゴン、戦闘の背景は `bg-battle-forest.jpg`、フィールドは `field-forest-1.jpg`、エリアの窓は `title.png`、地図は今の `map-world.png`
- 保存する名前の決まり：ザコは `zako-<エリア>-<1〜3>`（3体ずつ。目を閉じた絵は `-blink`）、ボスは `<名前のローマ字>`、背景は `bg-battle-<エリア>`・`bg-battle-<エリア>-lair`・`field-<エリア>-1〜4`・`sheet-<エリア>`。エリアは `cave`（洞窟）と `ruins`（遺跡）


## 3. エリア2：海辺の洞窟

- テーマ（仮）：海辺のほら穴。しおだまり・光る結晶・沈んだ古い船。弱点の傾向は **りか（海・天気）**
- 見た目の傾向：かわいい（森と同じくらい。奥の3種だけ少し強そうに）

### 3.1 ザコ9種（弱そうな順）

| # | 名前（仮） | 保存する名前 | 見た目 | 性格（仮） | 弱点（案） | 出るステージ（案） |
|---|---|---|---|---|---|---|
| 1 | ヒトデン | `hitoden` | さんご色のヒトデ。2本の腕で立つ | のんびり。しおが引くと ひなたぼっこ | りか | 1 |
| 2 | ヤドリン | `yadorin` | 大きすぎる貝がらに入った ヤドカリ | はずかしがり。引っこしの あいさつは ていねい | ことば | 1〜2 |
| 3 | フグット | `fugutto` | まんまるに ふくらんだ 黄色いフグ | おこりんぼ。すぐ ふくれる | えいご | 1〜2 |
| 4 | カサクラゲ | `kasakurage` | 小さな かさの形の 桃色のクラゲ | 雨の日に元気になる | りか | 2〜3 |
| 5 | プカプカ | `pukapuka` | あお向けに浮かぶ ラッコ。おなかに貝 | 食いしんぼう。貝を わるのが得意 | たべもの | 2〜3 |
| 6 | アメフラ | `amefura` | 頭の上に 小さな雨雲を連れた アメフラシ | ゆめみがち。雨を よぶ | りか | 3〜4 |
| 7 | ハサミン | `hasamin` | 大きなはさみの 赤いカニ（少し強そう） | いばりんぼう。横歩きで 数を かぞえる | さんすう | 3〜4 |
| 8 | ヨルパタ | `yorupata` | 羽の大きな こげ茶のコウモリ（少し強そう） | いたずら好き。声の ひびきで 道を知る | げいじゅつ | 4〜5 |
| 9 | チョウチン | `chouchin` | 頭に明かりを ぶら下げた チョウチンアンコウ（少し強そう） | こわいもの知らず。暗い所の 主 | りか | 4〜5 |

- 弱点の割合：りか が 9種のうち4種（44%。決まりの 30〜50% に入る。design.md 4.9）。残りの5種は、ことば・えいご・たべもの・さんすう・げいじゅつ に1種ずつ（森で多かった いきもの は外した）
- 性格の欄は、図鑑の説明文（弱点が分かった後に読んで納得できる、遠回しな一言）の種。説明文は M16 で書く
- 出るステージは M13 の森の並べ方（手前のステージほど弱いモンスター、2〜3つのステージにまたがって出る）にならった。体数と最終の割り当ては M16 で sim を回して決める

### 3.2 ボス

| 名前（仮） | 保存する名前 | 見た目 | 性格（仮） | 弱点（案） |
|---|---|---|---|---|
| オオダコン | `oodakon` | 船長の古い帽子と しまのマフラーの 大ダコ。前の2本の足を 腕のように振り上げる | 沈んだ船の 船長を気どる。洞窟の ぬし | のりもの |

- ボスの弱点はテーマ（りか）以外（design.md 4.9）。帽子が船の手がかりになるが、子どもには遠回し（大人は気づいて にやりとする程度）
- 腕の動き：クマゴンと同じく、腕（ここでは前の2本の足）を切り抜いて肩を軸に回す。そのため「腕のない絵」も作る


### 3.3 手順（エリア2）

ザコは**3体を横に並べた1枚**で作り、その絵の**目だけをまとめて閉じる**（いそと決めた、2026-12-09。やり取りが 18回 → 6回）。横長 16:9 に3体なら、1体が高さ約780px で描け、今の大きさ（長い辺 720px）を保てる。4体以上は1体が小さくなるので入れない。目を閉じた絵は「ふつう」と並べて描かせると位置がずれるので、同じ絵の編集で作る。切り分けは Claude が `pnpm art` で行う（M16 で、1枚の絵から3組を切り出せるようにする）。1枚の3体は「弱そうな順」の表の3つずつ（強さが近いものどうし）。ボスと背景は1枚ずつ（下の手順）。

### 1〜3. ヒトデン・ヤドリン・フグット（`hitoden` `yadorin` `fugutto`）

**1-1 3体のふつうの絵**（左から ヒトデン・ヤドリン・フグット）

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/zako-cave-1.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different cute monsters for a kids' RPG, side by side in one wide horizontal 16:9 image. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (wings, claws, tails) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a starfish monster: a small, soft five-pointed body in warm coral orange with cream polka dots, standing on two of its points like little legs and waving with another, big shiny eyes and a sleepy, easygoing smile, a tiny bit of wet sand on its feet.
Center: a hermit crab monster: a small red-orange crab peeking out of a spiral seashell in pale pink and cream that is a little too big for it, one small claw and one bigger claw raised shyly, big shiny eyes on short stalks and a nervous little smile.
Right: a pufferfish monster: a perfectly round, puffed-up body in pale lemon yellow with a cream belly and soft rounded spikes, tiny fins flapping, puffed cheeks, big shiny eyes and a pouty, proud face, floating in the air as if it were in water.
Strength level: these monsters live in the second area of the adventure, so they look a little bolder and sturdier than the small monsters of the first (forest) area, while still cute and friendly.
Do not use any blue, cyan or purple colors on the monsters.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
```

**1-2 3体の目を閉じた絵**

- Gemini：1-1 と**同じチャットの続き**
- 添付：1-1 でできた絵
- 保存する名前：`content/art/raw/zako-cave-1-blink.jpg`

```
Edit the attached image. Keep everything exactly the same: the same three characters, poses, sizes, positions, colors and the same flat blue background. Change only the eyes of all three characters: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

- **済み（2026-12-09）**：試しで作った。3体とも 650〜780px の高さで描け、目を閉じた絵も目のまわりだけが変わっていた（ずれなし）

### 4〜6. カサクラゲ・プカプカ・アメフラ（`kasakurage` `pukapuka` `amefura`）

**2-1 3体のふつうの絵**（左から カサクラゲ・プカプカ・アメフラ）

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/zako-cave-2.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different cute monsters for a kids' RPG, side by side in one wide horizontal 16:9 image. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (wings, claws, tails) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a jellyfish monster: a round, soft, fully opaque (not see-through) peach-pink umbrella-shaped bell with a little curled handle on top like a tiny umbrella, short wavy cream-colored tentacles below, big shiny eyes and a gentle smile, floating in the air.
Center: a sea otter monster: a chubby, fluffy chestnut-brown otter with a cream face, floating on its back with its belly up, holding a small round shell on its tummy with both paws, a kelp-green ribbon tied on its head, big shiny eyes and a cheerful, relaxed smile.
Right: a sea slug monster: a soft, rounded body in warm reddish brown with pale yellow spots and two little ear-like feelers, a tiny fluffy white raincloud floating above its head dripping a few white raindrops, big shiny eyes and a dreamy smile.
Strength level: these monsters live in the second area of the adventure, so they look a little bolder and sturdier than the small monsters of the first (forest) area, while still cute and friendly.
Do not use any blue, cyan or purple colors on the monsters.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
```

**2-2 3体の目を閉じた絵**

- Gemini：2-1 と**同じチャットの続き**
- 添付：2-1 でできた絵
- 保存する名前：`content/art/raw/zako-cave-2-blink.jpg`

```
Edit the attached image. Keep everything exactly the same: the same three characters, poses, sizes, positions, colors and the same flat blue background. Change only the eyes of all three characters: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 7〜9. ハサミン・ヨルパタ・チョウチン（`hasamin` `yorupata` `chouchin`）

**3-1 3体のふつうの絵**（左から ハサミン・ヨルパタ・チョウチン）

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/zako-cave-3.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different cute monsters for a kids' RPG, side by side in one wide horizontal 16:9 image. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (wings, claws, tails) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a crab monster: a sturdy, rounded bright red crab shell with a pale cream belly, two big chunky claws raised proudly, small pointy legs, big shiny eyes on short stalks and a confident grin. It looks strong for a small monster.
Center: a cave bat monster: a round, fluffy cocoa-brown body, large warm orange-tan wing membranes spread wide, big pointed ears, two tiny fangs, big shiny golden eyes and a mischievous grin, hanging in the air flapping.
Right: an anglerfish monster: a round, chunky body in dark reddish brown with a cream belly, a wide grinning mouth with small rounded teeth, a long curved stalk on its forehead ending in a glowing warm yellow light bulb, small fins, big shiny eyes. It looks a bit tough and daring, but still cute. Floating in the air as if it were in water.
Strength level: these monsters live in the second area of the adventure, so they look a little bolder and sturdier than the small monsters of the first (forest) area, while still cute and friendly. The monsters on this sheet appear in the deeper stages, so they look a little stronger than the earlier monsters of this area, but still friendly for kids.
Do not use any blue, cyan or purple colors on the monsters.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
```

**3-2 3体の目を閉じた絵**

- Gemini：3-1 と**同じチャットの続き**
- 添付：3-1 でできた絵
- 保存する名前：`content/art/raw/zako-cave-3-blink.jpg`

```
Edit the attached image. Keep everything exactly the same: the same three characters, poses, sizes, positions, colors and the same flat blue background. Change only the eyes of all three characters: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 10. オオダコン（ボス。`oodakon`）

> **描き直しの指示文は [v1.0/boss-02-03-redraw.md](v1.0/boss-02-03-redraw.md)**（2026-12-12）。下は今の絵を作ったときの記録

ボスは4枚1組：ふつうの絵・目を閉じた絵・腕のない絵（腕を振る動きの土台）・やられた顔。2〜4 は、1 でできた絵を添付して**同じチャットの続き**で作る。

**10-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：クマゴン（`content/art/raw/kumagon.jpg`。ボスの大きさと強さの見本）
- 保存する名前：`content/art/raw/oodakon.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The boss monster of the seaside cave: a big, sturdy octopus who guards the cave. Cool and a little imposing, but still friendly for kids (not scary). A big round head in warm coral red with paler cream spots, a small old sea-captain hat in dark brown with a gold shell badge, a short striped scarf (cream and red), glowing amber eyes and a bold grin. It stands on its back tentacles, and its two front tentacles are raised up and to the sides like strong arms, clearly away from the body. Strength level: this is the guardian of the second area, so it looks bigger, bolder and stronger than the first area's guardian bear (the attached image), while still friendly for kids. Do not use any blue, cyan or purple colors on the character. Full body, in its own pose and body direction, different from the attached character (do not copy its pose), centered, with plenty of empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

- 目安：腕（前の2本の足）が体から少し離れていて、すき間に青が見える（腕だけを切り抜いて動かすため）

**10-2 目を閉じた絵**

- 添付：10-1 の絵（`oodakon.png`）
- 保存する名前：`content/art/raw/oodakon-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

**10-3 腕のない絵**

- 添付：10-1 の絵（`oodakon.png`）
- 保存する名前：`content/art/raw/oodakon-noarms.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Remove only the two raised tentacles completely (from the shoulders), and fill the shoulders and the sides of the body naturally, as if those tentacles were not there. Everything else (the body, the face, the clothes and decorations (the hat, the scarf and the other tentacles)) stays exactly as it is. Do not move, redraw or add anything else.
```

- 目安：腕のほかが動いていない。肩のあたりが自然につながっている

**10-4 やられた顔**

- 添付：10-1 の絵（`oodakon.png`）
- 保存する名前：`content/art/raw/oodakon-defeated.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, hat, scarf and the same flat blue background. Change only the face: make it look defeated in a funny, kid-friendly way: dizzy swirly eyes, mouth open in a wobbly "oops" shape, one small white sweat drop (not blue). Do not move, redraw or add anything else.
```

- 目安：怖くない・痛そうでない（目が回っている、くらい）。顔のほかが動いていない

### 11. 戦闘の背景（洞窟の広場）（`bg-battle-cave`）

- Gemini：新しいチャット
- 添付：戦闘の背景（`content/art/raw/bg-battle-forest.jpg`）
- 保存する名前：`content/art/raw/bg-battle-cave.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same camera height and the same layout as the attached image, but inside a big seaside cave. Vertical 3:4 image. A wide open space of smooth wet sand and flat rocks in the center, small tide pools with starfish shapes and seaweed on the sides, rocky cave walls with clusters of glowing crystals in warm pink, amber and soft green, warm daylight streaming in from a big opening to the sea at the back where gentle waves sparkle. The ground line is at about 65% from the top. Keep the center empty because a monster will stand there. No characters, no creatures, no text.
```

### 12. ボス戦の背景（洞窟の ぬしの すみか）（`bg-battle-cave-lair`）

- Gemini：新しいチャット
- 添付：戦闘の背景（`content/art/raw/bg-battle-forest.jpg`）
- 保存する名前：`content/art/raw/bg-battle-cave-lair.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The lair of the seaside cave's guardian, seen from eye level. Vertical 3:4 image, the same camera height and the same layout as the attached image. The deepest grotto of the cave: a large calm pool of glowing green water at the back, the broken wooden mast and bow of an old small shipwreck leaning against the rocks, giant seashells, a few old lanterns hanging on ropes with warm orange light, glowing crystals on the walls. An open flat rocky stage in the center where a big monster will stand, so keep the center empty. The ground line is at about 65% from the top. A little mysterious but not scary. No characters, no creatures, no text.
```

### 13. フィールド（浜辺から洞窟の入口へ）（`field-cave-1`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-cave-1.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A sunny seaside: a sandy path runs along a beach with gentle waves on one side and grassy cliffs on the other, leading to the big rocky mouth of a sea cave in the distance. Seagulls far away, shells and small tide pools along the path, bright blue sky with soft clouds. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 14. フィールド（しおだまりの道）（`field-cave-2`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-cave-2.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. Just inside the sea cave: a path of flat wet rocks between clear tide pools with seaweed and starfish shapes, cave walls with small glowing crystals in pink and amber, warm daylight coming in from behind the viewer, sparkles on the water. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 15. フィールド（地底湖の橋）（`field-cave-3`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-cave-3.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. Deeper in the cave: a wooden plank boardwalk with rope railings crosses a calm underground lake, glowing crystal clusters in soft green and amber reflecting on the water, a few drops falling from the ceiling, a little cooler light with gentle haze. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 16. フィールド（ボスの手前）（`field-cave-4`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-cave-4.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. The deepest part of the cave: the rocky path leads to a dark opening where the broken mast of an old shipwreck sticks out, old lanterns with warm orange light hang along the path, glowing crystals, soft mist on the floor. A little mysterious and exciting, not scary. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 17. 洞窟のエリアの窓（`sheet-cave`）

- Gemini：新しいチャット
- 添付：タイトル（`content/art/raw/title.png`）
- 保存する名前：`content/art/raw/sheet-cave.png`

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as a seaside cave. Very wide horizontal image, aspect ratio 2:1 (for example 2048 x 1024). The panel fills almost the whole image, with only a thin empty margin around it.
The panel: a rounded rectangle board with a THIN frame. The left and right sides of the frame are thin, straight poles, each only about 3% of the image width. The top and bottom sides are also thin poles, each about 6% of the image height. The straight middle parts of all four poles are plain smooth driftwood with only a little sand texture, with no objects on them. Put the decorations only at the four corners, and keep each one compact (within about 12% of the image width and 20% of the image height from its corner): small seashells, a starfish and a short piece of rope on the two top corners, and a few small glowing crystals (pink and amber) and a little seaweed on the two bottom corners. A small golden shell emblem sits at the top center of the frame; keep it small and low (it sticks up no more than about 5% of the image height).
The inside of the panel (about 92% of the width and 80% of the height) is a calm, dark sea-green surface with a very soft texture and a faint wavy light from the top, mostly plain and even, because text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only dark sea-greens, warm driftwood browns, coral pink, a little gold and cream. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```

- 目安：森の窓（`sheet-forest`）と同じく、左右の棒が細く、飾りが4隅に収まり、窓の中がほぼ無地で暗い（白い字が読める）。窓の外は青だけ


---

## 4. エリア3：砂漠の遺跡

- テーマ（仮）：砂漠の古い遺跡。砂丘・オアシス・こわれた柱・階段のピラミッド。弱点の傾向は **れきし・ちり**
- 見た目の傾向：かわいい〜中間（後半の4種は少し強そうに）

### 4.1 ザコ9種（弱そうな順）

| # | 名前（仮） | 保存する名前 | 見た目 | 性格（仮） | 弱点（案） | 出るステージ（案） |
|---|---|---|---|---|---|---|
| 1 | トゲポン | `togepon` | 素焼きの鉢に入った 丸いサボテン。頭に花 | 水が なくても へっちゃら | ちり | 1 |
| 2 | スナピョン | `sunapyon` | 足の長い 小さなトビネズミ | 元気。砂の上を 走り回る | スポーツ | 1〜2 |
| 3 | コロガシ | `korogashi` | 砂の玉を転がす 金緑のフンコロガシ | はたらき者。むかしは 神さまの 使いだったらしい | れきし | 1〜2 |
| 4 | ナガミミ | `nagamimi` | 大きな耳の 砂色のキツネ | 聞きじょうず。遠い国の 言葉も 聞き取る | えいご | 2〜3 |
| 5 | マキマキ | `makimaki` | ほうたいを巻いた 小さなミイラ（こわくない） | いたずら好き。「ばあ！」と おどかす | ことば | 2〜3 |
| 6 | コブコブ | `kobukobu` | 織物の くらを着けた ふたこぶラクダ（少し強そう） | 旅の名人。砂漠の道は 何でも 知っている | ちり | 3〜4 |
| 7 | ツボット | `tsubotto` | もようを描いた 素焼きのつぼ（少し強そう） | 自分の もようが 自まん | げいじゅつ | 3〜4 |
| 8 | サソリン | `sasorin` | こはく色の まるっこいサソリ（少し強そう） | 強気。はさみと しっぽで 数を数える | さんすう | 4〜5 |
| 9 | セキゾウ | `sekizou` | 目を覚ました 砂岩のネコの石像（強そう） | 何千年も 遺跡を見守ってきた | れきし | 4〜5 |

- 弱点の割合：テーマ（れきし・ちり）が 9種のうち4種（44%）。残りの5種は、スポーツ・えいご・ことば・げいじゅつ・さんすう
- エリア2と同じく、性格は説明文の種、出るステージと体数は M17 の sim で決める

### 4.2 ボス

| 名前（仮） | 保存する名前 | 見た目 | 性格（仮） | 弱点（案） |
|---|---|---|---|---|
| シシオウ | `shishiou` | 金色の たてがみ、しまの古い頭巾と 金の首かざりの 大きなライオン。後ろ足で立ち、前足を 腕のように振り上げる | 遺跡の ぬし。通る者に なぞを かける | なぞなぞ |

- 弱点はテーマ（れきし・ちり）以外。古い言い伝えの「なぞを かける獅子」へのうなずき（大人なら気づく程度。絵には「？」を描かない）


### 4.3 手順（エリア3）

ザコは**3体を横に並べた1枚**で作り、その絵の**目だけをまとめて閉じる**（いそと決めた、2026-12-09。やり取りが 18回 → 6回）。横長 16:9 に3体なら、1体が高さ約780px で描け、今の大きさ（長い辺 720px）を保てる。4体以上は1体が小さくなるので入れない。目を閉じた絵は「ふつう」と並べて描かせると位置がずれるので、同じ絵の編集で作る。切り分けは Claude が `pnpm art` で行う（M16 で、1枚の絵から3組を切り出せるようにする）。1枚の3体は「弱そうな順」の表の3つずつ（強さが近いものどうし）。ボスと背景は1枚ずつ（下の手順）。

### 1〜3. トゲポン・スナピョン・コロガシ（`togepon` `sunapyon` `korogashi`）

**1-1 3体のふつうの絵**（左から トゲポン・スナピョン・コロガシ）

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/zako-ruins-1.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different cute monsters for a kids' RPG, side by side in one wide horizontal 16:9 image. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (wings, claws, tails) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a cactus monster: a small round green cactus body sitting in a little terracotta pot like a hat-shaped base, short soft spines, a tiny pink flower blooming on its head, stubby arms, big shiny eyes and a friendly, slightly prickly smile.
Center: a jerboa monster: a tiny round sandy-beige body, very long hind legs in mid-hop, a long thin tail with a fluffy white tip, big round ears, big shiny eyes and an excited smile.
Right: a scarab beetle monster: a round shiny beetle with a warm golden-green shell, standing on its back legs and pushing a ball of sand bigger than itself, little horn on its head, big shiny eyes and a hardworking, determined face.
Strength level: these monsters live in the third area of the adventure, so they look a bit more adventurous and tougher than the monsters of the first and second areas (slightly sharper details, a more confident expression), while still cute and friendly.
Do not use any blue, cyan or purple colors on the monsters.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
```

**1-2 3体の目を閉じた絵**

- Gemini：1-1 と**同じチャットの続き**
- 添付：1-1 でできた絵
- 保存する名前：`content/art/raw/zako-ruins-1-blink.jpg`

```
Edit the attached image. Keep everything exactly the same: the same three characters, poses, sizes, positions, colors and the same flat blue background. Change only the eyes of all three characters: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 4〜6. ナガミミ・マキマキ・コブコブ（`nagamimi` `makimaki` `kobukobu`）

**2-1 3体のふつうの絵**（左から ナガミミ・マキマキ・コブコブ）

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/zako-ruins-2.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different cute monsters for a kids' RPG, side by side in one wide horizontal 16:9 image. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (wings, claws, tails) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a desert fox monster: a small cream-and-sand-colored fox with enormous pointed ears (bigger than its head) with pink insides, a fluffy tail, big shiny dark eyes and a curious face, ears turned as if it is listening carefully.
Center: a little mummy monster: a small round body wrapped in loose cream-white bandages with one bandage end fluttering, only big shiny eyes peeking out between the wraps, tiny arms stretched forward in a playful 'boo' pose, a small golden ring around its neck. Silly and funny, not scary at all.
Right: a camel monster: a chubby, fluffy light-tan camel with two round humps, a colorful red and yellow woven saddle cloth with tassels on its back, long eyelashes, big shiny eyes and a calm, slightly smug smile, chewing.
Strength level: these monsters live in the third area of the adventure, so they look a bit more adventurous and tougher than the monsters of the first and second areas (slightly sharper details, a more confident expression), while still cute and friendly.
Do not use any blue, cyan or purple colors on the monsters.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
```

**2-2 3体の目を閉じた絵**

- Gemini：2-1 と**同じチャットの続き**
- 添付：2-1 でできた絵
- 保存する名前：`content/art/raw/zako-ruins-2-blink.jpg`

```
Edit the attached image. Keep everything exactly the same: the same three characters, poses, sizes, positions, colors and the same flat blue background. Change only the eyes of all three characters: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 7〜9. ツボット・サソリン・セキゾウ（`tsubotto` `sasorin` `sekizou`）

**3-1 3体のふつうの絵**（左から ツボット・サソリン・セキゾウ）

- Gemini：新しいチャット
- 添付：キノコン（`content/art/raw/kinokon.jpg`）
- 保存する名前：`content/art/raw/zako-ruins-3.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different cute monsters for a kids' RPG, side by side in one wide horizontal 16:9 image. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster (wings, claws, tails) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
Left: a living clay pot monster: a round terracotta jar with simple painted stripes and swirls in cream and dark red (no letters or symbols), two little handles like ears, stubby legs, a lid on its head tilted like a cap, big shiny eyes peeking out from a crack, a sly grin.
Center: a scorpion monster: a chunky, rounded body in warm amber and reddish brown, two big rounded pincers, a curled tail with a soft rounded tip (not sharp), big shiny eyes and a tough, cocky grin. It looks strong but still cute.
Right: a stone guardian monster: a sturdy little statue of a sitting desert cat made of warm sandstone, with cracks and a little moss, small golden ear rings and a carved collar with simple geometric patterns (no letters), glowing warm amber eyes that just woke up, one paw raised. It looks ancient and strong, a bit cool, but friendly.
Strength level: these monsters live in the third area of the adventure, so they look a bit more adventurous and tougher than the monsters of the first and second areas (slightly sharper details, a more confident expression), while still cute and friendly. The monsters on this sheet appear in the deeper stages, so they look a little stronger than the earlier monsters of this area, but still friendly for kids.
Do not use any blue, cyan or purple colors on the monsters.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
```

**3-2 3体の目を閉じた絵**

- Gemini：3-1 と**同じチャットの続き**
- 添付：3-1 でできた絵
- 保存する名前：`content/art/raw/zako-ruins-3-blink.jpg`

```
Edit the attached image. Keep everything exactly the same: the same three characters, poses, sizes, positions, colors and the same flat blue background. Change only the eyes of all three characters: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

### 10. シシオウ（ボス。`shishiou`）

> **描き直しの指示文は [v1.0/boss-02-03-redraw.md](v1.0/boss-02-03-redraw.md)**（2026-12-12）。下は今の絵を作ったときの記録

ボスは4枚1組：ふつうの絵・目を閉じた絵・腕のない絵（腕を振る動きの土台）・やられた顔。2〜4 は、1 でできた絵を添付して**同じチャットの続き**で作る。

**10-1 ふつうの絵**

- Gemini：新しいチャット
- 添付：クマゴン（`content/art/raw/kumagon.jpg`。ボスの大きさと強さの見本）
- 保存する名前：`content/art/raw/shishiou.png`

```
Use the attached image ONLY as a reference for the drawing style (outline, shading, colors, level of detail). The character must be completely different from the attached one: do not copy its body shape, round belly, pose, framing or composition.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The boss monster of the desert ruins: the lion king who guards the ancient ruins. Majestic, proud and imposing like a ruler, but still friendly for kids (not scary). A tall, strong, heroic body with broad shoulders and a slim waist (not chubby, no big round belly), golden-orange fur and a huge flowing mane.
Royal outfit and gear: a tall golden crown with a red sun-disk jewel on its forehead, an ancient striped headdress cloth in gold and dark red hanging down to its shoulders, a wide golden collar with simple geometric patterns (no letters), a short dark red cape flowing behind its back, a white and gold wrapped cloth around its waist with a golden belt and a big red gem, golden arm bands.
Pose: standing tall on its hind legs with its feet apart, body turned three-quarters to the left, head held high, glowing amber eyes and a confident grin. In its right front paw it holds high a golden scepter topped with a sun disk, raised above its head; its left front paw is stretched forward with the palm open in a commanding gesture. Both front paws are clearly away from the body, with blue background visible between the arms and the body.
Strength level: this is the guardian of the third area, so it looks more powerful and impressive than the guardians of the first and second areas, while still friendly for kids. Do not use any blue, cyan or purple colors on the character or its gear. Full body, centered, about 85% of the image height, with empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

- 目安：腕（両方の前足）が体から少し離れていて、すき間に青が見える（腕だけを切り抜いて動かすため）
- 実際の作り方（2026-12-09）：最初の文ではクマゴンに似たポーズ・体つきになり、飾りも少なかったので、上の文（見本は描き方だけ、王冠・杖・マント・腰布、斜め向きのポーズ）に直した。できた絵を同じチャットで2回編集し、胸を白い服で隠し（Edit the attached image. Keep the same character, pose, ... Change only: cover the bare chest and belly with a simple sleeveless white and gold tunic (no realistic muscles visible) ...）、顔を怒った顔にしたものを、いそが選んだ（`shishiou.jpg`）。10-2〜10-4 はこの絵を添付する

**10-2 目を閉じた絵**

- 添付：10-1 の絵（`shishiou.png`）
- 保存する名前：`content/art/raw/shishiou-blink.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

**10-3 腕のない絵**

- 添付：10-1 の絵（`shishiou.png`）
- 保存する名前：`content/art/raw/shishiou-noarms.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Remove only the two raised front paws completely (from the shoulders), together with the scepter held in the right paw, and fill the shoulders and the sides of the body naturally, as if those front paws were not there. Everything else (the body, the face, the clothes and decorations (the crown, the headdress, the collar, the tunic, the cape, the waist cloth and the tail)) stays exactly as it is. Do not move, redraw or add anything else.
```

- 目安：腕のほかが動いていない。肩のあたりが自然につながっている

**10-4 やられた顔**

- 添付：10-1 の絵（`shishiou.png`）
- 保存する名前：`content/art/raw/shishiou-defeated.png`

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, crown, headdress, collar, scepter, cape and the same flat blue background. Change only the face: make it look defeated in a funny, kid-friendly way: dizzy swirly eyes, mouth open in a wobbly "oops" shape, one small white sweat drop (not blue). Do not move, redraw or add anything else.
```

- 目安：怖くない・痛そうでない（目が回っている、くらい）。顔のほかが動いていない

### 11. 戦闘の背景（遺跡の広場）（`bg-battle-ruins`）

- Gemini：新しいチャット
- 添付：戦闘の背景（`content/art/raw/bg-battle-forest.jpg`）
- 保存する名前：`content/art/raw/bg-battle-ruins.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same camera height and the same layout as the attached image, but in sunny desert ruins. Vertical 3:4 image. A wide open courtyard of warm sandstone tiles partly covered with sand in the center, broken sandstone pillars and a half-buried big stone statue head on the sides, a few palm trees, golden sand dunes and a stepped pyramid far in the back under a clear warm sky. The ground line is at about 65% from the top. Keep the center empty because a monster will stand there. No characters, no creatures, no hieroglyphs, no text.
```

### 12. ボス戦の背景（遺跡の ぬしの すみか）（`bg-battle-ruins-lair`）

- Gemini：新しいチャット
- 添付：戦闘の背景（`content/art/raw/bg-battle-forest.jpg`）
- 保存する名前：`content/art/raw/bg-battle-ruins-lair.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The lair of the desert ruins' guardian, seen from eye level. Vertical 3:4 image, the same camera height and the same layout as the attached image. The great hall deep inside the pyramid: tall sandstone columns, two big lion statues on both sides, golden braziers with warm flames, a big round golden sun disk on the back wall, beams of light from a small opening in the ceiling with floating dust. An open sandy stone stage in the center where a big monster will stand, so keep the center empty. The ground line is at about 65% from the top. Simple carved geometric patterns only, no hieroglyphs, no letters. A little mysterious but not scary. No characters, no creatures, no text.
```

### 13. フィールド（さばくの入口）（`field-ruins-1`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-ruins-1.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A sunny desert: a sandy path between soft golden dunes, a few small round cacti and dry bushes on the sides, a stepped pyramid small in the far distance, a bright warm sky with a few soft clouds. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 14. フィールド（オアシス）（`field-ruins-2`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-ruins-2.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A desert oasis: the sandy path passes by a small clear green pond surrounded by palm trees and reeds, a little wooden footbridge, a few date palms with fruit, warm sunlight and soft shade. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 15. フィールド（はしらの道）（`field-ruins-3`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-ruins-3.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. Inside the ruins: the path of old sandstone tiles runs between two rows of tall broken pillars, a half-buried big stone statue head on one side, sand drifting over the stones, warm afternoon light with long soft shadows. Simple carved patterns only, no hieroglyphs, no letters. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 16. フィールド（ボスの手前）（`field-ruins-4`）

- Gemini：新しいチャット
- 添付：フィールドの入口（`content/art/raw/field-forest-1.jpg`）
- 保存する名前：`content/art/raw/field-ruins-4.png`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. At dusk: the path leads to the big dark entrance of the stepped pyramid, with two lion statues guarding both sides and lit torches along the stairs, warm orange-purple evening sky, first stars. A little mysterious and exciting, not scary. No hieroglyphs, no letters. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 17. 遺跡のエリアの窓（`sheet-ruins`）

- Gemini：新しいチャット
- 添付：タイトル（`content/art/raw/title.png`）
- 保存する名前：`content/art/raw/sheet-ruins.png`

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as sunny desert ruins. Very wide horizontal image, aspect ratio 2:1 (for example 2048 x 1024). The panel fills almost the whole image, with only a thin empty margin around it.
The panel: a rounded rectangle board with a THIN frame. The left and right sides of the frame are thin, straight poles, each only about 3% of the image width. The top and bottom sides are also thin poles, each about 6% of the image height. The straight middle parts of all four poles are plain smooth sandstone with only a little carved line along them, with no objects on them. Put the decorations only at the four corners, and keep each one compact (within about 12% of the image width and 20% of the image height from its corner): simple carved golden corner pieces with a few small green palm leaves fanning out from behind them on the two top corners (no cloth, no insects or animals), and a small round cactus with a pink flower and a little pile of sand on the two bottom corners. A small golden sun disk emblem sits at the top center of the frame; keep it small and low (it sticks up no more than about 5% of the image height).
The inside of the panel (about 92% of the width and 80% of the height) is a calm, dark warm-brown surface like shaded sandstone, with a very soft texture and a faint warm light from the top, mostly plain and even, because text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only sandstone beige, warm browns, gold, dark red, a little green and cream. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```

- 目安：森の窓（`sheet-forest`）と同じく、左右の棒が細く、飾りが4隅に収まり、窓の中がほぼ無地で暗い（白い字が読める）。窓の外は青だけ
- 実際の作り方（2026-12-09）：最初の文では上の隅の しま模様の布がマフラーに見えたので、同じチャットの編集で布をヤシの葉に、そのあと金の飾りを下の隅と同じ模様に替えた（`sheet-ruins.jpg`）。上の文はその形に直してある
- 飾りに虫を使わない（いその希望）


---


## 4.5 エリア4：果物の島（v1.0 分の先取り。2026-12-10）

- テーマ：南の果物の島。弱点の傾向は **たべもの・いきもの**（design.md 4章の表）
- **v0.3 では使わない**。v1.0 の計画でエリア4を入れるときに読む。名前・弱点・出るステージは仮で、v1.0 の計画で決める（名前の重なりもそのとき調べる）
- 絵は17枚そろっている（PC の `content/art/raw/`・プロジェクトファイル `art/raw/`。2026-12-13 にコミットした）：`zako-fruit-1〜3.jpg`・各 `-blink.jpg`、`kabaron.jpg`・`-blink`・`-noarms`・`-defeated`（どれも .jpg）、`bg-battle-fruit.jpg`・`bg-battle-fruit-lair.jpg`、`field-fruit-1〜4.jpg`、`sheet-fruit.jpg`

**作り方で分かったこと（これからのエリアでも守る）**
- **果物そのものに顔と手足を付けた形はやめる**（いそが「工夫がない」と却下。モモはお尻に見え、イチゴのつぶつぶは苦手）。**「その土地の生き物＋テーマの物のひとひねり」**にする（エリア2・3と同じ考え方）
- 指示文に「Every animal has the correct number of limbs」を入れる（モモンガで手が4本になった）
- **目を閉じた絵は、①の文の最後に1行足して一括で出せる**（ザコの3枚目とボスで試し、ずれなし）：`After you finish this image, also give me a second image: an edit of that exact same image where only the eyes of all three characters are gently closed, like happy curved lines. Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.`（ボスは「all three characters」を外す）。それでも、できた2枚のずれは Claude が測る
- 窓の中が明るすぎたら「make the wood surface much darker, a deep dark chocolate brown」で直す（直した後の明るさ 48。遺跡 55、洞窟 87）

### 4.5.1 ザコ9種（弱そうな順）

| # | 名前（仮） | 保存する名前 | 見た目 | 弱点（案） | 出るステージ（案） |
|---|---|---|---|---|---|
| 1 | チェリス | `cheris` | ほっぺにサクランボを詰めた小さなリス。房を肩にかつぐ | たべもの | 1 |
| 2 | ミカンコロ | `mikankoro` | ミカンの皮のこうらで丸まって転がるアルマジロ | スポーツ | 1〜2 |
| 3 | モモンジャ | `momonja` | モモの葉をつばさに滑空するモモンガ。頭にモモ | えいご | 1〜2 |
| 4 | ヤシザル | `yashizaru` | ヤシの実のかぶとと盾のサル | いきもの | 2〜3 |
| 5 | パイハリ | `paihari` | 背中がパイナップルの皮で葉の冠のハリネズミ | ちり | 2〜3 |
| 6 | オウムン | `oumun` | 赤・黄・緑のオウム。果物の首かざり（羽に弱い青みあり、透けない） | ことば | 3〜4 |
| 7 | スイカメ | `suikame` | こうらがスイカのカメ | たべもの | 3〜4 |
| 8 | ドリブー | `doribu` | ドリアンのトゲのよろいのイノシシ | りか | 4〜5 |
| 9 | ゴリンゴ | `goringo` | 大きなリンゴを掲げる力もちのゴリラ | いきもの | 4〜5 |

- テーマの弱点は 4/9（44%）。体と体のすき間（Claude が測った値）：`zako-fruit-1` は 104・43px、`-2` は 155・89px、`-3` は 82・36px。どれも重なりなし
- 指示文：3.3・4.3 のザコの文と同じ形で、「three different cute animal monsters from a tropical fruit island … Each one is a real animal with a fun fruit twist, not a fruit with a face」とし、Strength level は「fourth area … a little more adventurous and tougher than the monsters of the third area」

### 4.5.2 ボス

| 名前（仮） | 保存する名前 | 見た目 | 性格（仮） | 弱点（案） |
|---|---|---|---|---|
| カバロン | `kabaron` | 果物かごの帽子・花の首かざり・赤と金のベスト・葉の腰みのの大きなカバ。両手のばちを振り上げ、腰に太鼓 | 島の祭りで太鼓をたたく、島のぬし | げいじゅつ |

- 腕のない絵は、ばちと金の腕輪ごと腕を消した。太鼓とひもは残した。やられた顔の汗は青みなし
- 胸とおなかが出ている（いその判断でこのまま、2026-12-10）

### 4.5.3 背景

- 戦闘：果物の木とヤシの間の草地、奥に海。すみか：夕方の祭りの丸い舞台、太鼓・ちょうちん・たいまつ
- フィールド：1 浜辺の入口（小舟）、2 果樹園（はしご・かご）、3 ジャングル（滝。森に似ていたのでヤシとモンステラに直した版）、4 夕方の祭りの入口（花のアーチ・ちょうちん）
- 窓：竹の枠、上の隅にハイビスカスとヤシの葉、下の隅に果物、上にミカンの輪切り

## 4.6 v1.0 のボスと物語（2026-12-10）

エリア5〜16のボス（ぬし）の絵を作る前に、[../story.md](../story.md) の **12章（絵への申し送り）** を読む。ぬしは物語の「父の昔の仲間」なので、役に合う姿にする（例：13 空の神殿のぬしは、大人を背に乗せて飛べる大きな鳥）。1〜4のボスは今の絵のままでよい。

## 5. 広い地図（`map-world-v03`）

決まったこと（2026-12-09、いそ）：**縦長 9:16 の 4K（2160×3840）**。スマホで見ると横2画面・縦約3.5画面の広さで、上下左右にスワイプして見渡す。16エリアの顔ぶれと順番は plan-v0.3 4章の仮案のまま。

### 5.1 地図の並べ方

下の森から上の城へ、道がジグザグに登っていく。1段に2つ、8段。左右は幅の約25%と約75%（スマホの1画面に入り口が1つずつ見える）。

| 段（上からの高さ） | 左 | 右 |
|---|---|---|
| 8（上の端） | 16 まおうの城（中央の上、約5%） | 15 やみの森（約10%） |
| 7（約20%） | 13 そらの神殿 | 14 こおりの城塞 |
| 6（約32%） | 12 おもちゃの国 | 11 うみのそこの神殿 |
| 5（約44%） | 9 まほうの図書館 | 10 かざんの谷 |
| 4（約56%） | 8 ほしの天文台 | 7 からくり工場 |
| 3（約68%） | 5 ゆきやまの村 | 6 おまつりの町 |
| 2（約80%） | 4 果物の島 | 3 砂漠の遺跡 |
| 1（下の端、約92%） | 1 はじまりの森 | 2 海辺の洞窟 |

- 海は下半分の右の端に沿わせる（洞窟と、うみのそこの神殿のため）
- 上に行くほど少し険しく暗くなるが、色は明るく保つ（かわいい → かっこいい の順。4章の表の「見た目の傾向」）
- 霧・錠・旗・名前は**描かない**（画面の側で重ねる。まだ行けないエリアも全部描いておく）
- Gemini は位置を正確には守らないので、少しずれてよい。入り口の座標は、届いた絵を見て Claude が `art.json` に測って書く（M14）

### 5.2 指示文

- Gemini：新しいチャット。**画像の大きさで 4K を選べるなら 4K にする**（Gemini の画像生成の高い方のモデルで作れる。選べないときは、いちばん大きい大きさで作り、届いた絵のピクセルの大きさを知らせてほしい）
- 添付：今の地図（`content/art/raw/map-world.png`。絵柄の見本。並べ方はまねさせない）
- 保存する名前：`content/art/raw/map-world-v03.png`（今の地図は上書きしない。M14 で入れ替える）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). The attached image is only a style reference: do not copy its layout.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A huge illustrated fantasy world map for an adventure game, seen from above at a gentle angle, like a picture-book map. Vertical 9:16 image, very high resolution (4K, 2160 x 3840 pixels).
A single winding dirt road starts at the bottom and zigzags all the way to the top, connecting sixteen landmarks in this order. The landmarks are spaced evenly in eight rows from bottom to top, two per row, one at about 25% and one at about 75% of the width, so the road snakes left and right. Make every landmark about the same size, big and easy to recognize, with clear empty grassy space around it.
Row 1 (bottom, about 92% from the top): landmark 1 on the left: a sunny forest with one giant friendly tree that has a little round door. Landmark 2 on the right: a seaside cave in rocky cliffs by the sea, with glowing pink and amber crystals at its mouth and tide pools in front.
Row 2 (about 80% from the top): landmark 3 on the right: a sandy desert with a stepped pyramid, broken pillars and a small oasis with palm trees. Landmark 4 on the left: a small island in a lake, covered with giant fruit trees (apples, oranges, grapes) and a little round house shaped like a fruit, reached by a wooden bridge.
Row 3 (about 68%): landmark 5 on the left: a snowy mountain village with round snow houses, pine trees and a snowman. Landmark 6 on the right: a festival town with colorful tents, strings of paper lanterns, flags and a small Ferris wheel.
Row 4 (about 56%): landmark 7 on the right: a brick clockwork factory with big gears, pipes and chimneys puffing white steam. Landmark 8 on the left: a white observatory with a big dome and a telescope on a hill, small golden stars twinkling above it.
Row 5 (about 44%): landmark 9 on the left: a tall magic library shaped like a tower of stacked giant closed books, with glowing round windows. Landmark 10 on the right: a volcano valley with a smoking volcano and glowing orange lava streams among dark rocks (exciting, not scary).
Row 6 (about 32%): landmark 11 on the right: a bay of clear turquoise water with a white temple with columns visible under the water, coral and bubbles around it. Landmark 12 on the left: a toy land with a castle made of colorful building blocks, giant spinning tops and a little toy train on a track.
Row 7 (about 20%): landmark 13 on the left: a white temple floating on clouds, with small waterfalls falling from it. Landmark 14 on the right: an ice fortress made of shining pale ice crystals on a glacier.
Row 8 (top): landmark 15 on the right, at about 10% from the top: a dark gloomy forest of twisted trees with faint glowing mushrooms. Landmark 16 at the top center, at about 5% from the top: a dark castle on a rocky mountain under a few stormy clouds, a little spooky but not scary.
Between the landmarks: green hills, rivers with small wooden bridges where the road crosses them, a waterfall, lakes, small villages, windmills, a lighthouse on the coast, birds and soft clouds. The sea runs along the right edge of the lower half of the map. The world gets a little wilder and darker toward the top, but stays colorful and friendly. Keep the road clearly visible from the bottom to the top. Do not draw any fog. No text, no labels, no numbers, no characters, no creatures.
```

- 目安：16の目印がすべてあり、道の順に並んでいる。それぞれが何のエリアか、ひと目で分かる。目印が重なっていない。道が途切れていない。文字・数字がない
- 届くまでは、今の地図を引きのばした仮の絵で M14 を進める（plan-v0.3 の M14）

### 5.3 うまくいかないとき

- **目印が足りない・順番がくずれる**：同じチャットで「Landmark N is missing. Add it at ...」のように直す点だけを送る。それでもだめなら、くずれた所を知らせてほしい（Claude が文を直す）
- **細部がつぶれる**（4K でも目印が小さい）：目印の数が多すぎるのが原因になりやすい。上下2枚（1〜8と9〜16）に分けて作り、Claude がつなぐ案に切り替える（つなぎ目が目立つので、最後の手段）
- **4K が選べない**：2K（1080×1920 前後）でも作れるが、スマホで拡大すると甘く見える。そのときは届いた大きさを知らせてほしい（M14 で、地図を少し狭く見せる形に変える）



### 5.4 4枚に分けて作る（いそが選んだ形。下から順に）

1枚に16か所を詰めると、目印の間がせまく、広さが出なかった（2026-12-09、いそ）。4枚（1枚に4エリア）に分けて縦につなぐ。1枚ずつは 1530×2720 で、つなぐと 1530×10880、スマホで縦に約5画面。
- つなぎ目は、上下のふちの**雲の帯**で隠す。道は、どの絵でも下のふちの真ん中から入り、上のふちの真ん中から出る
- 目印の位置はどの絵も同じ（A：左下、B：右、C：左、D：右上）。少しずれてよい。座標は Claude が測る
- **2〜4枚目は、地域ごとに地面と道を変える**（2026-12-09、いその指摘：最初の2枚目は草原と土の道ばかりで単調だった。雪の村なら雪道、天文台なら高い山の上）。また、1つ前の絵を「その上に続く」と添付すると川や橋の並びまで写されたので、添付は**1枚目を絵柄の見本としてだけ**使い、「並べ方・地形・道の形はまったく別に」と書く
- **済み（2026-12-09）**：4枚とも届いた（`content/art/raw/map-world-v03-1〜4.jpeg`、各 1530×2720）。いその手元にあり、M14 で取り込む。雲の帯で7%ほど重ねてぼかすと、つないで 1530×約10000 になる（スマホで横約1.3画面・縦約5画面。左右より上下に動かす地図になる）。1枚の版の `map-world-v03.jpeg` は使わない
- 目安：4か所がすべてあり、それぞれの地域の地面と道がちがう（草原ばかりでない）。上下のふちが雲の帯。道が下の真ん中から上の真ん中へ通っている。文字・数字がない

#### 1枚目（いちばん下：1〜4）（`map-world-v03-1`）

作り直し（2026-12-09、いそ）：最初の1枚目は草原と土の道ばかりで、2枚目（下が雪原）ともつながらなかった。2〜4枚目と同じく地域ごとに地面と道を変え、上のふちの近くを雪にした。

- Gemini：新しいチャット
- 添付：2枚目の絵（`content/art/raw/map-world-v03-2.jpeg`。絵柄の見本だけ）
- 保存する名前：`content/art/raw/map-world-v03-1.jpg`（上書き）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). The attached image shows a different part of the same world: use it only as a style reference. Use a completely different layout, terrain and road shape; do not copy it.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One part of a big illustrated fantasy world map for an adventure game, seen from above at a gentle angle, like a picture-book map. Vertical 9:16 image. This is one of four map pieces that will be stacked vertically to make one long map: a single winding road enters the image at the exact center of the bottom edge and leaves the image at the exact center of the top edge. Only four landmarks in this piece, placed far apart, so the world feels vast: landmark A at about 30% from the left and 80% from the top, landmark B at about 70% from the left and 60% from the top, landmark C at about 30% from the left and 40% from the top, landmark D at about 70% from the left and 20% from the top. The road visits A, B, C, D in this order. Each landmark is big and easy to recognize.
IMPORTANT: each landmark sits in its own distinct region with its own ground, plants and colors, and the road itself changes to match each region (different surface, width and details). The regions blend into each other with natural transitions. Only small patches of plain green grass; most of the image shows these different kinds of land, so the map feels varied and full of adventure.
The sunny lowlands and the coast at the start of the journey, getting cooler toward the top.
Region of landmark A (bottom left): a lush, sunny green forest with big round trees, ferns, mushrooms and flowers. Landmark A is one giant friendly tree with a little round door. Here the road is a soft forest trail with roots, fallen leaves and small stepping logs.
Region of landmark B (right): a rocky coast with sandy beaches and sea cliffs; the sea fills the right edge. Landmark B is a seaside cave in the cliffs, with glowing pink and amber crystals at its mouth and tide pools in front, and a lighthouse nearby. Here the road becomes a sandy beach path with shells, then a wooden boardwalk along the cliffs.
Region of landmark C (left): a golden desert with soft sand dunes, cacti and an oasis with palm trees. Landmark C is a stepped pyramid with broken pillars around it. Here the road becomes a sandy track marked by small stones and old pillars.
Region of landmark D (right): a calm blue lake surrounded by orchards and flower meadows. Landmark D is a small island in the lake, covered with giant fruit trees (apples, oranges, grapes) and a little round house shaped like a fruit. Here the road becomes a long wooden bridge across the lake.
Above landmark D, near the top edge, the land turns cooler: the road climbs into hills with pine trees and the first patches of snow, and just below the top cloud band the ground is covered with snow (it continues into a snowy area in the next piece).
Along the very top edge, draw a soft horizontal band of fluffy white clouds across the whole width (about 6% of the image height); the road passes through the clouds at the center. The bottom edge is plain land (this is the start of the world).
Do not draw any fog. No text, no labels, no numbers, no characters, no creatures.
```

#### 2枚目（5〜8）（`map-world-v03-2`）

- Gemini：新しいチャット
- 添付：1枚目の絵（`content/art/raw/map-world-v03-1.jpeg`。絵柄の見本だけ）
- 保存する名前：`content/art/raw/map-world-v03-2.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). The attached image shows a different part of the same world: use it only as a style reference. Use a completely different layout, terrain and road shape; do not copy its river, bridges, fields or road.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One part of a big illustrated fantasy world map for an adventure game, seen from above at a gentle angle, like a picture-book map. Vertical 9:16 image. This is one of four map pieces that will be stacked vertically to make one long map: a single winding road enters the image at the exact center of the bottom edge and leaves the image at the exact center of the top edge. Only four landmarks in this piece, placed far apart, so the world feels vast: landmark A at about 30% from the left and 80% from the top, landmark B at about 70% from the left and 60% from the top, landmark C at about 30% from the left and 40% from the top, landmark D at about 70% from the left and 20% from the top. The road visits A, B, C, D in this order. Each landmark is big and easy to recognize.
IMPORTANT: each landmark sits in its own distinct region with its own ground, plants and colors, and the road itself changes to match each region (different surface, width and details). The regions blend into each other with natural transitions. Only small patches of plain green grass; most of the image shows these different kinds of land, so the map feels varied and full of adventure.
The highlands, rising higher toward the top.
Region of landmark A (bottom left): a wide snowfield at the foot of tall snowy mountains. All the ground here is white snow. Landmark A is a snowy mountain village with round snow houses, snowy pine trees and a snowman. Here the road is a snowy path with footprints and sled tracks, with a frozen pond and a little wooden sled beside it.
Region of landmark B (right): a lively festival town on a gentle hill. Landmark B is the festival itself: colorful tents, strings of paper lanterns, flags and a small Ferris wheel. Here the road becomes a colorful cobblestone street lined with stalls and lantern strings.
Region of landmark C (left): rocky, reddish-brown industrial land with a canal, small rail tracks, stacks of crates and pipes. Landmark C is a brick clockwork factory with big gears and chimneys puffing white steam, and a water wheel on the canal. Here the road becomes a stone-paved road running beside small rail tracks.
Region of landmark D (top right): a tall, steep rocky mountain peak that rises above a sea of clouds, with a twilight sky full of small stars around it. Landmark D is a white observatory with a big dome and a telescope on the very summit. Here the road becomes a winding stone staircase that zigzags up the cliff to the summit.
Along the very top edge and the very bottom edge, draw a soft horizontal band of fluffy white clouds across the whole width (about 6% of the image height each); the road passes through the clouds at the center.
Do not draw any fog. No text, no labels, no numbers, no characters, no creatures.
```

#### 3枚目（9〜12）（`map-world-v03-3`）

- Gemini：新しいチャット
- 添付：2枚目の絵（`content/art/raw/map-world-v03-2.jpeg`。絵柄の見本だけ。となりの絵なので色合いがそろいやすい）
- 保存する名前：`content/art/raw/map-world-v03-3.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). The attached image shows a different part of the same world: use it only as a style reference. Use a completely different layout, terrain and road shape; do not copy its river, bridges, fields or road.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One part of a big illustrated fantasy world map for an adventure game, seen from above at a gentle angle, like a picture-book map. Vertical 9:16 image. This is one of four map pieces that will be stacked vertically to make one long map: a single winding road enters the image at the exact center of the bottom edge and leaves the image at the exact center of the top edge. Only four landmarks in this piece, placed far apart, so the world feels vast: landmark A at about 30% from the left and 80% from the top, landmark B at about 70% from the left and 60% from the top, landmark C at about 30% from the left and 40% from the top, landmark D at about 70% from the left and 20% from the top. The road visits A, B, C, D in this order. Each landmark is big and easy to recognize.
IMPORTANT: each landmark sits in its own distinct region with its own ground, plants and colors, and the road itself changes to match each region (different surface, width and details). The regions blend into each other with natural transitions. Only small patches of plain green grass; most of the image shows these different kinds of land, so the map feels varied and full of adventure.
Wilder, more magical lands.
Region of landmark A (bottom left): a mystical twilight forest with tall trees, glowing flowers and floating sparkles of light. Landmark A is a tall magic library shaped like a tower of stacked giant closed books, with glowing round windows. Here the road becomes a path of glowing round stepping stones.
Region of landmark B (right): a volcanic valley of black rock and red earth with steam vents. Landmark B is a smoking volcano with glowing orange lava streams (exciting, not scary). Here the road becomes a path of dark basalt stones with small stone bridges over the lava streams.
Region of landmark C (left): a bright bay with white sand and clear turquoise water. Landmark C is a white temple with columns, visible under the clear water, with coral and bubbles around it. Here the road becomes a long wooden boardwalk and pier over the water.
Region of landmark D (top right): a playful toy land with candy-colored rolling hills and a checkerboard meadow. Landmark D is a castle made of colorful building blocks, with giant spinning tops and a little toy train on a track around it. Here the road becomes a colorful road of toy bricks.
Along the very top edge and the very bottom edge, draw a soft horizontal band of fluffy white clouds across the whole width (about 6% of the image height each); the road passes through the clouds at the center.
Do not draw any fog. No text, no labels, no numbers, no characters, no creatures.
```

#### 4枚目（いちばん上：13〜16）（`map-world-v03-4`）

- Gemini：新しいチャット
- 添付：3枚目の絵（`content/art/raw/map-world-v03-3.jpeg`。絵柄の見本だけ）
- 保存する名前：`content/art/raw/map-world-v03-4.jpg`

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). The attached image shows a different part of the same world: use it only as a style reference. Use a completely different layout, terrain and road shape; do not copy its river, bridges, fields or road.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One part of a big illustrated fantasy world map for an adventure game, seen from above at a gentle angle, like a picture-book map. Vertical 9:16 image. This is one of four map pieces that will be stacked vertically to make one long map: a single winding road enters the image at the exact center of the bottom edge and leaves the image at the exact center of the top edge. Only four landmarks in this piece, placed far apart, so the world feels vast: landmark A at about 30% from the left and 80% from the top, landmark B at about 70% from the left and 60% from the top, landmark C at about 30% from the left and 40% from the top, landmark D at about 70% from the left and 20% from the top. The road visits A, B, C, D in this order. Each landmark is big and easy to recognize.
IMPORTANT: each landmark sits in its own distinct region with its own ground, plants and colors, and the road itself changes to match each region (different surface, width and details). The regions blend into each other with natural transitions. Only small patches of plain green grass; most of the image shows these different kinds of land, so the map feels varied and full of adventure.
The final lands, high and dramatic, a little darker toward the top but still colorful and friendly.
Region of landmark A (bottom left): a sea of soft clouds with small floating islands. Landmark A is a white temple floating on the clouds, with small waterfalls falling from it. Here the road becomes a gently arching bridge of light that crosses from cloud to cloud.
Region of landmark B (right): a glacier of shining pale ice and snow under a cold bright sky. Landmark B is an ice fortress made of shining pale ice crystals. Here the road becomes an icy path with carved ice steps.
Region of landmark C (left): a dark, gloomy forest of twisted trees with deep green and violet shadows and faint glowing mushrooms. Landmark C is the heart of this dark forest, with a twisted old gate of roots. Here the road becomes a narrow path of old mossy stones lit by the glowing mushrooms.
Region of landmark D (top center): a barren dark rocky mountain under a few stormy clouds. Landmark D is a dark castle on the summit, near the top center, a little spooky but not scary. Here the road becomes a long stone stairway that climbs to the castle gate; it is the end of the road.
Along the very bottom edge, draw a soft horizontal band of fluffy white clouds across the whole width (about 6% of the image height); the road passes through the clouds at the center. The top of the image ends the world: the castle stands against the sky, with no road leaving the top.
Do not draw any fog. No text, no labels, no numbers, no characters, no creatures.
```

---

### 5.5 行けないエリアを隠す雲（`map-cloud-1`・`map-cloud-2`。M14 の D13）

地図で、まだ行けないエリアの目印を覆う雲（2026-12-09、いそが選んだ）。2026-12-10 に取り込み済み（`map-cloud-1・2`）。形のちがう2枚を作り、向きと大きさを変えて16か所に使い回す。前のエリアをクリアすると、雲が左右に割れて晴れる（左の半分と右の半分が別々に動けるよう、真ん中が少しくびれた形にする）。

- Gemini：新しいチャット（1枚目と2枚目は別のチャット）
- 添付：地図の1枚目（`content/art/raw/map-world-v03-1.jpeg`。絵柄の見本だけ）

#### 雲の1枚目（`map-cloud-1`）

- 保存する名前：`content/art/raw/map-cloud-1.png`

```
Use exactly the same art style as the attached image (hand-painted storybook look, soft cel shading, clean warm dark-brown outlines, light painterly texture). Use the attached image only as a style reference; do not copy anything from it.
Draw ONE big, thick, fluffy cartoon cloud cluster, like the clouds that hide unexplored places on a picture-book fantasy map. Wide horizontal image, aspect ratio 16:10 (for example 1600 x 1000). The cloud fills about 90% of the image width and about 70% of the image height, centered.
The cloud is made of many round, puffy lobes piled up: big lobes in the middle, smaller lobes toward the left and right ends, and a flatter, slightly heavier bottom. It must be completely opaque (nothing behind it can show through). The cloud has a gentle dip in the middle of its top edge, so it reads as two puffy halves joined in the middle.
Colors: creamy white on top with soft warm highlights, and soft warm lavender-gray and pale violet shading on the lower parts and between the lobes. Thin warm dark-brown outline around the whole cloud and gentle inner lines between the lobes. Do NOT use any blue, cyan or sky-blue anywhere in the cloud, not even in the shadows.
Background outside the cloud: one flat, solid, pure blue color (#0050FF) only. No gradient, no sky, no scenery, no shadow or glow on the background, no other objects, no text, no watermark.
```

#### 雲の2枚目（`map-cloud-2`）

- 保存する名前：`content/art/raw/map-cloud-2.png`

```
Use exactly the same art style as the attached image (hand-painted storybook look, soft cel shading, clean warm dark-brown outlines, light painterly texture). Use the attached image only as a style reference; do not copy anything from it.
Draw ONE big, thick, fluffy cartoon cloud cluster, like the clouds that hide unexplored places on a picture-book fantasy map. Wide horizontal image, aspect ratio 16:10 (for example 1600 x 1000). The cloud fills about 90% of the image width and about 70% of the image height, centered.
The cloud is made of many round, puffy lobes piled up: big lobes in the middle, smaller lobes toward the left and right ends, and a flatter, slightly heavier bottom. It must be completely opaque (nothing behind it can show through). The cloud is a little taller on the left side than on the right side, with a gentle dip slightly right of the middle of its top edge, so it reads as two puffy halves joined there.
Colors: creamy white on top with soft warm highlights, and soft warm lavender-gray and pale violet shading on the lower parts and between the lobes. Thin warm dark-brown outline around the whole cloud and gentle inner lines between the lobes. Do NOT use any blue, cyan or sky-blue anywhere in the cloud, not even in the shadows.
Background outside the cloud: one flat, solid, pure blue color (#0050FF) only. No gradient, no sky, no scenery, no shadow or glow on the background, no other objects, no text, no watermark.
```

- 目安：雲が不透明で、影に青みがない（切り抜きで青を抜くため）。外側の線がある。雲の外は青だけ。真ん中で2つに分けても形になる
- 取り込み（Claude）：`content/art/manifest.json` に `cutout: true` で足し、地図の雲を絵に差し替える

### 5.6 エリアの紋章（`map-emblems-1〜4`。M14 の D16）

地図の入り口の目印の下に置く、エリアごとに形のちがう紋章（2026-12-09、いそが選んだ）。クリアすると金色に光る「集めたバッジ」になる。2026-12-10 に取り込み済み（`emblem-<エリア>` の16個）。4つずつ4枚に分けて作る（16個を1枚にすると、数や並びが崩れやすい）。絵の中の並びは、左上・右上・左下・右下の順にエリアの順番。

- Gemini：1枚ごとに新しいチャット
- 添付：1枚目は地図の1枚目（`content/art/raw/map-world-v03-1.jpeg`）だけ。2〜4枚目は、地図の1枚目と、できた紋章の1枚目（`content/art/raw/map-emblems-1.png`）の2つを、この順に添付する（4枚の絵柄をそろえるため）
- 目安：4つとも形（外の輪郭）がちがい、丸や盾の形になっていない。小さくしても何か分かる。金のふちがある。紋章の外は青だけで、紋章どうしが離れている。文字がない
- 取り込み（Claude）：`content/art/manifest.json` に足し、1枚から4つを切り出して（`pnpm art` に切り出しを足す）、地図の紋章を絵に差し替える

下の文は、どれもそのまま貼ればよい形（共通の部分も各枚に入れてある）。

#### 1枚目：1〜4（森・洞窟・遺跡・果物）（`map-emblems-1`）

- 保存する名前：`content/art/raw/map-emblems-1.png`

```
Use exactly the same art style as the attached image (hand-painted storybook look, soft cel shading, clean warm dark-brown outlines, gentle rim light, light painterly texture). Use the attached image only as a style reference; do not copy anything from it.
Draw a set of FOUR game badge emblems for the areas of a family fantasy quiz RPG, arranged in a 2 x 2 grid. Square image, aspect ratio 1:1 (for example 2048 x 2048). Each emblem sits in the center of its own quarter of the image, about 70% of the quarter's width, with plenty of empty space between them. They must not touch or overlap each other.
Each emblem is a chunky, collectible badge with its OWN unique outer silhouette (not a circle, not a shield): the shape of the badge itself is the area's symbol. Each badge has a thick warm gold rim, a rich colored face in the area's colors, a soft glossy highlight on the upper left, and a simple raised symbol detail on the face. Bold, simple, readable shapes that still look good at a small size (about 60 px on a phone). Cute and friendly, never scary. Same lighting, outline thickness and level of detail for all four.
Background: one flat, solid, pure blue color (#0050FF) only, filling everything outside the badges. No gradient, no shadow or glow on the background, no other objects. No text, no letters, no numbers, no watermark. Do not use the same pure blue inside any badge.
Top left: "Forest" badge shaped like a big green leaf, deep green face with a lighter leaf vein pattern and a tiny acorn.
Top right: "Seaside cave" badge shaped like a scallop seashell, sea-green and coral-pink face, with a small glowing pink crystal in the middle.
Bottom left: "Desert ruins" badge shaped like an ancient stone tablet with a rounded arched top, sandy gold-brown face with a carved little pyramid.
Bottom right: "Fruit island" badge shaped like a red apple with a green leaf on the stem, with a small orange and a bunch of grapes painted on the face.
```

#### 2枚目：5〜8（雪山・お祭り・工場・天文台）（`map-emblems-2`）

- 保存する名前：`content/art/raw/map-emblems-2.png`

```
Match the badge style of the second attached image exactly (same gold rim, outline thickness, shading and level of detail).
Use exactly the same art style as the attached image (hand-painted storybook look, soft cel shading, clean warm dark-brown outlines, gentle rim light, light painterly texture). Use the attached image only as a style reference; do not copy anything from it.
Draw a set of FOUR game badge emblems for the areas of a family fantasy quiz RPG, arranged in a 2 x 2 grid. Square image, aspect ratio 1:1 (for example 2048 x 2048). Each emblem sits in the center of its own quarter of the image, about 70% of the quarter's width, with plenty of empty space between them. They must not touch or overlap each other.
Each emblem is a chunky, collectible badge with its OWN unique outer silhouette (not a circle, not a shield): the shape of the badge itself is the area's symbol. Each badge has a thick warm gold rim, a rich colored face in the area's colors, a soft glossy highlight on the upper left, and a simple raised symbol detail on the face. Bold, simple, readable shapes that still look good at a small size (about 60 px on a phone). Cute and friendly, never scary. Same lighting, outline thickness and level of detail for all four.
Background: one flat, solid, pure blue color (#0050FF) only, filling everything outside the badges. No gradient, no shadow or glow on the background, no other objects. No text, no letters, no numbers, no watermark. Do not use the same pure blue inside any badge.
Top left: "Snowy village" badge shaped like a six-pointed snowflake, white and pale lavender face with a tiny snow-roofed house in the middle.
Top right: "Festival town" badge shaped like a round red paper lantern with a golden top and bottom cap and a little tassel, with tiny colorful flag bunting painted on it.
Bottom left: "Clockwork factory" badge shaped like a big copper gear with eight chunky teeth, warm orange-copper face with a small clock in the middle.
Bottom right: "Star observatory" badge shaped like a five-pointed star, deep twilight purple face with a small white observatory dome and tiny stars.
```

#### 3枚目：9〜12（図書館・火山・海の神殿・おもちゃ）（`map-emblems-3`）

- 保存する名前：`content/art/raw/map-emblems-3.png`

```
Match the badge style of the second attached image exactly (same gold rim, outline thickness, shading and level of detail).
Use exactly the same art style as the attached image (hand-painted storybook look, soft cel shading, clean warm dark-brown outlines, gentle rim light, light painterly texture). Use the attached image only as a style reference; do not copy anything from it.
Draw a set of FOUR game badge emblems for the areas of a family fantasy quiz RPG, arranged in a 2 x 2 grid. Square image, aspect ratio 1:1 (for example 2048 x 2048). Each emblem sits in the center of its own quarter of the image, about 70% of the quarter's width, with plenty of empty space between them. They must not touch or overlap each other.
Each emblem is a chunky, collectible badge with its OWN unique outer silhouette (not a circle, not a shield): the shape of the badge itself is the area's symbol. Each badge has a thick warm gold rim, a rich colored face in the area's colors, a soft glossy highlight on the upper left, and a simple raised symbol detail on the face. Bold, simple, readable shapes that still look good at a small size (about 60 px on a phone). Cute and friendly, never scary. Same lighting, outline thickness and level of detail for all four.
Background: one flat, solid, pure blue color (#0050FF) only, filling everything outside the badges. No gradient, no shadow or glow on the background, no other objects. No text, no letters, no numbers, no watermark. Do not use the same pure blue inside any badge.
Top left: "Magic library" badge shaped like an open book seen from the front, purple cover and cream pages with a few glowing magic sparkles above it.
Top right: "Volcano valley" badge shaped like a big flame, red-orange face with a small dark volcano and a glowing lava line.
Bottom left: "Temple under the sea" badge shaped like a large pearl bubble with two smaller bubbles attached, aqua-teal face with tiny white temple columns inside the big bubble.
Bottom right: "Toy kingdom" badge shaped like a chunky toy block seen at an angle, candy-colored faces (pink, yellow, mint) with a little star printed on the front.
```

#### 4枚目：13〜16（空の神殿・氷・闇の森・魔王の城）（`map-emblems-4`）

- 保存する名前：`content/art/raw/map-emblems-4.png`

```
Match the badge style of the second attached image exactly (same gold rim, outline thickness, shading and level of detail).
Use exactly the same art style as the attached image (hand-painted storybook look, soft cel shading, clean warm dark-brown outlines, gentle rim light, light painterly texture). Use the attached image only as a style reference; do not copy anything from it.
Draw a set of FOUR game badge emblems for the areas of a family fantasy quiz RPG, arranged in a 2 x 2 grid. Square image, aspect ratio 1:1 (for example 2048 x 2048). Each emblem sits in the center of its own quarter of the image, about 70% of the quarter's width, with plenty of empty space between them. They must not touch or overlap each other.
Each emblem is a chunky, collectible badge with its OWN unique outer silhouette (not a circle, not a shield): the shape of the badge itself is the area's symbol. Each badge has a thick warm gold rim, a rich colored face in the area's colors, a soft glossy highlight on the upper left, and a simple raised symbol detail on the face. Bold, simple, readable shapes that still look good at a small size (about 60 px on a phone). Cute and friendly, never scary. Same lighting, outline thickness and level of detail for all four.
Background: one flat, solid, pure blue color (#0050FF) only, filling everything outside the badges. No gradient, no shadow or glow on the background, no other objects. No text, no letters, no numbers, no watermark. Do not use the same pure blue inside any badge.
Top left: "Sky temple" badge shaped like a single white feathered wing, cream and gold face with a tiny floating island temple.
Top right: "Ice fortress" badge shaped like a tall hexagonal ice crystal, icy pale-lavender and white face with sharp facets and a small sparkle. Keep it lavender-white, not blue.
Bottom left: "Dark forest" badge shaped like a big crescent moon, deep violet face with a small glowing purple mushroom and two tiny stars.
Bottom right: "Demon king's castle" badge shaped like a chunky royal crown with three points, dark crimson face with gold trim and a small castle tower silhouette in gold.
```

### 5.7 まだ行けないエリアの錠（`map-lock`。M14 の D16）

まだ行けないエリアの灰色の紋章に重ねる錠（2026-12-10、いそが「錠だけ絵柄がちがうのが嫌」と頼んだ）。2026-12-10 に取り込み済み（`map-lock`）。紋章と同じ絵柄の、真ちゅうの錠を1つ描く。

- Gemini：新しいチャット
- 添付（この順に2つ）：地図の1枚目（`content/art/raw/map-world-v03-1.jpeg`）、紋章の1枚目（`content/art/raw/map-emblems-1.jpg`）
- 保存する名前：`content/art/raw/map-lock.png`
- 目安：錠が1つだけ。つる（上の半円）と本体が同じ金の色。茶色の外側の線がある。鍵穴がはっきり見える。錠の外は青だけ。文字がない
- 取り込み（Claude）：`content/art/manifest.json` に `cutout: true` で足し、地図の錠を絵に差し替える

```
Match the badge style of the second attached image exactly (same gold color, outline thickness, shading and level of detail).
Use exactly the same art style as the attached images (hand-painted storybook look, soft cel shading, clean warm dark-brown outlines, gentle rim light, light painterly texture). Use the attached images only as a style reference; do not copy anything from them.
Draw ONE cute, chunky golden padlock icon for a family fantasy quiz RPG, shown straight from the front. Square image, aspect ratio 1:1 (for example 1024 x 1024). The padlock is centered and fills about 70% of the image height.
The padlock has a thick rounded shackle (the arch on top) and a rounded rectangular body. The shackle and the body are made of the SAME warm polished gold-brass metal with the same color, shading and highlights, so they clearly look like one object. A soft glossy highlight on the upper left of the body and along the shackle. A large, clear dark keyhole in the middle of the body. A thick warm dark-brown outline around the whole padlock. Bold, simple shape that still reads well at a small size (about 36 px on a phone). Friendly, not scary.
Background: one flat, solid, pure blue color (#0050FF) only, filling everything outside the padlock. No gradient, no shadow or glow on the background, no other objects. No text, no letters, no numbers, no watermark. Do not use any blue inside the padlock.
```

### 5.8 アプリ（PWA）のアイコン（M18 の D9）

ホーム画面に追加したときのアイコン（2026-12-11、いそが「アプリ化してほしい」と頼み、アイコンは いそが Gemini で作ると決めた）。いその希望は「RPG 感とクイズの要素が上手く入ったアイコン」で、下の2案を書いた。**その後、いそが「やはりキノコンでいい」と決め、キノコンの絵（夜の青の背景、手をふる）を作って届けた**（2026-12-11。`content/art/raw/app-icon.jpg`、2048×2048。`pnpm pwa-icons content/art/raw/app-icon.jpg` で取り込み済み）。下の2案は、作り直すときのために残す。iPhone はホーム画面に追加したときのアイコンを覚えたままなので、家族に追加してもらう前に差し替える。

- Gemini：新しいチャット
- 添付：地図の紋章の1枚目（`content/art/raw/map-emblems-1.jpg`）。金のふちの、ころんとしたバッジの絵柄の手本
- 保存する名前：`content/art/raw/app-icon.jpg`（または .png）
- 案は2つ（両方作って見比べてもよい）。**案A（おすすめ）**：冒険者の盾の真ん中に、大きく浮き彫りの金の「？」、後ろで剣が斜めに交わる（盾と剣が RPG、「？」がクイズ。1つのかたまりなので 60px でも読める。地図の紋章とそろう）。**案B**：開いた宝箱から、光とともに金の「？」が飛び出す（答えるとごほうびのわくわく感。絵が込み入るぶん、小さくしたときは案A に劣る）
- 目安（M18 の計画レビュー）：「？」がはっきり読める。**「？」のほかに文字を入れない**。**背景は1色で、四すみまで塗る**（透明は iPhone で黒になる）。角を丸めない（端末が丸める）。絵は**中央の約6割**に（Android は丸や角丸に切り抜く）。60px ほどに縮めて、何の絵か分かる
- 取り込み（Claude）：`pnpm pwa-icons <絵>` で、192・512・maskable 512・iPhone 用 180 を `public/` に書き出し直す（背景の色は絵の左上のすみから取る。maskable は 0.85 に縮める）

#### 案A：冒険者の盾に、金の「？」

```
Use exactly the same art style as the attached image (chunky storybook badges with thick polished gold rims, soft cel shading, clean warm dark-brown outlines, gentle highlights, light painterly texture). Use the attached image only as a style reference; do not copy any of its badges.
Draw an app icon for a family fantasy quiz RPG. Square image, aspect ratio 1:1 (1024 x 1024).
Subject: ONE chunky heroic shield badge, seen straight from the front, with a thick polished gold rim. The shield face is deep royal blue. In the center of the shield, a large, bold, embossed golden question mark "?" with a soft glow, taking up most of the shield face. Behind the shield, one simple sword crosses diagonally, with only the gold hilt showing at the upper left and the blade tip at the lower right.
Composition: the shield and sword together are centered and fill only about 60% of the image, with generous empty space on every side (the icon will be cropped into a circle and rounded square).
Background: one flat, solid deep night blue color (#08131B) filling the whole square to every edge, with at most a very soft, subtle warm glow behind the subject. No border, no frame, no rounded corners, no other objects.
No text, no letters, no numbers other than the single question mark, no watermark. Bold, simple shapes that still read clearly at a very small size (about 60 px).
```

#### 案B：宝箱から飛び出す「？」

```
Use exactly the same art style as the attached image (chunky storybook badges with thick polished gold rims, soft cel shading, clean warm dark-brown outlines, gentle highlights, light painterly texture). Use the attached image only as a style reference; do not copy any of its badges.
Draw an app icon for a family fantasy quiz RPG. Square image, aspect ratio 1:1 (1024 x 1024).
Subject: ONE cute, chunky wooden treasure chest with gold trim, seen from the front and slightly above, with its lid open. Bursting out of the chest, a large, bold golden question mark "?" rises up with warm golden light and a few small sparkles. The question mark is the biggest and brightest part of the picture.
Composition: the chest and the question mark together are centered and fill only about 60% of the image, with generous empty space on every side (the icon will be cropped into a circle and rounded square).
Background: one flat, solid deep night blue color (#08131B) filling the whole square to every edge, with at most a very soft, subtle warm glow behind the subject. No border, no frame, no rounded corners, no other objects.
No text, no letters, no numbers other than the single question mark, no watermark. Bold, simple shapes that still read clearly at a very small size (about 60 px).
```

## 6. Claude の側の仕事（絵が届いた後）

- `content/art/manifest.json` にエリア2・3の組（ザコ9・ボス4枚・背景）を足し、`pnpm art` で切り抜く。座標（目のだ円、腕の多角形と軸、背景の消失点・看板・出会いの位置）は `src/data/art.json` に書き、`/?art` で確かめる（M16・M17）
- 地図は `pnpm art` で長い辺の上限を2つ（例：2560px と 4096px）書き出し、入り口16の座標と道を `art.json` に書く（M14）
- モンスターの名前の重なりの確かめ、図鑑の説明文、HP・攻撃・経験値、仮の絵文字は M16・M17 で決める

### 6.1 M16・M17 への申し送り（絵がそろった時点の状態、2026-12-09）

**置き場所とコミット**
- 34枚は PC の `content/art/raw/` にある（プロジェクトファイル `art/raw/` にも同じもの）。**すべて git に入った**（M16・M17 と 2026-12-13）
- 拡張子は jpg と png が混ざっている（Gemini の保存のまま）。manifest にはファイル名を正確に書く。一覧：
  - エリア2：`zako-cave-1〜3.jpg`・`zako-cave-1〜3-blink.jpg`、`oodakon.jpg`・`-blink.jpg`・`-noarms.jpg`・`-defeated.jpg`、`bg-battle-cave.png`・`bg-battle-cave-lair.jpg`、`field-cave-1.png`・`-2.png`・`-3.jpg`・`-4.png`、`sheet-cave.png`
  - エリア3：`zako-ruins-1.png`・`-1-blink.jpg`・`-2.png`・`-2-blink.jpg`・`-3.jpg`・`-3-blink.jpg`、`shishiou.jpg`・`-blink.jpg`・`-noarms.png`・`-defeated.jpg`、`bg-battle-ruins.jpg`・`bg-battle-ruins-lair.jpg`、`field-ruins-1〜4.jpg`、`sheet-ruins.jpg`

**ザコ（3体を1枚に描いた絵）**
- 1枚は 2720×1530（16:9）。左・中・右の3列に1体ずつ。左から 3.1・4.1 の表の並び（例：`zako-cave-1` は ヒトデン・ヤドリン・フグット）
- `pnpm art` に「1枚の絵から3組を切り出す」仕組みが要る。列の境（906px・1813px）で機械的に切らず、体のある範囲で切る（はみ出している絵がある）。目を閉じた絵（`-blink`）は同じ範囲で切る（位置のずれは測って、どれもなかった）
- **→ 仕組みは入れた（2026-12-09、M16 の前倒し。プロジェクトのスレッドで作った）。M16 は作り直さず、下の手順で使う**
  - manifest の `monsters` の組に `clipX: [x0, x1]`（この組が使う横の範囲、元の絵の px）を書く。同じ絵（`base`）を使う3組を、**左から右の順に並べて書く**と、1枚に3体の絵として扱う。範囲の外は透明にしてから、いつもの crop・縮小をする
  - `clipX` がないと、`pnpm art --check` が案を出す（組の絵すべてで体のない縦の列＝すき間を探し、広い2つの真ん中で分ける）。案の範囲で crop の案も出る。境に体がかかっていればエラー
  - 18組すべて、プロジェクトファイル `art/raw/` の絵で試した。エラー0件、目で見て18体ともとなりの体が入らず欠けもなかった（見本：プロジェクトファイル `art/preview/zako-split-test.jpg`）。`zako-cave-3` の 15px のすき間も切れた
  - 試したときの値（そのまま manifest の `monsters` の最後に足せる。`set` の名前は 3.1・4.1 の英字。M16 でモンスターの id を変えたら `set` も合わせる）。M16 ではエリア2の9組だけを足し、エリア3の9組は M17 で足す：

```json
    { "set": "hitoden", "base": "zako-cave-1.jpg", "blink": "zako-cave-1-blink.jpg", "clipX": [0, 928], "crop": [92, 363, 767, 807] },
    { "set": "yadorin", "base": "zako-cave-1.jpg", "blink": "zako-cave-1-blink.jpg", "clipX": [928, 1798], "crop": [998, 374, 761, 807] },
    { "set": "fugutto", "base": "zako-cave-1.jpg", "blink": "zako-cave-1-blink.jpg", "clipX": [1798, 2720], "crop": [1838, 429, 792, 673] },
    { "set": "kasakurage", "base": "zako-cave-2.jpg", "blink": "zako-cave-2-blink.jpg", "clipX": [0, 900], "crop": [143, 294, 691, 972] },
    { "set": "pukapuka", "base": "zako-cave-2.jpg", "blink": "zako-cave-2-blink.jpg", "clipX": [900, 1824], "crop": [967, 264, 818, 993] },
    { "set": "amefura", "base": "zako-cave-2.jpg", "blink": "zako-cave-2-blink.jpg", "clipX": [1824, 2720], "crop": [1863, 238, 713, 1033] },
    { "set": "hasamin", "base": "zako-cave-3.jpg", "blink": "zako-cave-3-blink.jpg", "clipX": [0, 833], "crop": [89, 432, 742, 703] },
    { "set": "yorupata", "base": "zako-cave-3.jpg", "blink": "zako-cave-3-blink.jpg", "clipX": [833, 1890], "crop": [835, 395, 1060, 712] },
    { "set": "chouchin", "base": "zako-cave-3.jpg", "blink": "zako-cave-3-blink.jpg", "clipX": [1890, 2720], "crop": [1886, 452, 769, 641] },
    { "set": "togepon", "base": "zako-ruins-1.png", "blink": "zako-ruins-1-blink.jpg", "clipX": [0, 905], "crop": [92, 341, 741, 893] },
    { "set": "sunapyon", "base": "zako-ruins-1.png", "blink": "zako-ruins-1-blink.jpg", "clipX": [905, 1779], "crop": [978, 283, 783, 966] },
    { "set": "korogashi", "base": "zako-ruins-1.png", "blink": "zako-ruins-1-blink.jpg", "clipX": [1779, 2720], "crop": [1797, 364, 832, 869] },
    { "set": "nagamimi", "base": "zako-ruins-2.png", "blink": "zako-ruins-2-blink.jpg", "clipX": [0, 970], "crop": [116, 306, 807, 945] },
    { "set": "makimaki", "base": "zako-ruins-2.png", "blink": "zako-ruins-2-blink.jpg", "clipX": [970, 1758], "crop": [1018, 335, 728, 911] },
    { "set": "kobukobu", "base": "zako-ruins-2.png", "blink": "zako-ruins-2-blink.jpg", "clipX": [1758, 2720], "crop": [1770, 318, 851, 938] },
    { "set": "tsubotto", "base": "zako-ruins-3.jpg", "blink": "zako-ruins-3-blink.jpg", "clipX": [0, 879], "crop": [81, 353, 766, 833] },
    { "set": "sasorin", "base": "zako-ruins-3.jpg", "blink": "zako-ruins-3-blink.jpg", "clipX": [879, 1848], "crop": [912, 352, 895, 842] },
    { "set": "sekizou", "base": "zako-ruins-3.jpg", "blink": "zako-ruins-3-blink.jpg", "clipX": [1848, 2720], "crop": [1889, 338, 749, 852] }
```

  - 足した後は `pnpm art --check <set の名前>` で確かめてから `pnpm art <set の名前>` で書き出す。目のだ円（`art.json` の `eyes`）はまだないので、書き出しの後に `/?art` で決める（森と同じ）。目の座標が入るまで、目を閉じた絵の差は「全体の差」として 0.5〜1.9% と出るが、警告にはならない
  - 加工のコード：`scripts/art.ts` の `clipSheet`、計算は `scripts/lib/art-sheet.ts`、テストは `scripts/art-sheet.test.ts`
- 体と体のすき間（横方向。Claude が測った値）：`zako-cave-3` は 14〜28px と狭い（ハサミン・ヨルパタ・チョウチン）。`zako-ruins-1` は 160・58px、`zako-ruins-2` は 117・47px、`zako-ruins-3` は 88・104px。狭い所は切り出しの範囲を `--check` で確かめる
- チョウチン（`zako-cave-3` の右）の電球の光は半分透ける。いそと許容した

**ボス**
- 2枚とも 2048×2048（1:1）。森のクマゴンと大きさが違えば、出力の上限（800px）で合わせる
- noarms は、持っている武器ごと腕を消してある（オオダコンは三叉の槍、シシオウは杖）。腕の層を切り出すとき、武器も腕の層に含める（腕の多角形を武器まで広げる）
- オオダコンの defeated の汗のしずくは水色で、切り抜くと半分透ける（いそと許容。気になれば汗だけ消す編集で直せる）。シシオウの汗は白で透けない
- シシオウは最初の文から2回編集した版（胸に白い服、怒った顔）。目のだ円は今の顔に合わせる

**背景・フィールド・窓**
- 戦闘の背景4枚は 1752×2336（3:4）で、森と同じ。地面は上から約57〜65%
- フィールド8枚は 1530×2720（9:16）。森（1449×2576）より大きいが、縦横比は同じ。`pnpm art` で森と同じ大きさにそろえる
- `field-ruins-4` の入り口と柱に、象形文字のような小さな模様がある（読めない。許容）
- `bg-battle-ruins-lair` は全体が黄土色なので、金色のシシオウが溶け込まないか、画面で確かめる
- `sheet-cave` は窓の中が青っぽい（b − max(r,g) が最大45、透け始めの50より下）。切り抜きの青み抜きで暗い海の緑になり、透けない（Claude が同じ式で試した）。`sheet-ruins` は茶色で問題なし
- 窓（`sheet-*`）は M13 からステージ一覧の背景に使う（エリアの窓は廃止された）

### 6.2 レアモンスター3種（`rare-sheet`。2026-12-10）

**案（いそが出先で作り始めた。名前・弱点は仮。M16 の計画で決める）**
- 左：ヨツバン（森）。四つ葉のクローバーの妖精。弱点の案は なぞなぞ
- 中：シンジュン（海辺の洞窟）。大きな真珠を抱えた貝。弱点の案は げいじゅつ
- 右：キラリザ（砂漠の遺跡）。背中に宝石が並んだ金色のトカゲ。弱点の案は さんすう
- 3種とも、金のふち光と小さな金のきらめきで、ふつうのザコと見分けられるようにした。M14.md 2章の5 のとおり、森・洞窟の2種は M16、遺跡の1種は M17 で入れる

**作った絵**：`rare-sheet.jpg`・`rare-sheet-blink.jpg`（2720×1530。プロジェクトファイル `art/raw/`。`content/art/raw/` にコミット済み）
- 体のある横の範囲（Claude が測った値）：左 148〜786、中 983〜1746、右 1898〜2573。すき間は 197px・152px で広い。目を閉じた絵は目のまわりだけが変わり、位置のずれはない
- `clipX` の案：`yotsuban` [0, 884]、`shinjun` [884, 1822]、`kirariza` [1822, 2720]（すき間の真ん中）。crop は `pnpm art --check` の案を使う
- 真珠は虹色の光沢で、ごく一部に青みがある。切り抜いて透けないか `/?art` で確かめる
- きらめき（小さな金の星）は体から離れて浮いている。crop に入れるか消すかは M16 で決める
- **金の光のふちが付いた版に差しかえた（いそ、2026-12-13）**：光は半透明なので、前の抜き方では背景の青が混ざって灰色に見えた。manifest に `"glow": "#ffe296"`（光の色）を足し、青を取り除いて金色に戻した（area-howto.md の 1.2）。薄い光まで入るように crop を広げた（ヨツバン [127, 288, 674, 940]・シンジュン [952, 342, 820, 899]・キラリザ [1851, 353, 743, 892]。`clipX` は同じ。`art.json` の目の位置は、同じ場所を指すように計算し直した）

**①の文**（キノコンの絵を見本に添付する。保存名 `rare-sheet`）

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A character sheet of three different cute RARE monsters for a kids' RPG, side by side in one wide horizontal 16:9 image. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, drawn at the same scale and with the same amount of detail as a single character illustration. Give each monster its own pose, body direction and silhouette, different from the attached character and from each other (for example one turned to the left, one facing the front, one turned to the right, with different actions). The monsters must not touch or overlap, and no part of a monster may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
These are rare, lucky monsters that players are excited to find: each one looks precious like a little treasure, with a soft golden rim light and a few tiny golden sparkles floating close around its body.
Left: a four-leaf clover sprite: a small round soft leaf-green body, a big four-leaf clover growing on its head with golden edges, tiny leaf arms, big shiny eyes and a shy, happy smile, floating a little above the ground.
Center: a pearl clam monster: a round clam shell in warm cream and coral pink with gold edges, opened a little, holding a big glowing pearl in shimmering cream, pink and gold, big shiny eyes peeking out from inside the shell and a proud smile.
Right: a jewel lizard monster: a small chubby golden-yellow lizard with a row of shiny round gems (red, green and amber) along its back, a curled tail, big shiny eyes and a playful grin, standing on its hind legs.
Do not use any blue, cyan or purple colors on the monsters.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
```

**②の文**（同じチャットの続きで、①の絵を添付する。保存名 `rare-sheet-blink`）

```
Edit the attached image. Keep everything exactly the same: the same three characters, poses, sizes, positions, colors, sparkles and the same flat blue background. Change only the eyes of all three characters: make them gently closed, like happy curved lines. Do not move, redraw or add anything else.
```

## 7. いそに決めてもらったこと・残っている質問

| # | 質問 | 答え |
|---|---|---|
| 1 | 16エリアの顔ぶれと順番は仮案のままでよいか | 仮案のまま（2026-12-09） |
| 2 | 地図の形 | 縦長 9:16 の 4K（2026-12-09）。Gemini アプリでは 1530×2720 が上限で、1枚では目印がせまかったので、**4枚（1枚に4エリア）に分けて縦につなぐ**（2026-12-09。5.4） |
| 3 | 16エリアの名前も仮案のままでよいか | 仮案のまま。ただし、ひらがなの所は漢字モードで漢字になるよう、ふりがな記法で書く（2026-12-09） |

### 7.1 16エリアの名前（ふりがな記法。M14 で `areas.json` と地図に使う）

漢字モードでは漢字（上にふりがな）、ふりがなモードでも同じ字にふりがなが付く（design.md 4.12・8.6）。「はじまりの森」は今の `areas.json` に合わせて「はじまり」をひらがなのまま残す。

| # | 名前 | 漢字モードの見え方 |
|---|---|---|
| 1 | `はじまりの{森\|もり}` | はじまりの森 |
| 2 | `{海辺\|うみべ}の{洞窟\|どうくつ}` | 海辺の洞窟 |
| 3 | `{砂漠\|さばく}の{遺跡\|いせき}` | 砂漠の遺跡 |
| 4 | `{果物\|くだもの}の{島\|しま}` | 果物の島 |
| 5 | `{雪山\|ゆきやま}の{村\|むら}` | 雪山の村 |
| 6 | `お{祭\|まつ}りの{町\|まち}` | お祭りの町 |
| 7 | `からくり{工場\|こうじょう}` | からくり工場 |
| 8 | `{星\|ほし}の{天文台\|てんもんだい}` | 星の天文台 |
| 9 | `{魔法\|まほう}の{図書館\|としょかん}` | 魔法の図書館 |
| 10 | `{火山\|かざん}の{谷\|たに}` | 火山の谷 |
| 11 | `{海\|うみ}の{底\|そこ}の{神殿\|しんでん}` | 海の底の神殿 |
| 12 | `おもちゃの{国\|くに}` | おもちゃの国 |
| 13 | `{空\|そら}の{神殿\|しんでん}` | 空の神殿 |
| 14 | `{氷\|こおり}の{城塞\|じょうさい}` | 氷の城塞 |
| 15 | `{闇\|やみ}の{森\|もり}` | 闇の森 |
| 16 | `{魔王\|まおう}の{城\|しろ}` | 魔王の城 |

- 「からくり」「おもちゃ」は、ふだん漢字で書かない語なので、ひらがなのまま（大人が漢字で書く語だけを漢字にする決まり。CLAUDE.md の画面の決まり）
- 名前の長さが画面の上限（`src/text/layout.ts`）に収まるかは M14 で確かめる

- エリア2・3のモンスターの名前・見た目・弱点は、この文書の表を見て、変えたい所があれば知らせてほしい（絵を作る前なら、指示文を直すだけで済む）

## 8. 変更履歴

- 2026-12-09：作成（エリア2・3のザコ18種・ボス2体・背景14枚、広い地図）
- 2026-12-09：16エリアの名前（ふりがな記法）を 7.1 に足した
- 2026-12-09：地図を4枚に分けて作る指示文（5.4）を足した。1枚の版（5.2）は試して、せまかった
- 2026-12-09：5.4 の2〜4枚目を、地域ごとに地面と道を変える文に書き直した（草原ばかりで単調だった）
- 2026-12-09：5.4 の1枚目も同じ考え方で書き直し、上のふちを雪にして2枚目とつながるようにした
- 2026-12-09：地図の4枚がそろった
- 2026-12-09：3体の間のすき間を広く取る文を足した（エリア2の7〜9で、コウモリの羽がとなりの列に入りかけた）
- 2026-12-09：6.1 に、ザコの切り出しの仕組み（`clipX`）を入れたことと、18組の値を足した（M16 の前倒し）
- 2026-12-09：ザコを「3体を横に並べた1枚＋目だけ閉じる編集」で作る形に書き直した（試しのエリア2の3体で確かめた）
- 2026-12-09：1.5 モンスターの強さの決まり（全エリア共通）を足し、エリア2・3の文に「Strength level」と、見本とちがう向き・ポーズの文を入れた
- 2026-12-09：やられた顔の汗のしずくを白にした（オオダコンで水色に描かれ、切り抜くと半分透けたため）
- 2026-12-09：シシオウの①の文を書き直した（クマゴンに似すぎ・飾りが少なかったため）。③④の文も杖・王冠・マントに合わせた
- 2026-12-09：遺跡の窓の上の隅を、布からヤシの葉と金の飾りに直した。飾りに虫を使わない決まりを足した。エリア2・3の34枚がそろった
- 2026-12-09：6.1 に M16・M17 への申し送り（ファイルの一覧、ザコの切り出し、武器ごとの腕、測った値）を足した
- 2026-12-09：5.5 行けないエリアを隠す雲の指示文を足した（M14 の D13。霧のとばりをやめ、雲で隠して晴らす形に）
- 2026-12-09：5.6 エリアの紋章の指示文を足した（M14 の D16。入り口を看板から、目印＋紋章のメダルに）
- 2026-12-10：5.7 まだ行けないエリアの錠の指示文を足した（M14 の D16）。雲・紋章の指示文を、手で差し替えずにそのまま貼れる形に直した
- 2026-12-10：6.2 レアモンスター3種（ヨツバン・シンジュン・キラリザ）の文と、できた絵の測った値を足した
- 2026-12-10：4.5 エリア4（果物の島）を足した（v1.0 分の先取り、17枚そろった）。1.5 の表のエリア4を「3より少しだけ強そうに」に直した。目を閉じた絵を一括で出す1行を足した
- 2026-12-11：エリア4のレア（ハナドリ）と、エリア5〜16の絵の指示文を [v1.0/](v1.0/README.md) に分けて書いた（顔ぶれ表 docs/monster-roster.md と story.md 12章から。マオウは保留）
- 2026-12-11：青い子を入れるため、青い子を含む絵だけ緑の背景（#00FF00）で作る形にした（いその決定）。一覧と取り込みの申し送りは [v1.0/README.md](v1.0/README.md) の「緑の背景」
- 2026-12-11：ぬしのやられた顔を、ぐるぐる目から ぬしの役と性格に合わせた負け顔に変えた（いその決定。汗は白）。エリア1〜4の差し替えは [v1.0/defeated-01-04.md](v1.0/defeated-01-04.md)
- 2026-12-11：ぬしのやられた顔を、全ぬし共通の「負けたー」と目をつぶった顔の文に統一した（いその決定。性格ごとの顔はやめた）
- 2026-12-11：エリア5（雪山の村）の19枚とエリア1〜4のぬしのやられた顔4枚がそろった（未コミット）。v1.0/area05.md の 4-1・4-5 を実際に使った文に直した
- 2026-12-11：修行の子（金のひな3段：タマゴン→ヒナゴン→キンオウ、M20 の D7）の文を [v1.0/training.md](v1.0/training.md) に足した
- 2026-12-11：修行の子の3段6枚が完成。training.md に完成の表・キンオウの直し文・M20 への引き継ぎを書いた
