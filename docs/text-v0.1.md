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
| title.gameName | label | しってる！クエスト | 〃 | 1／1（上限 1） |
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
| map.enter | wide | 入る | 入（はい）る | 1／1（上限 1） |
| map.continue | wide | 続きから | 続（つづ）きから | 1／1（上限 1） |
| map.nextArea | label | 次の エリア | 次（つぎ）の エリア | 1／1（上限 1） |
| map.comingSoon | label | 準備中 | 準備中（じゅんびちゅう） | 1／1（上限 1） |
| map.clears | label | クリア 99回 | クリア 99回（かい） | 1／1（上限 1） |
| map.bestCombo | label | 最大 コンボ 99 | 最大（さいだい） コンボ 99 | 1／1（上限 1） |
| map.fewest | label | 最少 99問 | 最少（さいしょう） 99問（もん） | 1／1（上限 1） |
| map.noDamage | label | ノーダメージ クリア！ | 〃 | 1／1（上限 1） |
| map.changePlayer | wide | プレイヤーを 変える | プレイヤーを 変（か）える | 1／1（上限 1） |

## outcome

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| outcome.defeated | bubble | アイウエオカを 倒した！ | アイウエオカを 倒（たお）した！ | 1／1（上限 2） |
| outcome.exp | label | 経験値 +30 | 経験値（けいけんち） +30 | 1／1（上限 1） |
| outcome.levelUp | label | レベルアップ！ Lv10 | 〃 | 1／1（上限 1） |
| outcome.growth | label | 最大HP +99　最大MP +99 | 最大（さいだい）HP +99　最大（さいだい）MP +99 | 1／1（上限 1） |
| outcome.nextLevel | label | 次の レベルまで あと 30 | 次（つぎ）の レベルまで あと 30 | 1／1（上限 1） |
| outcome.maxLevel | label | 今は これが 最高 レベル | 今（いま）は これが 最高（さいこう） レベル | 1／1（上限 1） |
| outcome.spellLearned | bubble | 呪文「まもりのたて」を 覚えた！ | 呪文（じゅもん）「まもりのたて」を 覚（おぼ）えた！ | 1／1（上限 2） |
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
| outcome.recordCombo | label | 最大 コンボ 99 | 最大（さいだい） コンボ 99 | 1／1（上限 1） |
| outcome.recordFewest | label | クリアまで 99問 | クリアまで 99問（もん） | 1／1（上限 1） |
| outcome.recordNoDamage | label | ノーダメージ クリア | 〃 | 1／1（上限 1） |
| outcome.bestiary | bubble | 図鑑 100/100　弱点 発見 100 | 図鑑（ずかん） 100/100　弱点（じゃくてん） 発見（はっけん） 100 | 1／1（上限 2） |

## defeat

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| defeat.lost | bubble | やられて しまった… | 〃 | 1／1（上限 2） |
| defeat.bossHpLeft | label | ボスの 残り HP 99 | ボスの 残（のこ）り HP 99 | 1／1（上限 1） |
| defeat.keepGrowth | note | レベルと 経験値は 減らないよ | レベルと 経験値（けいけんち）は 減（へ）らないよ | 1／1（上限 3） |
| defeat.expFromBoss | bubble | 戦った ぶん 経験値を もらえた！ | 戦（たたか）った ぶん 経験値（けいけんち）を もらえた！ | 1／1（上限 2） |
| defeat.retryBoss | wide | もう一度 ボスへ | もう一度（いちど） ボスへ | 1／1（上限 1） |
| defeat.walk | wide | 入口から 鍛える | 入口（いりぐち）から 鍛（きた）える | 1／1（上限 1） |
| defeat.restart | wide | もう一度 初めから | もう一度（いちど） 初（はじ）めから | 1／1（上限 1） |
| defeat.exit | wide | エリアを 出る | エリアを 出（で）る | 1／1（上限 1） |
| defeat.recommended | label | おすすめ | 〃 | 1／1（上限 1） |
| defeat.suggestRelaxed | bubble | 難しさを「のんびり」に してみる？ | 難（むずか）しさを「のんびり」に してみる？ | 2／2（上限 2） |
| defeat.toRelaxed | wide | のんびりに する | 〃 | 1／1（上限 1） |
| defeat.relaxedDone | label | 「のんびり」に したよ | 〃 | 1／1（上限 1） |

## afterClear

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| afterClear.heading | label | 続きは 準備中！ | 続（つづ）きは 準備中（じゅんびちゅう）！ | 1／1（上限 1） |
| afterClear.body | note | 新しい エリアを 作って いるよ。待っててね | 新（あたら）しい エリアを 作（つく）って いるよ。待（ま）っててね | 2／2（上限 3） |
| afterClear.replayHint | note | 図鑑を 埋めたり、記録に 挑戦 したり しよう！ | 図鑑（ずかん）を 埋（う）めたり、記録（きろく）に 挑戦（ちょうせん） したり しよう！ | 2／2（上限 3） |
| afterClear.again | wide | もう一度 はじまりの森へ | もう一度（いちど） はじまりの森（もり）へ | 1／1（上限 1） |
| afterClear.toMap | wide | 地図へ | 地図（ちず）へ | 1／1（上限 1） |

