# v1.0 のモンスターと背景の絵の指示文（エリア4のレア、エリア5〜16）

> **「やられた顔」は作らない（2026-12-14）**：勝った瞬間の ぬしは、いつもの顔で出す（[boss-yield-face.md](boss-yield-face.md) も使わない）。4章からの ぬしに、負けたときの絵は要らない。各エリアの文書にある「やられた顔」の指示文は使わない。

顔ぶれ表 [../../monster-roster.md](../../monster-roster.md)（16エリア176種）と、物語 [../../story.md](../../story.md) の12章（ぬしの役）をもとにした、そのまま Gemini に貼れる指示文。決まりは [../prompts-v0.3.md](../prompts-v0.3.md)（1.5 強さ、4.5 エリア4で分かったこと）を引き継ぐ。名前はすべて仮（絵には描かない）。

## ファイル

| ファイル | エリア | 保存名のエリアの部分 | ぬし |
|---|---|---|---|
| [area04.md](area04.md) | 4 果物の島（レアのハナドリだけ） | `fruit` | （済み） |
| [boss-02-ray.md](boss-02-ray.md) | 2 のぬしの入れ替え（オオダコン → エイゴン。いその決定 2026-12-12）。**完了**（絵3枚をゲームに入れた） | — | — |
| [boss-02-03-redraw.md](boss-02-03-redraw.md) | 2・3 のぬしの描き直し（オオダコンの顔を可愛く・シシオウの頭を大きく迫力ある構図に。いその指摘 2026-12-12）。**完了**（シシオウはゲームに入れた。オオダコンはエイゴンに入れ替えた） | — | — |
| [boss-04-06-redraw.md](boss-04-06-redraw.md) | 4〜6 のぬしの描き直し（カバロン・ユキオサ・ミケオンドの構図を、躍動感のある形に。いその指摘 2026-12-13。カバロンはトリケラトプスの「トロピケラ」に、ユキオサは白オオカミに変えた）。**絵9枚がそろった**（コミット済み。ゲームにはエリアのマイルストーンで入れる） | — | — |
| [defeated-01-04.md](defeated-01-04.md) | 1〜4 のぬしのやられた顔の差し替え（クマゴン・オオダコン・シシオウ・カバロン。**差し替え済み** 2026-12-11、未コミット） | — | — |
| [prologue.md](prologue.md) | プロローグの紙芝居5枚（M22 の D5。2026-12-13 に指示文だけ書いた。絵はまだ） | `prologue-1〜5` | — |
| [training.md](training.md) | 修行の子（金のひな3段。M20 の D7。**完成** 2026-12-11、6枚。未コミット） | `training1〜3` | — |
| [area05.md](area05.md) | 5 雪山の村（**完成** 2026-12-11、19枚。未コミット） | `snow` | ユキオサ |
| [area06.md](area06.md) | 6 お祭りの町（**完成** 2026-12-11、19枚。未コミット） | `festival` | ミケオンド |
| [area07.md](area07.md) | 7 からくり工場 | `factory` | タクミン |
| [area08.md](area08.md) | 8 星の天文台 | `observatory` | テンモン |
| [area09.md](area09.md) | 9 魔法の図書館 | `library` | ショカン |
| [area10.md](area10.md) | 10 火山の谷 | `volcano` | ゴウエン |
| [area11.md](area11.md) | 11 海の底の神殿 | `seatemple` | タマテガメ |
| [area12.md](area12.md) | 12 おもちゃの国 | `toy` | ニコペリ |
| [area13.md](area13.md) | 13 空の神殿 | `sky` | アマツバサ |
| [area14.md](area14.md) | 14 氷の城塞 | `ice` | シズカヅノ |
| [area15.md](area15.md) | 15 闇の森 | `darkforest` | シズモリ |
| [area16.md](area16.md) | 16 魔王の城 | `castle` | マオウ（**保留**：姿は物語で決める） |

## 1エリアの作り方（約19枚）

各ファイルの順に、上から貼っていけばよい。どの文も、置き換えの要らない完全な文。

