# エリア7 からくり工場 の絵の指示文（`factory`）

- 使い方・共通の決まりは [README.md](README.md)。顔ぶれ（名前・弱点・得意）は [../../monster-roster.md](../../monster-roster.md) の「エリア7」の表。ここの名前はすべて仮
- 主な色（3体1枚の組の中で重ならないように決めた。下の2組は 2026-12-17 に並びを入れ替える前の順）：灰白と真ちゅう／金茶と銅／こげ茶と黄 → 茶とオレンジ／白と茶と真ちゅう／茶と赤さび色 → 黄と茶と黒／灰と銅／こげ茶と鉄
- 緑の背景（#00FF00）で作る絵：なし（すべて青の背景）
- 枚数：ザコ 3枚×2（目閉じは一括）、ぬし 4枚、レア 2枚、背景 7枚

## 完成（2026-12-17）

17枚すべてそろった（戦闘の背景は作らない。下の 4-1）。ブランチ `art/factory-raw` の `content/art/raw/` に置いてコミットした。**manifest 未登録**。取り込み（manifest への登録・`clipX` の測定・目の範囲）は、エリア7を入れるマイルストーン（M26）で行う（[../../area-howto.md](../../area-howto.md) の 1章）。大きさは、ザコ・道・窓が 2576×1449 か 1449×2576、ぬし・レアが 2048×2048。

| 種類 | 保存名 | メモ |
|---|---|---|
| ザコ | `zako-factory-1`・`-blink` | スパナビー・カラクリヌ・トロッカピ（いちばん弱い組。顔ぶれ表の並びを入れ替えた）。キノコンを見本にした前の文の版。犬の顔は「こわい」の指摘で、丸い目・口を少し開けた笑いに直した。目閉じは「ふつうのまばたき」の文で作り直した版（ビーバーの口が変わらないもの） |
| ザコ | `zako-factory-2`・`-blink` | ネジチュー・ハムギア・ホリモグ（真ん中の組）。エリア6の1組目を見本にした作り直し。目閉じでハムスターの眉が消えたので、同じチャットで戻した |
| ザコ | `zako-factory-3`・`-blink` | クレーキリン・ジョウキサイ・テツギュウ（いちばん強い組）。エリア5の3組目を見本にした4回目。エリア5の組より少し写実寄り（いその判断で採用）。湯気の端の青を直した |
| ぬし | `takumin`・`-blink` | 2回目の文（1回目は Gemini に断られた）の、肩の高さでハンマーを構える版。幅÷高さ 1.02、ハンマーの頭は上の3分の1。目閉じは目のまわりだけが違う。腕のない絵・やられた顔は作らない |
| レア | `rare-factory`・`-blink` | 金の光のふちあり（光は青い背景の上なので、取り込みで `glow` を測る） |
| 背景 | `bg-battle-factory-lair` | ぬし戦の工房（昼の青空の丸窓）。ぜんまいの鍵を消す編集をした版 |
| 背景 | `field-factory-1`〜`4` | 門・工場の中・鉱山のトンネル・昼の時計塔。4枚目は、すみかに合わせて昼にした（いその決定） |
| 窓 | `sheet-factory` | 四隅の歯車の飾りが、枠の内側に少し入っている（切る位置で測る） |

物語の1枚絵（同じブランチ）：`story-festival-lantern`（6章の終わり）、`story-factory-box`（7章の終わり。上から見下ろす構図。ふたの地図が厚みのある板に見える点は、M26 のセッションで物語の側の扱いを相談中）。まばたきの作り直し：`yukiosa-v2-blink-2.jpg`・`bunbun-blink-2.png`・`zako-ruins-3-blink-2.jpg`・`zako-fruit-3-blink-2.jpg`（M25 の P2）。

## 1. ザコ（3体ずつ1枚。目を閉じた絵も一括で出る）

どれも **新しいチャット**で作る（見本は各節に書いた前のエリアの同じ組の1枚。2026-12-17 にキノコンから替えた）。2枚出たら、1枚目を `zako-factory-<番号>`、2枚目（目を閉じた絵）を `zako-factory-<番号>-blink` で保存する。

### 1-1. スパナビー・カラクリヌ・トロッカピ（`zako-factory-1`。左から `spanabi` `karakurinu` `torokkapi`）

