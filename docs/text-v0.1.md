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

## title

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| title.gameName | label | ISO QUEST | 〃 | 1／1（上限 1） |
| title.subtitle | label | クイズで 戦う 大冒険 | クイズで 戦（たたか）う 大冒険（だいぼうけん） | 1／1（上限 1） |
| title.start | wide | 始める | 始（はじ）める | 1／1（上限 1） |
| title.failed | note | 問題を 読み込めません でした。 大人の 人に 知らせてね | 問題（もんだい）を 読（よ）み込（こ）めません でした。 大人（おとな）の 人（ひと）に 知（し）らせてね | 2／2（上限 4） |

## select

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| select.heading | label | 誰が 遊ぶ？ | 誰（だれ）が 遊（あそ）ぶ？ | 1／1（上限 1） |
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
| map.here | label | 今ここ | 今（いま）ここ | 1／1（上限 1） |
| map.backToHere | label | 今ここへ | 今（いま）ここへ | 1／1（上限 1） |
| map.dragHint | label | 指で 動かせるよ | 指（ゆび）で 動（うご）かせるよ | 1／1（上限 1） |
| map.soon | label | 準備中 | 準備中（じゅんびちゅう） | 1／1（上限 1） |
| map.locked | label | まだ 行けない | まだ 行（い）けない | 1／1（上限 1） |
| map.unknown | label | ？？？ | 〃 | 1／1（上限 1） |
| map.revealed | label | 道が 繋がった！ | 道（みち）が 繋（つな）がった！ | 1／1（上限 1） |
| map.crowns | label | 王冠 100/100 | 王冠（おうかん） 100/100 | 1／1（上限 1） |
| map.enter | half | 行く！ | 行（い）く！ | 1／1（上限 2） |
| map.replay | half | もう一度 行く | もう一度（いちど） 行（い）く | 1／1（上限 2） |
| map.continue | half | 続きから | 続（つづ）きから | 1／1（上限 2） |
| map.theme | bubble | 乗り物・しくみに 弱い 敵が 多いよ | 乗（の）り物（もの）・しくみに 弱（よわ）い 敵（てき）が 多（おお）いよ | 2／2（上限 3） |
| map.recordClears | label | クリア | 〃 | 1／1（上限 1） |
| map.recordCombo | label | 最大 コンボ | 最大（さいだい） コンボ | 1／1（上限 1） |
| map.recordFewest | label | 何問で クリア | 何（なん）問（もん）で クリア | 1／1（上限 1） |
| map.recordZukan | label | 図鑑 | 図鑑（ずかん） | 1／1（上限 1） |
| map.soonBody | note | 続きは 準備中！ 新しい エリアを 作って いるよ | 続（つづ）きは 準備中（じゅんびちゅう）！ 新（あたら）しい エリアを 作（つく）って いるよ | 2／2（上限 4） |
| map.lockedBody | note | まだ 行けないよ。 はじまりの森の ぬしに 勝つと 道が 繋がるよ | まだ 行（い）けないよ。 はじまりの森（もり）の ぬしに 勝（か）つと 道（みち）が 繋（つな）がるよ | 3／3（上限 4） |
| map.lockedFar | note | まだ 行けないよ。 この 先は 準備中だよ | まだ 行（い）けないよ。 この 先（さき）は 準備中（じゅんびちゅう）だよ | 2／2（上限 4） |
| map.blocked | note | 他の エリアの 冒険が 続いて いるよ | 他（ほか）の エリアの 冒険（ぼうけん）が 続（つづ）いて いるよ | 2／2（上限 4） |
| map.clearedSoonTitle | bubble | 次の エリアは 準備中だよ | 次（つぎ）の エリアは 準備中（じゅんびちゅう）だよ | 1／1（上限 3） |
| map.clearedSoonBody | note | 待っててね | 待（ま）っててね | 1／1（上限 4） |
| map.clearedOpenTitle | bubble | 次は はじまりの森！ | 次（つぎ）は はじまりの森（もり）！ | 1／1（上限 3） |
| map.clearedOpenBody | note | 新しい 道が 見えて くるよ | 新（あたら）しい 道（みち）が 見（み）えて くるよ | 1／1（上限 4） |
| map.areaOpenTitle | bubble | はじまりの森に 行けるように なった！ | はじまりの森（もり）に 行（い）けるように なった！ | 2／2（上限 3） |
| map.areaOpenBody | note | 入り口を 押すと ステージを 選べるよ | 入（い）り口（ぐち）を 押（お）すと ステージを 選（えら）べるよ | 2／2（上限 4） |
| map.changePlayer | wide | プレイヤーを 変える | プレイヤーを 変（か）える | 1／1（上限 1） |
| map.companions | label | 仲間 99匹 | 仲間（なかま） 99匹（ひき） | 1／1（上限 1） |

## stage

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| stage.name | label | ステージ 99 | 〃 | 1／1（上限 1） |
| stage.bossStage | label | ボスの ステージ | 〃 | 1／1（上限 1） |
| stage.notCleared | label | まだ クリア して いないよ | 〃 | 1／1（上限 1） |
| stage.locked | label | 前の ステージを クリアしてね | 前（まえ）の ステージを クリアしてね | 1／1（上限 1） |
| stage.rowFewest | label | 99問で クリア | 99問（もん）で クリア | 1／1（上限 1） |
| stage.rowCombo | label | コンボ 99 | 〃 | 1／1（上限 1） |
| stage.nextBadge | label | 次は ここ | 次（つぎ）は ここ | 1／1（上限 1） |
| stage.hereBadge | label | 続き | 続（つづ）き | 1／1（上限 1） |
| stage.missionNoMiss | label | 間違えずに クリア | 間違（まちが）えずに クリア | 1／1（上限 1） |
| stage.missionQuick | label | 99問 以内で クリア | 99問（もん） 以内（いない）で クリア | 1／1（上限 1） |
| stage.missionCombo | label | コンボ 99を 出す | コンボ 99を 出（だ）す | 1／1（上限 1） |
| stage.missionWeakness | label | 弱点で 99回 攻撃 | 弱点（じゃくてん）で 99回（かい） 攻撃（こうげき） | 1／1（上限 1） |
| stage.missionStars | label | ★5 以上に 99問 正解 | ★5 以上（いじょう）に 99問（もん） 正解（せいかい） | 1／1（上限 1） |
| stage.missionGenre | label | 乗り物・しくみに 99問 正解 | 乗（の）り物（もの）・しくみに 99問（もん） 正解（せいかい） | 1／1（上限 1） |
| stage.missionVariety | label | 99種類の ジャンルで 正解 | 99種類（しゅるい）の ジャンルで 正解（せいかい） | 1／1（上限 1） |
| stage.missionSkill | label | 仲間の スキルを 99回 使う | 仲間（なかま）の スキルを 99回（かい） 使（つか）う | 1／1（上限 1） |
| stage.missionKeepHp | label | HPを 半分 残して クリア | HPを 半分（はんぶん） 残（のこ）して クリア | 1／1（上限 1） |
| stage.missionsHead | label | ミッション | 〃 | 1／1（上限 1） |
| stage.recordsHead | label | 記録 | 記録（きろく） | 1／1（上限 1） |
| stage.start | half | スタート！ | 〃 | 1／1（上限 2） |
| stage.partyHead | label | 連れていく 仲間 | 連（つ）れていく 仲間（なかま） | 1／1（上限 1） |
| stage.partyCount | label | 99/3 | 〃 | 1／1（上限 1） |
| stage.partyEmpty | label | 仲間を 選んでね | 仲間（なかま）を 選（えら）んでね | 1／1（上限 1） |
| stage.partyFull | bubble | 3匹まで！ 誰かを 外してから 選んでね | 3匹（ひき）まで！ 誰（だれ）かを 外（はず）してから 選（えら）んでね | 2／2（上限 3） |
| stage.pickTitle | label | 連れていく 仲間を 選ぶ | 連（つ）れていく 仲間（なかま）を 選（えら）ぶ | 1／1（上限 1） |
| stage.pickHoldHint | label | 長押しで くわしく 見られるよ | 長押（ながお）しで くわしく 見（み）られるよ | 1／1（上限 1） |
| stage.pickSlot | label | 仲間を 選ぶ | 仲間（なかま）を 選（えら）ぶ | 1／1（上限 1） |
| stage.orderLevel | half | レベル順 | レベル順（じゅん） | 1／1（上限 2） |
| stage.orderRecommend | half | おすすめ | 〃 | 1／1（上限 2） |
| stage.recommendMark | label | おすすめ | 〃 | 1／1（上限 1） |
| stage.weakMark | label | まだ 弱い | まだ 弱（よわ）い | 1／1（上限 1） |
| stage.watchMark | label | きょうは みてるよ | 〃 | 1／1（上限 1） |
| stage.pickDone | wide | これで 決める | これで 決（き）める | 1／1（上限 1） |
| stage.missionsOpen | label | ミッションを 見る | ミッションを 見（み）る | 1／1（上限 1） |
| stage.progressCount | label | 99/100 | 〃 | 1／1（上限 1） |
| stage.progressMet | label | 達成！ | 達成（たっせい）！ | 1／1（上限 1） |
| stage.progressLeft | label | あと 99問 | あと 99問（もん） | 1／1（上限 1） |
| stage.progressOver | label | 残念 | 残念（ざんねん） | 1／1（上限 1） |
| stage.progressNoMissOk | label | 今の ところ ◯ | 今（いま）の ところ ◯ | 1／1（上限 1） |
| stage.progressHpOk | label | 今の HPなら ◯ | 今（いま）の HPなら ◯ | 1／1（上限 1） |
| stage.progressHpLow | label | HPを 回復しよう | HPを 回復（かいふく）しよう | 1／1（上限 1） |
| stage.metToast | label | ミッション 達成！ | ミッション 達成（たっせい）！ | 1／1（上限 1） |
| stage.progressNote | note | 王冠は ステージを クリアすると もらえるよ | 王冠（おうかん）は ステージを クリアすると もらえるよ | 2／2（上限 4） |
| stage.missionNew | label | ゲット！ | 〃 | 1／1（上限 1） |
| stage.crownsLabel | label | 王冠 99個 | 王冠（おうかん） 99個（こ） | 1／1（上限 1） |
| stage.lockedMark | label | まだ 行けない | まだ 行（い）けない | 1／1（上限 1） |
| stage.clearedMark | label | クリア 済み | クリア 済（ず）み | 1／1（上限 1） |
| stage.noDamageMark | label | ノーダメージ | 〃 | 1／1（上限 1） |
| stage.back | half | 地図へ | 地図（ちず）へ | 1／1（上限 2） |
| stage.clearMark | label | ステージ クリア | 〃 | 1／1（上限 1） |
| stage.cleared | bubble | ステージ 99 クリア！ | 〃 | 1／1（上限 3） |
| stage.nextStage | wide | 次の ステージへ | 次（つぎ）の ステージへ | 1／1（上限 1） |
| stage.toList | wide | ステージ 一覧へ | ステージ 一覧（いちらん）へ | 1／1（上限 1） |
| stage.healTip | note | ステージを クリアすると 仲間の HPが 元に 戻るよ | ステージを クリアすると 仲間（なかま）の HPが 元（もと）に 戻（もど）るよ | 2／2（上限 4） |

