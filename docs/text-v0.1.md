# 画面の文言の一覧（v0.1）

`pnpm export-text` で `src/text/` から作る。手で書き換えない（文言を直すときは `src/text/` を直して、書き出し直す）。

- 差し込み（名前、ダメージなど）は、いちばん長くなる見本の値で埋めている。
- 「ふりがな」の列は、ふりがなモードで漢字の上に付く読みを（）で示したもの。漢字がない文言は、漢字モードと同じ。
- 行数は、スマホ（幅 375px）での見込み（ふりがな／漢字）。上限を超えると `pnpm test` が失敗する。

## common

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| common.back | wide | 戻る | 戻（もど）る | 1／1（上限 1） |
| common.close | wide | 閉じる | 閉（と）じる | 1／1（上限 1） |
| common.next | wide | 次へ | 次（つぎ）へ | 1／1（上限 1） |
| common.settings | half | 設定 | 設定（せってい） | 1／1（上限 2） |
| common.loading | label | 読み込み中… | 読（よ）み込（こ）み中（ちゅう）… | 1／1（上限 1） |
| common.skip | label | タップで 進む | タップで 進（すす）む | 1／1（上限 1） |
| common.level | label | Lv10 | 〃 | 1／1（上限 1） |
| common.hp | label | HP 99/99 | 〃 | 1／1（上限 1） |
| common.mp | label | MP 99/99 | 〃 | 1／1（上限 1） |

## title

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| title.gameName | label | ISO QUEST | 〃 | 1／1（上限 1） |
| title.subtitle | label | クイズで たたかう 大冒険 | クイズで たたかう 大冒険（だいぼうけん） | 1／1（上限 1） |
| title.start | wide | 始める | 始（はじ）める | 1／1（上限 1） |
| title.failed | note | 問題を 読み込めません でした。大人の 人に 知らせてね | 問題（もんだい）を 読（よ）み込（こ）めません でした。大人（おとな）の 人（ひと）に 知（し）らせてね | 2／2（上限 3） |

## select

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| select.heading | label | だれが 遊ぶ？ | だれが 遊（あそ）ぶ？ | 1／1（上限 1） |
| select.newPlayer | wide | 新しく 作る | 新（あたら）しく 作（つく）る | 1／1（上限 1） |
| select.cleared | label | はじまりの森 クリア | はじまりの森（もり） クリア | 1／1（上限 1） |

## create

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| create.heading | label | 新しい 冒険者 | 新（あたら）しい 冒険者（ぼうけんしゃ） | 1／1（上限 1） |
| create.name | label | 名前 | 名前（なまえ） | 1／1（上限 1） |
| create.nameHint | label | 8文字 まで | 8文字（もじ） まで | 1／1（上限 1） |
| create.difficulty | label | 難しさ | 難（むずか）しさ | 1／1（上限 1） |
| create.display | label | 文字の 表示 | 文字（もじ）の 表示（ひょうじ） | 1／1（上限 1） |
| create.create | wide | これで 始める | これで 始（はじ）める | 1／1（上限 1） |

## map

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| map.heading | label | 冒険の 地図 | 冒険（ぼうけん）の 地図（ちず） | 1／1（上限 1） |
| map.status | label | ステータスを 見る | ステータスを 見（み）る | 1／1（上限 1） |
| map.zukan | half | 図鑑 | 図鑑（ずかん） | 1／1（上限 2） |
| map.home | half | タイトル | 〃 | 1／1（上限 2） |
| map.here | label | いまここ | 〃 | 1／1（上限 1） |
| map.backToHere | label | いまここへ | 〃 | 1／1（上限 1） |
| map.dragHint | label | ゆびで うごかせるよ | 〃 | 1／1（上限 1） |
| map.soon | label | 準備中 | 準備中（じゅんびちゅう） | 1／1（上限 1） |
| map.locked | label | まだ 行けない | まだ 行（い）けない | 1／1（上限 1） |
| map.unknown | label | ？？？ | 〃 | 1／1（上限 1） |
| map.revealed | label | ひらけた！ | 〃 | 1／1（上限 1） |
| map.crowns | label | 王冠 100/100 | 王冠（おうかん） 100/100 | 1／1（上限 1） |
| map.enter | half | 行く！ | 行（い）く！ | 1／1（上限 2） |
| map.replay | half | もう一度 行く | もう一度（いちど） 行（い）く | 1／1（上限 2） |
| map.continue | half | 続きから | 続（つづ）きから | 1／1（上限 2） |
| map.theme | bubble | 乗り物・しくみに 弱い モンスターが 多い みたい | 乗（の）り物（もの）・しくみに 弱（よわ）い モンスターが 多（おお）い みたい | 2／2（上限 2） |
| map.recordClears | label | クリア | 〃 | 1／1（上限 1） |
| map.recordCombo | label | 最大 コンボ | 最大（さいだい） コンボ | 1／1（上限 1） |
| map.recordFewest | label | 何問で クリア | 何（なん）問（もん）で クリア | 1／1（上限 1） |
| map.recordZukan | label | 図鑑 | 図鑑（ずかん） | 1／1（上限 1） |
| map.soonBody | note | 続きは 準備中！ 新しい エリアを 作って いるよ | 続（つづ）きは 準備中（じゅんびちゅう）！ 新（あたら）しい エリアを 作（つく）って いるよ | 2／2（上限 3） |
| map.lockedBody | note | まだ 行けないよ。はじまりの森の ぬしを 倒すと 道が 開くよ | まだ 行（い）けないよ。はじまりの森（もり）の ぬしを 倒（たお）すと 道（みち）が 開（ひら）くよ | 2／2（上限 3） |
| map.lockedFar | note | まだ 行けないよ。この 先は 準備中だよ | まだ 行（い）けないよ。この 先（さき）は 準備中（じゅんびちゅう）だよ | 2／2（上限 3） |
| map.blocked | note | ほかの エリアの 冒険が 続いて いるよ | ほかの エリアの 冒険（ぼうけん）が 続（つづ）いて いるよ | 2／2（上限 3） |
| map.clearedTitle | bubble | はじまりの森 クリア！ | はじまりの森（もり） クリア！ | 1／1（上限 2） |
| map.clearedBody | note | 次の エリアは 準備中だよ。待っててね | 次（つぎ）の エリアは 準備中（じゅんびちゅう）だよ。待（ま）っててね | 2／2（上限 3） |
| map.changePlayer | wide | プレイヤーを 変える | プレイヤーを 変（か）える | 1／1（上限 1） |