**並びを入れ替えた（2026-12-17、いその決定）**：ビーバー・犬・カピバラの組（下の文で作った前の版を採用。犬の顔は「こわい」の指摘で直した版）のほうが幼く見えたので、いちばん弱い1組目にし、ネズミたちの組を2組目にした（顔ぶれ表の注記）。この節の下の「作り直した」の文で作った版（2回目）は、かわいさが削られたので採らなかった。前の版を作った文は、コミット a156644 の area07.md の 1-2。

**作り直した（2026-12-17、いその指摘）**：エリアが進んでも強そうにならず、エリア4〜6のザコと同じくらい幼く見えた（前の版の絵はコミットの履歴に残る）。見本を**前のエリアの同じ組の1枚だけ**にし、「この絵と同じ描き方で、少し強く大人びて」と頼む。1-3 で試して決めた（キノコンと2枚にすると Gemini がキノコンの絵柄を使わず、「大人の・巨大な」の言葉で写実に寄った。「写実的な体つき・小さい目」と書いた版は、図鑑の動物の絵になった）。

**新しいチャット**で、`zako-festival-2.jpg`（エリア6の2組目）1枚だけを添付する。

```
Draw a new image in exactly the same art style as the attached image: the same outline thickness and warm dark-brown line color, the same rounded, slightly simplified cartoon shapes, the same eye style with a white highlight, the same rich warm colors, soft cel shading and painterly texture. It must look like it belongs to the same game as the attached monsters. Do not make it more realistic than the attached image. Do not copy the attached animals or their poses. Ignore the background color of the attached image.
A character sheet of three different original monsters from a friendly clockwork factory for a kids' RPG, side by side in one wide horizontal 16:9 image. Some are living animals with a fun twist from this place, and one is an animal-shaped clockwork machine, exactly as written below. Never an everyday object with a face. Every monster has the correct number of legs and arms for its animal shape, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, at the same scale. Give each monster its own pose, body direction and silhouette. The monsters must not touch or overlap, and no part of a monster (tails, tools, wheels) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
They are grown-up and look a little stronger and more confident than the monsters in the attached image, but just as friendly and appealing: no baby faces, no blush on the cheeks, a small, sure smile.
Left: a beaver with warm brown fur, a strong flat tail and big orange front teeth, wearing a leather tool pouch on a belt, turned to the left, holding up a big brass wrench ready to work, clever and confident.
Center: an animal-shaped clockwork machine in the shape of a sturdy guard dog, its whole body built from polished brass plates, dark wood and round rivets, with a small round glass window on its chest showing turning gears inside, friendly dark eyes (not glowing lamps, no lens rings), a smooth muzzle without jaw seams, facing the front in an alert guarding stance, tail up. No wind-up key, no fur.
Right: a capybara with reddish-brown fur riding in a small rusty-red mine cart with iron wheels, turned to the right, the cart rolling forward, calm and unshakable.
They are the middle monsters of this area: a little bigger and better equipped than the first group, never scary.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut). Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-2. ネジチュー・ハムギア・ホリモグ（`zako-factory-2`。左から `nejichu` `hamugia` `horimogu`）

**並びを入れ替えた（2026-12-17）**：もとは1組目。下の文（エリア6の1組目を見本にした作り直し）で作った版を、2組目として採った。

**作り直した（2026-12-17、いその指摘）**：エリアが進んでも強そうにならず、エリア4〜6のザコと同じくらい幼く見えた（前の版の絵はコミットの履歴に残る）。見本を**前のエリアの同じ組の1枚だけ**にし、「この絵と同じ描き方で、少し強く大人びて」と頼む。1-3 で試して決めた（キノコンと2枚にすると Gemini がキノコンの絵柄を使わず、「大人の・巨大な」の言葉で写実に寄った。「写実的な体つき・小さい目」と書いた版は、図鑑の動物の絵になった）。

**新しいチャット**で、`zako-festival-1.jpg`（エリア6の1組目。背景は緑だが無視させる）1枚だけを添付する。

```
Draw a new image in exactly the same art style as the attached image: the same outline thickness and warm dark-brown line color, the same rounded, slightly simplified cartoon shapes, the same eye style with a white highlight, the same rich warm colors, soft cel shading and painterly texture. It must look like it belongs to the same game as the attached monsters. Do not make it more realistic than the attached image. Do not copy the attached animals or their poses. Ignore the background color of the attached image.
A character sheet of three different original animal monsters from a friendly clockwork factory for a kids' RPG, side by side in one wide horizontal 16:9 image. Each one is a real animal with a fun twist from this place, not an object with a face. Every animal has the correct number of legs and arms for its kind, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, at the same scale. Give each monster its own pose, body direction and silhouette. The monsters must not touch or overlap, and no part of a monster (tails, tools, wheels) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
They are grown-up and look a little stronger and more confident than the monsters in the attached image, but just as friendly and appealing: no baby faces, no blush on the cheeks, a small, sure smile.
Left: a mouse with light gray and white fur and a long tail, carrying a big shiny brass hex nut on its back like a backpack with leather straps (no wind-up key), walking on tiptoe with its arms out for balance, turned to the left, alert and curious.
Center: a golden hamster running hard inside a small brass gear-shaped running wheel, facing the front, focused and determined.
Right: a mole with dark brown velvety fur and big pink digging paws, a yellow hard hat with a small lamp, and brass goggles pushed up on the hat (not over its eyes), turned to the right, holding a small pickaxe over its shoulder (no drill), steady and sure.
They are the weakest monsters of this area: the lightest bodies and the least gear, but still grown-up and capable, never scary.
Do not use any blue, cyan or purple colors on the monsters. Shade white or pale fur with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut). Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

