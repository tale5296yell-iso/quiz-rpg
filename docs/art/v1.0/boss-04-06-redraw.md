# エリア4〜6のぬしの描き直し（カバロン・ユキオサ・ミケオンド）

- 2026-12-13、いその指摘：「1・2のボス（エイゴン・シシオウ）は構図から変えた。4・5・6は構図をよく見るとほぼ一緒で、躍動感がない」
- 状態：**3体とも絵がそろった**（2026-12-13、`kabaron-v2`〔トロピケラ〕・`yukiosa-v2`・`mikeondo-v2` の ふつう・目閉じ・やられた顔の9枚を、枝 `m21/training` にコミット済み）。ゲームにはまだ入れていない（それぞれのエリアのマイルストーンで。5章）

## 0. 今の絵の どこが原因か

6体を並べて比べた（`/mnt/project-files/art/bosses-latest/`）。

| | 構図 |
|---|---|
| エイゴン | 斜めに傾いた体、手前のひれを遠近で大きく、低い所から見上げる。左右非対称 |
| シシオウ v2 | 低く構えて飛びかかる瞬間。体をひねり、手前の前足を遠近で大きく、マントが流れる |
| カバロン・ユキオサ・ミケオンド | **3体とも正面向きで まっすぐ立ち、両腕を左右に上げて持ち物を掲げる「ばんざい」の形**。左右対称に近く、カメラは真正面の目の高さ。動きがなく、3体が同じ絵に見える |

**直し方**（シシオウ v2 の成功と同じ形）

- **ぬしの構図に物語の場面を無理に入れない**（いその指摘 2026-12-13）。分かりやすい「戦う構え・得意なことをしている瞬間」にする
- 3体それぞれ別の「動きの瞬間」にする。カバロン＝跳びながら太鼓を打つ、ユキオサ＝吹雪の向かい風に体を倒して提灯を突き出す（story.md 5章の、吹雪の夜に父を見つけた場面）、ミケオンド＝片足で回って扇子で優勝者を指す（story.md 6章の、知恵比べ大会の司会）
- 斜めの体・ひねり・左右非対称・低めのカメラ・手前の物を遠近で大きく
- 頭は全身の約4割（シシオウの「顔が小さい」の反省）。持ち物を頭より上に上げない（上げると その分 体と顔が小さく描かれる）
- 戦闘では絵の下 約3分の1が仲間の帯に隠れるので、顔・手・持ち物は上の3分の2に。幅÷高さは 1.0〜1.15
- 強さは シシオウ ＜ カバロン ＜ ユキオサ ＜ ミケオンド（今のカバロンはシシオウより弱く見える）
- 見本は今の自分の絵の1枚だけ（衣装と色を引き継ぐ）。前の失敗（ユキオサを見本に付けたら体つきが写った）を避ける
- **腕のない絵（`-noarms`）は作らない**。腕が体と重なる構図なので、腕は動かさず、攻撃のときは体ごと前へ飛び出す動きになる（シシオウ v2・エイゴンと同じ。`art.json` の `arms` を外す）。1体3枚（ふつう・目閉じ・やられた顔）

## 1. カバロン（エリア4、果物の島）

- **2回目の結果（2026-12-13）**：いそ「本気で太鼓を叩きすぎ。もっとワイワイしている感じに」。3回目は、島のパーティーで片足で跳ねて踊り、太鼓を軽く鳴らし、もう一方のばちを振って「みんな来い」とウインクする文にした（スレッドで渡した。採用したら下の文と差し替える）

- Gemini：**新しいチャット**。添付は今の絵 `content/art/raw/kabaron.jpg` の1枚だけ（衣装と色の見本）
- 保存する名前：`content/art/raw/kabaron-v2.jpg`

**1回目の文（跳びながら太鼓を打つ）は失敗**（2026-12-13、いそ「太鼓を叩いているように見えない」。太鼓が腰で横向きになり、ばちが面に当たっていなかった）。太鼓を体の前にかかえ、面を上・手前に向け、ばちの先が面に当たった瞬間を書いた2回目の文：

