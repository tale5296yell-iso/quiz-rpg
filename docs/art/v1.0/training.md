# 修行の子（経験値の子）の絵の指示文

- M20 の D7（[../../plans/M20.md](../../plans/M20.md)）の修行の子。3段の進化の系統で、奥のエリアほど進化した姿が出やすい。絵は段ごとに1つで、エリアをまたいで使う
- 姿：**金のひな**（いそがカードで選んだ、2026-12-11）。名前は仮：タマゴン `training1` → ヒナゴン `training2` → キンオウ `training3`（保存名。M20 の ID の形に合わせて、取り込むときに直してよい）
- 青を使わないので、背景は青（#0050FF）。目を閉じた絵も一括で出る（2枚目を `-blink` で保存）
- 大きさは段ごとに 55% → 70% → 85%（育ったのが見て分かるように）

## 完成（2026-12-11）

3段6枚がそろった。PC の `content/art/raw/` とプロジェクトファイル `art/raw/` に置いてある（2026-12-13 にコミットした。**manifest 未登録**）。どれも 2048×2048、青の背景、目を閉じた絵とのずれは目のまわりだけ。

| 段 | 保存名 | メモ |
|---|---|---|
| 1 タマゴン | `training1.jpg`・`training1-blink.jpg` | 下の文のまま |
| 2 ヒナゴン | `training2.jpg`・`training2-blink.jpg` | 下の文のまま |
| 3 キンオウ | `training3.jpg`・`training3-blink.jpg` | 下の文で作った後、同じチャットで2回直した（下の「キンオウの直し」） |

### M20 への引き継ぎ

- 取り込みは M20（D7）で行う。manifest に3組（`training1`〜`3`、それぞれ `base` と `blink`）を足し、`pnpm art --check` → `pnpm art`。元の絵6枚をコミットする（いその許可を得てから）
- 3段とも1体ずつの1:1の絵（`clipX` は要らない）。大きさは段ごとに 55%・70%・85% で描いてあるので、`maxSize` をそろえれば育った大きさの差がそのまま出る（**M21 で改めた**：切り出しは体に合わせるので差は出ない。`art.json` の `scale` で付ける。倍率は いそが写真で B 案に決めた：75%・88%・100%）
- `art.json` では、段ごとの絵を、どのエリアの `training<段>-<エリア>` からも同じ画像で指す（M20.md D7「絵は段ごとに1つ」）

### キンオウの直し（実際に使った文）

1回目の絵は形と顔がよかったが、最終進化として飾りが足りない（いそ）ので、同じチャットで次の文を出した。

```
Edit the attached image. Keep the same character, face, pose, size, position, wing shape, colors and the same flat blue background. This is the final evolution, so make it look more magnificent by adding a few golden ornaments only:
- a small golden crown (a simple circlet with three short points and a small red gem) sitting on its head in front of the crest feathers;
- the golden eggshell charm on its neck is now set in an ornate round golden medallion with a small red gem, and the cord is replaced by a fine golden chain (keep the eggshell shape visible in the center);
- the tips of the big wing feathers have warm red-orange edges and a simple golden pattern;
- two long, elegant ornamental tail plumes curving out from the tail, golden with warm red-orange tips, each with a small golden ring near the end;
- a thin golden band on each leg, above the feet.
Keep it friendly, cute and noble, never scary. Do not use any blue, cyan or purple colors on the monster. Do not move, redraw or add anything else.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

その後、いそがカードで選び、**王冠を消して、とさかの先を赤オレンジにした版**を最終にした（2回目の編集。文の形は上と同じで「Remove only the crown, and give the tips of the crest feathers warm red-orange tips」の内容）。メダル・翼の先・飾り羽・足の金の輪は残した。

## 1段目：タマゴン（`training1`・`training1-blink`）

**新しいチャット**で、見本に `content/art/raw/kinokon.jpg`（キノコン）を添付する。

```
Use exactly the same art style as the attached image (outline, shading, colors, level of detail). Use the attached image only as a style reference: do not copy its character's pose or body direction. The design is original.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A special training monster for a kids' RPG, stage 1 of 3 of an evolving line: a small, round baby chick with fluffy pale-golden down, wearing the top half of a shiny golden eggshell like a little helmet, tiny stubby wings, small orange feet, a short orange beak and big shiny eyes. It stands proudly with its chest puffed out and one tiny wing raised, eager to train.
Full body, centered, about 55% of the image height, with plenty of empty space around it. Square 1:1 image.
It has a soft golden rim light and a few tiny golden sparkles floating close around its body, so players can tell at a glance that it is a special monster that gives a lot of experience. It has exactly two legs and two wings, and no extra limbs.
Do not use any blue, cyan or purple colors on the monster. Shade the golden and cream feathers with warm amber and light warm brown, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

