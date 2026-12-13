# エリア4〜6のぬしの描き直し（カバロン・ユキオサ・ミケオンド）

- 2026-12-13、いその指摘：「1・2のボス（エイゴン・シシオウ）は構図から変えた。4・5・6は構図をよく見るとほぼ一緒で、躍動感がない」
- 状態：**指示文ができた。絵はまだ**

## 0. 今の絵の どこが原因か

6体を並べて比べた（`/mnt/project-files/art/bosses-latest/`）。

| | 構図 |
|---|---|
| エイゴン | 斜めに傾いた体、手前のひれを遠近で大きく、低い所から見上げる。左右非対称 |
| シシオウ v2 | 低く構えて飛びかかる瞬間。体をひねり、手前の前足を遠近で大きく、マントが流れる |
| カバロン・ユキオサ・ミケオンド | **3体とも正面向きで まっすぐ立ち、両腕を左右に上げて持ち物を掲げる「ばんざい」の形**。左右対称に近く、カメラは真正面の目の高さ。動きがなく、3体が同じ絵に見える |

**直し方**（シシオウ v2 の成功と同じ形）

- 3体それぞれ別の「動きの瞬間」にする。カバロン＝跳びながら太鼓を打つ、ユキオサ＝吹雪の向かい風に体を倒して提灯を突き出す（story.md 5章の、吹雪の夜に父を見つけた場面）、ミケオンド＝片足で回って扇子で優勝者を指す（story.md 6章の、知恵比べ大会の司会）
- 斜めの体・ひねり・左右非対称・低めのカメラ・手前の物を遠近で大きく
- 頭は全身の約4割（シシオウの「顔が小さい」の反省）。持ち物を頭より上に上げない（上げると その分 体と顔が小さく描かれる）
- 戦闘では絵の下 約3分の1が仲間の帯に隠れるので、顔・手・持ち物は上の3分の2に。幅÷高さは 1.0〜1.15
- 強さは シシオウ ＜ カバロン ＜ ユキオサ ＜ ミケオンド（今のカバロンはシシオウより弱く見える）
- 見本は今の自分の絵の1枚だけ（衣装と色を引き継ぐ）。前の失敗（ユキオサを見本に付けたら体つきが写った）を避ける
- **腕のない絵（`-noarms`）は作らない**。腕が体と重なる構図なので、腕は動かさず、攻撃のときは体ごと前へ飛び出す動きになる（シシオウ v2・エイゴンと同じ。`art.json` の `arms` を外す）。1体3枚（ふつう・目閉じ・やられた顔）

## 1. カバロン（エリア4、果物の島）

- Gemini：**新しいチャット**。添付は今の絵 `content/art/raw/kabaron.jpg` の1枚だけ（衣装と色の見本）
- 保存する名前：`content/art/raw/kabaron-v2.jpg`

```
Use the attached image ONLY as a reference for the drawing style, the colors and the outfit of this character. Draw a completely new picture of the same character: do NOT copy its pose, its proportions or its camera angle.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: the hippo drummer, boss of the tropical fruit island, at the climax of his drum performance. He must look POWERFUL, joyful and full of explosive energy, like a big boss who can shake the whole island with one beat. Cheerful and friendly, never scary.
Pose: a dynamic three-quarter view, body twisted, NOT facing straight to the front and NOT symmetrical. He leaps up in a heavy, bouncy jump with his whole body tilted on a diagonal: one thick leg kicked up and bent, the other leg pushing off. His big round drum hangs at his hip on its rope and swings toward the viewer, drawn large by strong perspective. One arm swings a drumstick down hard onto the drum head in a big arc; the other arm is flung back behind his shoulder with the second drumstick, ready for the next beat. The fruit basket on his head tilts with the jump, and the leaf skirt and the flower lei fly up with the motion.
Camera: slightly low angle, strong foreshortening. The drum, the near hand and the head are closest to the viewer and the largest.
Head: big and dominant, the head takes up about 40% of the picture. A huge, happy, wide-open laughing mouth with two small rounded tusks, bright shining eyes with dark pupils and white highlights, eyebrows raised with excitement.
Body: heavy and strong, a big round belly but powerful arms and thick legs, like a sumo champion. Not a mascot costume.
Outfit: keep his outfit from the attached image (the red vest with gold trim, the hibiscus flower lei, the gold arm bands, the gold belt and the green leaf skirt, the basket of tropical fruit on his head).
Strength level: the guardian of the fourth area of a sixteen-area adventure, a little mightier and bigger-looking than the third area's guardian, a fierce lion king.
Overall silhouette: a strong diagonal shape, about as wide as it is tall (no wider than 1.15 times its height). The head, the face and the hands with their items are in the upper two thirds of the figure; nothing is raised higher than the top of the head. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear; shade white or cream parts with warm cream.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no dust, no snow, no effects, no other objects.```

## 2. ユキオサ（エリア5、雪山の村）

- Gemini：**新しいチャット**。添付は今の絵 `content/art/raw/yukiosa.jpg` の1枚だけ（衣装と色の見本）
- 保存する名前：`content/art/raw/yukiosa-v2.jpg`

