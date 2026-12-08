# v0.1「はじまりの森」実装計画

- 作成日：2026-12-08
- 版：v2.5（ゲームデザイナー役・エンジニア役のレビューを反映。変更点は [7章](#7-変更履歴)）
- 設計の正：[design.md](design.md)。この計画は「どの順番で、何を作り、何をもって完了とするか」を決める。仕様の中身は design.md を参照し、ここには書き写さない。

---

## 1. 進め方

### 1.1 作業のサイクル

すべてのマイルストーン（M）を、次のサイクルで進める（手順の詳細は `/milestone` コマンド）。

```
① 計画        そのMの詳細計画を docs/plans/M<n>.md に書く（M0 は本書の4章）
② 計画レビュー  ゲームデザイナー役とエンジニア役が並行してレビュー → 精査して反映
③ 承認        計画と、指摘への対応（反映した・見送った、その理由）をユーザーに示し、承認を待つ
④ 実装
⑤ チェック     pnpm check がすべて通るまで直す
⑥ 実装レビュー  2体が並行してレビュー → 精査して反映 → もう一度 ⑤
⑦ まとめ       変更点、見送った指摘とその理由、ユーザーに確かめてほしいことを報告し、
               docs/PROGRESS.md を更新し、この区切りでコミットするかをユーザーに提案する
```

- M0 は、ユーザーが着手を指示済みのため ③ を省く。
- ゲームデザイナー役は、ゲームの体験に関わらない M0 と M4（保存）では、計画のレビューだけを行う。

### 1.2 レビュー担当（サブエージェント）

M0 で `.claude/agents/` に2体を定義し、以後はそれを使う（新しいセッションから使える。M0 の実装レビューは、同じ内容の依頼文で一般のサブエージェントに頼む）。

| 担当 | 主に見る点 | 使えるツール |
|---|---|---|
| `game-designer-reviewer` | デザインの柱と役割分担の原則、v0.1 で確かめる仮説（チュートリアルで呪文が使われるか、救済でボスを越えられるか、`starPreview`）、子ども目線（読めるか、押せるか、待たされないか）、バランス、プレイテストで確かめられるか | Read, Grep, Glob |
| `engineer-reviewer` | 正しさ、設計の一貫性、決定性、テスト、保存データ、型の逃げ、過剰設計、design.md との食い違い | Read, Grep, Glob, Bash（ファイルを書き換えるコマンドは使わない） |

### 1.3 レビューの頼み方と、指摘の扱い

- メインのエージェントが `git status --porcelain` で変更ファイルの一覧を作って渡す。追跡されていない新しいファイルは、レビュー担当が全文を読む。
- design.md は、関係する節の番号だけを渡す（全文は約1100行あるため、毎回は読ませない）。
- `pnpm sim` の結果は、メインのエージェントが実行して渡す（ゲームデザイナー役は Bash を使わない）。
- 指摘の扱い：
  - **必須**は直す。
  - **推奨**は直すか、見送るなら理由を記録する。
  - **任意**は判断に任せる。
  - 2体の意見が食い違ったら design.md を正とする。「決定」に触れるものは、ユーザーに聞く。
  - 必須の指摘があったときだけ、その指摘を出した1体に1回だけ再レビューを頼む。

### 1.4 その他の決まり

- 「決定」（design.md）に触れる変更は、反映したうえでユーザーに明示して確認を取る。
- 設計判断や BALANCE を変えたら、design.md（該当の節と15章）と PROGRESS.md も同じ作業の中で直す。
- コミットは、ユーザーが指示したときだけ行う。メッセージは日本語で `M0: 土台作り` のような形式（M以外は `docs: 〜`、`tune: 〜`、`content: 〜` など）。
- 公開（Cloudflare へのデプロイ）は、ユーザーの許可を得てから行う。

---

## 2. マイルストーン一覧

| M | 名前 | 主な中身 | 前提 |
|---|---|---|---|
| M0 | 土台 | 開発環境、型チェックと Lint の仕組み、CLAUDE.md、レビュー担当、乱数とバランス設定 | なし |
| M1 | コンテンツの基盤 | Zod スキーマ、ふりがな記法のパーサー、`parseContent`・`load.ts`・検証スクリプト、問題の制作パイプライン（TSV）、森のモンスターとエリアのデータ（Claude の案） | M0 |
| M2 | ゲームのロジック | 出題、さんすう生成、ダメージ、成長、呪文、エリア進行の `step`、`SaveV1` の型と決着の反映、チュートリアル戦、fixtures、シミュレーション（`pnpm sim`）と合格の判定 | M1 |
| M3 | 遊べる画面 | メモリ上のプレイヤーで、タイトル → 作成 → チュートリアル戦 → 森のクリアまで。Ruby、イベント列の再生、開発用パラメータ、`starPreview` の切り替え。**1回目のプレイテスト** | M2 |
| M4 | 保存と設定 | Dexie、読み込み時の検証と修復、移行、書き出し・読み込み、persist、設定画面、つづきから | M2（実装は M3 と並行してよい。画面への接続は M3 の後） |
| M5 | 問題の制作 | パイロット（いきもの）→ 残り10ジャンル。下書き → 確認 → 取り込みで、計約200問 | M1（M2〜M4 と並行） |
| M6 | 仕上げ | プレイテストを受けた調整、公開、家族向けの案内、**2回目のプレイテスト** | M3〜M5 |

```
M0 → M1 → M2 → M3（1回目のプレイテスト）→ M6（2回目のプレイテスト）
                └→ M4（保存と設定。M3 と並行、M3 の後に接続）┘
           └──── M5（ユーザーの確認作業。M2〜M4 と並行）──────┘
```

- **早く遊べる状態にする**：保存がなくても面白さは確かめられるため、画面（M3）を保存（M4）より先にする。プレイテストは2回行い、1回目（M3）の結果を受けて直してから2回目（M6）に臨む。
- **fixtures**：M2〜M4 の開発とテストでは、本番の問題ではなくテスト用の問題を使う（`tests/fixtures/`。本番のデータに混ぜない）。開発ビルドだけ `?content=fixtures` で、画面でも fixtures を使える。
- **主人公の名前**：プレイヤー名を使う（仮決め。プレイテストで見直す）。

### 2.1 問題の制作（M5）の進め方

| 項目 | 内容 |
|---|---|
| 確認のペース | 1日1ジャンル（18問、約20〜30分）。パイロットの実測で見直す |
| 下書きの量 | ★の枠ごとに約3割多く作る（18問のジャンルなら約24問）。NG で枠が欠けたら、approve が不足を表示し、補充の下書きを1回だけ作る |
| 順番 | ① いきもの（パイロット。森のテーマ）→ ② 森のボスの弱点ジャンル（たべもの）→ ③ 森のザコの弱点ジャンル（りか・なぞなぞ・れきし・げいじゅつ）→ ④ 残り |
| 1回目のプレイテストまでの目標 | 森の弱点の手作業ジャンル6つ（いきもの・たべもの・りか・なぞなぞ・れきし・げいじゅつ）＋さんすう。問題がないジャンルは候補に出ず、その敵の弱点を突けないため（M1 で変更。確かめ方：`pnpm validate:content` の枠の集計で、この6ジャンルの不足が0で、「準備状況」が空であること）。4つの候補に毎回同じ顔ぶれが並ぶのも避けられる |
| パイロットで測ること | 1問あたりの確認時間、NG・FIX の割合 → M5 の日数の見積もりを PROGRESS.md に書く |

---

## 3. 各マイルストーンの完了条件

### M0 土台
- `pnpm install` が警告なしで終わり、`pnpm dev` でタイトルの仮画面が表示される
- `pnpm check`（型チェック、Lint、コンテンツ検証、テスト、ビルド）が通る
- `scripts/` と `tests/` も型チェックの対象に入っている
- 乱数（`random.ts`）の単体テストが通る（同じシードで同じ列、状態を値として受け渡しできる）
- `validate-content` は、エラーがあれば終了コード1で終わる（わざと壊した入力で確かめるテストがある）
- アーキテクチャのテスト（`src/game/` が禁止したものを使っていないか）が通る
- CLAUDE.md、レビュー担当の定義、`/milestone`、PROGRESS.md、`.claude/launch.json` がそろっている
- git リポジトリが初期化されている

### M1 コンテンツの基盤
- design.md 8.5 の Question・Monster・Area の Zod スキーマがあり、型は `z.infer` を正にする（ジャンルなどの値の一覧は M0 の `types.ts` の定数を使う）
- `Area` にチュートリアル用のザコの指定（`tutorialMonsterId`）、`QuestionFlag` に漢字警告を抑える値（`allowBareKanji`）がある
- ふりがな記法のパーサーが、8.6 の決まり（エスケープ、読みの文字種、入れ子禁止）を満たし、往復テストが通る
- コンテンツの読み込みを次の3つに分ける
  - `src/data/parseContent.ts`：生の値を受け取り、Zod で検証して `{ content, issues }` を返す純粋関数（Vite にも fs にも依存しない）
  - `src/data/load.ts`：Vite 専用。JSON を動的 import して `parseContent` に渡す
  - `scripts/validate-content.ts`：fs で読んで `parseContent` に渡す
- `validate-content` が 9.2 の項目に加え、次を検査する（エラーと警告を区別して表示）
  - 問題文・選択肢の文字数の上限（例：問題文60字、選択肢12字。値は BALANCE）を超えたら警告
  - 森のボスの攻撃力が、レベルアップ時の最大HP増加と等しい（design.md 7.1 の意図）
  - Lv2 の必要経験値が、森のザコの最低経験値の2倍以下（7.1 の意図）
- 制作パイプライン
  - サンプルの下書き3問で、下書き → TSV → 取り込み → 正式なID付与が一通り動く。取り込みを2回実行してもIDが重複せず、`retired-ids` も効く
  - `export-review` は BOM 付きの UTF-8 で書き出し、ふりがな記法を外した読みやすい列（`textPlain` など。取り込みでは使わない）を付ける
  - `approve` は BOM と CRLF を受け付け、UTF-8 として読めない入力はエラーにする。status が FIX 以外の行で、下書きから値が変わっていたらエラーにする
  - `content/review/README.md` に、確認の手順（Google スプレッドシートか LibreOffice を勧める）と観点（5.3 の品質基準と★の基準）を1画面に収まる量で書く
  - 確認用の TSV は、確認の記録としてコミットする
- 森のエリア（ザコ約9種＋ボス）のデータが、弱点の割り当てルール（4.9）を満たす。ユーザーの確認は M5 と並行で、1回目のプレイテストまでに済ませる

### M2 ゲームのロジック
- design.md 4章のルールが `src/game/` の純粋関数として実装され、**design.md の節 → テストファイルの対応表**を docs/plans/M2.md に載せる
- `SaveV1`・`RunState`・`BattleState`・`GameEvent` の Zod スキーマ、`newSave()`、決着の反映（経験値・図鑑・記録。v2.1 までの `applyRunResult()`）、出題記録の更新がある（M4 はこれを使い回す）
- `step` の入出力は、`SaveV1` を受け取って `SaveV1` を返す形に決めた（docs/plans/M2.md の D1。design.md 8.8 も直した）
- `step` は入力を書き換えない（凍結した状態を渡してもテストが通る）
- fixtures を2種類用意する
  - `full`：手作業の11ジャンル × ★1〜5 を最低1問ずつ（さんすうは生成する）。長さの上限に近い問題文・選択肢・解説と、ルビの多い問題を含める
  - `sparse`：各ジャンル1問だけ（この状態でも出題が止まらないことを確かめる）
- `starPreview` のオンとオフの両方でテストがある
- `simulateArea` の方針は、正答率に加えて次を持つ
  - ジャンル選択：弱点が判明していれば選ぶ／ランダム
  - 呪文：使う（いやしは HP が敵の攻撃力以下で、みやぶるは初見の敵で、ふたつけしは知らない問題で）／使わない
  - ボスに負けた後：もういちど／2連敗で入口から
- 通しテスト：いつも正解・いつも不正解・正答率p で、クリア、入口への戻り、ボス直前からの再挑戦、経験値が二重に付かないこと
- `pnpm sim` は、固定シードで同じ出力になる。design.md 7.3 の想定プレイヤー × 難易度について、呪文あり・なしの両方を出す。合格の目安は呪文ありで判定し、なしとの差を「チュートリアルの重要度」として表示する
- **M2 の終わりに合格の目安を判定する**。満たさない項目は、差と調整案を PROGRESS.md に書き、M3 に入る前にユーザーと決める

### M3 遊べる画面（1回目のプレイテスト）
- design.md 6.1 の v0.1 の画面のうち、保存と設定画面以外がすべてある（メモリ上のプレイヤーで動く）
- 新しいプレイヤーを作り、チュートリアルを経て森をクリアできる（ボスに一度負けて再挑戦する流れも含む）
- `?seed`・`?debug`（開発ビルドのみ）と、`?content=fixtures`（開発ビルドのみ）が動く
- `starPreview` は、本番ビルドでも `?preview=1` か隠し操作で切り替えられ、端末の設定として持つ（保存データの `profile` には入れない）。チュートリアルを見た記録のリセットも同じ場所に置く
- 375×812 と 1280×800 で横スクロールが出ないこと、タップできる要素の高さが56px以上あることを、プレビューで測って記録する
- 問題欄の高さを、最も長い問題で、ふりがなモードと漢字モードの両方について測り、同じであることを確かめる（fixtures の最長の問題と、取り込み済みの本番の問題の両方で）
- 回答ボタンを素早く2回押しても、回答は1回しか数えない
- 画面の文言（`src/text/`）を一覧に書き出し、ユーザーが子ども目線で確認する（ひらがな中心、1つの吹き出しは2行以内）
- `docs/playtest-v0.1.md`（観察シート）を作り、1回目のプレイテスト（家族1〜2人）を行って結果を記録する
  - 端末で遊ぶ方法は、PC の開発サーバー（`pnpm playtest`。ファイルの変更を見張らないモード）に決めた。同じ LAN のスマホからの接続は必須にしない（[plans/M3.md](plans/M3.md) の D18）

### M4 保存と設定
- `SaveV1` の保存・読み込み・検証・参照切れの run の破棄・移行の仕組みが、fake-indexeddb のテストで通る
- HP・MP を最大値に切り詰めること、`persist()` を呼ぶのは1回だけであること、IndexedDB を開けないときは保存なしで動くこと（画面で知らせる）をテストで確かめる
- 書き出した JSON を読み込むと、同じ状態に戻る
- 画面で確かめること：戦闘中にリロードすると同じ場面に戻る、書き出した JSON を**別のブラウザ**で読み込める、難易度の変更は次の戦闘から反映される、つづきからが動く

### M5 問題の制作
- 11ジャンルそれぞれで、★の内訳 5/4/4/3/2 を満たす（`validate-content` の枠の集計で不足0）
- `validate-content` でエラーがない
- パイロットの実測と、M5 の見積もりが PROGRESS.md にある

### M6 仕上げ（2回目のプレイテスト）
- 1回目のプレイテストの結果を受けた調整を反映している
- `pnpm sim` の結果が、design.md 7.3 の合格の目安を満たす（調整後の再確認）
- 公開の方式を決め、Cloudflare に公開し、家族の端末で遊べる（M6 で Workers の静的配信に決めた。design.md 8.10 の D1。詳細は [plans/M6.md](plans/M6.md)）
- iOS Safari の注意点（8.10）を、家族向けの短い案内 `docs/family-guide.md` にまとめて渡す
- ~~2回目のプレイテストを行い、`docs/playtest-v0.1.md` に記録する~~ → ユーザーの判断で、家族でのプレイテストは行わず、ユーザーが公開版を適宜確かめる（v2.5。[plans/M6.md](plans/M6.md) 14章）
- design.md 11.1 の完了条件をすべて満たす
- 気づいたことと v0.2 への申し送りを PROGRESS.md に書く

---

## 4. M0 土台の詳細計画

### 4.1 作るもの

| 種類 | ファイル | 内容 |
|---|---|---|
| git | `.gitignore`、`.gitattributes` | こんだてを参考に。改行は LF にそろえる |
| Node・pnpm | `.nvmrc`（22）、`package.json` の `"packageManager": "pnpm@12.26.0"` と `"engines": { "node": ">=22" }` | |
| | `pnpm-workspace.yaml` | esbuild（tsx が使う）のビルドスクリプトを許可する。書式は `pnpm approve-builds` で確かめる |
| TypeScript | `tsconfig.base.json`、`tsconfig.json`、`tsconfig.app.json`、`tsconfig.node.json` | 下記 4.2 |
| Vite・Vitest | `vite.config.ts`、`vitest.config.ts` | React、Tailwind v4、`@` エイリアス。Vitest は別ファイルにし、環境は node |
| Lint・整形 | `biome.json` | 下記 4.3 |
| 画面の入口 | `index.html`、`src/main.tsx`、`src/App.tsx`、`src/index.css` | タイトルの仮画面だけ（「クイズRPG（かり）」と「はじめる（じゅんびちゅう）」） |
| ゲームの土台 | `src/game/types.ts` | `GENRE_IDS`・`STARS`・`DIFFICULTIES` などの値の一覧（`as const`）と、そこから作る型。M1 の Zod は `z.enum(GENRE_IDS)` で使う |
| | `src/game/balance.ts` | design.md 8.4 の `BALANCE` に、呪文（習得Lv、消費MP、効果量）、`suggestRelaxedAfterLosses`、危険時の案内のしきい値、チュートリアルの1問目の★、問題文・選択肢の文字数の上限を加える |
| | `src/game/random.ts` | mulberry32。状態を値として受け渡す純粋関数（`nextFloat`、`nextInt`、`pickWeighted`、`shuffle`、`sample`） |
| | `src/game/random.test.ts` | 再現性、範囲、`pickWeighted` の分布、`shuffle` が元の配列を書き換えないこと |
| | `src/game/balance.test.ts` | 設定値の整合（難易度の重みの合計が100、`expTable` が単調増加、呪文の習得Lvが昇順、など） |
| 検証 | `scripts/validate-content.ts`、`scripts/validate-content.test.ts` | M0 では骨組み（コンテンツがなければ成功、JSON が壊れていればエラーで終了コード1）。M1 で中身を作る |
| | `tests/architecture.test.ts` | `src/game/` の中に `Math.random`・`Date.now`・`new Date(`・`crypto.`・`document`・`window`・`@/db`・`@/ui`・`@/data/load`・`react`・`dexie` が出てこないことを確かめる |
| ドキュメント | `CLAUDE.md` | 下記 4.5 |
| | `docs/PROGRESS.md` | マイルストーンの状態表、変えた点、既知の課題 |
| レビュー担当 | `.claude/agents/game-designer-reviewer.md`、`.claude/agents/engineer-reviewer.md` | 1.2 の2体。いそシューティングの reviewer.md の形にそろえる |
| 進め方 | `.claude/commands/milestone.md` | `/milestone <n>` で 1.1〜1.3 を進める手順 |
| プレビュー | `.claude/launch.json` | `pnpm dev --port 5173 --strictPort` |
| 骨組み | `content/review/.gitkeep` | M0 で中身が入らないフォルダだけ残す |

### 4.2 TypeScript の設定

```jsonc
// tsconfig.base.json（共通）
{ "compilerOptions": {
  "target": "es2023", "module": "esnext", "moduleResolution": "bundler",
  "strict": true, "noUncheckedIndexedAccess": true,
  "verbatimModuleSyntax": true, "erasableSyntaxOnly": true, "moduleDetection": "force",
  "allowImportingTsExtensions": true, "resolveJsonModule": true, "noEmit": true, "skipLibCheck": true,
  "noUnusedLocals": true, "noUnusedParameters": true, "noFallthroughCasesInSwitch": true,
  "paths": { "@/*": ["./src/*"] } } }

// tsconfig.json（参照だけ。tsx が paths を読めるよう paths も置く）
// tsconfig.app.json：src が対象。lib に DOM、types は ["vite/client"]、jsx は react-jsx
// tsconfig.node.json：vite.config.ts・vitest.config.ts・scripts・tests が対象。lib に DOM を入れず、types は ["node"]
```

- `scripts/` と `tests/` は DOM なしの設定で型チェックする。scripts から Vite 専用のコード（`load.ts` など）を import すると型エラーになり、境界が守られる。
- `noUncheckedIndexedAccess` で、配列の読み出しで値がない場合の扱いを必ず書かせる（非null断言を禁じることと組み合わせる）。
- TypeScript 6 以降は `types` の既定値が空なので、明示する。

### 4.3 Biome の設定

こんだての biome.json を元に、次を加える。

- `suspicious.noExplicitAny` と `style.noNonNullAssertion` をエラーにする。
- `src/game/**` では `noRestrictedImports` で `react` と `dexie` の import を禁止する（設定の書き方は Biome のバージョンに合わせて確かめる）。
- `src/data/**/*.json` と `content/**` は整形の対象から外す（取り込みスクリプトが書き出す形と衝突させないため）。

### 4.4 package.json のスクリプトと依存パッケージ

| スクリプト | 中身 |
|---|---|
| `dev` | `vite` |
| `build` | `tsc -b && vite build`（`prebuild` で `validate:content`） |
| `preview` | `vite preview` |
| `typecheck` | `tsc -b` |
| `lint` | `biome check .` |
| `format` | `biome check --write .` |
| `test` | `vitest run` |
| `test:watch` | `vitest` |
| `validate:content` | `tsx scripts/validate-content.ts` |
| `check` | `pnpm typecheck && pnpm lint && pnpm validate:content && pnpm test && vite build` |

- `check` の最後で `vite build` を直接呼ぶ（`tsc` と `prebuild` が二重に走らないように）。ビルドの誤りを早く見つけるため。
- `sim`、`export-review`、`approve` は、中身を作るマイルストーン（M1・M2）で追加する。

依存パッケージは、使うマイルストーンで入れる。

| M | パッケージ |
|---|---|
| M0 | `react`、`react-dom`、`vite`、`@vitejs/plugin-react`、`typescript`、`@types/react`、`@types/react-dom`、`@types/node`、`tailwindcss`、`@tailwindcss/vite`、`vitest`、`@biomejs/biome`、`tsx` |
| M1 | `zod` |
| M3 | フォント（Zen Maru Gothic）。UI のテストを書くなら `jsdom`、`@testing-library/react` |
| M4 | `dexie`、`fake-indexeddb` |

バージョンは、こんだてで動いている系列にそろえる（React 19、Vite、Vitest、Zod 4、Tailwind 4、Biome 2、TypeScript 7）。

### 4.5 CLAUDE.md に書くこと

- プロジェクトの概要と、まず読むもの（PROGRESS.md、plan-v0.1.md、design.md）
- コマンド一覧（`npx` ではなく `pnpm` で実行する）
- 作業のサイクル（1.1）、レビュー担当（1.2）、レビューの頼み方と指摘の扱い（1.3）、その他の決まり（1.4）
- 完了の定義（`pnpm check` が通る、レビューを受けた、PROGRESS.md を更新した）
- 実装ルール
  - ゲームのロジックは `src/game/` の純粋関数。React・Dexie・DOM に依存しない
  - `src/game/` では `Math.random`・`Date.now`・`crypto.randomUUID` を使わない。時刻とIDは引数で受け取る。乱数は状態の `rngState` から引く
  - 状態は JSON にできる値だけ（`Set`・`Map`・関数・クラスを入れない）。`step` は入力を書き換えず、新しいオブジェクトを返す
  - 数値は `src/game/balance.ts` だけに書く（マジックナンバー禁止）。例外として、モンスターの HP・攻撃力・経験値はコンテンツの JSON に書く
  - 本番コードでコンテンツを読み込むのは `src/data/load.ts` だけ。検証は `parseContent` を通す。ゲームのロジックは `ctx` でコンテンツを受け取る。テスト用の問題は `tests/fixtures/` に置き、本番のデータに混ぜない
  - 問題は、ユーザーの確認を経たものだけを `src/data/questions/` に入れる。Claude は TSV の `status` 列を埋めない。`approve` はユーザーの指示があったときだけ実行する。`src/data/questions/*.json` と `retired-ids.json` を手で書き換えない。問題のIDを変えたり再利用したりしない
  - 画面の文字は `src/text/` にふりがな記法で書く。コンポーネントに直書きしない
  - タップできる部分は縦56px以上。状態を色だけで示さない
  - 型の逃げ（`any`、不要なキャスト、非null断言）をしない
  - 保存データの形は、公開（M6）より前は自由に変えてよい。公開後は `schemaVersion` を上げ、`migrateSave` と移行のテストを必ず加える
  - テストの置き場所：単体テストは対象と同じ場所に `*.test.ts`、fixtures は `tests/fixtures/`、スクリプトのテストは `scripts/*.test.ts`
- この PC での注意（PowerShell で日本語のファイルを書き換えない、など。こんだてと同じ）

### 4.6 M0 でやらないこと

- 画面の作り込み、フォント、ゲームのロジック（M2 以降）
- Cloudflare の設定（M3 または M6）
- GitHub へのプッシュ（ユーザーが頼んだとき）

### 4.7 確認方法

- `pnpm install` が警告なしで終わる
- `pnpm check` がすべて通る
- `validate-content` に壊れた入力を与えると、終了コード1で終わる
- プレビュー（`.claude/launch.json`）で、タイトルの仮画面が表示される

---

## 5. design.md 11.1 との対応表

| 11.1 の項目 | 作る | 確かめる | 確かめ方 |
|---|---|---|---|
| 開始の流れ | M3 | M3 | 画面で通す |
| チュートリアル（最初のザコ戦、呪文の説明、危険時の案内） | M2（戦闘）・M3（案内） | M3 | テスト＋プレイテストの観察シート |
| 冒険マップ、つづきから | M3・M4 | M4 | 画面でリロードして確かめる |
| 戦闘（ジャンル4択、問題4択、ダメージ、解説の出し分け） | M2・M3 | M2・M3 | 単体テスト＋画面 |
| コンボ（必殺技、超必殺技、先制必殺技、予告） | M2・M3 | M2・M3 | 単体テスト＋画面 |
| 弱点（判明、図鑑への記録、結果画面の1行表示） | M2・M3 | M2・M3 | 単体テスト＋画面 |
| 育成（レベルアップ、呪文3つ、いやしのショートカット） | M2・M3 | M2・M3 | 単体テスト＋画面 |
| 進行（持ち越し、敗北時の選択とボス敗北時の経験値、撤退、クリア後の画面） | M2・M3 | M2・M3 | 通しテスト（`simulateArea`）＋画面 |
| 2連敗時の提案、記録の「しんきろく！」 | M2・M3 | M3 | 単体テスト＋画面 |
| 1問ごとの保存と再開 | M4 | M4 | fake-indexeddb のテスト＋画面でリロード |
| 記録（エリア記録） | M2 | M2・M3 | 単体テスト＋画面 |
| 設定（難易度は次の戦闘から、表示モード、書き出し・読み込み） | M2・M4 | M4 | 単体テスト＋別のブラウザで読み込み |
| 表示（ふりがなモード） | M1（パーサー）・M3（Ruby） | M3 | 往復テスト＋問題欄の高さの計測 |
| コンテンツ（約200問、さんすう、森のモンスター） | M1・M2・M5 | M5 | `validate-content` の枠の集計 |
| 保存（Dexie、1ドキュメント、IndexedDB が使えないとき） | M4 | M4 | fake-indexeddb のテスト |
| 演出（CSS、`prefers-reduced-motion`） | M3 | M3 | 画面（OS の設定を切り替えて確かめる） |
| 検証の仕組み（`simulateArea`、`pnpm sim`、`?seed`、`?debug`） | M2・M3 | M2・M3 | テスト＋画面 |
| 配布（Cloudflare）、家族向けの案内 | M6 | M6 | 家族の端末で遊ぶ |
| 比較用の切り替え（`starPreview`） | M2・M3 | M3・M6 | テスト＋プレイテスト |

| 11.1 の完了条件 | 確かめる |
|---|---|
| チュートリアルを経て森をクリアできる（ボスの再挑戦を含む） | M3（画面）、M2（通しテスト） |
| 戦闘の途中で閉じて開き直しても、同じ場面から再開できる | M4 |
| ふりがなモードと難易度を途中で切り替えられる | M3（表示モード）、M4（難易度は次の戦闘から） |
| 保存データを書き出し、別のブラウザで読み込める | M4 |
| `pnpm sim` の結果が合格の目安を満たす | M2（判定）、M6（再確認） |
| `pnpm check` がすべて通る | 各M |

---

## 6. プレイテストで確かめること（観察シートの項目）

M3 で `docs/playtest-v0.1.md` にこの項目を観察シートとして作り、1回目（M3）と2回目（M6）に記録する。

| 観点 | 記録すること |
|---|---|
| チュートリアル | 説明なしで、1戦目にいきものを選べたか。「こうかばつぐん！」の意味が伝わったか（遊んだ後に本人に聞く） |
| 救済 | 危険時の案内の後に、いやしを自分で押したか。みやぶる・ふたつけしを一度でも使ったか |
| 詰まり | ボスの敗北回数、負けた後の選択（もういちど／入口から）、のんびりの提案に応じたか、途中でやめたか |
| テンポ | 森1周にかかった時間（目安は約10分）、「じつは…」を押した割合、待たされたと感じた場面 |
| 読み | ふりがなモードで読めなかった語、意味が分からなかった問題 |
| `starPreview` | オンとオフで同じ人に遊んでもらい、★1ばかり選ぶ傾向が出るか |
| 問題 | 遊んだ後に保存データを書き出し（M4 以降）、`questions.stats` から正答率が★と大きくずれる問題を一覧にする |

---

## 7. 変更履歴

### v2.5（2026-12-08）M6 の方針の変更
- 2回目のプレイテストを、ユーザーが公開版を適宜確かめる形に変えた（3章 M6。ユーザーの判断）

### v2.4（2026-12-08）M6 の計画に合わせた修正
- 公開の方式を Workers の静的配信に決めた（3章 M6。詳細は [plans/M6.md](plans/M6.md) の D1）

### v2.3（2026-12-08）M3 の計画に合わせた修正
- 1回目のプレイテストの端末を、PC の開発サーバー（`pnpm playtest`）に決めた（3章 M3。詳細は [plans/M3.md](plans/M3.md) の D18）

### v2.2（2026-12-08）M2 の計画に合わせた修正
- M2 の `applyRunResult()` を「決着の反映」と書き直し、`step` の入出力を決めた結果を書いた（3章 M2。詳細は [plans/M2.md](plans/M2.md) の D1）
- fixtures `full` の対象を「12ジャンル」から「手作業の11ジャンル」に直した（さんすうは生成するため）

### v2.1（2026-12-08）M1 の計画レビューの反映
- 1回目のプレイテストまでの問題の目標を「さんすうを含めて6ジャンル以上」から「森の弱点の手作業ジャンル6つ＋さんすう」に改め、制作の順番にジャンル名を書いた（2.1。詳細は [plans/M1.md](plans/M1.md)）

### v2（2026-12-08）計画レビューの反映
- 画面（M3）を保存（M4）より先にし、プレイテストを2回（M3・M6）にした。観察の項目を6章に定義した
- `SaveV1` の型と `applyRunResult` を M2 に移した。M4 は保存の層だけにした
- コンテンツの読み込みを `parseContent`・`load.ts`・`validate-content` の3つに分け、fixtures を2種類（full・sparse）にした
- `pnpm sim` に呪文やジャンル選択の方針を持たせ、合格の判定を M2 の終わりに行うことにした
- パイロットを M5 の最初に移し、M1 はサンプル3問でパイプラインを確かめることにした。問題制作のペース、下書きの量、順番を決めた（2.1）
- TSV の文字化けや値の変換への対策を M1 の完了条件に加えた
- 完了条件を、検証できる書き方にした。design.md 11.1 との対応表（5章）を加えた
- `starPreview` を、本番ビルドでも切り替えられるようにした（M3）
- 画面の文言とモンスターのデータを、ユーザーが確認する場を設けた
- M0：tsconfig を4つに分けて scripts・tests も型チェックする、Vitest の設定を分ける、`check` にビルドを含める、Biome で `any`・非null断言・`src/game` からの React/Dexie の import を禁止する、アーキテクチャのテスト、pnpm 12 の設定、`.claude/launch.json`、依存パッケージを使うMで入れる
- 作業のサイクルに、ユーザーの承認（③）とコミットの提案（⑦）を加えた。レビューの頼み方と指摘の扱い（1.3）を決めた