## outcome

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| outcome.defeated | bubble | アイウエオカに 勝った！ | アイウエオカに 勝（か）った！ | 1／1（上限 3） |
| outcome.rareDefeated | bubble | 珍しい モンスターに 勝った！ | 珍（めずら）しい モンスターに 勝（か）った！ | 1／1（上限 3） |
| outcome.rareBadge | label | 珍しい！ | 珍（めずら）しい！ | 1／1（上限 1） |
| outcome.exp | label | 経験値 +30 | 経験値（けいけんち） +30 | 1／1（上限 1） |
| outcome.levelUp | label | レベルアップ！ Lv10 | 〃 | 1／1（上限 1） |
| outcome.levelUpShort | label | レベルアップ！ | 〃 | 1／1（上限 1） |
| outcome.expTag | label | 経験値 | 経験値（けいけんち） | 1／1（上限 1） |
| outcome.expValue | label | +30 | 〃 | 1／1（上限 1） |
| outcome.shardsValue | label | +99 | 〃 | 1／1（上限 1） |
| outcome.levelTag | label | レベル | 〃 | 1／1（上限 1） |
| outcome.levelValue | label | Lv10に アップ！ | 〃 | 1／1（上限 1） |
| outcome.growth | label | 最大HP +99 | 最大（さいだい）HP +99 | 1／1（上限 1） |
| outcome.memberLevelUp | label | アイウエオカ Lv10に アップ！ | 〃 | 1／1（上限 1） |
| outcome.levelUpMany | label | レベル アップ！ | 〃 | 1／1（上限 1） |
| outcome.evolvedShort | label | スキル 強く！ | スキル 強（つよ）く！ | 1／1（上限 1） |
| outcome.evolved | label | スキルが 強く なった！ | スキルが 強（つよ）く なった！ | 1／1（上限 1） |
| outcome.evolvedTo | bubble | スキルが アイウエオ アイウエオカに なった！ | 〃 | 2／2（上限 3） |
| outcome.evolvedFaster | label | 早く 使える ように なった | 早（はや）く 使（つか）える ように なった | 1／1（上限 1） |
| outcome.nextLevel | label | 次の レベルまで あと 30 | 次（つぎ）の レベルまで あと 30 | 1／1（上限 1） |
| outcome.maxLevel | label | 今は これが 最高 レベル | 今（いま）は これが 最高（さいこう） レベル | 1／1（上限 1） |
| outcome.nextLevelShort | label | あと 30 | 〃 | 1／1（上限 1） |
| outcome.maxLevelShort | label | 最高 レベル | 最高（さいこう） レベル | 1／1（上限 1） |
| outcome.spellLearned | bubble | スキル「まもりのたて」を 覚えた！ | スキル「まもりのたて」を 覚（おぼ）えた！ | 2／2（上限 3） |
| outcome.spellsLearnedMany | bubble | スキルを 99つ 覚えた！ | スキルを 99つ 覚（おぼ）えた！ | 1／1（上限 3） |
| outcome.noAttack | note | 呪文を 使っても 敵の 攻撃は 来ないよ | 呪文（じゅもん）を 使（つか）っても 敵（てき）の 攻撃（こうげき）は 来（こ）ないよ | 2／2（上限 4） |
| outcome.weakness | label | 弱点：乗り物・しくみ | 弱点（じゃくてん）：乗（の）り物（もの）・しくみ | 1／1（上限 1） |
| outcome.weaknessUnknown | label | 弱点：？ | 弱点（じゃくてん）：？ | 1／1（上限 1） |
| outcome.progress | label | 進み具合 | 進（すす）み具合（ぐあい） | 1／1（上限 1） |
| outcome.boss | label | ボス | 〃 | 1／1（上限 1） |
| outcome.advance | wide | 次へ 進む | 次（つぎ）へ 進（すす）む | 1／1（上限 1） |
| outcome.advanceBoss | wide | ボスに 挑む | ボスに 挑（いど）む | 1／1（上限 1） |
| outcome.areaCleared | bubble | はじまりの森 クリア！ | はじまりの森（もり） クリア！ | 1／1（上限 3） |
| outcome.clearWord | label | クリア！ | 〃 | 1／1（上限 1） |
| outcome.newSpell | label | 新しい スキル！ | 新（あたら）しい スキル！ | 1／1（上限 1） |
| outcome.toMap | label | 地図へ | 地図（ちず）へ | 1／1（上限 1） |
| outcome.recordCombo | label | 最大 コンボ 99 | 最大（さいだい） コンボ 99 | 1／1（上限 1） |
| outcome.recordFewest | label | 99問で クリア | 99問（もん）で クリア | 1／1（上限 1） |
| outcome.firstClear | label | 初めての クリア！ | 初（はじ）めての クリア！ | 1／1（上限 1） |
| outcome.newRecord | label | 新記録！ | 新記録（しんきろく）！ | 1／1（上限 1） |
| outcome.recordNoDamage | label | ノーダメージ クリア | 〃 | 1／1（上限 1） |
| outcome.bestiary | bubble | 図鑑 100/100　弱点 発見 100 | 図鑑（ずかん） 100/100　弱点（じゃくてん） 発見（はっけん） 100 | 1／1（上限 3） |

## defeat

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| defeat.lost | bubble | やられて しまった… | 〃 | 1／1（上限 3） |
| defeat.bossHpLeft | label | ボスの 残り HP 99 | ボスの 残（のこ）り HP 99 | 1／1（上限 1） |
| defeat.dealt | label | ここまで 削った！ | ここまで 削（けず）った！ | 1／1（上限 1） |
| defeat.zakoDefeated | label | この ステージで 99匹に 勝った | この ステージで 99匹（ひき）に 勝（か）った | 1／1（上限 1） |
| defeat.keepGrowth | note | レベルと 経験値は 減らないよ | レベルと 経験値（けいけんち）は 減（へ）らないよ | 1／1（上限 4） |
| defeat.expFromBoss | bubble | 戦った 分の 経験値を もらえた！ | 戦（たたか）った 分（ぶん）の 経験値（けいけんち）を もらえた！ | 1／1（上限 3） |
| defeat.retryBoss | wide | もう一度 ボスへ | もう一度（いちど） ボスへ | 1／1（上限 1） |
| defeat.walk | wide | 最後の ステージの 初めから | 最後（さいご）の ステージの 初（はじ）めから | 1／1（上限 1） |
| defeat.restart | wide | ステージの 初めから | ステージの 初（はじ）めから | 1／1（上限 1） |
| defeat.exit | wide | エリアを 出る | エリアを 出（で）る | 1／1（上限 1） |
| defeat.recommended | label | おすすめ | 〃 | 1／1（上限 1） |
| defeat.suggestRelaxed | bubble | 難しさを「のんびり」に してみる？ | 難（むずか）しさを「のんびり」に してみる？ | 2／2（上限 3） |
| defeat.toRelaxed | wide | のんびりに する | 〃 | 1／1（上限 1） |
| defeat.relaxedDone | label | 「のんびり」に したよ | 〃 | 1／1（上限 1） |

## mapUpcoming

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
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
| status.spells | label | ああああああああの スキル | 〃 | 1／1（上限 1） |
| status.notYet | label | ぬし 99体に 勝つと 覚える | ぬし 99体（たい）に 勝（か）つと 覚（おぼ）える | 1／1（上限 1） |
| status.members | label | 仲間 | 仲間（なかま） | 1／1（上限 1） |
| status.inParty | label | 連れている | 連（つ）れている | 1／1（上限 1） |
| status.zukan | label | 図鑑 | 図鑑（ずかん） | 1／1（上限 1） |
| status.weaknessFound | label | 弱点 発見 | 弱点（じゃくてん） 発見（はっけん） | 1／1（上限 1） |
| status.bestCombo | label | 最大 コンボ | 最大（さいだい） コンボ | 1／1（上限 1） |

## zukan

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| zukan.heading | label | モンスター 図鑑 | モンスター 図鑑（ずかん） | 1／1（上限 1） |
| zukan.weaknessCount | label | 弱点 100 | 弱点（じゃくてん） 100 | 1／1（上限 1） |
| zukan.mateCount | label | 仲間 99/100 | 仲間（なかま） 99/100 | 1／1（上限 1） |
| zukan.unseen | label | ？？？ | 〃 | 1／1（上限 1） |
| zukan.unseenTap | bubble | まだ 出会って いないよ | まだ 出会（であ）って いないよ | 1／1（上限 3） |
| zukan.defeatedCount | label | 勝った 数 99 | 勝（か）った 数（かず） 99 | 1／1（上限 1） |
| zukan.descLocked | note | 弱点が 分かると 説明が 読めるよ | 弱点（じゃくてん）が 分（わ）かると 説明（せつめい）が 読（よ）めるよ | 1／1（上限 4） |
| zukan.rareTag | label | 珍しい | 珍（めずら）しい | 1／1（上限 1） |
| zukan.rareCount | label | レア 100/100 | 〃 | 1／1（上限 1） |
| zukan.rareUnseenTap | bubble | めったに 出会えない モンスター。 どこかで 会えるかも | めったに 出会（であ）えない モンスター。 どこかで 会（あ）えるかも | 2／2（上限 3） |