## stage

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| stage.name | label | ステージ 99 | 〃 | 1／1（上限 1） |
| stage.bossStage | label | ボスの ステージ | 〃 | 1／1（上限 1） |
| stage.notCleared | label | まだ クリア して いないよ | 〃 | 1／1（上限 1） |
| stage.locked | label | 前の ステージを クリアしてね | 前（まえ）の ステージを クリアしてね | 1／1（上限 1） |
| stage.rowFewest | label | 99問で クリア | 99問（もん）で クリア | 1／1（上限 1） |
| stage.rowCombo | label | コンボ 99 | 〃 | 1／1（上限 1） |
| stage.nextBadge | label | つぎは ここ | 〃 | 1／1（上限 1） |
| stage.hereBadge | label | 続き | 続（つづ）き | 1／1（上限 1） |
| stage.missionNoMiss | label | 間違えずに クリア | 間違（まちが）えずに クリア | 1／1（上限 1） |
| stage.missionQuick | label | 99問 以内で クリア | 99問（もん） 以内（いない）で クリア | 1／1（上限 1） |
| stage.missionCombo | label | コンボ 99を 出す | コンボ 99を 出（だ）す | 1／1（上限 1） |
| stage.missionWeakness | label | 弱点で 99回 攻撃 | 弱点（じゃくてん）で 99回（かい） 攻撃（こうげき） | 1／1（上限 1） |
| stage.missionStars | label | ★5 以上に 99問 正解 | ★5 以上（いじょう）に 99問（もん） 正解（せいかい） | 1／1（上限 1） |
| stage.missionGenre | label | 乗り物・しくみに 99問 正解 | 乗（の）り物（もの）・しくみに 99問（もん） 正解（せいかい） | 1／1（上限 1） |
| stage.missionVariety | label | 99種類の ジャンルで 正解 | 99種類（しゅるい）の ジャンルで 正解（せいかい） | 1／1（上限 1） |
| stage.missionSpecial | label | ひっさつで 99回 攻撃 | ひっさつで 99回（かい） 攻撃（こうげき） | 1／1（上限 1） |
| stage.missionKeepHp | label | HPを 半分 残して クリア | HPを 半分（はんぶん） 残（のこ）して クリア | 1／1（上限 1） |
| stage.missionsHead | label | ミッション | 〃 | 1／1（上限 1） |
| stage.recordsHead | label | 記録 | 記録（きろく） | 1／1（上限 1） |
| stage.start | half | スタート！ | 〃 | 1／1（上限 2） |
| stage.missionsOpen | label | ミッションを 見る | ミッションを 見（み）る | 1／1（上限 1） |
| stage.progressCount | label | 99/100 | 〃 | 1／1（上限 1） |
| stage.progressMet | label | たっせい！ | 〃 | 1／1（上限 1） |
| stage.progressLeft | label | あと 99問 | あと 99問（もん） | 1／1（上限 1） |
| stage.progressOver | label | ざんねん | 〃 | 1／1（上限 1） |
| stage.progressNoMissOk | label | いまの ところ ◯ | 〃 | 1／1（上限 1） |
| stage.progressHpOk | label | いまの HPなら ◯ | 〃 | 1／1（上限 1） |
| stage.progressHpLow | label | HPを 回復しよう | HPを 回復（かいふく）しよう | 1／1（上限 1） |
| stage.metToast | label | ミッション たっせい！ | 〃 | 1／1（上限 1） |
| stage.progressNote | note | 王冠は ステージを クリアすると もらえるよ | 王冠（おうかん）は ステージを クリアすると もらえるよ | 2／2（上限 3） |
| stage.missionNew | label | ゲット！ | 〃 | 1／1（上限 1） |
| stage.crownsLabel | label | 王冠 99こ | 王冠（おうかん） 99こ | 1／1（上限 1） |
| stage.lockedMark | label | まだ 行けない | まだ 行（い）けない | 1／1（上限 1） |
| stage.clearedMark | label | クリア 済み | クリア 済（ず）み | 1／1（上限 1） |
| stage.noDamageMark | label | ノーダメージ | 〃 | 1／1（上限 1） |
| stage.back | half | 地図へ | 地図（ちず）へ | 1／1（上限 2） |
| stage.clearMark | label | ステージ クリア | 〃 | 1／1（上限 1） |
| stage.cleared | bubble | ステージ 99 クリア！ | 〃 | 1／1（上限 2） |
| stage.defeatedCount | label | 倒した 数 99 | 倒（たお）した 数（かず） 99 | 1／1（上限 1） |
| stage.nextStage | wide | 次の ステージへ | 次（つぎ）の ステージへ | 1／1（上限 1） |
| stage.toList | wide | ステージ 一覧へ | ステージ 一覧（いちらん）へ | 1／1（上限 1） |
| stage.healTip | note | ステージを クリアすると HPと MPが 元に 戻るよ | ステージを クリアすると HPと MPが 元（もと）に 戻（もど）るよ | 2／2（上限 3） |