```
Use the attached image ONLY as a reference for the drawing style, the colors and the outfit of this character. Draw a completely new picture of the same character: do NOT copy its pose, its proportions or its camera angle.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: a big, strong hippo drummer, the boss of a tropical fruit island, playing his drum with all his power. He must look POWERFUL, joyful and full of energy. Cheerful and friendly, never scary.
Drum: one big round drum hangs in front of his belly from a strap over his shoulder, tilted so that its round drum head faces up and toward the viewer, clearly visible.
Pose: a dynamic three-quarter view, body turned to one side, NOT facing straight to the front and NOT symmetrical. He stands in a wide, low stance like a sumo wrestler, one foot stamping down, his body leaning forward over the drum. His near arm brings a drumstick down hard so that its tip is touching the center of the drum head right now, at the moment of the beat. His other arm is pulled back at shoulder height with the second drumstick, ready to strike next. Both drumsticks clearly point at the drum.
Camera: slightly low angle, strong foreshortening. The drum, the near hand and the head are closest to the viewer and the largest.
Head: big and dominant, the head takes up about 40% of the picture. A huge, happy, wide-open laughing mouth with two small rounded tusks, bright shining eyes with dark pupils and white highlights, eyes looking at the viewer.
Body: heavy and strong, a big round belly but powerful arms and thick legs. Not a mascot costume.
Outfit: keep his outfit from the attached image (the red vest with gold trim, the hibiscus flower lei, the gold arm bands, the gold belt and the green leaf skirt, the basket of tropical fruit on his head).
Strength level: the guardian of the fourth area of a sixteen-area adventure, a little mightier and bigger-looking than the third area's guardian, a fierce lion king.
Overall silhouette: about as wide as it is tall (no wider than 1.15 times its height). The head, the face, the drum and the hands are in the upper two thirds of the figure; nothing is raised higher than the top of the head. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear; shade white or cream parts with warm cream.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no dust, no effects, no other objects.
```

## 2. ユキオサ（エリア5、雪山の村）

- **2回目の結果（2026-12-13）**：いそ「構図が好きでない。顔をもっとかっこよく、シベリアンハスキーのように」。**犬の種類をハスキーに変えた**（物語は「提灯を持つ大きな老犬」としか書いていないので影響なし。monster-roster.md の1か所を直した）。目は青を避けて金色。3回目は、堂々と歩いて現れ、提灯を低く下げ、片手でマフラーをつかむ文にした（スレッドで渡した。採用したら下の文と差し替える）

- Gemini：**新しいチャット**。添付は今の絵 `content/art/raw/yukiosa.jpg` の1枚だけ（衣装と色の見本）
- 保存する名前：`content/art/raw/yukiosa-v2.jpg`

**1回目の文（吹雪の向かい風で提灯を突き出して呼ぶ）は失敗**（2026-12-13、いそ「誰かを呼んでるの？ 物語を変に意識しなくてもいい」）。挑戦者を迎え撃つ構えにした2回目の文：

```
Use the attached image ONLY as a reference for the drawing style, the colors and the outfit of this character. Draw a completely new picture of the same character: do NOT copy its pose, its proportions or its camera angle.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: a big old St. Bernard dog, the chief and guardian of a snowy mountain village, ready to face a challenger. He must look STRONG, dignified and reliable, like a legendary mountain guardian, wise and kind. Never scary.
Pose: a dynamic three-quarter view, body turned to one side, NOT facing straight to the front and NOT symmetrical. He stands firmly in a wide, braced stance, leaning slightly forward with his shoulders squared, like a strong guardian blocking the mountain path. His near arm holds the glowing paper lantern out in front of him at chest height, toward the viewer, its warm light falling on his face. His other paw is a big clenched fist held in front of his chest, ready. His long scarf and the hem of his quilted coat flutter in the mountain wind.
Camera: low angle looking slightly up at him, strong foreshortening, so he looks big and mighty. The lantern, the near paw and the head are closest to the viewer and the largest.
Head: big and dominant, the head takes up about 40% of the picture. He looks straight at the viewer with a confident, kind, determined grin, thick eyebrows slightly lowered, a strong jaw.
Body: big, broad and sturdy, a powerful old dog with thick shoulders and big paws. Not a mascot costume.
Outfit: keep his outfit from the attached image (the red quilted coat with gold trim, the long cream knitted scarf, the small wooden barrel hung at his neck, the brown boots, the paper lantern).
Strength level: the guardian of the fifth area of a sixteen-area adventure, more imposing and powerful-looking than the fourth area's guardian, a big hippo drummer.
Overall silhouette: about as wide as it is tall (no wider than 1.15 times its height). The head, the face, the lantern and the hands are in the upper two thirds of the figure; nothing is raised higher than the top of the head. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear; shade white or cream parts with warm cream.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no dust, no snow, no effects, no other objects.
```