## whistle

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| whistle.button | half | 呼び笛 | 呼（よ）び笛（ぶえ） | 1／1（上限 2） |
| whistle.shards | label | 星の かけら 99 | 星（ほし）の かけら 99 | 1／1（上限 1） |
| whistle.need | label | かけら あと 99こ | 〃 | 1／1（上限 1） |
| whistle.confirmTitle | wide | 呼び笛を 吹く？ | 呼（よ）び笛（ぶえ）を 吹（ふ）く？ | 1／1（上限 1） |
| whistle.confirmCost | label | 星の かけらを 99こ 使うよ | 星（ほし）の かけらを 99こ 使（つか）うよ | 1／1（上限 1） |
| whistle.confirmWho | label | 来るかも しれない 仲間 | 来（く）るかも しれない 仲間（なかま） | 1／1（上限 1） |
| whistle.confirmGo | half | 吹く！ | 吹（ふ）く！ | 1／1（上限 2） |
| whistle.confirmCancel | half | やめる | 〃 | 1／1（上限 2） |
| whistle.runBlocked | label | 続きを 終えてからね | 続（つづ）きを 終（お）えてからね | 1／1（上限 1） |
| whistle.clearHint | label | 笛で 呼べるよ（ステージ一覧で） | 笛（ふえ）で 呼（よ）べるよ（ステージ一覧（いちらん）で） | 1／1（上限 1） |
| whistle.giftTitle | bubble | お母さんから 呼び笛を もらった！ | お母（かあ）さんから 呼（よ）び笛（ぶえ）を もらった！ | 1／1（上限 3） |
| whistle.giftLine | note | 「お父さんも この 笛で 仲間を 呼んで いたのよ」 | 「お父（とう）さんも この 笛（ふえ）で 仲間（なかま）を 呼（よ）んで いたのよ」 | 2／2（上限 4） |
| whistle.giftBlow | half | 吹いて みる | 吹（ふ）いて みる | 1／1（上限 2） |
| whistle.calling | bubble | 誰か 来るよ…！ | 誰（だれ）か 来（く）るよ…！ | 1／1（上限 3） |
| whistle.rareBanner | label | めずらしい モンスター！ | 〃 | 1／1（上限 1） |
| whistle.bossBanner | label | ぬしが 来た！！ | ぬしが 来（き）た！！ | 1／1（上限 1） |
| whistle.skipHint | label | タップで とばす | 〃 | 1／1（上限 1） |
| whistle.joined | bubble | アイウエオカが 仲間に なった！ | アイウエオカが 仲間（なかま）に なった！ | 1／1（上限 3） |
| whistle.bossJoined | bubble | ぬしの アイウエオカが 来て くれた！ | ぬしの アイウエオカが 来（き）て くれた！ | 2／2（上限 3） |
| whistle.again | bubble | アイウエオカが 遊びに 来た！ | アイウエオカが 遊（あそ）びに 来（き）た！ | 1／1（上限 3） |
| whistle.level | label | Lv99で 来たよ | Lv99で 来（き）たよ | 1／1（上限 1） |
| whistle.exp | label | 経験値 ＋99 | 経験値（けいけんち） ＋99 | 1／1（上限 1） |
| whistle.levelUp | label | レベルが 上がった！ Lv99 | レベルが 上（あ）がった！ Lv99 | 1／1（上限 1） |
| whistle.bondUp | label | 仲よし ★99に なった！ | 仲（なか）よし ★99に なった！ | 1／1（上限 1） |
| whistle.bondNext | label | あと 99回 来ると ★5 | あと 99回（かい） 来（く）ると ★5 | 1／1（上限 1） |
| whistle.shardsShort | label | かけら +99 | 〃 | 1／1（上限 1） |
| whistle.shardsGained | label | 星の かけら ＋99 | 星（ほし）の かけら ＋99 | 1／1（上限 1） |
| whistle.shardsLabel | label | 星の かけら | 星（ほし）の かけら | 1／1（上限 1） |
| whistle.partyIn | label | 連れていく 仲間に 入ったよ | 連（つ）れていく 仲間（なかま）に 入（はい）ったよ | 1／1（上限 1） |
| whistle.guide | note | 星の かけらを 99こ こめると、笛の 音が 遠くの 友だちまで とどくよ | 星（ほし）の かけらを 99こ こめると、笛（ふえ）の 音（おと）が 遠（とお）くの 友（とも）だちまで とどくよ | 3／3（上限 4） |
| whistle.ok | wide | よろしくね！ | 〃 | 1／1（上限 1） |

## training

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| training.name | label | 修行 | 修行（しゅぎょう） | 1／1（上限 1） |
| training.feathers | label | 金の はね 99まい | 金（きん）の はね 99まい | 1／1（上限 1） |
| training.feathersLabel | label | 金の はね | 金（きん）の はね | 1／1（上限 1） |
| training.gained | label | 金の はね +99 | 金（きん）の はね +99 | 1／1（上限 1） |
| training.gainedShort | label | はね +99 | 〃 | 1／1（上限 1） |
| training.locked | note | ここの ぬしに 勝つと 修行 できるよ | ここの ぬしに 勝（か）つと 修行（しゅぎょう） できるよ | 2／2（上限 4） |
| training.noFeathers | note | クリアで 1まい もらえるよ | 〃 | 1／1（上限 4） |
| training.runFirst | bubble | 修行の 続きを 終えてからね | 修行（しゅぎょう）の 続（つづ）きを 終（お）えてからね | 1／1（上限 3） |
| training.formsHead | label | だれに 会えるかな？ | だれに 会（あ）えるかな？ | 1／1（上限 1） |
| training.cost | label | 金の はねを 1まい 使うよ | 金（きん）の はねを 1まい 使（つか）うよ | 1／1（上限 1） |
| training.have | label | （今 99まい） | （今（いま） 99まい） | 1／1（上限 1） |
| training.cleared | label | 修行 終わり！ | 修行（しゅぎょう） 終（お）わり！ | 1／1（上限 1） |
| training.again | wide | もう一度 修行 | もう一度（いちど） 修行（しゅぎょう） | 1／1（上限 1） |
| training.againLeft | label | 金の はね あと 99まい | 金（きん）の はね あと 99まい | 1／1（上限 1） |
| training.exitConfirm | note | 出ると 修行は 終わり。 金の はねは 戻らないよ | 出（で）ると 修行（しゅぎょう）は 終（お）わり。 金（きん）の はねは 戻（もど）らないよ | 2／2（上限 4） |
| training.exitTitle | label | 修行を やめる？ | 修行（しゅぎょう）を やめる？ | 1／1（上限 1） |
| training.exitStay | wide | 修行を 続ける | 修行（しゅぎょう）を 続（つづ）ける | 1／1（上限 1） |
| training.retry | wide | もう一度 挑戦 | もう一度（いちど） 挑戦（ちょうせん） | 1／1（上限 1） |
| training.retryNote | note | 次は 負けた 相手から だよ | 次（つぎ）は 負（ま）けた 相手（あいて）から だよ | 1／1（上限 4） |
| training.wonCount | label | この 修行で 99匹に 勝った | この 修行（しゅぎょう）で 99匹（ひき）に 勝（か）った | 1／1（上限 1） |
| training.featherFirst | guide | 金の はねを ためておくと、ぬしに 勝った あと、ひなが 手合わせ してくれるよ | 金（きん）の はねを ためておくと、ぬしに 勝（か）った あと、ひなが 手合（てあ）わせ してくれるよ | 3／3（上限 4） |
| training.openTip | guide | 金の はねを 持っていくと、ひなが 手合わせ してくれるよ | 金（きん）の はねを 持（も）っていくと、ひなが 手合（てあ）わせ してくれるよ | 2／2（上限 4） |
| training.openPlace | guide | はじまりの森の ステージ 一覧で 修行 できるよ | はじまりの森（もり）の ステージ 一覧（いちらん）で 修行（しゅぎょう） できるよ | 2／2（上限 4） |
| training.openOk | wide | 分かった！ | 分（わ）かった！ | 1／1（上限 1） |
| training.mapMark | label | 修行 できる | 修行（しゅぎょう） できる | 1／1（上限 1） |
| training.zukanHead | label | 金の ひな | 金（きん）の ひな | 1／1（上限 1） |
| training.zukanNote | guide | 「金の ひなには、おれも 世話に なった。いつか 王に なるそうだ」 | 「金（きん）の ひなには、おれも 世話（せわ）に なった。いつか 王（おう）に なるそうだ」 | 2／2（上限 4） |
| training.zukanFrom | label | 父さんの 書き込み | 父（とう）さんの 書（か）き込（こ）み | 1／1（上限 1） |