## outcome

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| outcome.defeated | bubble | アイウエオカを 倒した！ | アイウエオカを 倒（たお）した！ | 1／1（上限 2） |
| outcome.exp | label | 経験値 +30 | 経験値（けいけんち） +30 | 1／1（上限 1） |
| outcome.levelUp | label | レベルアップ！ Lv10 | 〃 | 1／1（上限 1） |
| outcome.levelUpShort | label | レベルアップ！ | 〃 | 1／1（上限 1） |
| outcome.expTag | label | 経験値 | 経験値（けいけんち） | 1／1（上限 1） |
| outcome.expValue | label | +30 | 〃 | 1／1（上限 1） |
| outcome.levelTag | label | レベル | 〃 | 1／1（上限 1） |
| outcome.levelValue | label | Lv10に アップ！ | 〃 | 1／1（上限 1） |
| outcome.growth | label | 最大HP +99　最大MP +99 | 最大（さいだい）HP +99　最大（さいだい）MP +99 | 1／1（上限 1） |
| outcome.nextLevel | label | 次の レベルまで あと 30 | 次（つぎ）の レベルまで あと 30 | 1／1（上限 1） |
| outcome.maxLevel | label | 今は これが 最高 レベル | 今（いま）は これが 最高（さいこう） レベル | 1／1（上限 1） |
| outcome.spellLearned | bubble | 呪文「まもりのたて」を 覚えた！ | 呪文（じゅもん）「まもりのたて」を 覚（おぼ）えた！ | 1／1（上限 2） |
| outcome.spellsLearnedMany | bubble | 呪文を 99つ 覚えた！ | 呪文（じゅもん）を 99つ 覚（おぼ）えた！ | 1／1（上限 2） |
| outcome.noAttack | note | 呪文を 使っても 敵の 攻撃は 来ないよ | 呪文（じゅもん）を 使（つか）っても 敵（てき）の 攻撃（こうげき）は 来（こ）ないよ | 2／2（上限 3） |
| outcome.weakness | label | 弱点：乗り物・しくみ | 弱点（じゃくてん）：乗（の）り物（もの）・しくみ | 1／1（上限 1） |
| outcome.weaknessUnknown | label | 弱点：？ | 弱点（じゃくてん）：？ | 1／1（上限 1） |
| outcome.progress | label | 進み具合 | 進（すす）み具合（ぐあい） | 1／1（上限 1） |
| outcome.boss | label | ボス | 〃 | 1／1（上限 1） |
| outcome.advance | wide | 次へ 進む | 次（つぎ）へ 進（すす）む | 1／1（上限 1） |
| outcome.advanceBoss | wide | ボスに 挑む | ボスに 挑（いど）む | 1／1（上限 1） |
| outcome.areaCleared | bubble | はじまりの森 クリア！ | はじまりの森（もり） クリア！ | 1／1（上限 2） |
| outcome.firstClear | label | 初めての クリア！ | 初（はじ）めての クリア！ | 1／1（上限 1） |
| outcome.newRecord | label | 新記録！ | 新記録（しんきろく）！ | 1／1（上限 1） |
| outcome.recordNoDamage | label | ノーダメージ クリア | 〃 | 1／1（上限 1） |
| outcome.bestiary | bubble | 図鑑 100/100　弱点 発見 100 | 図鑑（ずかん） 100/100　弱点（じゃくてん） 発見（はっけん） 100 | 1／1（上限 2） |
| outcome.gridBestiary | label | 図鑑 | 図鑑（ずかん） | 1／1（上限 1） |
| outcome.gridCombo | label | 最大 コンボ | 最大（さいだい） コンボ | 1／1（上限 1） |
| outcome.gridFewest | label | 何問で クリア | 何（なん）問（もん）で クリア | 1／1（上限 1） |
| outcome.questionsUnit | label | 問 | 問（もん） | 1／1（上限 1） |

