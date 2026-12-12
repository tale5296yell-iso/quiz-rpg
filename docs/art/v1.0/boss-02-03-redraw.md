# エリア2・3のぬしの描き直し（オオダコン・シシオウ）

- 2026-12-12、いその指摘：「タコは顔が可愛くないと不評。ボスなので可愛さは抑えつつ、ザコのタッチのような可愛らしさを残したい」「ライオンは頭身的に顔が小さく迫力に欠ける。構図を変えて迫力ある絵に」
- 状態：**指示文ができた。絵はまだ**。絵が届いたら Claude が切り抜いてゲームに入れる（4章）
- 前の指示文は [../prompts-v0.3.md](../prompts-v0.3.md) の 3.3・4.3 の 10。この文書の文に置き換える

## 1. 今の絵の どこが原因か

6体のぬしを並べて比べた（クマゴン・オオダコン・シシオウ・カバロン・ユキオサ・ミケオンド）。

| | 原因 | 直し方 |
|---|---|---|
| オオダコン | 目が小さく、琥珀色の虹彩に細い瞳で「人の目」に見える。白い歯が1列に並んだ笑い、眉の盛り上がりも人の顔に近い。ザコは **大きな黒目・白い光の点・ほんのり赤いほお・小さな口** | 頭を大きく丸く、目を約2倍の黒目がちに、歯の列をなくす。偉そうな感じは 眉の角度・得意げな口・姿勢・帽子と槍で出す |
| シシオウ | 頭（たてがみ込み）が全身の約3割で、足が長い「人の体つき」。**杖を頭の上に上げ、王冠も高いので、その高さの分だけ体と顔が小さく描かれる**。ゲームは絵の高さで大きさを決めるので、なおさら顔が小さくなる（今は特別に 1.12倍に拡大している） | たてがみ込みの頭を全身の約半分に。前かがみで顔を手前に突き出す構図。杖は頭より上に出さない。足は短く太く |

**ゲームの画面から決まる条件**（指示文に入れた）
- 戦闘では、絵の下のほう（約3分の1）が仲間の帯の後ろに隠れる。顔・腕・持ち物は上の3分の2に収める
- 両腕は体と重ねない（腕だけを切り抜いて振らせるため）。間に青が見えること
- 全体の形は正方形に近いほうが大きく出せる（幅÷高さ＝1.0〜1.15）
- 強さは エリア1のクマゴン ＜ 2 オオダコン ＜ 3 シシオウ ＜ 4 カバロン。怖すぎない

## 2. オオダコン

> **中止（2026-12-12、いその方針）**：タコをやめて、エイのぬしに入れ替える。[boss-02-ray.md](boss-02-ray.md)。下は記録

**まず 2-1A（今の絵の顔だけ直す）を試す。** 体・槍・帽子がそのままなので、いちばん失敗が少ない。それでも可愛くならなければ 2-1B（描き直し）。

### 2-1A. 顔だけ直す

- Gemini：新しいチャット
- 添付2枚（この順）：①`content/art/raw/oodakon.jpg`　②`content/art/raw/zako-cave-2.jpg`（クラゲ・ラッコ・アメフラシ。顔の見本）
- 保存する名前：`content/art/raw/oodakon-v2.jpg`

```
Two images are attached. The FIRST image is the character to edit. The SECOND image is only a reference for how faces are drawn in this game: big round dark eyes with white highlights, soft pink cheeks, small simple mouths. Do not copy its characters.
Edit the first image: redesign only the head and the face, so that this octopus boss becomes charming and lovable, with the same kind of face as the monsters in the second image, while still looking like a proud, confident boss.
Head: bigger, rounder and softer, one smooth simple dome, about 20% larger than now. The face sits low on the front of the head.
Eyes: about twice as large as now, round and set wide apart. Very dark brown pupils that fill almost the whole eye, with only a thin warm amber ring and two clear white highlights in each eye.
Eyebrows: two short, thick, simple strokes, slightly slanted, giving a playful "I'm the boss here" look.
Mouth: a small, smug, closed smile tilted up on one side, with just one tiny rounded fang peeking out. No row of teeth, no big human grin.
Cheeks: soft rosy pink blush under the eyes.
Remove every human-like feature: no nose, no brow ridge, no wrinkles, no lips, no realistic facial anatomy.
Keep everything else exactly the same: the body, all tentacles, the pose, the golden trident, the brown captain hat with the gold shell badge (sitting naturally on the new head), the coral red color with cream spots, the outline, shading and lighting, the position in the image, and the flat solid blue background. Do not use any blue, cyan or purple colors on the character. No text.
```

- 目安：**小さく縮めて見ても、目がぱっちりして見える**。歯が並んでいない。それでも「ぬし」らしく偉そう