## companions

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| companions.heading | label | 仲間 | 仲間（なかま） | 1／1（上限 1） |
| companions.mapButton | label | 仲間 | 仲間（なかま） | 1／1（上限 1） |
| companions.empty | bubble | 仲間は まだ いないよ | 仲間（なかま）は まだ いないよ | 1／1（上限 3） |
| companions.count | label | 99匹 | 99匹（ひき） | 1／1（上限 1） |
| companions.maxHp | label | 最大HP 99 | 最大（さいだい）HP 99 | 1／1（上限 1） |
| companions.skillEvery | label | 正解 99回ごとに 使える | 正解（せいかい） 99回（かい）ごとに 使（つか）える | 1／1（上限 1） |
| companions.bondHead | label | 仲よし | 仲（なか）よし | 1／1（上限 1） |
| companions.bondMax | label | 仲よし ★3！ | 仲（なか）よし ★3！ | 1／1（上限 1） |
| companions.bondAbout | bubble | 笛で 同じ 子が 来るたびに 仲よしが 深まるよ | 笛（ふえ）で 同（おな）じ 子（こ）が 来（く）るたびに 仲（なか）よしが 深（ふか）まるよ | 2／2（上限 3） |
| companions.bondJoined | bubble | 仲間に なった | 仲間（なかま）に なった | 1／1（上限 3） |
| companions.bondCooldown | bubble | スキルが たまるまでの 正解が 9回 → 9回 | スキルが たまるまでの 正解（せいかい）が 9回（かい） → 9回（かい） | 2／2（上限 3） |
| companions.bondMaxHp | bubble | 最大HP ＋99% | 最大（さいだい）HP ＋99% | 1／1（上限 3） |
| companions.bondShards | bubble | かけらあつめの かけら ＋99 | 〃 | 1／1（上限 3） |
| companions.bondExpRate | bubble | けいけんアップの 倍率 ＋99 | けいけんアップの 倍率（ばいりつ） ＋99 | 1／1（上限 3） |
| companions.bondStar3 | bubble | 最大HP ＋99% | 最大（さいだい）HP ＋99% | 1／1（上限 3） |
| companions.bondReached | label | 〇 達成 | 〇 達成（たっせい） | 1／1（上限 1） |
| companions.bondLeft | label | あと 99回 | あと 99回（かい） | 1／1（上限 1） |
| companions.bondAfter | bubble | ★3に なった 後も、来るたびに 星の かけら ＋99 | ★3に なった 後（あと）も、来（く）るたびに 星（ほし）の かけら ＋99 | 2／2（上限 3） |
| companions.maxHpBonus | label | （仲よし ＋99） | （仲（なか）よし ＋99） | 1／1（上限 1） |
| companions.inParty | label | 連れている | 連（つ）れている | 1／1（上限 1） |
| companions.zukanTag | label | 仲間 | 仲間（なかま） | 1／1（上限 1） |

## field

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| field.walkIn | bubble | はじまりの森に やってきた！ | はじまりの森（もり）に やってきた！ | 1／1（上限 3） |
| field.walkStage | bubble | 水の 上の 桟橋に たどりついた！ | 水（みず）の 上（うえ）の 桟橋（さんばし）に たどりついた！ | 1／1（上限 3） |
| field.walkTraining | bubble | 金の ひなが 待って いるよ | 金（きん）の ひなが 待（ま）って いるよ | 1／1（上限 3） |
| field.encounterTraining | bubble | 金の はねが ふわりと 舞い降りた！ | 金（きん）の はねが ふわりと 舞（ま）い降（お）りた！ | 2／2（上限 3） |
| field.stageProgress | label | ステージ 99/100 | 〃 | 1／1（上限 1） |
| field.walk0 | bubble | 奥へ 進んだ… | 奥（おく）へ 進（すす）んだ… | 1／1（上限 3） |
| field.walk1 | bubble | どんどん 進む… | どんどん 進（すす）む… | 1／1（上限 3） |
| field.walk2 | bubble | 道を 進んだ… | 道（みち）を 進（すす）んだ… | 1／1（上限 3） |
| field.walkBoss | bubble | 道の 先に 大きな 影が… | 道（みち）の 先（さき）に 大（おお）きな 影（かげ）が… | 1／1（上限 3） |
| field.encounter | bubble | 茂みから 何かが 飛び出して きた！ | 茂（しげ）みから 何（なに）かが 飛（と）び出（だ）して きた！ | 2／2（上限 3） |
| field.lair | bubble | ぬしの すみかに 踏み込んだ！ | ぬしの すみかに 踏（ふ）み込（こ）んだ！ | 1／1（上限 3） |
| field.resume | bubble | 先へ 進もう | 先（さき）へ 進（すす）もう | 1／1（上限 3） |
| field.resumeBoss | bubble | この 先に ぬしが いる… | この 先（さき）に ぬしが いる… | 1／1（上限 3） |
| field.advance | wide | 進む | 進（すす）む | 1／1（上限 1） |
| field.advanceBoss | wide | ボスに 挑む | ボスに 挑（いど）む | 1／1（上限 1） |

## fieldArea

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| fieldArea.forest.walk3 | bubble | 木もれ日の 下を 進む… | 木（こ）もれ日（び）の 下（した）を 進（すす）む… | 1／1（上限 3） |
| fieldArea.forest.walk4 | bubble | 葉っぱが かさかさと 鳴った… | 葉（は）っぱが かさかさと 鳴（な）った… | 1／1（上限 3） |
| fieldArea.forest.walk5 | bubble | 小鳥の 声が 聞こえる… | 小鳥（ことり）の 声（こえ）が 聞（き）こえる… | 1／1（上限 3） |
| fieldArea.forest.walk6 | bubble | 草を かきわけて 進む… | 草（くさ）を かきわけて 進（すす）む… | 1／1（上限 3） |
| fieldArea.cave.walk3 | bubble | ぽちゃん… 滴の 音が 響く | ぽちゃん… 滴（しずく）の 音（おと）が 響（ひび）く | 1／1（上限 3） |
| fieldArea.cave.walk4 | bubble | 波の 音が 近づいて きた… | 波（なみ）の 音（おと）が 近（ちか）づいて きた… | 1／1（上限 3） |
| fieldArea.cave.walk5 | bubble | ひんやりした 風が 吹いて きた… | ひんやりした 風（かぜ）が 吹（ふ）いて きた… | 1／1（上限 3） |
| fieldArea.cave.walk6 | bubble | 水たまりを よけて 進む… | 水（みず）たまりを よけて 進（すす）む… | 1／1（上限 3） |
| fieldArea.cave.encounter | bubble | 岩陰から 何かが 飛び出して きた！ | 岩陰（いわかげ）から 何（なに）かが 飛（と）び出（だ）して きた！ | 2／2（上限 3） |
| fieldArea.ruins.walk3 | bubble | 砂が さらさらと 流れる… | 砂（すな）が さらさらと 流（なが）れる… | 1／1（上限 3） |
| fieldArea.ruins.walk4 | bubble | 日差しが じりじり 照り付ける… | 日差（ひざ）しが じりじり 照（て）り付（つ）ける… | 1／1（上限 3） |
| fieldArea.ruins.walk5 | bubble | 遠くに 古い 柱が 見えた… | 遠（とお）くに 古（ふる）い 柱（はしら）が 見（み）えた… | 1／1（上限 3） |
| fieldArea.ruins.walk6 | bubble | 足跡を たどって 進む… | 足跡（あしあと）を たどって 進（すす）む… | 1／1（上限 3） |
| fieldArea.ruins.encounter | bubble | 物陰から 何かが 飛び出して きた！ | 物陰（ものかげ）から 何（なに）かが 飛（と）び出（だ）して きた！ | 2／2（上限 3） |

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
| settings.changePlayerSub | label | 他の 人と 交代 | 他（ほか）の 人（ひと）と 交代（こうたい） | 1／1（上限 1） |
| settings.toTitle | wide | タイトルに 戻る | タイトルに 戻（もど）る | 1／1（上限 1） |
| settings.toTitleSub | label | 始めの 画面へ | 始（はじ）めの 画面（がめん）へ | 1／1（上限 1） |
| settings.exitTitle | label | エリアを 出る？ | エリアを 出（で）る？ | 1／1（上限 1） |
| settings.exitConfirm | note | 出ると この ステージは 初めから。 レベルと 経験値は 減らないよ | 出（で）ると この ステージは 初（はじ）めから。 レベルと 経験値（けいけんち）は 減（へ）らないよ | 3／3（上限 4） |
| settings.exitStay | wide | 冒険を 続ける | 冒険（ぼうけん）を 続（つづ）ける | 1／1（上限 1） |
| settings.exitLeave | half | 出る | 出（で）る | 1／1（上限 2） |
| settings.exitResume | note | やめる ときは 出なくて いいよ。 次も ここから 遊べるよ | やめる ときは 出（で）なくて いいよ。 次（つぎ）も ここから 遊（あそ）べるよ | 2／2（上限 4） |
| settings.autoSave | note | 冒険は 自動で セーブ されるよ | 冒険（ぼうけん）は 自動（じどう）で セーブ されるよ | 1／1（上限 4） |
| settings.export | wide | ファイルに 書き出す | ファイルに 書（か）き出（だ）す | 1／1（上限 1） |
| settings.exported | bubble | ファイルに 書き出したよ | ファイルに 書（か）き出（だ）したよ | 1／1（上限 3） |
| settings.artCredit | note | 絵は 画像生成 AI（Gemini）で 作りました | 絵（え）は 画像（がぞう）生成（せいせい） AI（Gemini）で 作（つく）りました | 2／2（上限 4） |

## storage

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| storage.forAdults | label | 大人の 人へ | 大人（おとな）の 人（ひと）へ | 1／1（上限 1） |
| storage.unavailableKid | bubble | 閉じると 最初からに なるよ | 閉（と）じると 最初（さいしょ）からに なるよ | 1／1（上限 3） |
| storage.unavailableAdult | note | ページを 読み込み直すか、プライベート ブラウズを やめてください | ページを 読（よ）み込（こ）み直（なお）すか、プライベート ブラウズを やめてください | 3／3（上限 4） |
| storage.unavailableExport | note | 閉じる 前に 設定から ファイルに 書き出せます | 閉（と）じる 前（まえ）に 設定（せってい）から ファイルに 書（か）き出（だ）せます | 2／2（上限 4） |
| storage.writeFailedKid | bubble | 保存 できなかったよ | 保存（ほぞん） できなかったよ | 1／1（上限 3） |
| storage.writeFailedAdult | note | ページを 読み込み直すか、空き容量を 確かめてください | ページを 読（よ）み込（こ）み直（なお）すか、空（あ）き容量（ようりょう）を 確（たし）かめてください | 3／3（上限 4） |
| storage.skipped | note | 読めない データが あります。 大人の 人に 知らせてね | 読（よ）めない データが あります。 大人（おとな）の 人（ひと）に 知（し）らせてね | 2／2（上限 4） |
| storage.runDropped | note | 冒険は ステージの 初めからに なったよ。 レベルは そのままだよ | 冒険（ぼうけん）は ステージの 初（はじ）めからに なったよ。 レベルは そのままだよ | 3／3（上限 4） |