## defeat

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| defeat.lost | bubble | やられて しまった… | 〃 | 1／1（上限 2） |
| defeat.bossHpLeft | label | ボスの 残り HP 99 | ボスの 残（のこ）り HP 99 | 1／1（上限 1） |
| defeat.keepGrowth | note | レベルと 経験値は 減らないよ | レベルと 経験値（けいけんち）は 減（へ）らないよ | 1／1（上限 3） |
| defeat.expFromBoss | bubble | 戦った ぶん 経験値を もらえた！ | 戦（たたか）った ぶん 経験値（けいけんち）を もらえた！ | 1／1（上限 2） |
| defeat.retryBoss | wide | もう一度 ボスへ | もう一度（いちど） ボスへ | 1／1（上限 1） |
| defeat.walk | wide | 最後の ステージの 初めから | 最後（さいご）の ステージの 初（はじ）めから | 1／1（上限 1） |
| defeat.restart | wide | ステージの 初めから | ステージの 初（はじ）めから | 1／1（上限 1） |
| defeat.exit | wide | エリアを 出る | エリアを 出（で）る | 1／1（上限 1） |
| defeat.recommended | label | おすすめ | 〃 | 1／1（上限 1） |
| defeat.suggestRelaxed | bubble | 難しさを「のんびり」に してみる？ | 難（むずか）しさを「のんびり」に してみる？ | 2／2（上限 2） |
| defeat.toRelaxed | wide | のんびりに する | 〃 | 1／1（上限 1） |
| defeat.relaxedDone | label | 「のんびり」に したよ | 〃 | 1／1（上限 1） |

## mapUpcoming

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| mapUpcoming.cave | label | 海辺の 洞窟 | 海辺（うみべ）の 洞窟（どうくつ） | 1／1（上限 1） |
| mapUpcoming.ruins | label | 砂漠の 遺跡 | 砂漠（さばく）の 遺跡（いせき） | 1／1（上限 1） |
| mapUpcoming.fruit | label | 果物の 島 | 果物（くだもの）の 島（しま） | 1／1（上限 1） |
| mapUpcoming.snow | label | 雪山の 村 | 雪山（ゆきやま）の 村（むら） | 1／1（上限 1） |
| mapUpcoming.festival | label | お祭りの 町 | お祭（まつ）りの 町（まち） | 1／1（上限 1） |
| mapUpcoming.factory | label | からくり 工場 | からくり 工場（こうじょう） | 1／1（上限 1） |
| mapUpcoming.observatory | label | 星の 天文台 | 星（ほし）の 天文台（てんもんだい） | 1／1（上限 1） |
| mapUpcoming.library | label | 魔法の 図書館 | 魔法（まほう）の 図書館（としょかん） | 1／1（上限 1） |
| mapUpcoming.volcano | label | 火山の 谷 | 火山（かざん）の 谷（たに） | 1／1（上限 1） |
| mapUpcoming.seatemple | label | 海の 底の 神殿 | 海（うみ）の 底（そこ）の 神殿（しんでん） | 1／1（上限 1） |
| mapUpcoming.toyland | label | おもちゃの 国 | おもちゃの 国（くに） | 1／1（上限 1） |
| mapUpcoming.skytemple | label | 空の 神殿 | 空（そら）の 神殿（しんでん） | 1／1（上限 1） |
| mapUpcoming.ice | label | 氷の 城塞 | 氷（こおり）の 城塞（じょうさい） | 1／1（上限 1） |
| mapUpcoming.darkforest | label | 闇の 森 | 闇（やみ）の 森（もり） | 1／1（上限 1） |
| mapUpcoming.castle | label | 魔王の 城 | 魔王（まおう）の 城（しろ） | 1／1（上限 1） |

## status

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| status.heading | label | ステータス | 〃 | 1／1（上限 1） |
| status.exp | label | 経験値 | 経験値（けいけんち） | 1／1（上限 1） |
| status.spells | label | 覚えた 呪文 | 覚（おぼ）えた 呪文（じゅもん） | 1／1（上限 1） |
| status.notYet | label | Lv10で 覚える | Lv10で 覚（おぼ）える | 1／1（上限 1） |
| status.zukan | label | 図鑑 | 図鑑（ずかん） | 1／1（上限 1） |
| status.weaknessFound | label | 弱点 発見 | 弱点（じゃくてん） 発見（はっけん） | 1／1（上限 1） |
| status.bestCombo | label | 最大 コンボ | 最大（さいだい） コンボ | 1／1（上限 1） |

## zukan

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| zukan.heading | label | モンスター 図鑑 | モンスター 図鑑（ずかん） | 1／1（上限 1） |
| zukan.weaknessCount | label | 弱点 100 | 弱点（じゃくてん） 100 | 1／1（上限 1） |
| zukan.unseen | label | ？？？ | 〃 | 1／1（上限 1） |
| zukan.unseenTap | bubble | まだ 出会って いないよ | まだ 出会（であ）って いないよ | 1／1（上限 2） |
| zukan.defeatedCount | label | 倒した 数 99 | 倒（たお）した 数（かず） 99 | 1／1（上限 1） |
| zukan.descLocked | note | 弱点が 分かると 説明が 読めるよ | 弱点（じゃくてん）が 分（わ）かると 説明（せつめい）が 読（よ）めるよ | 1／1（上限 3） |

## field

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| field.walkIn | bubble | はじまりの森に やってきた！ | はじまりの森（もり）に やってきた！ | 1／1（上限 2） |
| field.walk0 | bubble | 奥へ 進んだ… | 奥（おく）へ 進（すす）んだ… | 1／1（上限 2） |
| field.walk1 | bubble | ずんずん 進む… | ずんずん 進（すす）む… | 1／1（上限 2） |
| field.walk2 | bubble | 道を 進んだ… | 道（みち）を 進（すす）んだ… | 1／1（上限 2） |
| field.walkBoss | bubble | 道の 先に 大きな 影が… | 道（みち）の 先（さき）に 大（おお）きな 影（かげ）が… | 1／1（上限 2） |
| field.encounter | bubble | しげみから なにかが 飛び出して きた！ | しげみから なにかが 飛（と）び出（だ）して きた！ | 2／2（上限 2） |
| field.lair | bubble | ぬしの すみかに ふみこんだ！ | 〃 | 1／1（上限 2） |
| field.resume | bubble | 先へ 進もう | 先（さき）へ 進（すす）もう | 1／1（上限 2） |
| field.resumeBoss | bubble | この 先に ぬしが いる… | この 先（さき）に ぬしが いる… | 1／1（上限 2） |
| field.advance | wide | 進む | 進（すす）む | 1／1（上限 1） |
| field.advanceBoss | wide | ボスに 挑む | ボスに 挑（いど）む | 1／1（上限 1） |

