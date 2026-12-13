# ISO QUEST（quiz-rpg）

> **【最優先・例外なし】ユーザーに見える文章は、すべて日本語で書く。** 応答・最後のまとめ・ツールの前後の短い一言（「Now…」「Let me…」も違反）・考えていることや検討の途中・ツール実行の説明・作業リスト・`wrap_up`・サブエージェントへの依頼文・コミットメッセージ・文書のすべて。英語でよいのはコード・コマンド・ファイル名・固有名詞だけ。ユーザーが何度も指摘している（2026-12-08〜09、M9・M10・M12 で英語に崩れた）。長い作業の途中・要約の後・英語のツール結果を読んだ直後・割り込みに答えるときに崩れやすいので、書く前に毎回確かめる。詳しくは `~/.claude/CLAUDE.md`。

ゲーム名は「ISO QUEST」（M10 で「しってる！クエスト」から改めた。リポジトリ名とパッケージ名は quiz-rpg のまま。公開の URL・保存の名前の `shitteru-quest` も変えない）。子どもから大人まで、家族で1台の端末を共有して遊ぶ、ブラウザ向けのクイズRPG。クイズに正解すると攻撃、不正解だと外れる。こちらの番の後は毎回モンスターの番（交代制）。レベル、エリア、ボス、モンスター図鑑がある。Claude Code の練習プロジェクト。

**作業を始めるときは、まず `git status` で手元の変更を確かめて `git pull origin main` し（ぶつかったら何もせず知らせる。クラウドの並行作業が main に入るため）、次を読む。**

- [docs/PROGRESS.md](docs/PROGRESS.md)：どこまで終わったか、変えた点、既知の課題
- [docs/plan-v0.1.md](docs/plan-v0.1.md)：マイルストーン（M0〜M6）、完了条件、作業のサイクル
- [docs/design.md](docs/design.md)：設計の正（ゲームデザインと技術設計）。迷ったら「2. デザインの柱」に照らす。全文は長いので、必要な節を読む

## コマンド

`npx` ではなく `pnpm` で実行する。

| 目的 | コマンド |
|---|---|
| 開発サーバー | `pnpm dev`（スマホで確かめるときは `pnpm dev --host`） |
| プレイテスト | `pnpm playtest`（ファイルの変更を見張らない開発サーバー。手順は `docs/playtest-v0.1.md`） |
| ビルド | `pnpm build`（`prebuild` でコンテンツを検証する） |
| ビルド結果の確認 | `pnpm preview` |
| 型チェック | `pnpm typecheck`（src・scripts・tests・設定ファイルが対象） |
| Lint・整形の確認 | `pnpm lint` |
| 整形（自動修正） | `pnpm format` |
| 単体テスト | `pnpm test` |
| コンテンツの検証 | `pnpm validate:content`（エラーがあれば終了コード1） |
| 全部 | `pnpm check`（型チェック、Lint、コンテンツ検証、テスト、ビルド、ビルド結果の検査） |
| 画面の文言の一覧 | `pnpm export-text`（`docs/text-v0.1.md` に書き出す） |
| 下書き → 確認用 TSV | `pnpm export-review <ジャンル> [--date YYYYMMDD] [--dry-run]`（下書きの検査も行う） |
| 確認済み TSV → 問題 | `pnpm run approve <TSV のパス> [--dry-run]`（`pnpm approve` は pnpm 自身のコマンドになるので、`run` を付ける。ユーザーの指示があったときだけ。`--dry-run` は書き込まない） |
| 物語の版（M22。仮公開だけ） | `pnpm dev:story`（開発サーバー。`/?story` で全部の文と手紙）、`pnpm build:story`（`dist-story` に出す。仮公開は `NODE_ENV=development` を付ける） |
| 手紙の書体 | `pnpm letter-font`（手紙の文を変えたら必ず。使う字だけの woff2 を作る） |
| 公開（Cloudflare） | `pnpm release`（`pnpm check` の後に `wrangler deploy`。**ユーザーの許可を得てから**。`pnpm deploy` は pnpm 自身のコマンドなので使わない。設定は `wrangler.jsonc`） |
| バランスのシミュレーション | `pnpm sim [--runs N] [--seed N] [--questions synthetic\|production]`（既定は1000回で約40秒。合格の目安を〇×で出す。途中の確認は --runs を減らす） |