## import

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| import.button | wide | ファイルから 読み込む | ファイルから 読（よ）み込（こ）む | 1／1（上限 1） |
| import.failed | note | この ファイルは 読み込めません | この ファイルは 読（よ）み込（こ）めません | 1／1（上限 4） |
| import.newer | note | 新しい 版の データです。 ページを 読み込み直してね | 新（あたら）しい 版（はん）の データです。 ページを 読（よ）み込（こ）み直（なお）してね | 2／2（上限 4） |
| import.tooLarge | note | ファイルが 大きすぎます | ファイルが 大（おお）きすぎます | 1／1（上限 4） |
| import.overwriteTitle | bubble | ああああああああの データを 上書き する？ | ああああああああの データを 上書（うわが）き する？ | 2／2（上限 3） |
| import.now | note | 今：Lv10（2026/12/31 23:59） | 今（いま）：Lv10（2026/12/31 23:59） | 1／1（上限 4） |
| import.incoming | note | 読み込む：Lv10（2026/12/31 23:59） | 読（よ）み込（こ）む：Lv10（2026/12/31 23:59） | 2／2（上限 4） |
| import.unreadable | note | この 端末の データは 読めません | この 端末（たんまつ）の データは 読（よ）めません | 1／1（上限 4） |
| import.older | note | 今より 前の データだよ | 今（いま）より 前（まえ）の データだよ | 1／1（上限 4） |
| import.cancel | wide | やめる | 〃 | 1／1（上限 1） |
| import.overwrite | half | 上書き する | 上書（うわが）き する | 1／1（上限 2） |
| import.done | bubble | ああああああああの データを 読み込んだよ | ああああああああの データを 読（よ）み込（こ）んだよ | 2／2（上限 3） |

## delete

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| delete.button | wide | セーブデータを 消す | セーブデータを 消（け）す | 1／1（上限 1） |
| delete.chooseTitle | bubble | どの データを 消す？ | どの データを 消（け）す？ | 1／1（上限 3） |
| delete.confirmTitle | bubble | ああああああああの データを 消す？ | ああああああああの データを 消（け）す？ | 2／2（上限 3） |
| delete.detail | note | Lv10（2026/12/31 23:59） | 〃 | 1／1（上限 4） |
| delete.warn | note | 消すと 元に 戻せません | 消（け）すと 元（もと）に 戻（もど）せません | 1／1（上限 4） |
| delete.cancel | wide | やめる | 〃 | 1／1（上限 1） |
| delete.yes | half | 消す | 消（け）す | 1／1（上限 2） |
| delete.done | bubble | ああああああああの データを 消したよ | ああああああああの データを 消（け）したよ | 2／2（上限 3） |
| delete.failed | note | データを 消せませんでした | データを 消（け）せませんでした | 1／1（上限 4） |

## pwa

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| pwa.updateTitle | bubble | ゲームが 新しく なったよ | ゲームが 新（あたら）しく なったよ | 1／1（上限 3） |
| pwa.updateNow | wide | 新しく する | 新（あたら）しく する | 1／1（上限 1） |
| pwa.updateLater | wide | あとで | 〃 | 1／1（上限 1） |
| pwa.moveHint | note | Safari で 遊んで いた データは、移せます | Safari で 遊（あそ）んで いた データは、移（うつ）せます | 2／2（上限 4） |
| pwa.moveHow | note | Safari で 開いた ゲームの ⚙ で 1人ずつ 書き出して、ここで 読み込んでね | Safari で 開（ひら）いた ゲームの ⚙ で 1人（り）ずつ 書（か）き出（だ）して、ここで 読（よ）み込（こ）んでね | 3／3（上限 4） |