## settings

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| settings.heading | label | メニュー | 〃 | 1／1（上限 1） |
| settings.difficulty | label | 難しさ | 難（むずか）しさ | 1／1（上限 1） |
| settings.difficultyNote | label | 次の 戦いから 変わるよ | 次（つぎ）の 戦（たたか）いから 変（か）わるよ | 1／1（上限 1） |
| settings.display | label | 文字の 表示 | 文字（もじ）の 表示（ひょうじ） | 1／1（上限 1） |
| settings.bgm | label | 音楽 | 音楽（おんがく） | 1／1（上限 1） |
| settings.sound | label | 効果音 | 効果音（こうかおん） | 1／1（上限 1） |
| settings.soundOn | half | あり | 〃 | 1／1（上限 2） |
| settings.soundOff | half | なし | 〃 | 1／1（上限 2） |
| settings.exitArea | wide | エリアを 出る | エリアを 出（で）る | 1／1（上限 1） |
| settings.exitAreaSub | label | 地図に 戻る | 地図（ちず）に 戻（もど）る | 1／1（上限 1） |
| settings.changePlayerSub | label | ほかの 人と 交代 | ほかの 人（ひと）と 交代（こうたい） | 1／1（上限 1） |
| settings.exitTitle | label | エリアを 出る？ | エリアを 出（で）る？ | 1／1（上限 1） |
| settings.exitConfirm | note | 出ると この ステージは 初めから。レベルと 経験値は 減らないよ | 出（で）ると この ステージは 初（はじ）めから。レベルと 経験値（けいけんち）は 減（へ）らないよ | 3／3（上限 3） |
| settings.exitStay | wide | 冒険を 続ける | 冒険（ぼうけん）を 続（つづ）ける | 1／1（上限 1） |
| settings.exitLeave | half | 出る | 出（で）る | 1／1（上限 2） |
| settings.exitResume | note | やめる ときは 出なくて いいよ。次も ここから 遊べるよ | やめる ときは 出（で）なくて いいよ。次（つぎ）も ここから 遊（あそ）べるよ | 2／2（上限 3） |
| settings.autoSave | note | 冒険は 自動で セーブ されるよ | 冒険（ぼうけん）は 自動（じどう）で セーブ されるよ | 1／1（上限 3） |
| settings.export | wide | ファイルに 書き出す | ファイルに 書（か）き出（だ）す | 1／1（上限 1） |
| settings.exported | bubble | ファイルに 書き出したよ | ファイルに 書（か）き出（だ）したよ | 1／1（上限 2） |
| settings.artCredit | note | 絵は 画像生成 AI（Gemini）で 作りました | 絵（え）は 画像（がぞう）生成（せいせい） AI（Gemini）で 作（つく）りました | 2／2（上限 3） |

## storage

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| storage.forAdults | label | 大人の 人へ | 大人（おとな）の 人（ひと）へ | 1／1（上限 1） |
| storage.unavailableKid | bubble | とじると 最初からに なるよ | とじると 最初（さいしょ）からに なるよ | 1／1（上限 2） |
| storage.unavailableAdult | note | ページを 読み込み直すか、プライベート ブラウズを やめてください | ページを 読（よ）み込（こ）み直（なお）すか、プライベート ブラウズを やめてください | 3／3（上限 3） |
| storage.unavailableExport | note | とじる 前に 設定から ファイルに 書き出せます | とじる 前（まえ）に 設定（せってい）から ファイルに 書（か）き出（だ）せます | 2／2（上限 3） |
| storage.writeFailedKid | bubble | 保存 できなかったよ | 保存（ほぞん） できなかったよ | 1／1（上限 2） |
| storage.writeFailedAdult | note | ページを 読み込み直すか、空き容量を 確かめてください | ページを 読（よ）み込（こ）み直（なお）すか、空（あ）き容量（ようりょう）を 確（たし）かめてください | 3／3（上限 3） |
| storage.skipped | note | 読めない データが あります。大人の 人に 知らせてね | 読（よ）めない データが あります。大人（おとな）の 人（ひと）に 知（し）らせてね | 2／2（上限 3） |
| storage.runDropped | note | 冒険は ステージの 初めからに なったよ。レベルは そのままだよ | 冒険（ぼうけん）は ステージの 初（はじ）めからに なったよ。レベルは そのままだよ | 2／2（上限 3） |