1. **ザコ** 3枚（3体ずつ横に並べた 16:9）。目を閉じた絵も一括で出る（最後の1行）。`zako-<エリア>-1〜3` と `-blink`。左から顔ぶれ表の #1〜#9 の順
2. **ぬし** 4枚（1:1）：ふつう＋目閉じ（一括）→ 同じチャットで腕のない絵（`-noarms`。持ち物ごと消す）→ やられた顔（`-defeated`。全ぬし共通の文で「負けたー」と目をぎゅっとつぶった顔。ぐるぐる目なし、汗は白。2026-12-11 いその決定）
3. **レア** 1体（1:1）。金のふち光ときらめき。目閉じも一括。保存名は `rare-<エリア>`（M16 の pnpm art の名前に合わせて、取り込むときに直してよい）
4. **背景** 6枚（**戦闘の背景 `bg-battle-<エリア>` は、エリア7から作らない**。2026-12-17、いその決定。ザコ戦は道の絵を使う〔M25 の P6〕。負け・ステージクリアの画面の下敷きは道の絵で代える〔M26 で〕）。もとは7枚：戦闘（`bg-battle-<エリア>`）、ぬし戦（`-lair`）、フィールド4枚（`field-<エリア>-1〜4`。4枚目は ぬしの手前）、エリアの窓（`sheet-<エリア>`）

見本に添付する絵は、エリア2〜4と同じ（モンスター＝キノコン、ぬし＝クマゴン、戦闘・ぬし戦＝`bg-battle-forest.jpg`、フィールド＝`field-forest-1.jpg`、窓＝`title.png`）。

## 文に入れてある決まり（エリア2〜4で分かったこと）

- **目を閉じた絵は「ふつうのまばたき」で頼む**（2026-12-16、いその指摘）。前は「にっこりした弧（^^）」で頼んでいたため、鋭い目・真剣な目の子が、まばたきの一瞬だけ笑ったように見えた。目閉じの最後の1行は `where only the eyes are closed naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes (eyebrows and mouth unchanged; not smiling curved eyes, not squeezed shut).` にする（area07.md は直した。エリア8から先の文書は、使うときに同じに直す）。確かめるのは、眉・口・顔の向きが元の絵と同じ位置か（ゲームでは目の所だけを重ねるので、ずれると目が二重に見える）
- **エリアの間の強さを、前のエリアの絵と並べて確かめる**（2026-12-17、いその指摘）。エリア4〜7 のザコを並べると、強さがほとんど上がっていなかった（エリア7のザコ3は、エリア5の同じ組より幼く見えた）。Strength level の1文だけでは、目が大きく丸い「子どもの動物」になりやすい。対策：(1) ザコ・ぬしの文に「子どもではない大人の動物。ただし写実にせず、2枚目と同じ少し簡略化したアニメ調のキャラクター。目は中くらいで光の点あり、ほおの赤みなし、自信のある顔」を書く（「写実的な体つき・小さい目」と書くと、写実的な動物の絵になり、絵柄が前のエリアから離れすぎた）。(2) 2枚目の見本に、前のエリアの同じ枠の絵（ザコなら同じ番号の組、ぬしなら前のぬし）を「強さの見本」として添付し、「少なくともこれと同じくらい大人びて、少し強そうに」と書く。(3) 届いた絵は、文の決まりの照らし合わせに加えて、前のエリアの同じ枠の絵と並べて、強さが上がっているかを見る
- **ぬしは、役の衣装と飾りで格を出す**（2026-12-17、エリア8 テンモン）：体だけの動物（神獣でも）は、ザコと見分けにくく、神聖さや貫禄が出ない。衣装（肩掛け・前掛けなど）と金の飾りを「少なく大きく」書く。見本は前のエリアのぬしの絵1枚。ポーズを変えたいときは、同じチャットでも「構図を大幅に変えて、4パターン作って」と頼むと変わった。腕のない絵・やられた顔は作らない（エリア7から）
- **戦闘の背景は、エリア7から作らない**（M26 の D12）。ザコ戦は道の絵を使う
- **物語の1枚絵**：人と手は描かない（手は怖くなりやすい）。形をそろえたい物（小箱など）は、前に作った絵を見本に付ける。数（くぼみの数など）は「COUNT CAREFULLY」と書き、届いたら数える。横から見ると机の外に物がはみ出して浮いて見えやすいので、上から見下ろす構図がよい
- 前に作った目閉じの絵を作り直すときは、**新しいチャット**で目を開けた絵1枚を添付し、次を貼る。前からの絵は上書きせず、保存名に `-blink-2` を付ける：

  ```
  Edit the attached image. Keep everything exactly the same: the same characters, poses, sizes, positions, colors and background. Change only the eyes: close them naturally, as in a quick blink, with relaxed, neutral eyelids that follow the shape of the open eyes. Keep the eyebrows, the mouth and the rest of the face exactly as they are. Not smiling curved eyes, not squeezed shut.
  ```

