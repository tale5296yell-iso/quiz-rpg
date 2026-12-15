# ISO QUEST（quiz-rpg）

<!-- 共通の決まり（プロジェクトの説明・コマンド・実装ルール・レビューの観点）は AGENTS.md に書く（Codex も読む）。ここには Claude だけに関わることを書く。土台は dev-kit（C:\dev\dev-kit） -->

@AGENTS.md

> **【最優先・例外なし】ユーザーに見える文章は、すべて日本語で書く。** 応答・最後のまとめ・ツールの前後の短い一言（「Now…」「Let me…」も違反）・考えていることや検討の途中・ツール実行の説明・作業リスト・`wrap_up`・サブエージェントへの依頼文・コミットメッセージ・文書のすべて。英語でよいのはコード・コマンド・ファイル名・固有名詞だけ。ユーザーが何度も指摘している（2026-12-08〜09、M9・M10・M12 で英語に崩れた）。長い作業の途中・要約の後・英語のツール結果を読んだ直後・割り込みに答えるときに崩れやすいので、書く前に毎回確かめる。詳しくは `~/.claude/CLAUDE.md`。

ゲーム名は「ISO QUEST」（M10 で「しってる！クエスト」から改めた。公開の URL・保存の名前の `shitteru-quest` は変えない）。Claude Code の練習プロジェクト。

**作業を始めるときは、PC なら まず `git status` で手元の変更を確かめて `git pull origin main` し（ぶつかったら何もせず知らせる。クラウドの並行作業が main に入るため）、クラウドなら `git log -1` で今の版を確かめて（毎回 GitHub から新しく取ってくるので pull は要らない）、次を読む。** どちらで動いているかは、下の「どこで作業しているか」。

- [docs/PROGRESS.md](docs/PROGRESS.md)：どこまで終わったか、変えた点、既知の課題
- [docs/plan-v0.1.md](docs/plan-v0.1.md)：マイルストーン（M0〜M6）、完了条件、作業のサイクル
- [docs/design.md](docs/design.md)：設計の正（ゲームデザインと技術設計）。迷ったら「2. デザインの柱」に照らす。全文は長いので、必要な節を読む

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

### AI の相互レビュー（dev-kit。2026-12-15 から試している）

PR が「レビュー待ち」になると、GitHub Actions が変更の大きさを見て、Codex（と、危ない所なら Claude）にレビューを頼み、P0・P1・必須の指摘を Claude が直す（`.github/workflows/ai-review.yml`・`ai-fix.yml`。往復は2回まで）。同時に仮公開（`preview.yml`）が回り、確認用の URL（`https://pr-<番号>-shitteru-quest.<サブドメイン>.workers.dev`）が PR に書かれる。仕組みと困ったときは dev-kit の GUIDE.md（PC は `C:\dev\dev-kit\docs\GUIDE.md`、クラウドは https://github.com/tale5296yell-iso/dev-kit/blob/main/docs/GUIDE.md ）。

- PR は下書きで作り、仕上がったら「レビュー待ち」にする。両方の AI に見せたいときはラベル `review:full`、回さないときは `review:skip`。
- AI の直しは手で追いかけない。「人の確認待ち」のラベルが付くか、直しが終わったら、まとめと仮公開の URL をユーザーに報告する。
- 仮公開の URL はオリジンが本番と違うので、遊んでも家族の保存データには触らない。物語の版（`build:story`）は仮公開に出していない（要るときに `preview.yml` に足す）。
- 物語の文の PR も Codex に見せる（観点は AGENTS.md の「物語（シナリオ）のレビューの観点」）。
- 上のサブエージェント2体のレビューとの分け方は、試しの結果を見て決める。それまでは両方を使う。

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

## 進め方の決まり