```
Use the attached image ONLY as a reference for the drawing style, the colors and the outfit of this character. Draw a completely new picture of the same character: do NOT copy its pose, its proportions or its camera angle.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: the old St. Bernard dog, chief of the snowy mountain village, who rescues travelers lost in blizzards. He must look STRONG, brave and reliable, like a legendary mountain rescuer, wise and kind. Never scary.
Pose: a dynamic three-quarter view, NOT facing straight to the front and NOT symmetrical. He strides forward against a strong blizzard wind, leaning his whole body deep into the wind on a diagonal, one big boot stepping forward toward the viewer. His near arm thrusts the glowing paper lantern far forward toward the viewer, drawn very large by strong perspective, its warm light falling on his face. His other arm is raised in front of his chest against the wind, its paw half open as if calling out "Over here!". His long scarf, the hem of his quilted coat and his long ears and fur are all blown straight back behind him by the wind.
Camera: low angle looking slightly up at him, strong foreshortening. The lantern, the near paw and the head are closest to the viewer and the largest; the back leg is smaller and further away.
Head: big and dominant, the head takes up about 40% of the picture. Determined, kind eyes under thick eyebrows narrowed against the wind, mouth open as he calls out, a strong jaw.
Body: big, broad and sturdy, a powerful old dog with thick shoulders. Not a mascot costume.
Outfit: keep his outfit from the attached image (the red quilted coat with gold trim, the long cream knitted scarf, the small wooden barrel hung at his neck, the brown boots, the paper lantern).
Strength level: the guardian of the fifth area of a sixteen-area adventure, more imposing and powerful-looking than the fourth area's guardian, a big hippo drummer.
Overall silhouette: a strong diagonal shape, about as wide as it is tall (no wider than 1.15 times its height). The head, the face and the hands with their items are in the upper two thirds of the figure; nothing is raised higher than the top of the head. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear; shade white or cream parts with warm cream.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no dust, no snow, no effects, no other objects.```

## 3. ミケオンド（エリア6、お祭りの町）

- Gemini：**新しいチャット**。添付は今の絵 `content/art/raw/mikeondo.jpg` の1枚だけ（衣装と色の見本）
- 保存する名前：`content/art/raw/mikeondo-v2.jpg`

```
Use the attached image ONLY as a reference for the drawing style, the colors and the outfit of this character. Draw a completely new picture of the same character: do NOT copy its pose, its proportions or its camera angle.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: the calico cat, boss of the summer festival town and the famous host of its great quiz contest, at the moment he announces the winner. He must look DAZZLING, bold and full of showmanship, like the star of the whole festival. Playful and friendly, never scary.
Pose: a dynamic three-quarter view, NOT facing straight to the front and NOT symmetrical. He spins on one hind leg in a dramatic dance turn, the other leg kicked up high behind him, his body arched and tilted on a strong diagonal. His near arm thrusts the open folding fan straight toward the viewer like pointing at the winner, the fan drawn very large by strong perspective. His other arm swings the golden bell back and down behind him on its red cord, the bell flying out on the cord. His festival coat sleeves, the headband ties and his long tail all whirl around him with the spin.
Camera: tilted, slightly low angle, strong foreshortening. The fan, the near paw and the head are closest to the viewer and the largest.
Head: big and dominant, the head takes up about 40% of the picture. Sparkling, half-closed confident eyes, one eyebrow raised, a wide showman's grin with the mouth open as if shouting the winner's name.
Body: lithe and springy, a strong, agile big cat. Not a mascot costume.
Outfit: keep his outfit from the attached image (the red festival coat with gold patterns and a white collar, the twisted red-and-white headband, the wide golden sash, the white, orange and black calico patches). The fan pattern is small fireworks and wave patterns; no lines spreading out from a circle.
Strength level: the guardian of the sixth area of a sixteen-area adventure, more impressive and powerful-looking than the fifth area's guardian, a big old St. Bernard rescuer.
Overall silhouette: a strong diagonal shape, about as wide as it is tall (no wider than 1.15 times its height). The head, the face and the hands with their items are in the upper two thirds of the figure; nothing is raised higher than the top of the head. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear; shade white or cream parts with warm cream.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no dust, no snow, no effects, no other objects.```

## 4. 目を閉じた絵・やられた顔（3体とも同じ文）

気に入った「ふつうの絵」を、**同じチャットの続きで添付し直して**、1枚ずつ。保存名は `<名前>-v2-blink.jpg`・`<名前>-v2-defeated.jpg`。

**目を閉じた絵**

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: make them gently closed, like happy curved lines, in the same place. Do not move, redraw or add anything else.
```

**やられた顔**（全ぬし共通の「負けたー」の文、PR 46）

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, all of its clothes, items and accessories and the same flat blue background. Change only the face: a classic "I lost!" defeated face: both eyes squeezed tightly shut (drawn as simple curved lines), eyebrows tilted up in a troubled way, mouth open in a wobbly, frustrated "aww" shape. It looks like it lost a fair match: not hurt, not crying, not scary, and no swirly eyes. Add one small sweat drop on the forehead, drawn in pure white (not light blue, not blue). Do not move, redraw or add anything else.
```

## 5. 影響

- 今の絵は残す（`-v2` を付けた別の名前で置く）。カバロン・ユキオサ・ミケオンドは、まだゲームに入っていないので、取り込みは それぞれのエリアのマイルストーンで、`-v2` の3枚を使う
- 取り込むときは、目の位置を測り、`arms` を付けない。戦闘での大きさ（`BOSS_FRAMING`）は写真を並べて いそが選ぶ（シシオウ・エイゴンと同じ）
- 指示文集の area05.md・area06.md の ぬしの節と、prompts-v0.3.md 4.5 のカバロンは、この文書で置き換える