### 1-3. クレーキリン・ジョウキサイ・テツギュウ（`zako-factory-3`。左から `kurekirin` `joukisai` `tetsugyu`）

**作り直した（2026-12-17、いその指摘）**：前の文（キノコンを見本に「Strength level」の1文だけ）で作ると、3体とも子どもの動物に見え、エリア5の強い組より幼かった。2回目（キノコン＋強さの見本、「写実的な大人の体つき・小さい目」）は図鑑のような写実の絵になり、3回目（「2枚目と同じアニメ調」）もまだ写実寄りだった。4回目に、見本を `zako-snow-3.jpg` 1枚だけにして下の文で作り、湯気の端の青を直して採った（キリンが木箱を吊る・歯車のよろいのサイ・よろいのバイソン）。エリア5の組より少し写実寄りだが、強さは出ていて、いその判断で採用。サイ・バイソンの「頭を下げる」構えは出なかった。

**新しいチャット**で、`zako-snow-3.jpg`（エリア5の3組目）1枚だけを添付する。湯気の端が青く透けたら、同じチャットで「Only change the steam cloud ... solid, opaque warm white and cream ... Remove the faint, see-through blue part」と直す。

```
Draw a new image in exactly the same art style as the attached image: the same outline thickness and warm dark-brown line color, the same rounded, slightly simplified cartoon shapes, the same eye style with a white highlight, the same rich warm colors, soft cel shading and painterly texture. It must look like it belongs to the same game as the attached monsters. Do not make it more realistic than the attached image. Do not copy the attached animals or their poses.
A character sheet of three different original monsters from a friendly clockwork factory for a kids' RPG, side by side in one wide horizontal 16:9 image. Some are living animals with a fun twist from this place, and one is an animal-shaped clockwork machine, exactly as written below. Never an everyday object with a face. Every monster has the correct number of legs for its animal shape, and no extra limbs. Divide the image into three equal columns and put exactly one monster in the center of each column. Each monster is full body, about 75% of the image height, at the same scale. Give each monster its own pose, body direction and silhouette. The monsters must not touch or overlap, and no part of a monster (tails, horns, hooks, steam) may cross into the next column; leave a wide gap of empty background (at least 8% of the image width) between them and around the edges.
They are grown-up and look a little stronger and more confident than the monsters in the attached image, but just as friendly and appealing: no baby faces, no blush on the cheeks, a small, sure smile.
Left: a tall giraffe with yellow-and-brown patches, wearing a yellow hard hat, a riveted brass collar on its long neck with a short chain and a big iron crane hook, and the hook is lifting a wooden crate off the ground. It stands proud and steady, turned to the left.
Center: an animal-shaped clockwork machine in the shape of a big rhino, its whole body built from dark iron plates with brass trim and round rivets, a short copper chimney on its back puffing a small cloud of pure white steam, a brass horn, pistons at its knees, friendly amber eyes (not glowing lamps). Three-quarter view, charging forward with its head lowered and the horn pointing ahead, one front leg lifted. No fur, no skin.
Right: a big bison with dark brown shaggy fur and a beard, its shoulders and back covered with riveted dark iron plate armor, turned to the right, head lowered with its curved horns pointing forward, pawing the ground with one front hoof.
They are the strongest small monsters of this area: big bodies and plenty of gear, bold shapes and strong silhouettes, never scary.
Do not use any blue, cyan or purple colors on the monsters or the steam. Shade white things with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, everywhere around and between the monsters. No gradient, no floor, no cast shadow, no dividing lines, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut). Everything else in the second image (characters, poses, sizes, positions, colors, background) must stay exactly the same as the first.
```

