# AGENTS.md（ISO QUEST）

<!-- dev-kit（C:\dev\dev-kit）のひな形から作った。Codex と Claude の両方が読む（Claude は CLAUDE.md から読み込む）。Claude だけの決まりは CLAUDE.md に書く -->

**すべて日本語で書く。** レビューのコメント、PR の本文、コミットメッセージ、まとめのすべて。英語でよいのは、コード・コマンド・ファイル名・固有名詞だけ。

## このプロジェクト

「ISO QUEST」（リポジトリ名とパッケージ名は quiz-rpg）。子どもから大人まで、家族で1台の端末を共有して遊ぶ、ブラウザ向けのクイズRPG。クイズに正解すると攻撃、不正解だと外れる。こちらの番の後は毎回モンスターの番（交代制）。レベル、エリア、ボス、モンスター図鑑がある。React＋Vite＋TypeScript、保存は IndexedDB（Dexie）、公開は Cloudflare Workers（https://shitteru-quest.kondate-home.workers.dev）。遊ぶのは小学生の子ども（やさしい）と、高校生以上の家族（ふつう・ちょうせん は大人向け）。

設計の正は [docs/design.md](docs/design.md)（迷ったら「2. デザインの柱」に照らす。長いので必要な節を読む）。進み具合は [docs/PROGRESS.md](docs/PROGRESS.md)。物語（M22）の筋は [docs/story.md](docs/story.md)。

## コマンド

`npx` ではなく `pnpm` で実行する。

| 目的 | コマンド |
|---|---|
| 開発サーバー | `pnpm dev`（スマホで確かめるときは `pnpm dev --host`） |
| プレイテスト | `pnpm playtest`（ファイルの変更を見張らない開発サーバー。手順は `docs/playtest-v0.1.md`） |
| ビルド | `pnpm build`（`prebuild` でコンテンツを検証する） |
| ビルド結果の確認 | `pnpm preview` |
| 型チェック | `pnpm typecheck`（src・scripts・tests・設定ファイルが対象） |
| Lint・整形の確認 | `pnpm lint`（自動修正は `pnpm format`） |
| 単体テスト | `pnpm test`（1ファイルだけなら `pnpm vitest run <パス>`） |
| コンテンツの検証 | `pnpm validate:content`（エラーがあれば終了コード1） |
| 全部の確認 | `pnpm check`（型チェック、Lint、コンテンツ検証、テスト、ビルド、ビルド結果の検査。GitHub Actions の `check.yml` が回す） |
| e2e | `pnpm e2e`（重い。GitHub Actions の `e2e.yml` を手で回す） |
| 画面の文言の一覧 | `pnpm export-text`（`docs/text-v0.1.md` に書き出す） |
| 下書き → 確認用 TSV | `pnpm export-review <ジャンル> [--date YYYYMMDD] [--dry-run]`（下書きの検査も行う） |
| 確認済み TSV → 問題 | `pnpm run approve <TSV のパス> [--dry-run]`（`pnpm approve` は pnpm 自身のコマンドになるので `run` を付ける。人の指示があったときだけ。`--dry-run` は書き込まない） |
| 物語の版（M22） | 本番のビルド（`pnpm build`）には物語が入る（M22 の Q7）。開発サーバー（`pnpm dev`）は物語なし。物語を見るなら `pnpm dev:story`（`/?story` で全部の文と手紙）、`pnpm build:story`（`dist-story` に出す。開発用パネル入りにするなら `NODE_ENV=development` を付ける） |
| e2e 用のビルド | `pnpm build:e2e`（物語を外した本番のビルド。clear・perf・pwa の spec が使う） |
| 手紙の書体 | `pnpm letter-font`（手紙の文を変えたら必ず。使う字だけの woff2 を作る） |
| バランスのシミュレーション | `pnpm sim [--runs N] [--seed N] [--questions synthetic\|production]`（既定は1000回で約40秒。合格の目安を〇×で出す） |
| 仮公開（PR ごと） | 文書だけの変更を除き、「レビュー待ち」になると `.github/workflows/preview.yml` が通常版と開発用パネル入り版の URL を PR に書く。本番は変わらない |
| 公開（Cloudflare） | **人の許可を得てから**。人が「公開して」と言ったら、AI が Actions の「本番の公開」（`.github/workflows/deploy.yml`）を動かしてよい。人が自分で動かすか、PC で `pnpm release`（`pnpm check` の後に `wrangler deploy`）でもよい。`pnpm deploy` は pnpm 自身のコマンドなので使わない。設定は `wrangler.jsonc` |

## Code Review Rules