## 2段目：ヒナゴン（`training2`・`training2-blink`）

**新しいチャット**で、**1段目の絵（目を開けたもの）**を添付する。

```
Use the attached image as the reference: this is the same golden chick, now grown into its second stage. Keep the same art style, the same golden colors, the same eye shape and face, so it is clearly the same creature, just older and stronger. Use a different pose and body direction from the attached image.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A special training monster for a kids' RPG, stage 2 of 3 of an evolving line: the golden chick has grown into a young golden bird, taller and more confident, with sleek shiny golden feathers, a cream belly, a small crest of three golden feathers on its head, longer wings half open, strong orange legs, and a small piece of its old golden eggshell worn as a charm on a cord around its neck. A brave, sporty pose, as if ready to spar.
Full body, centered, about 70% of the image height, with empty space around it. Square 1:1 image.
It has a soft golden rim light and a few tiny golden sparkles floating close around its body, so players can tell at a glance that it is a special monster that gives a lot of experience. It has exactly two legs and two wings, and no extra limbs.
Do not use any blue, cyan or purple colors on the monster. Shade the golden and cream feathers with warm amber and light warm brown, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```

## 3段目：キンオウ（`training3`・`training3-blink`）

**新しいチャット**で、**2段目の絵（目を開けたもの）**を添付する。

```
Use the attached image as the reference: this is the same golden bird, now evolved into its final third stage. Keep the same art style, the same golden colors and the same face, so it is clearly the same creature, fully grown and magnificent. Use a different pose and body direction from the attached image.
Style: an original, bright storybook-fantasy look for a family quiz RPG played on phones. Hand-painted digital illustration with soft cel shading, clean warm dark-brown outlines (not black), gentle rim light, warm soft sunlight, rich but soft colors (fresh greens, warm golds, sky blue), a light painterly texture, simple readable shapes that still look good when small. Cute and friendly, never scary. No text, no letters, no logos, no UI, no watermark.
A special training monster for a kids' RPG, stage 3 of 3 of an evolving line: a large, majestic golden bird with shining golden feathers, a crown-like crest of long golden plumes, long flowing golden tail feathers with warm orange tips, big wings spread wide, strong legs, and the small golden eggshell charm still on its neck. It looks proud, noble and powerful, like a master of training, but friendly and never scary.
Full body, centered, about 85% of the image height, with empty space around it. Square 1:1 image.
It has a soft golden rim light and a few tiny golden sparkles floating close around its body, so players can tell at a glance that it is a special monster that gives a lot of experience. It has exactly two legs and two wings, and no extra limbs.
Do not use any blue, cyan or purple colors on the monster. Shade the golden and cream feathers with warm amber and light warm brown, never with blue.
Background: one flat, solid, pure blue color (#0050FF) only. No gradient, no floor, no cast shadow, no other objects.
After you finish this image, also give me a second image: an edit of that exact same image where only the eyes are gently closed, like happy curved lines. Everything else in the second image (character, pose, size, position, colors, background) must stay exactly the same as the first.
```