- design.md の「決定」に触れる変更は、反映したうえでユーザーに明示して確認を取る。
- コミットは、ユーザーが指示したときだけ行う。
- 公開（Cloudflare へのデプロイ）と GitHub へのプッシュは、ユーザーの許可を得てから行う。本番の公開は、ユーザーが Actions の「本番の公開」（`.github/workflows/deploy.yml`）を動かす（スマホからも可。入力に「公開」）か、PC で `pnpm release`。AI は `deploy.yml` を自分では動かさない。
- セッションの中から別のセッションを開かない（2026-12-09、ユーザーの指示。PC のメモリが少なく、入れ子のセッションは親も子も動いたまま残る）。マイルストーンごとに新しいセッションで始め、終わりに `docs/PROGRESS.md` と `docs/plans/M<n>.md` へ、次のセッションが読むだけで続けられる引き継ぎを書く。
- **クラウドでは、全部の確認（`pnpm check`、e2e も）をセッションの中で回してよい**（2026-12-15、ユーザーの承認。メモリが 16GB あり、Actions の無料枠を使わずに済む）。e2e は入っている Chrome で動く（`PW_CHANNEL=chrome`。`.claude/hooks/cloud-setup.sh` が入れる）。本番のビルドと物語の版の spec には、先に `pnpm build`・`NODE_ENV=development pnpm build:story` が要る。
- PC では、全部の確認（`pnpm check`・e2e）は GitHub Actions で回す（2026-12-09、ユーザーの指示。PC で回すとメモリが尽きて時間切れで落ちる）。PC では型チェックと、変えたところの単体テスト（`pnpm vitest run <パス>`）だけを回す。main へのプッシュと「下書きでない PR」へのプッシュで（下書きの間は回らない。2026-12-15、Actions の無料枠を守るため） `.github/workflows/check.yml`（`pnpm check`）が回るので、結果を `gh run list`・`gh run view --log-failed` で読む。文書（`docs/`・`*.md`）だけの変更では回らない。e2e は毎回は回さず、ユーザーに頼まれたときと公開の前に `gh workflow run e2e.yml --ref <ブランチ名>` で手動で回す（`.github/workflows/e2e.yml`。2026-12-09、ユーザーの指示。無料枠の節約）。落ちたテストを直した後は `-f spec="battle clear"` のように、そのファイルだけを回す。全部を回すのは main に入れる前と公開の前の1回（2026-12-12、ユーザーの指示。テストは品質を保ったまま短く）。

## どこで作業しているか

環境変数 `CLAUDE_CODE_REMOTE` が `true` ならクラウド、そうでなければ PC。

### クラウド（スマホの Claude アプリ・claude.ai/code。2026-12-15 から、話しながらの作業はふつうここ）

- 依存パッケージは、セッションの始めに `.claude/hooks/cloud-setup.sh` が入れる（`pnpm install --frozen-lockfile`）。入っていなければ手で回す。
- `gh pr`・`gh issue` は使えない（GitHub の GraphQL が断られる）。PR は組み込みの GitHub の道具か `gh api repos/tale5296yell-iso/quiz-rpg/pulls/...` で扱う。Actions は `gh run list`・`gh run view <番号> --log-failed`・`gh workflow run`。
- 開発サーバーを人に見せる手段は無い。人の確認は仮公開の URL で行う。Claude 自身の目視は、Chrome と Playwright の画面写真でできる。
- Cloudflare には触れない（公開は `deploy.yml`、ログは PC）。
- PC に残す作業：絵の原本を扱う作業（`pnpm art`。原本の控えはブランチ `archive/art-originals`）、`wrangler` で Cloudflare に直接触る調べ物、`claude setup-token` などのターミナルの作業。

### PC（Windows・PowerShell 5.1。メモリ 8GB）

- Node 22、pnpm 12（corepack）、Git が入っている。シェルで見つからないときは、コマンドの前に `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')` を付ける。
- 日本語を含むファイルを PowerShell の `Get-Content`／`Set-Content` で書き換えない（文字コードを取り違えて壊れる）。編集は Edit／Write のツールで行う。
- esbuild（tsx が使う）のビルドスクリプトは `pnpm-workspace.yaml` の `allowBuilds` で許可している。
- 開発サーバーのプレビューは `.claude/launch.json`（ポート5173。PC だけ）。