- 指摘には、壊れる具体的な場面（どんな入力や操作で、何がまずくなるか）を添える。書き方の好みは指摘しない。
- 保存データ・公開の設定・秘密の値・お金に触る変更は、必ず確かめ、問題があれば P1 以上にする。
- 整形と lint は CI に任せ、指摘しない。

### このプロジェクトの観点

- **家族の保存データを壊さないか**：公開済みで、家族の端末に保存がある。保存の形（`src/data/saveSchema.ts`・`src/game/save.ts`）を変えたら、`schemaVersion` を上げ、`src/db/migrate.ts` の `migrateSave` と移行のテストがあるか。公開の URL（`wrangler.jsonc` の `name`）、DB の名前（`SAVE_DB_NAME`）、localStorage のキーを変えていないか。
- **ゲームのロジックが純粋か**：`src/game/` で `Math.random`・`Date.now`・`new Date`・`crypto` を使っていないか、状態を書き換えていないか、数値を `balance.ts` の外に書いていないか。開発用（`src/dev/`）と物語（`src/story/`）を、本番のコードから静的に import していないか。
- **子どもが遊んで困らないか**：二重回答（演出の再生中に入力を受け付ける）、タップできる部分が縦56px未満、状態を色だけで示す、`prefers-reduced-motion` を無視する、などの場面がないか。

### 物語（シナリオ）のレビューの観点

物語の文（`docs/story*.md`・`docs/plans/M22-story*`・`src/text/story.ts`・`src/text/storyZukan.ts`）を変えた PR で見る。速さより質。冗長は NG だが、端折りすぎも NG。**いそがこれまでに出した指摘の一覧は [docs/story-review-checklist.md](docs/story-review-checklist.md)。同じ種類の指摘を二度出させないよう、表の項目を一つずつ確かめる。**

- **伏線と自然さの両立**：張った伏線を回収しているか。同時に、読者が「だれに・どこへ・なぜ」で止まらないか。その人がその場で本当にそれを言うか。どちらかのために、もう一方を捨てていないか。
- **唐突さ**：気持ちや用件が変わる所（勝った直後・物を渡す前後・知らせの直後・別れ）に、窓を切る・相手が受ける・主人公の反応を見せる、のどれかがあるか。読者の気持ちが置いていかれないか。
- **文と絵が食い違わないか**（2026-12-16、いその指摘）：せりふや地の文が言う物・形・動き（「がたがたの 字」「大きな 帽子」「ゆれて いる ハンモック」など）が、その窓に出る絵（物語の1枚絵・道の背景・ぬしの絵）にあるか。絵に無い物を、目の前にあるように書いていないか。PR に画面写真があれば照らす。
- **日本語として自然か**：決まりの言葉を機械的に当てはめた不自然な言い回しがないか。モンスターのせりふ・図鑑の文が、得意・弱点のジャンルでなく見た目から書かれているか。

### 設計文書のレビューの観点（重点レビュー＝レベル3のとき）

- 要件の抜けと矛盾。最初に出す物と後回しにする物の分け方。
- 選んだ技術の理由と、捨てた案との比べ方（動く場所・費用・保守・クラウドで作業できるか）。
- 後から変えにくい所（保存データの形・公開や配布の仕方・外部サービス・お金）が、決める理由とともに書いてあるか。
- 段取りが、1つの PR に収まる大きさに切ってあるか。
- 設計判断で意見が分かれる所は、どちらかに決めずに、両案と理由を書く（決めるのは人）。

## レビューの3段階（2026-12-16 から。dev-kit の決まり）

| レベル | 対象 | レビュー |
|---|---|---|
| 1：軽量 | 軽微な修正、誤字脱字、ふつうの文書の更新 | GitHub Actions の判定に任せる（重要箇所以外の小変更・文書だけなら省略） |
| 2：標準 | ふつうの機能の実装、バグの修正、ふつうのリファクタリング | 初回は `codex/*` なら Claude、それ以外は Codex。重要箇所は下の「危ない所」に従う |
| 3：重点レビュー | 要件定義、技術選定、基本設計・アーキテクチャ、後から変える負担が大きい設計判断、重要な進め方の変更 | 設計文書だけの PR にして、人が Codex のチャット（推論「高」）から頼む。自動のレビューは回さない（流れは CLAUDE.md） |