## settings

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| settings.heading | label | 設定 | 設定（せってい） | 1／1（上限 1） |
| settings.difficulty | label | 難しさ | 難（むずか）しさ | 1／1（上限 1） |
| settings.difficultyNote | label | 次の 戦いから 変わるよ | 次（つぎ）の 戦（たたか）いから 変（か）わるよ | 1／1（上限 1） |
| settings.display | label | 文字の 表示 | 文字（もじ）の 表示（ひょうじ） | 1／1（上限 1） |
| settings.toTitle | wide | タイトルへ | 〃 | 1／1（上限 1） |
| settings.exitArea | wide | エリアを 出る | エリアを 出（で）る | 1／1（上限 1） |
| settings.exitTitle | label | エリアを 出る？ | エリアを 出（で）る？ | 1／1（上限 1） |
| settings.exitConfirm | note | 出ると 進み具合は 最初から。レベルと 経験値は 減らないよ | 出（で）ると 進（すす）み具合（ぐあい）は 最初（さいしょ）から。レベルと 経験値（けいけんち）は 減（へ）らないよ | 3／3（上限 3） |
| settings.exitStay | wide | 冒険を 続ける | 冒険（ぼうけん）を 続（つづ）ける | 1／1（上限 1） |
| settings.exitLeave | half | 出る | 出（で）る | 1／1（上限 2） |
| settings.exitResume | note | やめる ときは 出なくて いいよ。次も ここから 遊べるよ | やめる ときは 出（で）なくて いいよ。次（つぎ）も ここから 遊（あそ）べるよ | 2／2（上限 3） |
| settings.autoSave | note | 冒険は 自動で セーブ されるよ | 冒険（ぼうけん）は 自動（じどう）で セーブ されるよ | 1／1（上限 3） |
| settings.export | wide | ファイルに 書き出す | ファイルに 書（か）き出（だ）す | 1／1（上限 1） |
| settings.exported | bubble | ファイルに 書き出したよ | ファイルに 書（か）き出（だ）したよ | 1／1（上限 2） |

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
| storage.runDropped | note | 冒険は 入口からに なったよ。レベルは そのままだよ | 冒険（ぼうけん）は 入口（いりぐち）からに なったよ。レベルは そのままだよ | 2／2（上限 3） |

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
| battle.themeHint | bubble | 乗り物・しくみに 弱い モンスターが 多いらしい… | 乗（の）り物（もの）・しくみに 弱（よわ）い モンスターが 多（おお）いらしい… | 2／2（上限 2） |
| battle.chooseGenre | bubble | ジャンルを 選ぼう | ジャンルを 選（えら）ぼう | 1／1（上限 2） |
| battle.correct | bubble | 〇 正解！ | 〇 正解（せいかい）！ | 1／1（上限 2） |
| battle.correctMark | label | 〇 | 〃 | 1／1（上限 1） |
| battle.wrong | bubble | × 残念… | × 残念（ざんねん）… | 1／1（上限 2） |
| battle.answerIs | bubble | 答えは「あいうえおかきくけこさし」 | 答（こた）えは「あいうえおかきくけこさし」 | 2／2（上限 2） |
| battle.wrongAnswerIs | bubble | × 答えは 「あいうえおかきくけこさし」 | × 答（こた）えは 「あいうえおかきくけこさし」 | 2／2（上限 2） |
| battle.attack | bubble | ああああああああの 攻撃！ 30 ダメージ | ああああああああの 攻撃（こうげき）！ 30 ダメージ | 2／2（上限 2） |
| battle.special | bubble | 必殺技！ | 必殺技（ひっさつわざ）！ | 1／1（上限 2） |
| battle.hinotamaHit | bubble | ひのたまが きいた！ | 〃 | 1／1（上限 2） |
| battle.specialPrepared | bubble | ひっさつを ためた！ 正解で 2倍！ | ひっさつを ためた！ 正解（せいかい）で 2倍（ばい）！ | 2／2（上限 2） |
| battle.hinotamaCast | bubble | ひのたま！ 次の 正解が 強く なる | ひのたま！ 次（つぎ）の 正解（せいかい）が 強（つよ）く なる | 1／1（上限 2） |
| battle.specialLost | bubble | ひっさつは 消えた… | ひっさつは 消（き）えた… | 1／1（上限 2） |
| battle.hinotamaLost | bubble | ひのたまは 消えた… | ひのたまは 消（き）えた… | 1／1（上限 2） |
| battle.weaknessHit | bubble | 効果抜群！ | 効果（こうか）抜群（ばつぐん）！ | 1／1（上限 2） |
| battle.weaknessRevealed | bubble | 弱点は 乗り物・しくみ！ | 弱点（じゃくてん）は 乗（の）り物（もの）・しくみ！ | 1／1（上限 2） |
| battle.miyaburu | bubble | みやぶった！ 弱点は 乗り物・しくみ | みやぶった！ 弱点（じゃくてん）は 乗（の）り物（もの）・しくみ | 2／2（上限 2） |
| battle.enemyAttack | bubble | アイウエオカの 攻撃！ 30 ダメージ | アイウエオカの 攻撃（こうげき）！ 30 ダメージ | 2／2（上限 2） |
| battle.heal | bubble | いやし！ HPが 99 回復した | いやし！ HPが 99 回復（かいふく）した | 1／1（上限 2） |
| battle.futatsukeshi | bubble | ふたつけし！ 間違いを 2つ 消した | ふたつけし！ 間違（まちが）いを 2つ 消（け）した | 2／2（上限 2） |
| battle.defeated | bubble | アイウエオカを 倒した！ | アイウエオカを 倒（たお）した！ | 1／1（上限 2） |
| battle.playerDefeated | bubble | やられて しまった… | 〃 | 1／1（上限 2） |
| battle.bossAhead | bubble | あと 99匹で ボス！ | あと 99匹（ひき）で ボス！ | 1／1（上限 2） |
| battle.bossNext | bubble | いよいよ ボスだ！ | 〃 | 1／1（上限 2） |
| battle.defeatedTag | label | 倒した！ | 倒（たお）した！ | 1／1（上限 1） |
| battle.comboReset | bubble | コンボが 途切れた | コンボが 途切（とぎ）れた | 1／1（上限 2） |
| battle.areaCleared | bubble | はじまりの森 クリア！ | はじまりの森（もり） クリア！ | 1／1（上限 2） |
| battle.combo | label | コンボ 99 | 〃 | 1／1（上限 1） |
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
| battle.damage | label | 30 ダメージ | 〃 | 1／1（上限 1） |
| battle.dangerLabel | label | 危ない！ | 危（あぶ）ない！ | 1／1（上限 1） |
| battle.danger | bubble | 危ない！ 呪文の「いやし」を 使おう | 危（あぶ）ない！ 呪文（じゅもん）の「いやし」を 使（つか）おう | 2／2（上限 2） |
| battle.dangerNoMp | bubble | 危ない！ 気を つけて | 危（あぶ）ない！ 気（き）を つけて | 1／1（上限 2） |
| battle.reasonMp | label | MPが 足りない | MPが 足（た）りない | 1／1（上限 1） |
| battle.reasonHpFull | label | HPは 満タン | HPは 満（まん）タン | 1／1（上限 1） |
| battle.reasonKnown | label | 弱点は もう 分かってる | 弱点（じゃくてん）は もう 分（わ）かってる | 1／1（上限 1） |
| battle.reasonQuestionOnly | label | 問題が 出たら 使える | 問題（もんだい）が 出（で）たら 使（つか）える | 1／1（上限 1） |
| battle.reasonUsed | label | もう 使った | もう 使（つか）った | 1／1（上限 1） |
| battle.reasonNotNow | label | 今は 使えない | 今（いま）は 使（つか）えない | 1／1（上限 1） |
| battle.reasonSelectOnly | label | ジャンルを 選ぶ ときに 使える | ジャンルを 選（えら）ぶ ときに 使（つか）える | 1／1（上限 1） |
| battle.reasonPrepared | label | もう ためて いる | 〃 | 1／1（上限 1） |

