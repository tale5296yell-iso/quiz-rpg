# エリア1〜4のぬしの、やられた顔の差し替え

**差し替え済み（2026-12-11）**：4枚とも PC の `content/art/raw/` に今と同じ名前で上書きした（クマゴンは manifest が png を指すので `kumagon-defeated.png`）。2026-12-13 にコミットした。エリア5を入れるマイルストーンで、ほかの絵と一緒にコミットする

- 2026-12-11 いその決定：全ぬし（エリア1〜16）のやられた顔を「負けたー」と目をぎゅっとつぶった顔に統一する（ぐるぐる目なし、汗は白）。性格ごとの顔は Gemini で微妙な表情になりやすいのでやめた
- 作り方：**新しいチャット**で、今の**ふつうの絵**（`content/art/raw/<名前>.jpg`。目を開けたもの）を添付して、下の共通の文を貼る。保存名は今と同じ `<名前>-defeated`（拡張子がちがっても置き換えるときに合わせる）
- 対象：クマゴン `kumagon`（1）、オオダコン `oodakon`（2）、シシオウ `shishiou`（3）、カバロン `kabaron`（4）

- **ゲームへの取り込み（2026-12-12）**：クマゴンは入れた。シシオウは描き直した絵で作り直して入れた（`shishiou-v2-defeated.jpg`）。オオダコンは ぬしごと入れ替えるので入れない。カバロンはエリア4のマイルストーンで

## 共通の文

```
Edit the attached image. Keep everything exactly the same: the same character, pose, size, position, colors, all of its clothes, items and accessories and the same flat blue background. Change only the face: a classic "I lost!" defeated face: both eyes squeezed tightly shut (drawn as simple curved lines), eyebrows tilted up in a troubled way, mouth open in a wobbly, frustrated "aww" shape. It looks like it lost a fair match: not hurt, not crying, not scary, and no swirly eyes. Add one small sweat drop on the forehead, drawn in pure white (not light blue, not blue). Do not move, redraw or add anything else.
```