## battle

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| battle.appear | bubble | アイウエオカが 現れた！ | アイウエオカが 現（あらわ）れた！ | 1／1（上限 3） |
| battle.evolvedAppear | bubble | 進化した 姿！ アイウエオカが 現れた！ | 進化（しんか）した 姿（すがた）！ アイウエオカが 現（あらわ）れた！ | 2／2（上限 3） |
| battle.rareAppear | bubble | 珍しい モンスター アイウエオカが 現れた！ | 珍（めずら）しい モンスター アイウエオカが 現（あらわ）れた！ | 2／2（上限 3） |
| battle.bossAppear | bubble | ボスの アイウエオカが 現れた！ | ボスの アイウエオカが 現（あらわ）れた！ | 1／1（上限 3） |
| battle.chooseGenre | bubble | ジャンルを 選んで 攻撃だ！ | ジャンルを 選（えら）んで 攻撃（こうげき）だ！ | 1／1（上限 3） |
| battle.chooseGenreTutorial | bubble | ジャンルを 選んで 答えよう！ | ジャンルを 選（えら）んで 答（こた）えよう！ | 1／1（上限 3） |
| battle.correct | bubble | 〇 正解！ | 〇 正解（せいかい）！ | 1／1（上限 3） |
| battle.correctMark | label | 〇 | 〃 | 1／1（上限 1） |
| battle.wrong | bubble | × 残念… | × 残念（ざんねん）… | 1／1（上限 3） |
| battle.answerIs | bubble | 答えは「あいうえおかきくけこさし」 | 答（こた）えは「あいうえおかきくけこさし」 | 2／2（上限 3） |
| battle.wrongAnswerIs | bubble | × 答えは 「あいうえおかきくけこさし」 | × 答（こた）えは 「あいうえおかきくけこさし」 | 2／2（上限 3） |
| battle.attack | bubble | ああああああああの 攻撃！ | ああああああああの 攻撃（こうげき）！ | 1／1（上限 3） |
| battle.weaknessHit | bubble | 効果抜群！ | 効果（こうか）抜群（ばつぐん）！ | 1／1（上限 3） |
| battle.weaknessRevealed | bubble | 弱点は 乗り物・しくみ！ | 弱点（じゃくてん）は 乗（の）り物（もの）・しくみ！ | 1／1（上限 3） |
| battle.miyaburu | bubble | みやぶった！ 弱点は 乗り物・しくみ | みやぶった！ 弱点（じゃくてん）は 乗（の）り物（もの）・しくみ | 2／2（上限 3） |
| battle.enemyAttack | bubble | アイウエオカの 攻撃！ | アイウエオカの 攻撃（こうげき）！ | 1／1（上限 3） |
| battle.enemyCharge | bubble | アイウエオカは 力を ためている！ | アイウエオカは 力（ちから）を ためている！ | 2／1（上限 3） |
| battle.enemyStrong | bubble | アイウエオカの 強い 攻撃！ | アイウエオカの 強（つよ）い 攻撃（こうげき）！ | 1／1（上限 3） |
| battle.shieldBlock | bubble | まもりのたてが 防いだ！ | まもりのたてが 防（ふせ）いだ！ | 1／1（上限 3） |
| battle.shieldCast | bubble | まもりのたて！ 次の 攻撃を 防ぐ | まもりのたて！ 次（つぎ）の 攻撃（こうげき）を 防（ふせ）ぐ | 2／2（上限 3） |
| battle.yobinaoshi | bubble | よびなおし！ ジャンルが 変わった | よびなおし！ ジャンルが 変（か）わった | 2／2（上限 3） |
| battle.heal | bubble | いやし！ 仲間の HPが 99 回復 | いやし！ 仲間（なかま）の HPが 99 回復（かいふく） | 2／2（上限 3） |
| battle.futatsukeshi | bubble | ふたつけし！ 間違いを 2つ 消した | ふたつけし！ 間違（まちが）いを 2つ 消（け）した | 2／2（上限 3） |
| battle.defeated | bubble | アイウエオカに 勝った！ | アイウエオカに 勝（か）った！ | 1／1（上限 3） |
| battle.bossWonName | label | アイウエオカに | 〃 | 1／1（上限 1） |
| battle.bossWon | label | 勝った！ | 勝（か）った！ | 1／1（上限 1） |
| battle.enemyTurn | bubble | アイウエオカの 番 | アイウエオカの 番（ばん） | 1／1（上限 3） |
| battle.aimOne | label | だれかに | 〃 | 1／1（上限 1） |
| battle.aimAll | label | みんなに | 〃 | 1／1（上限 1） |
| battle.aimCover | label | ああああああああが かばう | 〃 | 1／1（上限 1） |
| battle.aimShield | label | たてで 防ぐ | たてで 防（ふせ）ぐ | 1／1（上限 1） |
| battle.roadBoss | label | つぎは ボス！ | 〃 | 1／1（上限 1） |
| battle.tutorialNext | bubble | 次の 問題へ | 次（つぎ）の 問題（もんだい）へ | 1／1（上限 3） |
| battle.gainLevelUp | label | Lv10に アップ！ | 〃 | 1／1（上限 1） |
| battle.gainLevelShort | label | Lv10 | 〃 | 1／1（上限 1） |
| battle.joinNext | bubble | アイウエオカが 仲間に なる！ | アイウエオカが 仲間（なかま）に なる！ | 1／1（上限 3） |
| battle.roadLeftBoss | label | あと 99匹で ボス | あと 99匹（ひき）で ボス | 1／1（上限 1） |
| battle.roadLeftClear | label | あと 99匹で クリア | あと 99匹（ひき）で クリア | 1／1（上限 1） |
| battle.playerDefeated | bubble | みんな 気絶した… | みんな 気絶（きぜつ）した… | 1／1（上限 3） |
| battle.bossAhead | bubble | あと 99匹で ボス！ | あと 99匹（ひき）で ボス！ | 1／1（上限 3） |
| battle.bossNext | bubble | いよいよ ボスだ！ | 〃 | 1／1（上限 3） |
| battle.stageAhead | bubble | あと 99匹で ステージ クリア！ | あと 99匹（ひき）で ステージ クリア！ | 1／1（上限 3） |
| battle.areaCleared | bubble | はじまりの森 クリア！ | はじまりの森（もり） クリア！ | 1／1（上限 3） |
| battle.praise | label | 99 連続 正解！ | 99 連続（れんぞく） 正解（せいかい）！ | 1／1（上限 1） |
| battle.next | wide | 次へ | 次（つぎ）へ | 1／1（上限 1） |
| battle.skillUsed | bubble | ああああああああの アイウエオカキ！ | 〃 | 2／2（上限 3） |
| battle.preparedHit | bubble | アイウエオカキが 効いた！ | アイウエオカキが 効（き）いた！ | 1／1（上限 3） |
| battle.preparedLost | bubble | アイウエオカキは 消えた… | アイウエオカキは 消（き）えた… | 1／1（上限 3） |
| battle.favoriteHit | label | 得意！ | 得意（とくい）！ | 1／1（上限 1） |
| battle.resisted | bubble | いまひとつ… | 〃 | 1／1（上限 3） |
| battle.favoriteRevealed | bubble | 得意は 乗り物・しくみ！ | 得意（とくい）は 乗（の）り物（もの）・しくみ！ | 1／1（上限 3） |
| battle.favorite | label | 得意 | 得意（とくい） | 1／1（上限 1） |
| battle.favoriteNote | note | 乗り物・しくみの 問題に 正解すると ダメージ +1 | 乗（の）り物（もの）・しくみの 問題（もんだい）に 正解（せいかい）すると ダメージ +1 | 2／2（上限 4） |
| battle.skillHead | label | スキル | 〃 | 1／1（上限 1） |
| battle.memberReadyNote | label | 今 使えるよ！ | 今（いま） 使（つか）えるよ！ | 1／1（上限 1） |
| battle.effectHead | label | 効果 | 効果（こうか） | 1／1（上限 1） |
| battle.cooldownHead | label | クールタイム | 〃 | 1／1（上限 1） |
| battle.favoriteUnknown | label | 得意 ？ | 得意（とくい） ？ | 1／1（上限 1） |
| battle.sweep | bubble | アイウエオカの 全体 攻撃！ | アイウエオカの 全体（ぜんたい） 攻撃（こうげき）！ | 1／1（上限 3） |
| battle.sweepWarning | bubble | アイウエオカは 大技の 構えだ！ | アイウエオカは 大技（おおわざ）の 構（かま）えだ！ | 1／1（上限 3） |
| battle.sweepLabel | label | 全体 攻撃が 来る！ | 全体（ぜんたい） 攻撃（こうげき）が 来（く）る！ | 1／1（上限 1） |
| battle.coverAllLabel | label | まとめて | 〃 | 1／1（上限 1） |
| battle.covered | bubble | ああああああああが かばった！ | 〃 | 1／1（上限 3） |
| battle.fainted | bubble | ああああああああは 気絶した！ | ああああああああは 気絶（きぜつ）した！ | 1／1（上限 3） |
| battle.faintedLabel | label | 気絶 | 気絶（きぜつ） | 1／1（上限 1） |
| battle.tutorialLeft | label | あと 99問 | あと 99問（もん） | 1／1（上限 1） |
| battle.tutorialPoint | bubble | あと 99問で 勝ち！ | あと 99問（もん）で 勝（か）ち！ | 1／1（上限 3） |
| battle.tutorialGiveUp | bubble | アイウエオカ「まいった！」 | 〃 | 1／1（上限 3） |
| battle.joined | bubble | アイウエオカが 仲間に なった！ | アイウエオカが 仲間（なかま）に なった！ | 1／1（上限 3） |
| battle.level | label | Lv99 | 〃 | 1／1（上限 1） |
| battle.memberWait | label | 正解 あと99 | 正解（せいかい） あと99 | 1／1（上限 1） |
| battle.memberReady | label | OK! | 〃 | 1／1（上限 1） |
| battle.memberCharged | label | ため中 | ため中（ちゅう） | 1／1（上限 1） |
| battle.memberWaitNote | note | あと 99問 正解で 使えるよ | あと 99問（もん） 正解（せいかい）で 使（つか）えるよ | 1／1（上限 4） |
| battle.playerSkills | label | ああああああああの スキル | 〃 | 1／1（上限 1） |
| battle.skillHoldHint | label | 長押しで せつめい | 長押（ながお）しで せつめい | 1／1（上限 1） |
| battle.spellWait | label | あと 99回 | あと 99回（かい） | 1／1（上限 1） |
| battle.spellCooldown | label | 使うと 99回 待つ | 使（つか）うと 99回（かい） 待（ま）つ | 1／1（上限 1） |
| battle.spellWaitNote | note | 99回 答えたら 使えるよ | 99回（かい） 答（こた）えたら 使（つか）えるよ | 1／1（上限 4） |
| battle.use | half | 使う | 使（つか）う | 1／1（上限 2） |
| battle.back | half | 戻る | 戻（もど）る | 1／1（上限 2） |
| battle.reasonNoEffect | label | 今は 効き目が ない | 今（いま）は 効（き）き目（め）が ない | 1／1（上限 1） |
| battle.reasonPassive | label | 連れて いるだけで 効く | 連（つ）れて いるだけで 効（き）く | 1／1（上限 1） |
| battle.spells | half | スキル | 〃 | 1／1（上限 2） |
| battle.weakness | label | 弱点 | 弱点（じゃくてん） | 1／1（上限 1） |
| battle.weaknessUnknown | label | 弱点 ？ | 弱点（じゃくてん） ？ | 1／1（上限 1） |
| battle.dangerLabel | label | 危ない！ | 危（あぶ）ない！ | 1／1（上限 1） |
| battle.danger | bubble | 危ない！ スキルの「いやし」を 使おう | 危（あぶ）ない！ スキルの「いやし」を 使（つか）おう | 2／2（上限 3） |
| battle.dangerCharge | bubble | 危ない！ まもりのたてで 防ごう | 危（あぶ）ない！ まもりのたてで 防（ふせ）ごう | 2／2（上限 3） |
| battle.chargeIntro | bubble | 強い 攻撃が 来る！ HPを 回復して 備えよう | 強（つよ）い 攻撃（こうげき）が 来（く）る！ HPを 回復（かいふく）して 備（そな）えよう | 2／2（上限 3） |
| battle.chargeBrace | bubble | 強い 攻撃が 来る！ HPが 減ったら 回復しよう | 強（つよ）い 攻撃（こうげき）が 来（く）る！ HPが 減（へ）ったら 回復（かいふく）しよう | 2／2（上限 3） |
| battle.chargeShield | bubble | 強い 攻撃が 来る！ まもりのたてで 防げるよ | 強（つよ）い 攻撃（こうげき）が 来（く）る！ まもりのたてで 防（ふせ）げるよ | 2／2（上限 3） |
| battle.chargeLabel | label | 強い 攻撃が 来る！ | 強（つよ）い 攻撃（こうげき）が 来（く）る！ | 1／1（上限 1） |
| battle.shieldLabel | label | まもりのたて | 〃 | 1／1（上限 1） |
| battle.blocked | label | 防いだ！ | 防（ふせ）いだ！ | 1／1（上限 1） |
| battle.reasonShieldUp | label | もう たてが ある | 〃 | 1／1（上限 1） |
| battle.reasonFewGenres | label | 他の ジャンルが ない | 他（ほか）の ジャンルが ない | 1／1（上限 1） |
| battle.reasonHpFull | label | HPは 満タン | HPは 満（まん）タン | 1／1（上限 1） |
| battle.reasonKnown | label | 弱点は もう 分かってる | 弱点（じゃくてん）は もう 分（わ）かってる | 1／1（上限 1） |
| battle.reasonQuestionOnly | label | 問題が 出たら 使える | 問題（もんだい）が 出（で）たら 使（つか）える | 1／1（上限 1） |
| battle.reasonUsed | label | もう 使った | もう 使（つか）った | 1／1（上限 1） |
| battle.reasonNotNow | label | 今は 使えない | 今（いま）は 使（つか）えない | 1／1（上限 1） |
| battle.reasonSelectOnly | label | ジャンルを 選ぶ 前に 使える | ジャンルを 選（えら）ぶ 前（まえ）に 使（つか）える | 1／1（上限 1） |
| battle.reasonPrepared | label | もう ためて いる | 〃 | 1／1（上限 1） |
| battle.bossWarn | label | ボスが 来る！ | ボスが 来（く）る！ | 1／1（上限 1） |
| battle.answer | label | 答え | 答（こた）え | 1／1（上限 1） |

## bossSweep

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| bossSweep.kumagon.warn | bubble | アイウエオカが 大きく 腕を 振り上げた！ | アイウエオカが 大（おお）きく 腕（うで）を 振（ふ）り上（あ）げた！ | 2／2（上限 3） |
| bossSweep.kumagon.attack | bubble | アイウエオカの 大暴れ！ | アイウエオカの 大暴（おおあば）れ！ | 1／1（上限 3） |
| bossSweep.oodakon.warn | bubble | アイウエオカが 大きく ひれを 広げた！ | アイウエオカが 大（おお）きく ひれを 広（ひろ）げた！ | 2／2（上限 3） |
| bossSweep.oodakon.attack | bubble | アイウエオカの 大波！ | アイウエオカの 大波（おおなみ）！ | 1／1（上限 3） |
| bossSweep.shishiou.warn | bubble | アイウエオカが 大きく 息を 吸った！ | アイウエオカが 大（おお）きく 息（いき）を 吸（す）った！ | 2／2（上限 3） |
| bossSweep.shishiou.attack | bubble | アイウエオカの 炎の 息！ | アイウエオカの 炎（ほのお）の 息（いき）！ | 1／1（上限 3） |