## 3. ミケオンド（エリア6、お祭りの町）

- **結果（2026-12-13）**：いそ「違和感ない」。`mikeondo-v2.jpg` として採用（2048×2048、幅÷高さ 1.04、顔・扇子・鈴は上の3分の2、青みなし）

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

## 6. 1から考え直し（2026-12-13）

カバ（3回）・アシカ・オオコウモリ（顔が小さく、大きくすると崩れた）・ゾウ、犬（ハスキー・四つ足）が どれもうまくいかず、いその指示で「エイゴンとシシオウのエッセンスで2体を考え直す」ことにした。

**エイゴン・シシオウがうまくいった理由**：①ひと目で分かる形の動物（ひし形と尾、たてがみ） ②役の衣装は少なく大きく ③振り回す目印の道具が1つ（いかり、杖） ④攻めている瞬間・斜め・低いカメラ・手前を大きく ⑤かっこよさ先、かわいさ後
**つまずいた理由**：四つ足で立つ・歩く形（横向きや正面の置物になりやすい）、顔の小さい動物、同じチャットの「編集」で比率やポーズを変えようとしたこと（編集は元の形を守るので、比率・ポーズを変えるときは新しいチャットで描き直す）。1回で4枚出してもらう1行（`Give me 4 different versions ...`）を足すと選べる

**案（スレッドで渡した。どちらも採用。オオカミは 6.1、トリケラトプスは 6.2）**：エリア4＝トリケラトプス（えりに花と果物、頭を下げて突進）、エリア5＝二本足の老いた白オオカミの長（提灯の杖を振り抜く、腰に小樽。採用なら story.md 5章の「大きな老犬」を「老いた白オオカミ」に直す）。どちらも見本は shishiou-v2.jpg

### 6.1 エリア5 ユキオサ：採用（2026-12-13）

二本足の老いた白オオカミの長を採用（いそがカードで「このまま採用」）。`yukiosa-v2.jpg`・`-v2-blink.jpg`・`-v2-defeated.jpg` の3枚を PC の content/art/raw と プロジェクトファイル art/raw/ に置いた（コミット済み）。2048×2048、幅÷高さ 1.03、体に青みなし、光の輪なし。目閉じ・やられ顔は 4章の文のまま、顔の外はほぼ動いていない。胸がはだかで、年寄りより若い戦士に見えるが、いその判断でそのまま。story.md 5章と monster-roster.md の姿も直した（首の小樽 → 腰の小樽）。

使った文（新しいチャット、見本は `shishiou-v2.jpg`。4枚のうち1枚を いそが選んだ）：

```
Use the attached image ONLY as a reference for the drawing style, the line quality, the shading and the dynamic energy. Draw a completely different character: do NOT copy the lion, its clothes, its crown or its pose.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: an old white wolf, the chief and guardian of a snowy mountain village, a legendary warrior-sage who has walked the blizzards for a hundred years. He must look COOL, powerful, wise and sacred, like the main boss on the cover of an adventure game. Kind at heart, never scary, no blood.
Body: a tall wolf standing on two legs with a real wolf build: broad shoulders, a deep chest, strong arms, a lean waist. A thick, flowing mane of silver-white fur around the neck and shoulders, long white eyebrows and a long white chin ruff that show his great age. Pure white and pale silver fur, shaded with warm cream and warm gray.
Outfit (few and bold): a heavy deep-crimson cloak with a thick fur collar and gold trim, flying dramatically behind him; simple dark leather bracers with gold rings; a braided crimson-and-gold sash with a small wooden barrel hanging at the hip.
Signature item: a long, dark wooden staff with gold rings, with a glowing paper lantern hanging from a hook near its tip.
Pose: a dynamic three-quarter view, body twisted, NOT facing straight to the front and NOT symmetrical. He stands in a low, wide fighting stance, one knee bent deep in front, and swings the lantern staff across his body in a wide, powerful arc, the lantern swinging out on its hook and trailing warm light, the cloak whirling around him. His free hand is open and raised in front of his chest, claws out, ready.
Camera: low angle looking up at him, strong foreshortening. His head, the mane, his near hand and the lantern are closest to the viewer and the largest.
Head: big and dominant, the head with the mane takes up about 40% of the figure height. Sharp, narrow, shining golden amber eyes under the long white brows, a confident, fierce half-smile with one fang showing, mouth almost closed, ears upright.
Strength level: the guardian of the fifth area of a sixteen-area adventure, clearly mightier than the lion king in the attached image.
Overall silhouette: a strong diagonal shape, about as wide as it is tall (no wider than 1.15 times its height). The head, the face, the hands and the lantern are in the upper two thirds of the figure; the top of the staff is not higher than the top of his ears. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear; shade the white fur with warm cream and warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, the same color right up to the edges of the character. No glow or halo around the character, no gradient, no floor, no cast shadow, no dust, no snow, no effects, no other objects.
Give me 4 different versions of this picture, each with a slightly different pose and camera angle.
```