- **レベル3の見分け方**：見出しの名前ではなく、変更の意味で決める。保存データの形・公開や配布の仕方・使う技術や外部サービス・お金・仕様の決定を、新しく決める／変える計画はレベル3。迷ったら人に聞く。
- このプロジェクトでレベル3になる例：design.md の「決定」を変える・足す、保存の形（`src/data/saveSchema.ts`）を変える、公開の仕方や URL を変える、物語（M22）の筋の大きな変更
- 設計と実装が混ざる PR は分ける。重点レビューのために、実装の PR の自動の確認やテストを止めない。

### チャットから PR に投稿するとき（重点レビュー）

Codex のチャットからの投稿は、人のアカウントの名前で PR に付く（2026-12-16 に確かめた）。

- 本文に `@claude`・`@codex` を書かない。人の名前の行ごとの指摘・会話のコメントに `@claude` があると `claude-mention.yml` が動き、どこかに `@codex` があると Codex のボットが応じる。
- 指摘は P0・P1・必須を分け、どの版（コミット）を見たかを書く。
- レビューを投稿した**後に**、別の会話のコメントとして**完了の印**を書く。これで `deep-review-fix.yml` が動き、Claude が自動で直す：

  ```
  <!-- deep-review:done review=<投稿したレビューの数値の ID> commit=<見たコミット 40 桁> -->
  重点レビュー（<n>回目）を投稿しました。
  ```

  - レビューの ID は、投稿の結果として返った数値の `id`（`PRR_…` の形ではない）。取れなかったときは、レビューの対象のコミット・本文・投稿者を照らして確かめる。「いちばん新しいレビュー」で推測しない。
  - 印は1行目に置く。印のコメントの本文の全体にも `@` を書かない。
  - 送信の結果が分からないときは、会話を読み戻し、無かったときだけ同じ ID で出し直す。

## 危ない所

`main` の `.github/ai-review-paths.txt` に該当する変更（運用文書・物語・保存データなど）と `review:full` は両 AI が確認する。例外として `.github/workflows/` の変更は他の重要な変更から分け、`review:full` を付けず、本人と Codex が確認する。ワークフロー変更の自動修正は行わない。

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
- 問題は、人（いそ）の確認を経たものだけを `src/data/questions/` に入れる。
  - AI は自分の判断で確認用 TSV の `status` 列を埋めない。人がチャットで判断を伝えたとき（直す問題の指示と、「残りはOK」のひとこと）だけ、それを書き写し、`note` に「チャットで確認」と残す（手順は `content/review/README.md`）。
  - `approve` は、人の指示があったときだけ実行する。
  - `src/data/questions/*.json`・`retired-ids.json`・`content/approved.json`（取り込み台帳）を手で書き換えない。
  - 下書きは `content/drafts/<ジャンル>-<内容>.json` に、`draftId`（`draft-` で始まる）を付けて書く。NG を受けて直した問題には、**新しい draftId** を付ける。確認済みの TSV はコミットする。
  - 問題の ID を変えたり再利用したりしない。
- 問題の品質基準は design.md 5.3。時期によって答えが変わる問題は作らない。
- `content/art/raw/` の絵は人が置いた物。消したり戻したりしない。

### 画面（src/ui/、src/text/）

- 画面の文字は `src/text/` にふりがな記法（`{漢字|かんじ}`）で書く。コンポーネントに直書きしない。**常用漢字表の音訓で書ける語は、漢字＋ふりがなで書く**（杖・咳・作る・探す など。子どもは ふりがなモードで読む。ひらがなに残すのは、補助の動詞・形式名詞・副詞・擬音語・常用漢字表にない字の語・ゲームの中の名前だけ。表にない字でも、ゲームの中ですでに漢字で書いている語は漢字にそろえる。詳しくは `content/style-guide.md` の「漢字」の行。問題だけでなく、物語・画面の文・図鑑・モンスターの説明のすべてに当てはめる。いその決定 2026-12-16）。子ども向けに短く。呪文の名前など、ゲームの中の名前は ひらがなのまま。
- タップできる部分は縦56px以上。状態を色だけで示さない（〇×のマークや文字を添える）。
- 演出の再生中は入力を受け付けない（二重回答を防ぐ）。`prefers-reduced-motion` を尊重する。
- 文言は分かち書き（半角の空白で区切る）にし、種類ごとの1行の字数と行数の上限（`src/text/layout.ts`）に収める（`src/text/text.test.ts` が検査する）。1文ごとに行を変える：吹き出し・説明・案内は `say` が、問題文と解説は `Sentences` が、図鑑の説明と物語は `breakSentences`（`src/text/sentences.ts`）が行を変える。文言に \n を手で書かない。
- 画面で何を出すかの判断は、`src/ui/state/`・`src/ui/view/`・`src/ui/effects/` の純粋関数に書き、テストする。コンポーネントは表示に徹する。
- 物語（M22）は本番に入れる（M22 の Q7。いその決定 2026-12-15）。ただし印 `VITE_STORY` で分けたまま（開発サーバーと e2e 用のビルドには入らない。切り戻しは `vite.config.ts` の印1か所）。`check-dist` は本番の dist に物語が入っていなければ落とす。部品は `src/story/`、文は `src/text/story.ts`・`storyZukan.ts` に置き、`App.tsx` から `VITE_STORY` の印のあるときだけ動的 import で読む（静的に import してよいのは `src/story/`・`src/dev/`・テスト・スクリプトだけ）。いつ出すかは `src/ui/view/storyView.ts`。
- 開発用の機能（`?debug` のパネルなど）と、その文言は `src/dev/` に置く。`src/dev/` は `App.tsx` から動的 import でだけ読む（本番のビルドに入れない。`pnpm check` の最後に検査する）。
- 明るい地の札（チップ）には `text-shadow: none` を付ける（窓の字の影を受け継いで二重に見える）。