## 作業のサイクル

マイルストーンや機能に着手するときは、`/milestone <番号>` の手順で、次のサイクルで進める（詳細は plan-v0.1.md 1章）。

1. 計画を `docs/plans/M<n>.md` に書く
2. 計画レビュー：`game-designer-reviewer` と `engineer-reviewer` に並行して頼み、指摘を精査して反映する
3. 計画と、指摘への対応をユーザーに示して、承認を待つ
4. 実装する
5. `pnpm check` がすべて通るまで直す
6. 実装レビュー：2体に並行して頼み、指摘を精査して反映し、もう一度 5
7. まとめを報告し、PROGRESS.md を更新し、コミットするかをユーザーに提案する

- ゲームの体験に関わらないマイルストーン（M0、M4）では、ゲームデザイナー役は計画のレビューだけを行い、実装のレビューはエンジニア役だけが行う。
- レビューへの対応（反映した・見送った、その理由）は、`docs/plans/M<n>.md` の「レビュー対応」節に書く。
- 小さな修正（数行の直しなど）にまで、このサイクルを回す必要はない。

### 速さを優先する（2026-12-08、ユーザーの指示）

品質を担保できる範囲で、テスト・レビュー・シミュレーションは最小限にし、チャットの応答が遅くなりすぎないようにする。必要な作業は省かない。削れるところを削る。

- **レビュー**：依頼文で「必須（クリティカル）だけ挙げて」と頼む。直すのは必須だけ。推奨・任意は原則見送り、記録だけ残す。ゲームの体験に関わらない変更や、ユーザーが触って確かめる変更では、1体（エンジニア役）だけでよい。再レビューは必須が出たときだけ
- **テスト**：実装の途中は、変えたファイルに関係するテストだけを回す（`pnpm vitest run <パス>`）。`pnpm check` は区切りの最後に1回。文書だけの修正の後に回し直さない
- **シミュレーション**：数回〜多くて10回ほどに留めて仕様を仮決めし、あとはユーザーが触って感触を確かめるサイクルを速く回す（プレイ感触は人が試すのがいちばん確実）。途中は `--runs 200 --only <絞り込み>`、1000回は最後の記録に1回。3000回で標準誤差を詰めるような回し方はしない
- 長くかかるもの（`pnpm check`、1000回の sim）はバックグラウンドで回し、その間に文書などを進める
- **実装後にユーザーが触って直す段階（2026-12-09、ユーザーの指示）**：フィードバックが続いている間は、`pnpm e2e` と `pnpm check` を回さない。1回ごとの確認は、型チェック・変えたところの単体テスト・ブラウザでの目視だけにする。e2e と check は、ユーザーのフィードバックが落ち着いたとき（「一段落した」と言われたか、コミットの前）にまとめて1回。途中で回すと、次の指摘で止めることになり、どれも最後まで通らない
- 省略・後回しにした確認は、報告で一言触れる

### レビューの頼み方と、指摘の扱い

- `git status --porcelain -uall` で変更ファイルの一覧を作って渡す。追跡されていない新しいファイルは、全文を読んでもらう。
- design.md は、関係する節の番号だけを渡す。
- `pnpm sim` の結果は、メインのエージェントが実行して渡す。
- **必須**は直す。**推奨**は直すか、見送るなら理由を記録する。**任意**は判断に任せる。
- 2体の意見が食い違ったら design.md を正とする。design.md の「決定」に触れるものは、ユーザーに聞く。
- 必須の指摘があったときだけ、その指摘を出した1体に1回だけ再レビューを頼む。

## 完了の定義

1. `pnpm check` がすべて通る
2. 実装レビューを受け、必須の指摘を直した
3. `docs/PROGRESS.md` を更新した（設計判断や BALANCE を変えたら、design.md の該当の節と15章も直した）

## 実装ルール

### ゲームのロジック（src/game/）