## 2. ぬし：タクミン（`takumin`・`takumin-blink`）

**書き直した（2026-12-17）**：前の文は「正面で両腕を上げて持ち物を掲げる」形（エリア4〜6 で「躍動感がない」と描き直しになった形）だったので、[boss-04-06-redraw.md](boss-04-06-redraw.md) の 6章（エイゴン・シシオウがうまくいった理由）に合わせて書き直した：ひと目で分かる形の動物（アライグマの目のまわりの黒い模様・しま模様の尾）、役の衣装は少なく大きく（革の前掛け・工具ベルト・額のゴーグル）、振り回す目印の道具が1つ（歯車の頭の大きな真ちゅうのハンマー）、得意なことをしている瞬間・斜め・低いカメラ・手前を大きく。物語（story.md 7章）では「父の道具を何でも直した職人。小箱を作る」だが、物語の場面は入れない（いその指摘 2026-12-13）。**腕のない絵とやられた顔は作らない**（README の頭、boss-04-06-redraw.md）。2枚（ふつう・目閉じ）。

**1回目の文は Gemini に断られた**（2026-12-17、「third-party content providers」。ゴーグルと道具の「かっこいいアライグマ」「アドベンチャーゲームの表紙のボス」が、有名な作品のアライグマに近いと見られたと考える）。年を取った昔ながらの職人の親方（白いまゆ毛・ほおのひげ・ねじり鉢巻き・額に上げた丸い真ちゅうの作業眼鏡）にし、「表紙のボス」の言い方をやめた2回目の文：

**新しいチャット**で、見本に `content/art/raw/mikeondo-v2.jpg`（エリア6のぬし。画風と強さの見本）1枚を添付する。4枚出たら、いそが1枚を選ぶ。

```
Use the attached image ONLY as a reference for the drawing style, the line quality, the shading and the dynamic energy. Draw a completely different, original character: do NOT copy the cat, its clothes or its pose.
Style: hand-painted digital illustration for a family storybook RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: an original character for our own game: a big, old raccoon who is the master craftsman of a friendly clockwork factory in a storybook world, the kind of old master who can fix any tool. He looks strong, proud, clever and reliable, a respected old master at work. Kind at heart, never scary.
Body: a big, sturdy raccoon standing on two legs, with broad shoulders, thick strong arms and very skillful hands with five nimble fingers. Gray-brown fur, the black mask pattern around the eyes, a big bushy tail with dark rings. He is old: bushy white eyebrows and white cheek whiskers.
Outfit (few and bold): a twisted cloth headband, old round brass work spectacles pushed up on the forehead, a thick brown leather work apron covering the chest and belly, a cream work shirt with rolled-up sleeves, a leather tool belt with a few tools.
Signature item: one huge brass hammer with a head shaped like a big gear, on a long wooden handle.
Pose: a dynamic three-quarter view, body twisted, NOT facing straight to the front and NOT symmetrical. He steps forward in a low, wide stance, one knee bent deep in front, and swings the big gear hammer down across his body in a wide, powerful arc, as if striking a giant piece of metal, his ringed tail whirling behind him, the apron flying. His free hand is open in front of his chest, fingers spread.
Camera: low angle looking up at him, strong foreshortening. His head, the near hand and the gear hammer head are closest to the viewer and the largest.
Head: big and dominant, the head takes up about 40% of the figure height. Sharp, shining dark eyes inside the black mask, under the bushy white eyebrows, a confident, wise half-smile with the mouth almost closed, ears upright.
Strength level: the guardian of the seventh area of a sixteen-area adventure, clearly mightier and more imposing than the cat in the attached image.
Overall silhouette: a strong diagonal shape, about as wide as it is tall (no wider than 1.15 times its height). The head, the face, the hands and the hammer head are in the upper two thirds of the figure; nothing is raised higher than the top of his ears. The whole character is inside the image, with a little empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the character or its gear; shade white or cream parts with warm cream and warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only, the same color right up to the edges of the character. No glow or halo around the character, no gradient, no floor, no cast shadow, no dust, no sparks, no effects, no other objects.
Give me 4 different versions of this picture, each with a slightly different pose and camera angle.
```

