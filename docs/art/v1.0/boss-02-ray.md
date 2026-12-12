# エリア2のぬしの入れ替え（オオダコン → エイ）

- 2026-12-12、いその方針：「タコをやめて、エイのボスにする方針にしたい。躍動感のある構図にしたい」。オオダコンの描き直し（[boss-02-03-redraw.md](boss-02-03-redraw.md) の 2章）は中止
- 状態（2026-12-12）：**完了。ゲームに入れた**（名前・絵3枚・図鑑の文・技・全体攻撃・倍率 0.8・負けたときの沈み方・目の位置）。名前「エイゴン」と倍率 0.8 は いその決定。元の絵は `content/art/raw/` の `eigon.jpg`・`eigon-blink.jpg`・`eigon-defeated.jpg`。公開と同じ形の版でも、倒す場面と図鑑を見た
- 顔が下にある絵（目の y が 0.5 より下）は、ステージ一覧のぬしのカードと札の見出しで、下を切らずに全身を入れる（`artView.ts` の `hasLowFace`）。次に同じような絵が来ても自動で効く
- **絵の見え方**：顔が絵の右下にあるので、取り込むときに左へ10度回す（manifest の `rotate: -10`）。負けたときは、この ぬしだけ浅く沈んで左に傾く（`BOSS_FRAMING` の `slump`）

## 1. 新しいぬしの設定（案）

| | 今（オオダコン） | 新（案） |
|---|---|---|
| 名前 | オオダコン | **エイゴン**（いその決定 2026-12-12） |
| 姿 | 船長帽の大ダコ、三つ又の矛 | 船長帽の大きなアカエイ。長い尾で金のいかりを振り回す |
| 人がら | 沈んだ船の船長になりきる | 同じ。豪快で勝負好き。毎朝、朝日に向かって海から高く跳ぶ |
| 図鑑の文 | 洞窟の主。沈んだ船の船長になりきって、古い帽子を自慢している。 | 洞窟の 主。沈んだ 船の 船長に なりきって いる。毎朝、海で 朝日に 向かって 跳ぶ。（日本語のプロ役のレビューで「どこで朝日を見るのか」を足した。字数の上限45字に合わせて縮めた） |
| ふだんのせりふ | わはは！ この船長に ついて 来い！ | そのまま |
| 笛のせりふ | 朝日・夜明けの話 | そのまま |
| 全体攻撃 | 墨を ためている… → 墨 まきちらし！ | 大きく ひれを 広げた！ → 大波！ |
| 技 | 8ほんあし（進化：大いなる 8ほんあし） | **みちしお**（進化：大いなる みちしお）。効き目は同じ（候補の1つを得意に入れ替え★＋1） |
| 弱点・得意・HP・攻撃 | のりもの・えいご・84・6 | そのまま |

- 物語（story.md 2章「父とひと晩じゅう勝負して、一緒に朝日を見た」）とは、朝日へ跳ぶ姿でつながりが強くなる。すみかの沈んだ船の背景・ステージ名「沈んだ船の ねぐら」も、船長のままなので変えなくてよい
- 文は、日本語のプロ役のレビューを通した（2026-12-12。直したのは図鑑の文だけ）
- 技の名前は「おいかぜ」も考えたが、13章のアマツバサの技の案と重なるので避けた

## 2. 11章の「エイモン」との重なり

11章の海の底の神殿のザコに、紺色のマンタ「エイモン」がいる（絵は完成済み。ゲームにはまだ入っていない）。**どちらも残してよい**：こちらは赤茶のアカエイで船長の帽子といかり、あちらは紺のマンタで金の古代もよう。9章ぶん離れている。似て見えたら、11章を作るときに名前だけ変える

## 3. 影響の範囲（調べた。2026-12-12）