- **1回目の結果（2026-12-12）**：目と頭の丸さは良くなったが、いその指摘「口が変。眉毛も変」。口が小さく右に寄って牙だけ浮き、眉は細い人間の眉になった。同じチャットで「眉をなくす・両目の真ん中に大きく開けた笑い口・歯と牙なし・顔を少し上へ」と直す文を渡した。だめなら 2-1B に切り替える。**そのとき 2-1B の口と眉の文も同じ形に直す**

- **2回目の結果（2026-12-12）**：いその指摘「目と口は割とマシになった。おでこが広すぎるし、のぺーとしてる」。「顔を少し上へ」は効かなかったので、帽子を大きく深くかぶせて おでこを隠し、斑点と陰を足す。まつ毛のはねも消す。同じチャットの続きで送る：

```
Edit this image again. The eyes and the laughing mouth are good, keep them exactly as they are. Fix only the hat and the forehead.
Hat: make the captain hat much bigger, about 1.6 times its current size, and pull it down low over the forehead, like a proud captain wearing a hat that is a little too big. The front edge of the black brim must sit just above the eyes, so only a narrow strip of skin is visible between the brim and the eyes. The hat is centered above the face and tilted slightly to one side. Keep its design: worn brown cloth, black band, gold rope and a big gold shell badge.
Head: the smooth empty forehead must be gone. The top of the head is covered by the hat, and the round back of the head is still visible behind it. The total height of the character stays the same.
Skin: the remaining skin of the head must not look flat or plastic. Add a soft shadow under the brim, gentle painterly shading that shows the round shape, and some cream spots of different sizes on the side of the head and near the temples, in the same style as the spots on the tentacles.
Eyes: remove only the small pointed eyelashes at the outer corners.
Keep everything else exactly the same: the body, all tentacles, the trident, the colors, the outline, the position and the flat solid blue background. Do not use any blue, cyan or purple colors on the character. No text.
```

### 2-1B. 描き直す（A で足りないとき）

- Gemini：新しいチャット
- 添付2枚（この順）：①`content/art/raw/zako-cave-2.jpg`（顔と描き方の見本）　②`content/art/raw/yukiosa.jpg`（ぬしの大きさと存在感の見本）
- 保存する名前：`content/art/raw/oodakon-v2.jpg`

```
Two images are attached, only as references. From the FIRST image, copy the drawing style and the way faces are drawn (big round dark eyes with white highlights, soft pink cheeks, small simple mouths). From the SECOND image, take only the sense of scale and presence of a boss. Do not copy any of these characters, their poses or their clothes.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
The boss of a seaside cave: a big, chubby, lovable octopus who proudly plays the captain of a sunken ship. Charming first, imposing second: kids should want to hug it, but it clearly thinks it is the boss.
Proportions: a huge, round, soft head that is about half of the total height, sitting directly on a short, plump body (no neck, no human shoulders). Short, thick, rounded tentacles with simple cream suckers, neatly curled at the tips.
Face: placed low on the head. Very large round eyes set wide apart, with very dark brown pupils that fill almost the whole eye, a thin amber ring and two white highlights. Two short thick slanted eyebrows. A small smug closed smile with one tiny rounded fang. Rosy pink cheeks. No nose, no brow ridge, no wrinkles, no row of teeth, nothing human-like.
Color: warm coral red with a few large paler cream spots.
Gear: an old dark-brown captain hat with a gold shell badge, slightly too big and tilted; a short thick golden trident held in one raised tentacle.
Pose: facing the viewer, chest puffed out proudly. The two front tentacles are raised to the left and right like strong arms, at the height of the face, clearly away from the head and body, with blue background visible between them. The top of the trident is not higher than the top of the hat. All important parts (hat, face, raised tentacles, trident) are in the upper two thirds of the figure; the lower third is only curled tentacles.
Overall silhouette: wide and almost square (about as wide as it is tall).
Strength level: the guardian of the second area, a little bolder than the first area's guardian, still very friendly. Do not use any blue, cyan or purple colors on the character. Full body, centered, about 85% of the image height, with empty space around it. Square 1:1 image.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
```

### 2-2. 目を閉じた絵・腕のない絵・やられた顔

2-1 で気に入った絵を**添付し直して**、同じチャットの続きで1枚ずつ。3枚とも必要（どの絵にも顔が写っているので、前の3枚は使えない）。

**目を閉じた絵**（`content/art/raw/oodakon-v2-blink.jpg`）

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines, in the same place. Do not move, redraw or add anything else.
```

**腕のない絵**（`content/art/raw/oodakon-v2-noarms.jpg`）

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Remove only the two raised front tentacles completely (from the body), together with the whole golden trident including its handle, and fill the sides of the body naturally, as if they were not there. Everything else (the head, the face, the hat and the other tentacles) stays exactly as it is. Do not move, redraw or add anything else.
```

