# 物語の5章（雪山の村）に足す絵 1枚の指示文（M24）

- 形と決まりは [story-scenes.md](story-scenes.md) と同じ（9:16 縦長、下の3分の1は会話の窓のために静かに、大事な物は左右の端から1割より内側・上から65%より上、虫なし、いそは描かない、父の顔は見せない）。指示文の書き方も同じ文書の「指示文の書き方」に従う
- **新しいチャット**で作る。添付する見本は `content/art/raw/` にある
- 届いた絵は Claude が `content/art/raw/<保存名>.jpg` に保存し、取り込む（いそはチャットに貼るだけ）
- 絵が来るまでは、ぬしの部屋の背景（`snow-lair`。同じ部屋・昼）で仮に出している（`src/story/sceneArt.ts` の `snowHearth`）。文は、どちらの絵にもある物だけを言うように書いた

| 順 | 絵 | 使う所 | 保存名 | 添付する見本 |
|---|---|---|---|---|
| 1 | K いろりばた（昼の雪） | 5章の終わり（手紙を読む） | `story-snow-hearth` | `bg-battle-snow-lair.jpg` |

## 1. K いろりばた（`story-snow-hearth`）

5章の終わり。ユキオサが村の様子を見に出かけ、いそは ひとりで いろりばたに戻って、父の手紙を読む。父が熱を出して、ひと月寝ていた場所。**主役は、鉄瓶のかかった いろりと、その向こうの開いた戸から見える、雪の降る村**。いそが いろりのそばに座った目の高さから見る。

この窓で文が言う物（絵に必ず入れる物）：

| 文 | 絵に要る物 |
|---|---|
| 開いた 戸の 向こうで、雪が 静かに 降って いる | 奥の開いた戸と、その向こうに降る雪・雪の村 |
| いろりの そばは、ぽかぽかと あたたかい | いろりの火（あたたかい光） |
| 鉄瓶の 湯が、しゅんしゅん 鳴って いる（ぬしの前の文。同じ部屋） | いろりに かかった鉄瓶 |
| 開いた 戸から、冷たい 風が 吹きこんで きた | 開いた戸（風は描かない） |

**いろりと火は、上から3分の2までに入れる**（下の3分の1は文の窓に隠れる。仮の `snow-lair` では、375×667 の画面で いろりの火が文の窓に隠れ、鉄瓶と自在鉤だけが見えた。M24 の写真つきレビュー）。

描かない物：人（いそ・父）、ユキオサ、ユキオサの杖とランタン、手紙、お椀、スープ、樽（文が言わない物を足すと、文と食い違って見える）。時刻は**昼**（文は時刻を言わない。仮の絵も昼）。

```
Create one finished full-page illustration for a picture book. Portrait 9:16.

REFERENCES
Image 1 = the drawing style to match exactly (hand-painted storybook look, warm dark-brown outlines, soft cel shading, light painterly texture) and the place: the big wooden house of the village chief in a snowy mountain village, with the sunken fireplace, the iron kettle, the tatami mats and the wide open sliding doors. This is the same room, seen from a new, closer camera.

THE MOMENT
A young traveler has come back alone to the sunken fireplace of this house, sits down beside it, and is about to read a letter from his father. His father once lay sick here for a month. The picture is what the traveler sees: the quiet, warm fireplace and, beyond it, the open doors with snow falling outside.

CAMERA
A low, seated eye level on the floor, right beside the sunken fireplace, looking across it toward the open doors at the far end of the room.

THE FIREPLACE
In the middle of the picture, a square sunken fireplace set into the wooden floor, with a small, calm fire of glowing logs. Above it, the iron kettle from image 1 hangs from the wooden pot hook, with a thin wisp of steam. One flat, plain cushion lies on the floor beside the fireplace, empty.

THE DOORS
In the upper part of the picture, beyond the fireplace, the wide sliding doors stand open. Through them we see the snowy village from image 1: thatched roofs covered with snow, snowy pine trees and white mountains, and soft snowflakes falling gently. Daytime, soft white winter light.

LIGHT AND COLOR
Two kinds of light: cool, pale daylight from the open doors, and the warm orange glow of the fire on the floor, the kettle and the nearby wood. The fire is small and gentle, not dramatic.

MOOD
Quiet, warm and a little lonely: a warm room where someone was cared for, now empty.

COMPOSITION
The whole sunken fireplace with its fire, the kettle and the open doors with the falling snow are in the upper two thirds of the image (the fireplace must not reach into the bottom third) and at least 12 percent away from the left and right edges. The bottom third is only the calm, softly lit wooden floor and the edge of a tatami mat, because a text box will cover it.

No people, no animals. No walking stick, no lantern on a stick, no letters or papers, no bowls, no barrels. No lettering, no insects.
```

## 直すときの文（同じチャットで）

```
Edit the attached image. Keep the same scene, composition, colors and style. Only change: <直したいこと>. Do not move, redraw or add anything else.
```

## 絵が届いたら

- `content/art/manifest.json` の story に足して `pnpm art story-snow-hearth` → `src/story/sceneArt.ts` で import して `snowHearth` の `url` に入れる（`stand` は外す）
- 5章の終わりの窓の文（`src/text/story.ts` の `snow.ending`）を全部読み、文が言う物（開いた戸・降る雪・いろりの火・鉄瓶）が絵にあるかを1つずつ照らし直す。絵に無ければ、文を絵に合わせて直す