## import

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| import.button | wide | ファイルから 読み込む | ファイルから 読（よ）み込（こ）む | 1／1（上限 1） |
| import.failed | note | この ファイルは 読み込めません | この ファイルは 読（よ）み込（こ）めません | 1／1（上限 3） |
| import.newer | note | 新しい 版の データです。ページを 読み込み直してね | 新（あたら）しい 版（はん）の データです。ページを 読（よ）み込（こ）み直（なお）してね | 3／2（上限 3） |
| import.tooLarge | note | ファイルが 大きすぎます | ファイルが 大（おお）きすぎます | 1／1（上限 3） |
| import.overwriteTitle | bubble | ああああああああの データを 上書き する？ | ああああああああの データを 上書（うわが）き する？ | 2／2（上限 2） |
| import.now | note | いま：Lv10（2026/12/31 23:59） | 〃 | 2／2（上限 3） |
| import.incoming | note | 読み込む：Lv10（2026/12/31 23:59） | 読（よ）み込（こ）む：Lv10（2026/12/31 23:59） | 2／2（上限 3） |
| import.unreadable | note | この 端末の データは 読めません | この 端末（たんまつ）の データは 読（よ）めません | 1／1（上限 3） |
| import.older | note | 今より 前の データだよ | 今（いま）より 前（まえ）の データだよ | 1／1（上限 3） |
| import.cancel | wide | やめる | 〃 | 1／1（上限 1） |
| import.overwrite | half | 上書き する | 上書（うわが）き する | 1／1（上限 2） |
| import.done | bubble | ああああああああの データを 読み込んだよ | ああああああああの データを 読（よ）み込（こ）んだよ | 2／2（上限 2） |

## battle

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| battle.appear | bubble | アイウエオカが 現れた！ | アイウエオカが 現（あらわ）れた！ | 1／1（上限 2） |
| battle.bossAppear | bubble | ボスの アイウエオカが 現れた！ | ボスの アイウエオカが 現（あらわ）れた！ | 1／1（上限 2） |
| battle.chooseGenre | bubble | ジャンルを 選んで 攻撃だ！ | ジャンルを 選（えら）んで 攻撃（こうげき）だ！ | 1／1（上限 2） |
| battle.correct | bubble | 〇 正解！ | 〇 正解（せいかい）！ | 1／1（上限 2） |
| battle.correctMark | label | 〇 | 〃 | 1／1（上限 1） |
| battle.wrong | bubble | × 残念… | × 残念（ざんねん）… | 1／1（上限 2） |
| battle.answerIs | bubble | 答えは「あいうえおかきくけこさし」 | 答（こた）えは「あいうえおかきくけこさし」 | 2／2（上限 2） |
| battle.wrongAnswerIs | bubble | × 答えは 「あいうえおかきくけこさし」 | × 答（こた）えは 「あいうえおかきくけこさし」 | 2／2（上限 2） |
| battle.attack | bubble | ああああああああの 攻撃！ | ああああああああの 攻撃（こうげき）！ | 1／1（上限 2） |
| battle.special | bubble | 必殺技！ | 必殺技（ひっさつわざ）！ | 1／1（上限 2） |
| battle.hinotamaHit | bubble | ひのたまが きいた！ | 〃 | 1／1（上限 2） |
| battle.specialPrepared | bubble | ひっさつを ためた！ 正解で 2倍！ | ひっさつを ためた！ 正解（せいかい）で 2倍（ばい）！ | 2／2（上限 2） |
| battle.hinotamaCast | bubble | ひのたま！ 次の 正解で ダメージ +99 | ひのたま！ 次（つぎ）の 正解（せいかい）で ダメージ +99 | 2／2（上限 2） |
| battle.specialLost | bubble | ひっさつは 消えた… | ひっさつは 消（き）えた… | 1／1（上限 2） |
| battle.hinotamaLost | bubble | ひのたまは 消えた… | ひのたまは 消（き）えた… | 1／1（上限 2） |
| battle.weaknessHit | bubble | 効果抜群！ | 効果（こうか）抜群（ばつぐん）！ | 1／1（上限 2） |
| battle.weaknessRevealed | bubble | 弱点は 乗り物・しくみ！ | 弱点（じゃくてん）は 乗（の）り物（もの）・しくみ！ | 1／1（上限 2） |
| battle.miyaburu | bubble | みやぶった！ 弱点は 乗り物・しくみ | みやぶった！ 弱点（じゃくてん）は 乗（の）り物（もの）・しくみ | 2／2（上限 2） |
| battle.enemyAttack | bubble | アイウエオカの 攻撃！ | アイウエオカの 攻撃（こうげき）！ | 1／1（上限 2） |
| battle.heal | bubble | いやし！ HPが 99 回復した | いやし！ HPが 99 回復（かいふく）した | 1／1（上限 2） |
| battle.futatsukeshi | bubble | ふたつけし！ 間違いを 2つ 消した | ふたつけし！ 間違（まちが）いを 2つ 消（け）した | 2／2（上限 2） |
| battle.defeated | bubble | アイウエオカを 倒した！ | アイウエオカを 倒（たお）した！ | 1／1（上限 2） |
| battle.playerDefeated | bubble | やられて しまった… | 〃 | 1／1（上限 2） |
| battle.bossAhead | bubble | あと 99匹で ボス！ | あと 99匹（ひき）で ボス！ | 1／1（上限 2） |
| battle.bossNext | bubble | いよいよ ボスだ！ | 〃 | 1／1（上限 2） |
| battle.stageAhead | bubble | あと 99匹で ステージ クリア！ | あと 99匹（ひき）で ステージ クリア！ | 1／1（上限 2） |
| battle.areaCleared | bubble | はじまりの森 クリア！ | はじまりの森（もり） クリア！ | 1／1（上限 2） |
| battle.praise | label | 99 れんぞく 正解！ | 99 れんぞく 正解（せいかい）！ | 1／1（上限 1） |
| battle.gauge | label | ひっさつ | 〃 | 1／1（上限 1） |
| battle.specialButton | half | ひっさつ | 〃 | 1／1（上限 2） |
| battle.specialCharged | half | ためちゅう | 〃 | 1／1（上限 2） |
| battle.spellsSupport | label | たすける | 〃 | 1／1（上限 1） |
| battle.spellsAttack | label | こうげき | 〃 | 1／1（上限 1） |
| battle.next | wide | 次へ | 次（つぎ）へ | 1／1（上限 1） |
| battle.spells | half | 呪文 | 呪文（じゅもん） | 1／1（上限 2） |
| battle.mpCost | label | MP 99 | 〃 | 1／1（上限 1） |
| battle.weakness | label | 弱点 | 弱点（じゃくてん） | 1／1（上限 1） |
| battle.weaknessUnknown | label | 弱点 ？ | 弱点（じゃくてん） ？ | 1／1（上限 1） |
| battle.dangerLabel | label | 危ない！ | 危（あぶ）ない！ | 1／1（上限 1） |
| battle.danger | bubble | 危ない！ 呪文の「いやし」を 使おう | 危（あぶ）ない！ 呪文（じゅもん）の「いやし」を 使（つか）おう | 2／2（上限 2） |
| battle.dangerNoMp | bubble | 危ない！ 気を つけて | 危（あぶ）ない！ 気（き）を つけて | 1／1（上限 2） |
| battle.reasonMp | label | MPが 足りない | MPが 足（た）りない | 1／1（上限 1） |
| battle.reasonHpFull | label | HPは 満タン | HPは 満（まん）タン | 1／1（上限 1） |
| battle.reasonKnown | label | 弱点は もう 分かってる | 弱点（じゃくてん）は もう 分（わ）かってる | 1／1（上限 1） |
| battle.reasonQuestionOnly | label | 問題が 出たら 使える | 問題（もんだい）が 出（で）たら 使（つか）える | 1／1（上限 1） |
| battle.reasonUsed | label | もう 使った | もう 使（つか）った | 1／1（上限 1） |
| battle.reasonNotNow | label | 今は 使えない | 今（いま）は 使（つか）えない | 1／1（上限 1） |
| battle.reasonSelectOnly | label | ジャンルを 選ぶ まえに 使える | ジャンルを 選（えら）ぶ まえに 使（つか）える | 1／1（上限 1） |
| battle.reasonPrepared | label | もう ためて いる | 〃 | 1／1（上限 1） |
| battle.specialNotNow | label | ジャンルを 選ぶ まえに 使えるよ | ジャンルを 選（えら）ぶ まえに 使（つか）えるよ | 1／1（上限 1） |
| battle.specialNotFull | label | ゲージが たまったら 使えるよ | ゲージが たまったら 使（つか）えるよ | 1／1（上限 1） |
| battle.specialReady | label | ひっさつ ためちゅう | 〃 | 1／1（上限 1） |
| battle.hinotamaReady | label | ひのたま じゅんびOK | 〃 | 1／1（上限 1） |
| battle.spellsAttackNote | label | 次の 正解で ダメージ +99 | 次（つぎ）の 正解（せいかい）で ダメージ +99 | 1／1（上限 1） |
| battle.hinotamaPlus | label | ダメージ +99 | 〃 | 1／1（上限 1） |
| battle.hinotamaDouble | label | ダメージ 99倍 | ダメージ 99倍（ばい） | 1／1（上限 1） |
| battle.bossWarn | label | ボスが くる！ | 〃 | 1／1（上限 1） |
| battle.answer | label | 答え | 答（こた）え | 1／1（上限 1） |
| battle.cutin | label | ひっさつわざ！ | 〃 | 1／1（上限 1） |