- **見本の向き・ポーズをまねさせない**。3体の向きもそれぞれ変える
- **Strength level** の1文（prompts-v0.3.md 1.5）：5〜8 は「半分かわいく半分かっこよく」、9〜12 は「かっこよさが勝つ」（12 は陽気でも11より弱そうにしない）、13〜16 は「力強く英雄的」（16 がいちばん）。ザコの1枚目・2枚目・3枚目でも強さを書き分けた。ぬしは「前のエリアのぬしより強そう、このエリアのどのザコより大きく堂々と」
- **生き物＋その土地のひとひねり**（物に顔と手足を付けた形にしない）。手足・翼の数を書く（翼のある四つ足は「four legs and two wings」）。同じエリアで同じ動物を使わない。虫を使わない
- **機械・神話の子**（2026-12-11、いその決定。エリア7〜16 の機械6・神話9。顔ぶれ表 2章・11章 #16・#20〜#24）：3体1枚の組に動物と混ざるので、その組の共通の文を「some are living animals ..., some are animal-shaped clockwork machines or mythical creatures, exactly as written below. Never an everyday object with a face」と「the correct number of legs ... for the animal shape it is based on」に直し、1体ごとの行に「an animal-shaped clockwork machine」「a mythical creature」と書いた。機械は全身が金属・木で、毛や皮なし（No fur）。**7 は歯車・蒸気・真ちゅう（ぜんまいの鍵なし）、12 は ぜんまいの鍵・原色のブリキ**。竜（10 カザンドン・11 リュウグウ）はどちらも翼なし
- **3体1枚の組の中で主な色が重ならない**ように、各ファイルの頭に色の割り当てを書いた
- ぬしは **両腕（翼・ひれ）を体から離して高く上げ**、上半身は服で覆う（腕のない絵を作りやすくするため）
- 切り抜きの背景は **ふつうは青（#0050FF）**で、モンスター・窓に青・水色・紫を使わない。白い毛は暖かいクリームと灰で影を付ける
- **青い子がいる絵だけ、緑の背景（#00FF00）**で作り、その絵では緑・黄緑を使わない（下の「緑の背景」）

## 緑の背景（青い子を入れる。2026-12-11、いその決定）

エリア1〜4に青系の子がいなかったのは、青い背景で切り抜くために青を禁じていたから。青が似合う子を入れるため、**その子を含む絵だけ緑の背景で作る**ことにした。各エリアのファイルの頭に「緑の背景で作る絵」を書き、見出しにも **緑の背景** と付けた。

| エリア | 緑の背景で作る絵 | 青い子 |
|---|---|---|
| 5 雪山の村 | `zako-snow-2`・`rare-snow` | ツノシカ（水色の雪の結晶と襟巻き）、ギンミミ（耳の氷） |
| 6 お祭りの町 | `zako-festival-1`・`rare-festival` | ヨーヨン（青い水ヨーヨーと水色の法被）、キンギョン（水色の水の玉） |
| 8 星の天文台 | `zako-observatory-2`・`-3`・`tenmon` | ユメバク（紺と白）、ホシクジャク（青い孔雀）、テンモン（紺のローブ） |
| 9 魔法の図書館 | `rare-library` | ルミフェレ（水色に光る模様） |
| 11 海の底の神殿 | `zako-seatemple-1`・`-3`・`rare-seatemple` | エイモン（紺のエイ）、カブトザメ（青灰のサメ）、ヒカリルカ（水色のイルカ） |
| 12 おもちゃの国 | `zako-toy-3` | ブリキナイト（青と赤にぬったブリキのからくり） |
| 13 空の神殿 | `zako-sky-1` | ソラツバメ（青いツバメ） |
| 14 氷の城塞 | ザコ3枚すべて・`shizukazuno`・`rare-ice` | 氷をすべて水色で（ザコ、シズカヅノの角と杖、キラオコの冠） |
| 15 闇の森 | `zako-darkforest-1` | キツネビ（顔ぶれ表どおりの青い炎） |
| 16 魔王の城 | `zako-castle-2` | マントワシ（青いマント） |

- 同じ組の残りの2体にも緑を使わない（文に書いてある）。キノコや苔の子（クロミミのキノコなど）は、その組では暖かい黄色にした
- 背景（戦闘・ぬし戦・フィールド）は切り抜かないので、今までどおり青を使ってよい。窓はどのエリアも青の背景のまま
- できた絵で、ふちに緑がにじんでいたら「Remove the green tint from the outlines」と編集を頼む

### 取り込みの申し送り（そのエリアのマイルストーンで）

今の `pnpm art`（`scripts/lib/art-image.ts`）は**青だけを抜く**。緑の背景の絵を取り込む最初のマイルストーンで、次を足す。