### 保存（src/db/）

- `dexie` を import するのは `src/db/` だけ。`src/db/` は `src/ui` を import しない。`migrate.ts`・`decode.ts`・`exportImport.ts` は純粋関数（`tests/architecture.test.ts` が検査する）。
- 保存は reducer の外（`App.tsx` の effect）で行い、何を書くかは `src/ui/state/persist.ts` の `planWrites` が決める（プレイヤーの `Save` の参照が変わったら書く）。
- 保存データの形を変えるときは `schemaVersion` を上げ、`migrateSave` と移行のテストを必ず加える。公開の URL（`wrangler.jsonc` の `name`）、DB の名前（`SAVE_DB_NAME`）、localStorage のキーは変えない（変えると家族の保存データが見えなくなる。design.md 8.9 の M6 の D10）。

### 共通

- 型の逃げ（`any`、不要なキャスト、非null断言）をしない。配列の読み出しで値がない場合は、`src/game/array.ts` の `at` などで扱う。
- テストの置き場所：単体テストは対象と同じ場所に `*.test.ts`、fixtures は `tests/fixtures/`、スクリプトのテストは `scripts/*.test.ts`、プロジェクト全体の検査は `tests/`。
- e2e では、画面の大きさごとに遊び直すテストを書かず、`atEachViewport` で1回のプレイの中で測る。

## 作業の決まり（実装するとき）

- 1つの PR は小さく。PR の本文は `.github/pull_request_template.md` の見出しどおりに書く。
- 新しい実装は Codex が `codex/*`、Claude が `claude/*` で分担し、同じ PR に同時に書き込まない。
- セッションの AI は、相手の AI が担当するブランチにプッシュしない。例外は、Actions の自動修正（`ai-fix.yml`・`deep-review-fix.yml`）と、本人が指定した統合担当による競合の解消だけ。
- 競合がなければ、取り込みのコミットを足さず、相手の PR のラベル（`ai-review:*` など）も外さない。取り込み先だけが進み競合がなければ、PR の先頭とラベルを変えない。競合時は、そのブランチの担当か本人が指定した統合担当だけが、本人の許可を得て解消する。
- PR は下書きで作り、重ねた PR は親の統合後に `main` 向けにしてから「レビュー待ち」にする。自動修正の対象なら Actions の Claude に任せる。初回の自動修正後は標準なら Codex が修正差分を、重要箇所なら両 AI が確認する。
- 通常の実装は `review:skip` を付けず、マージ直前に CLAUDE.md の「マージの前の確かめ」に従って最新の `main` から `.github/scripts/merge-check.mjs` を実行する。
- design.md の「決定」に触れる変更は、勝手に進めず人に聞く。
- 自動化できるところは自動化する（2026-12-16）。コミット・プッシュ・PR 作成・レビュー待ちへの変更は聞かずに進める。レベル1・2は、必要な確認と版の照合が通り、P0・P1・必須が残らなければマージしてよい。本人の確認や許可が必要な項目は先に確認を取る（CLAUDE.md の「進め方の決まり」）。
- 本番への公開、秘密の値の追加、保存データの形の変更は、人の許可を得てから。家族が遊んでいる間は、問題・モンスターを変える公開と、プレイテストの記録の版（`LOG_VERSION`）を上げる公開をしない。
- コミットメッセージは日本語で `M22: 〜` のような形式（M 以外は `docs: 〜`、`tune: 〜`、`content: 〜`、`fix: 〜` など）。
- 依存パッケージは、使うマイルストーンで入れる（plan-v0.1.md 4.4）。