## tutorial

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| tutorial.chooseWeakness | bubble | 乗り物・しくみに 弱い 敵が 多いよ。選んで みよう | 乗（の）り物（もの）・しくみに 弱（よわ）い 敵（てき）が 多（おお）いよ。選（えら）んで みよう | 2／2（上限 2） |
| tutorial.correctAttacks | bubble | 正解 すると 攻撃！ そのあと 敵の 番だよ | 正解（せいかい） すると 攻撃（こうげき）！ そのあと 敵（てき）の 番（ばん）だよ | 2／2（上限 2） |
| tutorial.weaknessDouble | bubble | 弱点（弱い ジャンル）だと ダメージ 2倍！ | 弱点（じゃくてん）（弱（よわ）い ジャンル）だと ダメージ 2倍（ばい）！ | 2／2（上限 2） |
| tutorial.starMeaning | bubble | ★が 多いほど 難しいけど 強い 攻撃！ | ★が 多（おお）いほど 難（むずか）しいけど 強（つよ）い 攻撃（こうげき）！ | 2／2（上限 2） |

## tips

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| tips.specialFull | bubble | ［ひっさつ］を 押してから 得意な ジャンルを 選ぼう！ | ［ひっさつ］を 押（お）してから 得意（とくい）な ジャンルを 選（えら）ぼう！ | 2／2（上限 2） |
| tips.healIntro | bubble | 呪文の「いやし」で HPを 回復！ 敵は 攻撃しないよ | 呪文（じゅもん）の「いやし」で HPを 回復（かいふく）！ 敵（てき）は 攻撃（こうげき）しないよ | 2／2（上限 2） |