| 所 | 影響 |
|---|---|
| **家族の保存データ** | 倒した記録・仲間は `oodakon-cave`・`oodakon` の id で入っている。**内部の id は変えない**（見えるのは名前と絵だけ）。記録は残り、オオダコンを倒した人の図鑑・仲間は、そのままエイゴンになる。移行は要らない |
| 絵 | 3枚（ふつう・目閉じ・やられた顔）。腕は動かさないので `-noarms` は要らない。`art.json` の `arms` を外し、目の位置を測り直す。絵の組の名前は `eigon` にする（`art.image` は id と別なので変えられる） |
| 文（ゲーム） | `monsters.json` の名前・絵文字・図鑑の文、`names.ts` の技の名前2つ、`battle.ts` の全体攻撃の2文。`balance.ts`・`types.ts` の説明の書き換え |
| 文書 | story.md（2章・「朝日を見たオオダコン」・一覧）、monster-roster.md、design.md（技の表・4.9 など）、area-howto.md |
| 背景・ステージ・地図・曲・強さ・問題 | 変えない。なぞなぞに「タコ」が答えの問題があるが、ぬしとは関係ない |
| 戦闘での大きさ | 写真を並べて いそが選ぶ |

## 4. 指示文

- Gemini：**新しいチャット**。添付は採用したシシオウ（`content/art/raw/shishiou-v2.jpg`）の1枚だけ
- 保存する名前：`content/art/raw/eigon.jpg`

### 4-1. ふつうの絵

```
Use the attached image ONLY as a reference for the drawing style, the line quality, the shading and the dynamic energy. Draw a completely different character: do NOT copy the lion, its clothes, its crown or its pose.
Style: hand-painted digital illustration for a fantasy RPG, soft cel shading, clean warm dark-brown outlines (not black), strong golden rim light, rich warm colors, a light painterly texture, simple readable shapes that still look good when small. No text, no letters, no logos, no UI, no watermark.
Subject: a giant stingray, the boss of a seaside cave, who proudly calls himself the captain of a sunken ship. He must look COOL, bold and full of energy, with a mischievous charm that kids will love. Not scary, no blood.
Anatomy: a real stingray shape: a wide, flat, diamond-shaped body with two huge wing-like fins and one very long whip-like tail. No arms, no hands, no legs, no human body.
Pose: a dynamic three-quarter view at the moment he leaps out of the sea and swoops down toward the viewer. His body is tilted strongly on a diagonal, like a fighter plane making a sharp turn. The near fin sweeps forward toward the viewer, drawn very large by strong perspective with its tip curling up; the far fin stretches up and back, smaller. NOT flat from above, NOT facing straight to the front, NOT symmetrical.
Tail: the long tail whips up behind him in a big S-shaped curve, and its tip is wrapped around a heavy golden ship anchor, swinging it high like a weapon, ready to strike.
Camera: low angle looking slightly up at him, strong foreshortening, so that both his face and part of his cream-colored belly are visible.
Face: on the front edge of the body, large and easy to read even in a tiny picture. Two big, sharp, shining amber eyes with dark pupils and white highlights, the upper eyelids slanted for a confident look. A wide, daring grin with one small pointed tooth showing. No human nose, no human lips, no long row of teeth, no eyelashes.
Colors: deep crimson red on the back, turning to bright warm orange at the edges of the fins, with a few large cream spots, and a soft cream belly.
Gear: a big, old dark-brown captain's hat with three corners, gold trim and a gold seashell badge, set low and tilted above his eyes; a torn cream-and-red striped scarf flying behind him. Keep the details few and bold.
Overall silhouette: a strong diagonal shape, about as wide as it is tall. The face, the hat and the anchor are in the upper two thirds of the figure. The whole character, including the tail, the fins and the anchor, is inside the image, with a little empty space around it. Square 1:1 image.
Strength level: the guardian of the second area: exciting and strong, but a little less mighty than the lion in the attached image.
Do not use any blue, cyan or purple colors on the character or its gear.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no water, no splash, no bubbles, no floor, no cast shadow, no effects, no other objects.
```

- 目安：切手くらいに縮めても、顔と「エイだ」という形が分かる。人の腕や足が生えていない
- 顔が小さいとき、同じチャットに続けて送る：

```
Make the face much bigger: larger eyes and a wider grin, so the face takes up about one third of the picture. Keep the same pose, colors, hat, anchor, style and blue background.
```

### 4-2. 目を閉じた絵・やられた顔

[boss-02-03-redraw.md](boss-02-03-redraw.md) の 2-2 の「目を閉じた絵」と、4章の「やられた顔」の文を使う。保存する名前は `eigon-blink.jpg`・`eigon-defeated.jpg`