## tutorial

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| tutorial.chooseWeakness | bubble | 乗り物・しくみに 弱い 敵が 多いよ。選んで みよう | 乗（の）り物（もの）・しくみに 弱（よわ）い 敵（てき）が 多（おお）いよ。選（えら）んで みよう | 2／2（上限 2） |
| tutorial.correctAttacks | bubble | 正解 すると 攻撃！ そのあと 敵の 番だよ | 正解（せいかい） すると 攻撃（こうげき）！ そのあと 敵（てき）の 番（ばん）だよ | 2／2（上限 2） |
| tutorial.weaknessDouble | bubble | 弱点（弱い ジャンル）だと ダメージ 2倍！ | 弱点（じゃくてん）（弱（よわ）い ジャンル）だと ダメージ 2倍（ばい）！ | 2／2（上限 2） |

## tips

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| tips.healIntro | bubble | 呪文の「いやし」で HPを 回復！ 敵は 攻撃しないよ | 呪文（じゅもん）の「いやし」で HPを 回復（かいふく）！ 敵（てき）は 攻撃（こうげき）しないよ | 2／2（上限 2） |

## spellHint

| キー | 種類 | 漢字モード | ふりがな | 行数 |
|---|---|---|---|---|
| spellHint.miyaburu | bubble | 弱点が 分からない ときは「みやぶる」 | 弱点（じゃくてん）が 分（わ）からない ときは「みやぶる」 | 2／2（上限 2） |
| spellHint.futatsukeshi | bubble | 分からない 問題は「ふたつけし」 | 分（わ）からない 問題（もんだい）は「ふたつけし」 | 1／1（上限 2） |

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