## spellHint

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| spellHint.miyaburu | bubble | 弱点が 分からない ときは「みやぶる」 | 弱点（じゃくてん）が 分（わ）からない ときは「みやぶる」 | 2／2（上限 2） |
| spellHint.futatsukeshi | bubble | 分からない 問題は「ふたつけし」 | 分（わ）からない 問題（もんだい）は「ふたつけし」 | 1／1（上限 2） |
| spellHint.hinotama | bubble | ひのたまを 覚えた！ 次の 正解が 強く なる | ひのたまを 覚（おぼ）えた！ 次（つぎ）の 正解（せいかい）が 強（つよ）く なる | 2／2（上限 2） |

## genre

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| genre.ikimono | half | 生き物 | 生（い）き物（もの） | 1／1（上限 2） |
| genre.rika | half | 理科 | 理科（りか） | 1／1（上限 2） |
| genre.chiri | half | 地理 | 地理（ちり） | 1／1（上限 2） |
| genre.rekishi | half | 歴史 | 歴史（れきし） | 1／1（上限 2） |
| genre.sansu | half | 算数 | 算数（さんすう） | 1／1（上限 2） |
| genre.kotoba | half | 言葉 | 言葉（ことば） | 1／1（上限 2） |
| genre.eigo | half | 英語 | 英語（えいご） | 1／1（上限 2） |
| genre.tabemono | half | 食べ物 | 食（た）べ物（もの） | 1／1（上限 2） |
| genre.sports | half | スポーツ | 〃 | 1／1（上限 2） |
| genre.norimono | half | 乗り物・しくみ | 乗（の）り物（もの）・しくみ | 1／1（上限 2） |
| genre.geijutsu | half | 芸術 | 芸術（げいじゅつ） | 1／1（上限 2） |
| genre.nazonazo | half | なぞなぞ | 〃 | 1／1（上限 2） |

## difficulty

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| difficulty.relaxed.name | label | のんびり | 〃 | 1／1（上限 1） |
| difficulty.relaxed.description | label | やさしい 問題が 多め | やさしい 問題（もんだい）が 多（おお）め | 1／1（上限 1） |
| difficulty.normal.name | label | ふつう | 〃 | 1／1（上限 1） |
| difficulty.normal.description | label | いろいろな 問題が 出る | いろいろな 問題（もんだい）が 出（で）る | 1／1（上限 1） |
| difficulty.challenge.name | label | 挑戦 | 挑戦（ちょうせん） | 1／1（上限 1） |
| difficulty.challenge.description | label | 難しい 問題が 多め | 難（むずか）しい 問題（もんだい）が 多（おお）め | 1／1（上限 1） |

## display

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| display.furigana.name | label | ふりがな | 〃 | 1／1（上限 1） |
| display.furigana.description | label | 漢字に 読み方を 付ける | 漢字（かんじ）に 読（よ）み方（かた）を 付（つ）ける | 1／1（上限 1） |
| display.kanji.name | label | 漢字だけ | 漢字（かんじ）だけ | 1／1（上限 1） |
| display.kanji.description | label | 読み方を 付けない | 読（よ）み方（かた）を 付（つ）けない | 1／1（上限 1） |

## spell

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| spell.iyashi.name | half | いやし | 〃 | 1／1（上限 2） |
| spell.iyashi.learned | note | HPが 減ったら「いやし」で 回復 できるよ | HPが 減（へ）ったら「いやし」で 回復（かいふく） できるよ | 2／2（上限 3） |
| spell.miyaburu.name | half | みやぶる | 〃 | 1／1（上限 2） |
| spell.miyaburu.learned | note | 敵の 弱点が 分かる 呪文 だよ | 敵（てき）の 弱点（じゃくてん）が 分（わ）かる 呪文（じゅもん） だよ | 1／1（上限 3） |
| spell.futatsukeshi.name | half | ふたつけし | 〃 | 1／1（上限 2） |
| spell.futatsukeshi.learned | note | 間違いの 答えを 2つ 消す 呪文 だよ | 間違（まちが）いの 答（こた）えを 2つ 消（け）す 呪文（じゅもん） だよ | 2／2（上限 3） |
| spell.hinotama.name | half | ひのたま | 〃 | 1／1（上限 2） |
| spell.hinotama.learned | note | 次の 正解の 攻撃を 強く する 呪文。ジャンルを 選ぶ ときに 使う | 次（つぎ）の 正解（せいかい）の 攻撃（こうげき）を 強（つよ）く する 呪文（じゅもん）。ジャンルを 選（えら）ぶ ときに 使（つか）う | 3／3（上限 3） |
| spell.yobinaoshi.name | half | よびなおし | 〃 | 1／1（上限 2） |
| spell.yobinaoshi.learned | note | ジャンルを 選び直せる 呪文 だよ | ジャンルを 選（えら）び直（なお）せる 呪文（じゅもん） だよ | 1／1（上限 3） |
| spell.mamorinotate.name | half | まもりのたて | 〃 | 1／1（上限 2） |
| spell.mamorinotate.learned | note | 次に 間違えても ダメージを 受けない 呪文 だよ | 次（つぎ）に 間違（まちが）えても ダメージを 受（う）けない 呪文（じゅもん） だよ | 2／2（上限 3） |