- 目安：**槍の柄が残っていない**（前の絵では、足の間に柄が残った）

**やられた顔**（`content/art/raw/oodakon-v2-defeated.jpg`）：4章の共通の文

## 3. シシオウ

### 3-1. 描き直す（2回目の文。2026-12-12）

- **1回目の文は失敗**：いその指摘「カッコ良さが全くなくて、ポーズもださい」。「ずんぐり・短い足・正面向き・両腕を左右に広げる・温かい王様」と書いたため、左右対称の着ぐるみのような絵になった。見本に付けたユキオサの体つきも写った
- **直し方**：斜め向き・低い所から見上げる・飛びかかる瞬間にする。にらむ細い目と、口を閉じた不敵な笑み。見本は今の `shishiou.jpg` だけ
- **「両腕を体から離す」の条件は外した**：腕のデータ（`art.json` の `arms`）がなければ、攻撃のときは体ごと前へ飛び出す動きだけになる（`MonsterArt.tsx` と `monsterArt.css` の `lunge` で確かめた）。腕のない絵（`-noarms`）も要らなくなり、シシオウは3枚になる
- Gemini：毎回**新しいチャット**。添付は `content/art/raw/shishiou.jpg` の1枚だけ
- 保存する名前：`content/art/raw/shishiou-v2.jpg`

**案A：二本足で飛びかかる**

```
Use the attached image ONLY as a reference for the drawing style, the colors and the outfit of this lion king. Draw a completely new picture of him: do NOT copy its pose, its proportions or its camera angle.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: the lion king, boss of the desert ruins, at the moment he springs into battle. He must look COOL, powerful and heroic, like the main boss on the cover of an adventure game. Fierce and noble, but no blood and no horror.
Pose: a dynamic three-quarter view, body twisted, NOT facing straight to the front and NOT symmetrical. He lunges toward the viewer in a low, wide fighting stance: one knee bent deep in front, the other leg stretched back, shoulders dropped, back arched like a big cat about to pounce. His near front paw reaches forward with sharp claws spread, drawn very large by strong perspective. His other arm swings the golden sun scepter back behind his shoulder in a diagonal line, ready to strike.
Camera: low angle looking up at him, strong foreshortening. The head and the front paw are closest to the viewer and the largest; the hips and the back leg are smaller and further away.
Head: big and dominant, the head with the mane takes up almost half of the picture. The chin is lowered and he glares from under heavy dark eyebrows with sharp, narrow, glowing golden eyes. A confident one-sided smirk with one fang showing, mouth almost closed. Not a wide open smile, no round surprised eyes, no white eyebrows.
Mane: huge, wild and flame-like, blown back by the wind in long sharp locks, deep orange at the roots and bright gold at the tips.
Body: a real big-cat build, broad shoulders, deep chest, strong forearms, lean waist. Not fat, not round, not a mascot costume.
Outfit: a sharp golden crown with a red jewel set low in the mane, a wide golden collar, golden arm guards, a white and gold waist cloth with a red gem belt, and a long torn dark red cape flying dramatically behind him. Keep the details few and bold.
Overall silhouette: a strong diagonal shape, about as wide as it is tall. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear; shade the white cloth with warm cream.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no dust, no effects, no other objects.
```

- **案Aの結果（2026-12-12）**：いそ「かなり良くなった」。戦闘の画面に仮に当てて確かめた（幅÷高さ＝1.051）。倍率 1.0 までなら前足の爪が仲間の帯に隠れない（1.03 が限界）。1.12 だと爪が切れる。**いその決定（2026-12-12）：この絵を採用、倍率は 0.95**。元の絵は `content/art/raw/shishiou-v2.jpg` に保存した。**3枚ともゲームに入れた（2026-12-12）**：`BOSS_FRAMING` 0.95、`arms` なし、目の位置は測り直した。やられた顔は構えと合わないと指摘があり、全ぬし共通の見せ方（戦闘で沈む・クリアは顔だけの丸い額）で直した（plans/M20.md 11.4）

**案B：四つ足の大獅子**（杖はなくなる）