## catchphrase

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| catchphrase.kinokon | bubble | ぼくの 赤い かさ、すてきでしょ？ | ぼくの 赤（あか）い かさ、すてきでしょ？ | 1／1（上限 3） |
| catchphrase.mokomoko | bubble | 寒い 日は ぼくに くっついて いいよ | 寒（さむ）い 日（ひ）は ぼくに くっついて いいよ | 2／2（上限 3） |
| catchphrase.piyokoro | bubble | おはよう！ 今日は 何して 遊ぶ？ | おはよう！ 今日（きょう）は 何（なに）して 遊（あそ）ぶ？ | 2／2（上限 3） |
| catchphrase.hanapyon | bubble | 見て 見て！ 頭の お花が 満開だよ | 見（み）て 見（み）て！ 頭（あたま）の お花（はな）が 満開（まんかい）だよ | 2／2（上限 3） |
| catchphrase.maimain | bubble | 急がなくて いいよ。 ゆっくり 行こう | 急（いそ）がなくて いいよ。 ゆっくり 行（い）こう | 2／2（上限 3） |
| catchphrase.bunbun | bubble | 花の みつ、少しなら 分けて やるぜ | 花（はな）の みつ、少（すこ）しなら 分（わ）けて やるぜ | 2／2（上限 3） |
| catchphrase.donguri | bubble | ころころ 転がるの、楽しいよ！ | ころころ 転（ころ）がるの、楽（たの）しいよ！ | 1／1（上限 3） |
| catchphrase.nossori | bubble | ほっほ。 長生きすると いい ことが あるのう | ほっほ。 長生（ながい）きすると いい ことが あるのう | 3／3（上限 3） |
| catchphrase.fukuron | bubble | ホーホー。 夜の 森なら 任せて | ホーホー。 夜（よる）の 森（もり）なら 任（まか）せて | 2／2（上限 3） |
| catchphrase.yotsuban | bubble | わたしを 見つけるなんて、運が いいね | わたしを 見（み）つけるなんて、運（うん）が いいね | 2／2（上限 3） |
| catchphrase.kumagon | bubble | 腹が へったな。 木の実でも 食うか？ | 腹（はら）が へったな。 木（き）の実（み）でも 食（く）うか？ | 2／2（上限 3） |
| catchphrase.hitoden | bubble | 空の 星じゃ ないよ。 海の 星だよ | 空（そら）の 星（ほし）じゃ ないよ。 海（うみ）の 星（ほし）だよ | 2／2（上限 3） |
| catchphrase.yadorin | bubble | あの……仲良く してくれると うれしいな | あの……仲良（なかよ）く してくれると うれしいな | 2／2（上限 3） |
| catchphrase.fugutto | bubble | 怒って ないよ。 ふくらんで いるだけ！ | 怒（おこ）って ないよ。 ふくらんで いるだけ！ | 2／2（上限 3） |
| catchphrase.kasakurage | bubble | いっしょに ふわふわ しようよ | 〃 | 1／1（上限 3） |
| catchphrase.pukapuka | bubble | この 貝がら、ぼくの 宝物なんだ | この 貝（かい）がら、ぼくの 宝物（たからもの）なんだ | 1／1（上限 3） |
| catchphrase.amefura | bubble | 雨雲さんも いっしょに 行って いい？ | 雨雲（あまぐも）さんも いっしょに 行（い）って いい？ | 2／2（上限 3） |
| catchphrase.hasamin | bubble | おれさまの はさみは 世界で 一番だ！ | おれさまの はさみは 世界（せかい）で 一番（いちばん）だ！ | 2／2（上限 3） |
| catchphrase.yorupata | bubble | 逆さまに ぶら下がると 落ち着くんだ | 逆（さか）さまに ぶら下（さ）がると 落（お）ち着（つ）くんだ | 2／2（上限 3） |
| catchphrase.chouchin | bubble | 暗い 所は ぼくが 照らして あげる | 暗（くら）い 所（ところ）は ぼくが 照（て）らして あげる | 2／1（上限 3） |
| catchphrase.shinjun | bubble | そっと 見てね。 大事な 真珠なの | そっと 見（み）てね。 大事（だいじ）な 真珠（しんじゅ）なの | 2／2（上限 3） |
| catchphrase.oodakon | bubble | わはは！ この 船長に ついて 来い！ | わはは！ この 船長（せんちょう）に ついて 来（こ）い！ | 2／2（上限 3） |
| catchphrase.togepon | bubble | とげは あるけど、怖くないよ！ | とげは あるけど、怖（こわ）くないよ！ | 1／1（上限 3） |
| catchphrase.sunapyon | bubble | ぴょーんと 跳んで、どこへでも 行けるよ！ | ぴょーんと 跳（と）んで、どこへでも 行（い）けるよ！ | 2／2（上限 3） |
| catchphrase.korogashi | bubble | もっと 大きな 玉を 作って みせるぞ | もっと 大（おお）きな 玉（たま）を 作（つく）って みせるぞ | 2／2（上限 3） |
| catchphrase.nagamimi | bubble | しっ……遠くで 足音が するよ | しっ……遠（とお）くで 足音（あしおと）が するよ | 1／1（上限 3） |
| catchphrase.makimaki | bubble | ばあっ！ えへへ、びっくり した？ | 〃 | 2／2（上限 3） |
| catchphrase.kobukobu | bubble | 疲れたら、わたしの 背中に 乗ってね | 疲（つか）れたら、わたしの 背中（せなか）に 乗（の）ってね | 2／2（上限 3） |
| catchphrase.tsubotto | bubble | つぼの 中は ないしょ。 のぞかないでね | つぼの 中（なか）は ないしょ。 のぞかないでね | 2／2（上限 3） |
| catchphrase.sasorin | bubble | 困ったら すぐ 呼びな。 かけつけるぜ | 困（こま）ったら すぐ 呼（よ）びな。 かけつけるぜ | 2／2（上限 3） |
| catchphrase.sekizou | bubble | ずっと 座ってたから、足が しびれたよ | ずっと 座（すわ）ってたから、足（あし）が しびれたよ | 2／2（上限 3） |
| catchphrase.kirariza | bubble | 背中の 宝石、毎朝 磨いて いるの | 背中（せなか）の 宝石（ほうせき）、毎朝（まいあさ） 磨（みが）いて いるの | 1／1（上限 3） |
| catchphrase.shishiou | bubble | よく 来たな。 まあ 座って 話を 聞け | よく 来（き）たな。 まあ 座（すわ）って 話（はなし）を 聞（き）け | 2／2（上限 3） |

## bossWhistle

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| bossWhistle.kumagon.first | bubble | その 笛の 音……あいつの 笛だな。 遊びに 行ってやる | その 笛（ふえ）の 音（ね）……あいつの 笛（ふえ）だな。 遊（あそ）びに 行（い）ってやる | 3／3（上限 3） |
| bossWhistle.kumagon.again | bubble | また 呼んだか。 何度でも 来てやるぞ | また 呼（よ）んだか。 何度（なんど）でも 来（き）てやるぞ | 2／2（上限 3） |
| bossWhistle.oodakon.first | bubble | なつかしい 音だ。 次は おまえと 朝日を 見るか | なつかしい 音（ね）だ。 次（つぎ）は おまえと 朝日（あさひ）を 見（み）るか | 2／2（上限 3） |
| bossWhistle.oodakon.again | bubble | 夜明けまで つきあうぞ | 夜明（よあ）けまで つきあうぞ | 1／1（上限 3） |
| bossWhistle.shishiou.first | bubble | あいつの 笛じゃな。 よし、話の 続きを しに 行こう | あいつの 笛（ふえ）じゃな。 よし、話（はなし）の 続（つづ）きを しに 行（い）こう | 2／2（上限 3） |
| bossWhistle.shishiou.again | bubble | 長い 話に なるぞ。 最後まで 聞け | 長（なが）い 話（はなし）に なるぞ。 最後（さいご）まで 聞（き）け | 2／2（上限 3） |

## tutorial

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| tutorial.chooseWeakness | bubble | 乗り物・しくみに 弱い 敵が 多いよ。 選んで みよう | 乗（の）り物（もの）・しくみに 弱（よわ）い 敵（てき）が 多（おお）いよ。 選（えら）んで みよう | 3／3（上限 3） |
| tutorial.correctAttacks | bubble | 99問 正解で 勝ち！ 間違えても 大丈夫 | 99問（もん） 正解（せいかい）で 勝（か）ち！ 間違（まちが）えても 大丈夫（だいじょうぶ） | 2／2（上限 3） |
| tutorial.weaknessDouble | bubble | 弱点（弱い ジャンル）だと ダメージ 2倍！ | 弱点（じゃくてん）（弱（よわ）い ジャンル）だと ダメージ 2倍（ばい）！ | 2／2（上限 3） |
| tutorial.starMeaning | bubble | ★が 多いほど 難しいけど 強い 攻撃！ | ★が 多（おお）いほど 難（むずか）しいけど 強（つよ）い 攻撃（こうげき）！ | 2／2（上限 3） |

## tips

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| tips.faintFirst | guide | げんきが なくなると、頭を 使いすぎて 目を 回して しまうよ（気絶）。 ステージが 終われば 元に 戻るよ | げんきが なくなると、頭（あたま）を 使（つか）いすぎて 目（め）を 回（まわ）して しまうよ（気絶（きぜつ））。 ステージが 終（お）われば 元（もと）に 戻（もど）るよ | 4／4（上限 4） |
| tips.skillFirst | bubble | スキルが 使えるように なった！ 「OK!」の 顔を 押そう | スキルが 使（つか）えるように なった！ 「OK!」の 顔（かお）を 押（お）そう | 2／2（上限 3） |
| tips.healIntro | bubble | スキルの「いやし」で HPを 回復！ 敵は 攻撃しないよ | スキルの「いやし」で HPを 回復（かいふく）！ 敵（てき）は 攻撃（こうげき）しないよ | 3／3（上限 3） |