- React・Dexie・DOM に依存しない純粋な TypeScript で書く（Biome と `tests/architecture.test.ts` が検査する）。
- `Math.random`・`Date.now`・`new Date`・`crypto` を使わない。時刻と ID は引数で受け取る。乱数は状態の `rngState` から `src/game/random.ts` で引く。
- 状態は JSON にできる値だけで作る（`Set`・`Map`・関数・クラスを入れない）。状態を変える関数は、入力を書き換えず、新しいオブジェクトを返す。
- 数値は `src/game/balance.ts` だけに書く（マジックナンバー禁止）。例外として、モンスターの HP・攻撃力・経験値はコンテンツの JSON に、さんすうの★ごとの数の範囲は `src/game/sansu/` の名前付きの定数に書く。ロジックは `BALANCE` を直接読まず、`ctx` などで `Balance` 型の値を受け取る（テストで差し替えられるように）。
- 値の一覧（ジャンル、★、難易度など）は `src/game/types.ts` の定数を正とし、Zod のスキーマもそこから作る。

### コンテンツ（src/data/、content/）

- 本番コードでコンテンツを読み込むのは `src/data/load.ts` だけ。検証は `parseContent` を通す。ゲームのロジックは `ctx` でコンテンツを受け取る。
- テスト用の問題は `tests/fixtures/` に置き、本番のデータに混ぜない。
- 問題は、ユーザーの確認を経たものだけを `src/data/questions/` に入れる。
  - Claude は自分の判断で確認用 TSV の `status` 列を埋めない。ユーザーがチャットで判断を伝えたとき（直す問題の指示と、「残りはOK」のひとこと）だけ、それを書き写し、`note` に「チャットで確認」と残す（手順は `content/review/README.md`）。
  - `approve` は、ユーザーの指示があったときだけ実行する。
  - `src/data/questions/*.json`・`retired-ids.json`・`content/approved.json`（取り込み台帳）を手で書き換えない。
  - 下書きは `content/drafts/<ジャンル>-<内容>.json` に、`draftId`（`draft-` で始まる）を付けて書く。NG を受けて直した問題には、**新しい draftId** を付ける（同じ draftId は台帳にあるので取り込まれない）。確認の手順は `content/review/README.md`。確認済みの TSV はコミットする。
  - 問題の ID を変えたり再利用したりしない。
- 問題の品質基準は design.md 5.3。時期によって答えが変わる問題は作らない。

### 画面（src/ui/、src/text/）

- 画面の文字は `src/text/` にふりがな記法（`{漢字|かんじ}`）で書く。コンポーネントに直書きしない。大人が漢字で書く語は漢字＋ふりがなで書き（漢字モードで大人が快適に読めるように。問題と同じ決まり）、子ども向けに短く。呪文の名前など、ゲームの中の名前は ひらがなのまま。
- タップできる部分は縦56px以上。状態を色だけで示さない（〇×のマークや文字を添える）。
- 演出の再生中は入力を受け付けない（二重回答を防ぐ）。`prefers-reduced-motion` を尊重する。
- 文言は分かち書き（半角の空白で区切る）にし、種類ごとの1行の字数と行数の上限（`src/text/layout.ts`）に収める（`src/text/text.test.ts` が検査する）。**1文ごとに行を変える**（いその決定 2026-12-14。ゲーム全体）：吹き出し・説明・案内は `say` が、問題文と解説は `Sentences` が、図鑑の説明と物語は `breakSentences`（`src/text/sentences.ts`）が行を変える。文言に \n を手で書かない。
- 画面で何を出すかの判断は、`src/ui/state/`・`src/ui/view/`・`src/ui/effects/` の純粋関数に書き、テストする。コンポーネントは表示に徹する。
- 物語（M22）は本番に入れない。部品は `src/story/`、文は `src/text/story.ts`・`storyZukan.ts` に置き、`App.tsx` から `VITE_STORY` の印のあるときだけ動的 import で読む（静的に import してよいのは `src/story/`・`src/dev/`・テスト・スクリプトだけ）。いつ出すかは `src/ui/view/storyView.ts`。
- 開発用の機能（`?debug` のパネルなど）と、その文言は `src/dev/` に置く。`src/dev/` は `App.tsx` から動的 import でだけ読む（本番のビルドに入れない。`pnpm check` の最後に検査する）。