戦いの構えの絵に、目閉じ（にっこり）・やられ顔をのせると、1枚で見ると ちぐはぐに見える。ゲームでは目閉じは一瞬のまばたき、やられ顔は倒れる演出の中で出るので問題ない（ミケオンド・シシオウも同じ）。

### 6.2 エリア4 カバロン：トリケラトプスで採用（2026-12-13）

えりに花と果物を飾ったトリケラトプスを採用（いそ「最初のやつでいい」）。`kabaron-v2.jpg`・`-v2-blink.jpg`・`-v2-defeated.jpg` の3枚を PC の content/art/raw と プロジェクトファイル art/raw/ に置いた（コミット済み）。2048×2048、体に青みなし、光の輪なし。幅÷高さは 0.91 と少し縦長（目安 1.0〜1.15）だが、戦闘での大きさ（`BOSS_FRAMING`）で合わせる。目閉じ・やられ顔は 4章の文のまま、顔の外は動いていない。

試して見送ったこと：笑顔が人なつっこすぎるので「頭を下げて突進・険しい顔」に編集 → ポーズまで変わり、頭を下げて止まった置物になった。次に「ポーズはそのまま、顔だけ険しく」 → 眠そうなしかめ面で中途半端。果物の島の陽気なぬし（物語 4章「いちばん笑っていた場所」）には、最初の笑顔の絵が合うと判断。名前は いそがカードで「トロピケラ」に決めた（2026-12-13）。story.md・monster-roster.md は直した。保存名 `kabaron-v2*` と `id` の kabaron はそのまま（画面の名前だけ変える）。ほかの絵の記録に残る「カバロン」は当時の名前。

使った文（新しいチャット、見本は `shishiou-v2.jpg`。4枚のうち1枚を いそが選んだ）：

```
Use the attached image ONLY as a reference for the drawing style, the line quality, the shading and the dynamic energy. Draw a completely different character: do NOT copy the lion, its clothes or its pose.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: a big triceratops, the cheerful king of a tropical fruit island, who loves fruit and parties more than anything. He must look COOL, POWERFUL and bold, like the main boss on the cover of an adventure game, with a mischievous charm that kids will love. Never scary.
Anatomy: a real triceratops on four strong legs: a huge round bony frill behind the head, two long brow horns and one short nose horn, a parrot-like beak, a heavy body and a thick tail. Warm sunset-orange skin with darker reddish-brown stripes and a cream belly.
Decorations (few and bold): the frill is decorated like a festival float with a ring of big red and yellow hibiscus flowers and a few tropical fruits (a pineapple, mangoes, bananas) tied along its edge; the horn tips are capped with gold; a hibiscus lei around the neck.
Pose: a dynamic three-quarter front view at the moment he charges toward the viewer with his head lowered and his horns pointing forward, one front foot lifted high mid-stride, the body tilted on a diagonal, the tail swinging up behind. NOT from the side, NOT facing straight to the front, NOT symmetrical.
Camera: low angle, close, strong foreshortening. His head, the big decorated frill, the horns and the lifted front foot are closest to the viewer and fill most of the picture; his body and tail are smaller behind the frill.
Face: big, shining amber eyes with white highlights under strong brows, a wide, confident, mischievous grin on the beak, looking straight at the viewer. Easy to read even when very small.
Strength level: the guardian of the fourth area of a sixteen-area adventure, a little bigger and mightier-looking than the third area's guardian, the lion king in the attached image.
The head with the frill is about half of the figure height. Overall silhouette: about as wide as it is tall (no wider than 1.15 times its height). The face, the horns and the frill are in the upper two thirds of the figure. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its decorations.
Background: one flat, solid, pure blue color (#0050FF) only, the same color right up to the edges of the character. No glow or halo around the character, no gradient, no floor, no cast shadow, no dust, no effects, no other objects.
Give me 4 different versions of this picture, each with a slightly different pose and camera angle.
```