```
Use the attached image ONLY as a reference for the drawing style, the colors and the crown. Draw a completely new picture: do NOT copy its pose or its human-like body.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: a giant lion king on all fours, the boss of the desert ruins. A real, majestic lion, not a human body. He must look COOL, powerful and noble, like the main boss on the cover of an adventure game. Fierce, but no blood and no horror.
Pose: a dynamic three-quarter view. He prowls toward the viewer, head lowered below the line of his shoulders, shoulder blades raised high, one huge front paw stepping forward with claws out, the back and the tail curving up behind him.
Camera: low angle near the ground, strong foreshortening. The head and the front paw are closest to the viewer and the largest; the hind legs are small and far behind.
Head: huge and dominant, the head with the mane takes up more than half of the picture. He glares upward from under heavy dark eyebrows with sharp, narrow, glowing golden eyes. A confident smirk with one fang showing, mouth almost closed.
Mane: enormous, wild and flame-like, blown back by the wind in long sharp locks, deep orange at the roots and bright gold at the tips.
Gear: a sharp golden crown with a red jewel set low in the mane, a wide golden collar with a red gem, golden guards on the front legs, and a long torn dark red cape flying from his shoulders. No staff.
Overall silhouette: about as wide as it is tall. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no dust, no effects, no other objects.
```

- 目安：**切手くらいに縮めても、にらんだ顔が分かる**。左右対称でない

### 3-2. 目を閉じた絵・腕のない絵・やられた顔

3-1 で気に入った絵を**添付し直して**、同じチャットの続きで1枚ずつ。

**目を閉じた絵**（`content/art/raw/shishiou-v2-blink.jpg`）：2-2 の「目を閉じた絵」と同じ文

**腕のない絵**（`content/art/raw/shishiou-v2-noarms.jpg`）：**3-1 の2回目の文で作った絵では要らない**（腕が体と重なるため、腕は動かさない）

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Remove only the two spread arms completely (from the shoulders, including the paws and the arm bands), together with the whole golden scepter, and fill the shoulders and the sides of the body naturally with the tunic and the cape, as if the arms were not there. Everything else (the head, the mane, the face, the crown, the headdress, the collar, the tunic, the cape and the legs) stays exactly as it is. Do not move, redraw or add anything else.
```

**やられた顔**（`content/art/raw/shishiou-v2-defeated.jpg`）：4章の共通の文

## 4. やられた顔（2体とも同じ文）

全ぬし共通の「負けたー」の顔（いその決定 2026-12-11）。[defeated-01-04.md](defeated-01-04.md) と同じ文。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, all of its clothes, items and accessories and the same flat blue background. Change only the face: a classic "I lost!" defeated face: both eyes squeezed tightly shut (drawn as simple curved lines), eyebrows tilted up in a troubled way, mouth open in a wobbly, frustrated "aww" shape. It looks like it lost a fair match: not hurt, not crying, not scary, and no swirly eyes. Add one small sweat drop on the forehead, drawn in pure white (not light blue, not blue). Do not move, redraw or add anything else.
```

## 5. 絵を変えたときの影響（調べた。2026-12-12）

**おすすめの進め方**：まず2体の「ふつうの絵」だけ作る → Claude が戦闘の画面に仮に入れて写真を見せる → いそが OK → 残り3枚ずつを作る（先に4枚そろえると、作り直しがむだになる）

| 所 | 影響 | だれが |
|---|---|---|
| 元の絵 | **`-v2` を付けた別の名前で置く**。今の絵は残るので、いつでも戻せる | いそ |
| `content/art/manifest.json` | ファイル名と切り出す範囲を新しい絵に | Claude |
| 目の位置・腕の形と軸（`art.json`） | 測り直す。まばたき・腕を振る動きのほか、**顔の丸（仲間の一覧・顔ぶれ・戦闘の帯）の切り出しも目の位置で決まる** | Claude |
| 戦闘での大きさ（`BattleScene.tsx` の `BOSS_FRAMING`） | シシオウだけの 1.12倍は、今の小さい顔のための特別扱い。新しい絵で決め直す。**倍率ごとの写真を並べて いそが選ぶ** | 2人で |
| ステージ一覧のぬしのカード・笛の画面・図鑑・仲間の窓・クリアの画面・道の影絵 | 同じ絵を使うので自動で変わる。切れ・重なりがないかを全部の画面で見る | Claude |
| 砂漠のすみかの背景 | 全体が黄土色。金のたてがみが溶け込まないか見る（たてがみが大きくなるので要注意） | Claude |
| せりふ・図鑑の文・技の名前 | 変えなくてよい（帽子の船長・「大きく息を吸った」とも合う） | — |
| 強さ・問題・保存データ・家族の端末のデータ | 影響なし | — |
| 自動テスト | ぬしとザコの大きさの比（1.25〜2倍）を e2e で見ている。大きさを変えたら確かめる | Claude |

**ついでに分かったこと**：クマゴン・オオダコン・シシオウのやられた顔は、新しい「負けたー」の元の絵が 12-11 に届いているが、**ゲームの中はまだ ぐるぐる目のまま**（切り抜きをしていない）。オオダコンとシシオウは今回の絵で一緒に新しくなる。クマゴンは `pnpm art` をすれば今すぐ入れられる