### 保存（src/db/）

- `dexie` を import するのは `src/db/` だけ。`src/db/` は `src/ui` を import しない。`migrate.ts`・`decode.ts`・`exportImport.ts` は純粋関数（`tests/architecture.test.ts` が検査する）。
- 保存は reducer の外（`App.tsx` の effect）で行い、何を書くかは `src/ui/state/persist.ts` の `planWrites` が決める（プレイヤーの `Save` の参照が変わったら書く）。

### 共通

- 型の逃げ（`any`、不要なキャスト、非null断言）をしない。配列の読み出しで値がない場合は、`src/game/array.ts` の `at` などで扱う。
- **公開済み（2026-12-08、https://shitteru-quest.kondate-home.workers.dev）**。家族の端末に保存データがある。保存データの形を変えるときは `schemaVersion` を上げ、`migrateSave` と移行のテストを必ず加える。公開の URL（`wrangler.jsonc` の `name`）、DB の名前（`SAVE_DB_NAME`）、localStorage のキーは変えない（変えると家族の保存データが見えなくなる。design.md 8.9 の M6 の D10）。家族がプレイテストで遊んでいる間は、問題・モンスターを変える公開と、プレイテストの記録の版（`LOG_VERSION`）を上げる公開をしない。
- テストの置き場所：単体テストは対象と同じ場所に `*.test.ts`、fixtures は `tests/fixtures/`、スクリプトのテストは `scripts/*.test.ts`、プロジェクト全体の検査は `tests/`。

## 進め方の決まり

- design.md の「決定」に触れる変更は、反映したうえでユーザーに明示して確認を取る。
- コミットは、ユーザーが指示したときだけ行う。メッセージは日本語で `M0: 土台作り` のような形式（M以外は `docs: 〜`、`tune: 〜`、`content: 〜` など）。
- 公開（Cloudflare へのデプロイ）と GitHub へのプッシュは、ユーザーの許可を得てから行う。
- 依存パッケージは、使うマイルストーンで入れる（plan-v0.1.md 4.4）。
- セッションの中から別のセッションを開かない（2026-12-09、ユーザーの指示。PC のメモリが少なく、入れ子のセッションは親も子も動いたまま残る）。マイルストーンごとに新しいセッションで始め、終わりに `docs/PROGRESS.md` と `docs/plans/M<n>.md` へ、次のセッションが読むだけで続けられる引き継ぎを書く。
- 全部の確認（`pnpm check`・e2e）は GitHub Actions で回す（2026-12-09、ユーザーの指示。PC で回すとメモリが尽きて時間切れで落ちる）。PC では型チェックと、変えたところの単体テスト（`pnpm vitest run <パス>`）だけを回す。プッシュ（main と PR）すると `.github/workflows/check.yml`（`pnpm check`）が回るので、結果を `gh run list`・`gh run view --log-failed` で読む。文書（`docs/`・`*.md`）だけの変更では回らない。e2e は毎回は回さず、ユーザーに頼まれたときと公開の前に `gh workflow run e2e.yml --ref <ブランチ名>` で手動で回す（`.github/workflows/e2e.yml`。2026-12-09、ユーザーの指示。無料枠の節約）。落ちたテストを直した後は `-f spec="battle clear"` のように、そのファイルだけを回す。全部を回すのは main に入れる前と公開の前の1回（2026-12-12、ユーザーの指示。テストは品質を保ったまま短く）。画面の大きさごとに遊び直すテストは書かず、`atEachViewport` で1回のプレイの中で測る。

## この PC での注意（Windows・PowerShell 5.1）

- Node 22、pnpm 12（corepack）、Git が入っている。シェルで見つからないときは、コマンドの前に `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')` を付ける。
- 日本語を含むファイルを PowerShell の `Get-Content`／`Set-Content` で書き換えない（文字コードを取り違えて壊れる）。編集は Edit／Write のツールで行う。
- esbuild（tsx が使う）のビルドスクリプトは `pnpm-workspace.yaml` の `allowBuilds` で許可している。
- 開発サーバーのプレビューは `.claude/launch.json`（ポート5173）。
