# ぬしが負けを認めた顔（2026-12-14。いそが描いて決めた）

> **使わないことにした（2026-12-14）**：実機で見て、いつもの顔がいちばん合うと いそが決めた。3体の絵は `?art` の一覧に残してある。4章からの ぬしでは作らなくてよい。

- 使う所：ぬしに勝った瞬間の画面（`BossWin.tsx`）と、続く会話の「まいった」の窓。次の窓から、いつもの顔に戻る
- 顔：負けを受け止めた顔。目は静かに閉じ、口は閉じる。**口の端だけ少し上げて「負けたけど満足げ」**（口をまっすぐにすると、寝ている顔に見えた）。歯を見せて笑わない・汗や泣き顔にしない
- 顔だけを変える。姿勢が変わると、会話に替わる所で体が動いて見える
- 元の絵は `content/art/raw/<ぬし>-yield.jpg`。`content/art/manifest.json` の組の `defeated` に書く
- 4章からの ぬしも、「やられた顔」の代わりにこの顔を作る（[defeated-01-04.md](defeated-01-04.md) と各エリアの「やられた顔」の指示文は使わない）

指示文（まばたき用の絵 `-blink` を添付する。1体ごとに新しいチャットで）：

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, clothes, items, line style and the same flat blue background. Change only the face. The character has just lost a fair contest to a worthy young challenger and accepts it with dignity and quiet satisfaction. Eyes calmly closed. Mouth closed, with only the corners very slightly raised in a small, calm smile. No teeth, no fangs, no open mouth, no big grin. Eyebrows relaxed and slightly lowered. Do not add tears, sweat drops, or a crying or pained expression. It must not look asleep: it should read as a proud master gladly admitting defeat.
```
