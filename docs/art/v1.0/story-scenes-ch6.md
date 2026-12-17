# 物語の6章（お祭りの町）に足す絵 1枚の指示文（M25）

- 形と決まりは [story-scenes.md](story-scenes.md) と同じ（9:16 縦長、下の3分の1は会話の窓のために静かに、大事な物は左右の端から1割より内側・上から65%より上、虫なし、いそは描かない、父の顔は見せない）。指示文の書き方も同じ文書の「指示文の書き方」に従う
- **新しいチャット**で作る。添付する見本は `content/art/raw/` にある
- 届いた絵は Claude が `content/art/raw/<保存名>.jpg` に保存し、取り込む（いそはチャットに貼るだけ）
- 絵が来るまでは、道4の夜の神社の石段（`festival-field-4`）で仮に出す（`src/story/sceneArt.ts` の `festivalLantern`）。文は、どちらの絵でも通るように書く（下の表の「文が言う物」は、確定した文に合わせて PR B で直す）

| 順 | 絵 | 使う所 | 保存名 | 添付する見本 |
|---|---|---|---|---|
| 1 | L 似顔絵の灯籠（夜の祭り） | 6章の終わり（手紙を読む） | `story-festival-lantern` | `field-festival-4.jpg`（場所と画風）・`story-face-father.png`・`story-face-mother.png`（似顔絵の2人の顔の見本） |

## 1. L 似顔絵の灯籠（`story-festival-lantern`）

6章の終わり。祭りの夜、神社の石段の下の通りに、知恵比べ大会の**決勝の2人**を似顔絵に描いた四角い紙の灯籠が並んでいる（町の習わし。毎年紙を張り替えて描き直す）。その中の1つに、**若いころの父と母**が並んで描かれている（父と母が出会った大会の決勝）。最後の旅の父は、この灯籠の前に長いこと立っていた。いそは灯籠の前で、父の手紙を読む。**主役は、ぽうっと灯った その1つの灯籠と、そこに描かれた若い2人の似顔絵**。

この窓で文が言う物（絵に必ず入れる物）：

| 文 | 絵に要る物 |
|---|---|
| 灯籠に 描かれた 若い 2人、帽子を かぶって 悔しそうに 笑う お父さん、優勝の しるしの 小さな 旗を 持つ お母さん | 四角い紙の灯籠1つ。紙に、若い父（帽子・日焼け・悔しそうな笑い）と若い母（くり色の髪・小さな赤い旗）の似顔絵 |
| 夜の 祭り | 夜空・遠くの提灯の列・花火（主役にしない） |
| 石段の 下 | 奥に、道4と同じ神社の石段と赤い鳥居が小さく |

**灯籠と似顔絵は、上から3分の2までに入れる**（下の3分の1は文の窓で隠れる）。

描かない物：人（いそ・父・母・ミケオンド。似顔絵の中だけ）、流れる灯籠・川（灯籠流しは死者を送る意味に読めるので避ける）、手紙、字。

```
Create one finished full-page illustration for a picture book. Portrait 9:16.

REFERENCES
Image 1 = the drawing style to match exactly (hand-painted storybook look, warm dark-brown outlines, soft cel shading, light painterly texture) and the place: the stone stairs of a small shrine with a red torii gate, on a summer festival night with fireworks, in a Japanese festival town.
Image 2 = the face of the father, drawn the same way, but as he looked about twenty years younger: a young adventurer with sun-tanned skin, messy dark brown hair, a wide-brimmed traveler's hat and a mischievous grin.
Image 3 = the face of the mother, drawn the same way, but as she looked about twenty years younger: chestnut-brown hair, a bright confident smile.

THE MOMENT
On a festival night, at the foot of the shrine stairs, a row of square paper lanterns stands along the street. Each lantern has a portrait painted on its paper: the two finalists of one year of the town's great quiz contest, two people per lantern. One lantern in front of us is lit from inside and glows softly. On its paper, a young man and a young woman are painted side by side, smiling, like a cheerful hand-painted festival portrait. The young woman, the winner, holds up a small red triangular winner's flag; the young man, wearing his traveler's hat, laughs beside her with a vexed, sore-loser grin. This is the picture of the final of the contest, long ago.

CAMERA
Eye level of a young teenager standing in front of the lantern, a little to the side, looking at the lantern, with the shrine stairs far behind it.

THE LANTERN
A tall square wooden-frame lantern on a short wooden post, with white paper sides. The portrait is painted on the side facing us, simple and warm, in the same storybook style, clearly readable even when small. A warm orange light glows from inside. Two or three other portrait lanterns stand further away, smaller and out of focus, their portraits not readable.

BACKGROUND
Behind, the stone stairs and the small red torii from image 1, small and soft. A night sky with a few gentle, small fireworks far away and a long string of red and white paper lanterns. No river, no floating lanterns.

LIGHT AND COLOR
Deep blue night with warm orange lantern light. The lit portrait lantern is the brightest thing in the picture.

MOOD
Warm, nostalgic and a little quiet: a happy memory kept by the town.

COMPOSITION
The lit portrait lantern with the two faces is in the upper two thirds of the image (it must not reach into the bottom third) and at least 12 percent away from the left and right edges. The bottom third is only the calm, softly lit stone-paved street, because a text box will cover it.

No real people standing in the scene (only the painted portraits on the lantern). No animals. No letters, no lettering or writing on the lanterns, no insects.
```

## 直すときの文（同じチャットで）

```
Edit the attached image. Keep the same scene, composition, colors and style. Only change: <直したいこと>. Do not move, redraw or add anything else.
```

## 絵が届いたら

- `content/art/manifest.json` の story に足して `pnpm art story-festival-lantern` → `src/story/sceneArt.ts` で import して `festivalLantern` の `url` に入れる
- 6章の終わりの窓の文（`src/text/story.ts` の `festival.ending`）を全部読み、文が言う物（灯籠・若い2人の似顔絵・夜・石段）が絵にあるかを1つずつ照らし直す。似顔絵の2人が、プロローグの父と母の顔と同じ人に見えるか（若いころとして）も見る