## spellHint

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| spellHint.miyaburu | bubble | 弱点が 分からない ときは「みやぶる」 | 弱点（じゃくてん）が 分（わ）からない ときは「みやぶる」 | 2／2（上限 3） |
| spellHint.futatsukeshi | bubble | 分からない 問題は「ふたつけし」 | 分（わ）からない 問題（もんだい）は「ふたつけし」 | 1／1（上限 3） |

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
| difficulty.relaxed.description | label | 易しい 問題が 多め | 易（やさ）しい 問題（もんだい）が 多（おお）め | 1／1（上限 1） |
| difficulty.normal.name | label | 普通 | 普通（ふつう） | 1／1（上限 1） |
| difficulty.normal.description | label | 敵が 強い・いろいろな 問題 | 敵（てき）が 強（つよ）い・いろいろな 問題（もんだい） | 1／1（上限 1） |
| difficulty.challenge.name | label | 挑戦 | 挑戦（ちょうせん） | 1／1（上限 1） |
| difficulty.challenge.description | label | 敵が とても 強い・難しい 問題 | 敵（てき）が とても 強（つよ）い・難（むずか）しい 問題（もんだい） | 1／1（上限 1） |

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
| spell.iyashi.when | label | いつでも 使える | いつでも 使（つか）える | 1／1（上限 1） |
| spell.iyashi.learned | note | 仲間 全員の HPを 回復する。 気絶した 仲間には 効かない | 仲間（なかま） 全員（ぜんいん）の HPを 回復（かいふく）する。 気絶（きぜつ）した 仲間（なかま）には 効（き）かない | 2／2（上限 4） |
| spell.miyaburu.name | half | みやぶる | 〃 | 1／1（上限 2） |
| spell.miyaburu.when | label | いつでも 使える | いつでも 使（つか）える | 1／1（上限 1） |
| spell.miyaburu.learned | note | 敵の 弱点ジャンルと 得意ジャンルが 分かる | 敵（てき）の 弱点（じゃくてん）ジャンルと 得意（とくい）ジャンルが 分（わ）かる | 2／2（上限 4） |
| spell.futatsukeshi.name | half | ふたつけし | 〃 | 1／1（上限 2） |
| spell.futatsukeshi.when | label | 問題が 出たら | 問題（もんだい）が 出（で）たら | 1／1（上限 1） |
| spell.futatsukeshi.learned | note | 4つの 答えから 間違いを 2つ 消す | 4つの 答（こた）えから 間違（まちが）いを 2つ 消（け）す | 2／2（上限 4） |
| spell.yobinaoshi.name | half | よびなおし | 〃 | 1／1（上限 2） |
| spell.yobinaoshi.when | label | ジャンルを 選ぶ とき | ジャンルを 選（えら）ぶ とき | 1／1（上限 1） |
| spell.yobinaoshi.learned | note | 選べる ジャンルを 全部 入れ替える | 選（えら）べる ジャンルを 全部（ぜんぶ） 入（い）れ替（か）える | 2／2（上限 4） |
| spell.mamorinotate.name | half | まもりのたて | 〃 | 1／1（上限 2） |
| spell.mamorinotate.when | label | ジャンルを 選ぶ とき | ジャンルを 選（えら）ぶ とき | 1／1（上限 1） |
| spell.mamorinotate.learned | note | 敵の 次の 攻撃を 防ぐ。 力を ためた 強い 攻撃も 防げる | 敵（てき）の 次（つぎ）の 攻撃（こうげき）を 防（ふせ）ぐ。 力（ちから）を ためた 強（つよ）い 攻撃（こうげき）も 防（ふせ）げる | 2／2（上限 4） |

## companionSkill

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| companionSkill.double.name | half | 2ばい | 〃 | 1／1（上限 2） |
| companionSkill.double.evolvedName | half | またすぐ 2ばい | 〃 | 2／2（上限 2） |
| companionSkill.double.note | note | 次の 問題に 正解すると ダメージが 2倍に なる | 次（つぎ）の 問題（もんだい）に 正解（せいかい）すると ダメージが 2倍（ばい）に なる | 2／2（上限 4） |
| companionSkill.starUp.name | half | ほしあげ | 〃 | 1／1（上限 2） |
| companionSkill.starUp.evolvedName | half | 2回 ほしあげ | 2回（かい） ほしあげ | 1／1（上限 2） |
| companionSkill.starUp.note | note | 次の 問題に 正解すると ダメージが ★1つ分 増える | 次（つぎ）の 問題（もんだい）に 正解（せいかい）すると ダメージが ★1つ分（ぶん） 増（ふ）える | 2／2（上限 4） |
| companionSkill.starUp.evolvedNote | note | 次の 2問は 正解すると ダメージが ★1つ分 増える | 次（つぎ）の 2問（もん）は 正解（せいかい）すると ダメージが ★1つ分（ぶん） 増（ふ）える | 2／2（上限 4） |
| companionSkill.favoriteCall.name | half | とくいよび | 〃 | 1／1（上限 2） |
| companionSkill.favoriteCall.evolvedName | half | どんどん とくいよび | 〃 | 2／2（上限 2） |
| companionSkill.favoriteCall.note | note | 選べる ジャンルの 1つを 仲間の 得意ジャンルに 変える。 もう あれば ★を 1つ 増やす | 選（えら）べる ジャンルの 1つを 仲間（なかま）の 得意（とくい）ジャンルに 変（か）える。 もう あれば ★を 1つ 増（ふ）やす | 3／3（上限 4） |
| companionSkill.quickRead.name | half | はやよみ | 〃 | 1／1（上限 2） |
| companionSkill.quickRead.evolvedName | half | もっと はやよみ | 〃 | 2／2（上限 2） |
| companionSkill.quickRead.note | note | プレイヤーの スキル 全部の クールタイムを 2回分 減らす | プレイヤーの スキル 全部（ぜんぶ）の クールタイムを 2回分（かいぶん） 減（へ）らす | 2／2（上限 4） |
| companionSkill.quickRead.evolvedNote | note | プレイヤーの スキル 全部の クールタイムを 3回分 減らす | プレイヤーの スキル 全部（ぜんぶ）の クールタイムを 3回分（かいぶん） 減（へ）らす | 2／2（上限 4） |
| companionSkill.cover.name | half | かばう | 〃 | 1／1（上限 2） |
| companionSkill.cover.evolvedName | half | 2回 かばう | 2回（かい） かばう | 1／1（上限 2） |
| companionSkill.cover.note | note | 敵の 次の 攻撃を 代わりに 受ける。 全体攻撃は 全員の 分を 1匹で 受ける | 敵（てき）の 次（つぎ）の 攻撃（こうげき）を 代（か）わりに 受（う）ける。 全体攻撃（ぜんたいこうげき）は 全員（ぜんいん）の 分（ぶん）を 1匹（ぴき）で 受（う）ける | 4／4（上限 4） |
| companionSkill.cover.evolvedNote | note | 敵の 攻撃を 2回 代わりに 受ける。 全体攻撃は 全員の 分を 1匹で 受ける | 敵（てき）の 攻撃（こうげき）を 2回（かい） 代（か）わりに 受（う）ける。 全体攻撃（ぜんたいこうげき）は 全員（ぜんいん）の 分（ぶん）を 1匹（ぴき）で 受（う）ける | 4／4（上限 4） |
| companionSkill.persistDouble.name | half | なんどでも | 〃 | 1／1（上限 2） |
| companionSkill.persistDouble.evolvedName | half | 大いなる なんどでも | 大（おお）いなる なんどでも | 2／2（上限 2） |
| companionSkill.persistDouble.note | note | 次に 正解すると ダメージが 2倍に なる。 間違えても 効果は 消えない | 次（つぎ）に 正解（せいかい）すると ダメージが 2倍（ばい）に なる。 間違（まちが）えても 効果（こうか）は 消（き）えない | 3／3（上限 4） |
| companionSkill.favoriteStar.name | half | みちしお | 〃 | 1／1（上限 2） |
| companionSkill.favoriteStar.evolvedName | half | 大いなる みちしお | 大（おお）いなる みちしお | 2／2（上限 2） |
| companionSkill.favoriteStar.note | note | 選べる ジャンルの 1つを 仲間の 得意ジャンルに 変えて ★も 1つ 増やす | 選（えら）べる ジャンルの 1つを 仲間（なかま）の 得意（とくい）ジャンルに 変（か）えて ★も 1つ 増（ふ）やす | 3／3（上限 4） |
| companionSkill.resetAllies.name | half | ちえのおしえ | 〃 | 1／1（上限 2） |
| companionSkill.resetAllies.evolvedName | half | 大いなる ちえのおしえ | 大（おお）いなる ちえのおしえ | 2／2（上限 2） |
| companionSkill.resetAllies.note | note | 他の 仲間 全員の スキルを すぐ 使えるように する | 他（ほか）の 仲間（なかま） 全員（ぜんいん）の スキルを すぐ 使（つか）えるように する | 2／2（上限 4） |
| companionSkill.shards.name | half | かけらあつめ | 〃 | 1／1（上限 2） |
| companionSkill.shards.evolvedName | half | たっぷり かけらあつめ | 〃 | 2／2（上限 2） |
| companionSkill.shards.note | note | 連れて いると ステージ クリアで もらえる 星の かけらが 増える | 連（つ）れて いると ステージ クリアで もらえる 星（ほし）の かけらが 増（ふ）える | 2／2（上限 4） |
| companionSkill.expUp.name | half | けいけんアップ | 〃 | 1／1（上限 2） |
| companionSkill.expUp.evolvedName | half | スーパー けいけんアップ | 〃 | 2／2（上限 2） |
| companionSkill.expUp.note | note | 連れて いると 戦いで もらえる 経験値が 増える | 連（つ）れて いると 戦（たたか）いで もらえる 経験値（けいけんち）が 増（ふ）える | 2／2（上限 4） |