**目を閉じた絵**：選んだ1枚を、同じチャットの続きで添付し直して、次を貼る。保存名は `takumin-blink`。

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors and the same flat blue background. Change only the eyes: close them naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes. Keep the eyebrows, the mouth and the rest of the face exactly as they are. Not smiling curved eyes, not squeezed shut. Do not move, redraw or add anything else.
```

## 3. レア：オルゴリ（`rare-factory`・`rare-factory-blink`）

**新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン） を添付する。1体を1枚（1:1）。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
One rare, lucky monster from a friendly clockwork factory that players are excited to find: a small golden clockwork songbird (an animal-shaped clockwork machine made of polished gold metal, with tiny brass gears visible at the joints of its wings) popping up from a little open wooden music box with a shiny brass comb inside, singing happily, with a few small golden music notes floating near its beak. It looks precious like a little treasure, with a clearly visible warm golden glow outlining its whole body, a soft golden shimmer on its fur, feathers or scales, and 8 to 12 bigger, brighter golden sparkles floating close around its body. Rare monsters stay small, cute and delicate in every area. It has the correct number of legs, arms and wings for the bird shape it is based on.
Full body, centered, about 70% of the image height, with empty space around it. Square 1:1 image.
Do not use any blue, cyan or purple colors on the monster. Shade white or pale fur and feathers with warm cream and light warm gray, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut). Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

## 4. 背景（7枚）

### 4-1. 戦闘の背景（`bg-battle-factory`）

**作らない（2026-12-17、いその決定）**：M25 の P6 で、ザコ戦の背景は直前に歩いた道の絵を使うことになった。戦闘の背景が今も使われるのは、負け・ステージクリアの画面の暗い下敷きと、道の絵が無いときの予備だけなので、エリア7（と、これから先のエリア）では作らない。**M26 への申し送り**：負け・ステージクリアの画面の下敷きと予備を、道の絵（4枚目など）で代える。森〜お祭りのエリアもそろえるかは、M26 の計画で決める。下の文は使わない。

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same camera height and the same layout as the attached image, but inside a big, friendly clockwork factory hall. A wide open wooden floor in the center, big brass gears turning on the walls, copper pipes with small puffs of white steam, conveyor belts with wooden crates on both sides, warm hanging lamps, tall windows with warm daylight. Vertical 3:4 image. The ground line is at about 65% from the top. Keep the center empty because a monster will stand there. No characters, no creatures, no text.
```

### 4-2. ぬし戦の背景（`bg-battle-factory-lair`）

新しいチャット、見本 `content/art/raw/bg-battle-forest.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The master craftsman's great workshop, seen from eye level: a huge wooden workbench with tools on one side, half-built clockwork toys and puzzle boxes on shelves, a giant round gear-shaped window at the back with warm light, hanging lamps and copper pipes. Vertical 3:4 image, the same camera height and the same layout as the attached image. An open stage in the center where a big monster will stand, so keep the center empty. The ground line is at about 65% from the top. Exciting, a little mysterious at most, never scary. No characters, no creatures, no text, no letters.
```

### 4-3. フィールド1（`field-factory-1`）