- manifest の絵に `key: 'green'` を書けるようにする（書かなければ青）
- 緑のときは k = g − max(r, b) で、しきい値は青と同じ（50 未満は透けない、50〜130 でだんだん透ける）。にじみ消しは、g を max(r, b) まで下げる（青のときの b を下げる処理と同じ形）
- 光のふちを戻す処理（`keyOutGlow`、manifest の `glow`）も、今は青の背景だけが前提（「青がいちばん強い画素は光」とみなす）。`rare-snow`・`rare-festival` は緑の背景に金の光なので、ここも緑に対応させる
- テストに緑の画素の例を足す。[../../area-howto.md](../../area-howto.md) の 1章にも1行足す

## 色で気をつけるエリア

- **雪山の村（5）**：青の背景の絵では、雪や氷を白・銀・金で。水色にしたいものは緑の背景の絵にまとめた
- **星の天文台（8）・闇の森（15）**：夜の背景は紺になってもよい（背景は切り抜かない）。青の背景の黒い子は、暖かい黒に金
- **キンギョン（6）**：水の玉は水色を薄く。緑の背景の絵
- 測ってたしかめるときは、青の背景なら k = b − max(r,g)、緑の背景なら k = g − max(r,b) が 50 以上の画素が体の中にないかを見る（50 未満なら透けない）

## レアの金の光（2026-12-12、いその決定）

レアは、ひと目で「めずらしい」と分かるよう、**はっきりした金の光**をまとわせる。ハナドリ（エリア4）で試して決め、ほかのレアもそろえることにした。各エリアのレアの文は、この書き方に直してある（「a clearly visible warm golden glow outlining its whole body … 8 to 12 bigger, brighter golden sparkles」）。

作った後で光が弱いとき、または前に作ったレアに足すときは、**新しいチャットで、目を開けた絵と目を閉じた絵の2枚をこの順に添付**して、次の文を貼る（背景が緑の絵は、`flat blue background` を `flat green (#00FF00) background` に、`No blue, cyan or purple on the monster.` を `No green on the monster.` に変える。3体1枚の絵は `the character` を `the three characters` にし、`Keep clear empty background space between the three monsters: their glows and sparkles must not touch or overlap.` を足す）。

```
Edit both attached images: the first has open eyes, the second has closed eyes. Keep the character, pose, size, position, colors and the flat blue background exactly the same in both. Only add rare, magical shine: a clearly visible warm golden glow outlining the whole body, a soft golden shimmer on its fur, feathers or scales, and more golden sparkles (bigger and brighter, 8 to 12 of them) floating close around it. Add the same glow and sparkles in the same places in both images. No blue, cyan or purple on the monster. Give me the edited open-eye image first, then the edited closed-eye image.
```

- `rare-sheet`（ヨツバン・シンジュン・キラリザ）は、すでにコミットされて manifest に `clipX`・`crop` が入っている。光を足した版に差し替えるときは、取り込みのマイルストーンで `clipX`・`crop` を測り直す（光の分だけ絵が広がる）
- 修行の子（training.md）は「レアではない特別な子」なので、今の弱い金の光のまま

## 作って分かったこと（エリア5）

- **戦闘の背景は、ぬし戦の場所（長の家の中など）と別の、村はずれ・道ばたにする**。村の真ん中の広場で戦うのは不自然だった
- **フィールド4枚の構図をかぶらせない**。道の形と消失点は変えられないので、左右を大きな木で囲む枠が続きやすい。テーマの場所（温泉など）は左右いっぱいに大きく置き、「Do not frame the image with big trees on both sides」を足す
- ぬしの腕のない絵で、袖が残ることがある。袖ごと消す（`-noarms`）
- 緑の背景の絵でも、目閉じの一括はずれなく出た

## 作って分かったこと（エリア6）

- **フィールドは、テーマの小物を最初から多めに書く**。場所の名前と2〜3個の物だけだと「殺風景」になった。遠くの屋台の列・町の屋根、手前の小物（樽・ベンチ・風車・花）、空の花火などを足すと にぎやかになる（area06.md の 4-4〜4-6）。足すときも「道の左右を囲まない」を書く
- **扇子・うちわの柄に、放射状の線を使わせない**。日の丸から線が広がる柄（旭日旗に似た柄）が出たことがある。花火・青海波などの柄を指定する
- 夜の場面は「bright and warm, not dark or scary」と書き、花火や灯籠で明るくすると怖くならない

## まだ決まっていないこと

- **マオウ**（16のぬし）の姿は物語で決める（story.md 12章）。決まったら area16.md の 2 に書く
- 取り込み（manifest・clipX・pnpm art）は、そのエリアのマイルストーンで行う（prompts-v0.3.md 6.1 の手順）
