// 隠しパネル「おとなむけ せってい」の文言（M3 の 2.8）。大人向けなので、ふりがな記法を使わない
// （text.test.ts のふりがなの検査の対象外。画面では文字のまま出す）。

export const ADMIN = {
  heading: '大人向け設定',
  close: '閉じる',
  starPreview: '★の先出し（ジャンルの候補に★を表示する）',
  showQuestionId: '問題の ID と★を表示する（観察用）',
  on: 'オン',
  off: 'オフ',
  resetTutorialHeading: 'チュートリアルを見た記録のリセット',
  resetTutorial: 'リセット',
  resetTutorialConfirm: (name: string) =>
    `${name} さんのチュートリアルと説明を、最初から出し直します。よろしいですか？`,
  resetTutorialBusy: 'エリアの途中なのでリセットできません（エリアを出てから）',
  noPlayers: 'プレイヤーがいません',
  logHeading: 'プレイテストの記録',
  logEmpty: '記録はまだありません',
  logBroken: 'この記録は読めません（形が古い可能性があります）。消してください。',
  logCopy: '集計をコピー',
  logCopied: 'コピーしました',
  logDelete: 'この記録を消す',
  logDeleteAll: 'すべての記録を消す',
  logDeleteConfirm: (name: string) =>
    `${name} さんの記録を消します。元に戻せません。よろしいですか？`,
  logDeleteAllConfirm: 'すべての記録を消します。元に戻せません。よろしいですか？',
  yes: 'はい',
  no: 'いいえ',
  /** 呼び笛の確率（M20 の D3。親が確かめられるように。数は BALANCE から） */
  whistleHeading: '呼び笛で来る仲間の確率',
  whistleOdds: (bossPercent: number, pity: number, rareShare: string) =>
    `ぬし（そのエリアのぬしに勝った後だけ）：${bossPercent}%。${pity}回 続けて来なければ、次は必ず ぬし。` +
    `ほかは、そのエリアで勝ったモンスターから選ばれます（めずらしい子は、ふつうの子の ${rareShare} の来やすさ）。` +
    '1回目の笛は、まだ仲間でない子から。',
  contentError: 'コンテンツの読み込みに失敗しました。開発者に知らせてください。',
} as const