**文を書き直した（2026-12-17）**：4-3〜4-6 は、エリア6で分かった「テーマの小物を多めに・道の左右を囲まない」（README）に合わせて、物を足した。ザコ戦の背景にもなる（M25 の P6）。

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A sunny morning at the factory gate, open and airy (do not wall in the sides of the path, do not frame the image with big trees). The cobblestone path leads straight ahead through a wide, open iron gate decorated with big brass gears and rivets. Beyond it, a friendly town of red brick factory buildings with tall chimneys puffing soft white steam, copper pipes running between the roofs, a big slowly turning waterwheel by a small canal on one side. Near the path: a few stacked wooden crates, a brass street lamp, a small cart full of gears, barrels, a patch of grass and small flowers. A clear blue sky with soft white clouds and warm sunlight. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-4. フィールド2（`field-factory-2`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. Inside a huge, bright factory hall with tall windows and warm daylight, open and airy (do not wall in the sides of the path). The path runs straight ahead between long, low conveyor belts on both sides carrying wooden crates, brass gears and little clockwork parts. Big brass machines with slowly turning gears and wheels stand a little farther back, copper pipes with small puffs of white steam, gauges and levers, hanging warm lamps, a high wooden roof with skylights. In the distance, a wide doorway opens to the sunny outside. Cheerful and busy, never dark. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-5. フィールド3（`field-factory-3`）

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. A warm, friendly mine tunnel, not dark or scary: the path runs straight ahead beside a pair of mine-cart rails, under sturdy wooden beams. Warm hanging lanterns light the rocky walls, with small sparkling crystals and veins of gold in the rock. A few mine carts full of shiny ore stand on the rails, wooden buckets, a pickaxe and a shovel leaning on a beam, a small brass pump. At the far end, a big round tunnel exit glows with bright daylight and green outside. Open and airy (keep a wide space around the path). Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-6. フィールド4（`field-factory-4`）

**昼にした（2026-12-17、いその決定）**：前は夕方の空だったが、ぬし戦の背景（親方の工房）の窓の外が昼の青空なので、道4から すみかに入ると時刻が戻って見える（M26 のセッションの指摘）。

新しいチャット、見本 `content/art/raw/field-forest-1.jpg`。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail).
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
The same first-person view as the attached image: the same camera, the same width and shape of the path, and the vanishing point at the same position (about 50% from the top, center). Vertical 9:16 image. Bright daytime: the path leads straight ahead to a tall clock tower workshop at the top of a gentle slope, the last stop before the master craftsman's home, open and airy (do not wall in the sides of the path, do not frame the image with big trees). The tower is red brick and wood, with warm windows, a big round clock face without numbers, big brass gears and copper pipes on its walls and a little white steam from its chimneys. Around the path: brass street lamps, a small bridge over a canal, a few crates and barrels, a little garden with flowers, a row of small workshop houses with gear signs (no letters) far to the sides. A clear blue sky with soft white clouds and warm sunlight. Keep the bottom third simple (only the path and the ground) because game buttons will cover it. No signpost, no characters, no creatures, no text.
```

### 4-7. エリアの窓（`sheet-factory`）

新しいチャット、見本 `content/art/raw/title.png`。

```
Use the same art style and color mood as the attached image (warm storybook fantasy, hand-painted look, soft cel shading, warm dark-brown outlines).
Create one empty decorative window panel for a game menu, themed as a clockwork factory. Very wide horizontal image, aspect ratio 2:1 (for example 2048 x 1024). The panel fills almost the whole image, with only a thin empty margin around it.
The panel: a rounded rectangle board with a THIN frame. The left and right sides of the frame are thin, straight poles, each only about 3% of the image width. The top and bottom sides are also thin poles, each about 6% of the image height. The straight middle parts of all four poles are plain smooth brass pipes with small rivets at a few places, with no objects on them. Put the decorations only at the four corners, and keep each one compact (within about 12% of the image width and 20% of the image height from its corner): a few interlocking copper and brass gears on the two top corners, and a small brass wrench and a few bolts on the two bottom corners (no insects or animals). A small golden gear emblem sits at the top center of the frame; keep it small and low (it sticks up no more than about 5% of the image height).
The inside of the panel (about 92% of the width and 80% of the height) is a calm, very dark surface like dark warm iron-brown metal, with a very soft texture and a faint warm light from the top, mostly plain and even, because white text and buttons will be placed on top of it. Do not put any objects, patterns, text, letters or symbols inside the panel.
Use only brass, copper, dark iron brown, gold and cream. Do not use any blue or cyan in the panel.
Background outside the panel: one flat, solid, pure blue color (#0050FF) only. No gradient, no scenery, no soft shadow or glow on the background, no other objects, no text, no watermark.
```
