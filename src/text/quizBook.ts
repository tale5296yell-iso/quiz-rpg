import { t } from './entry.ts'

export const BOOK = {
  heading: t('label', '{図鑑|ずかん}'),
  monsters: t('half', 'モンスター'),
  quizzes: t('half', 'クイズ'),
  total: t('label', '{出会|であ}った クイズ <total>{問|もん}'),
  pick: t('note', 'もう{一度|いちど} {見|み}たいのは どれ？'),
  empty: t('note', '{冒険|ぼうけん}で クイズに {出会|であ}うと、ここに {集|あつ}まるよ。'),
  none: t('note', 'この {条件|じょうけん}の クイズは まだ ないよ。'),
  math: t(
    'note',
    '{算数|さんすう}は {最近|さいきん} {解|と}いた 200{種類|しゅるい}まで {残|のこ}るよ。',
  ),
  all: t('half', 'すべて'),
  review: t('half', 'おさらい'),
  filter: t('half', '★ えらぶ'),
  hint: t('note', 'まだ {正解|せいかい}して いない クイズだよ。'),
  answer: t('wide', '{答|こた}えを {見|み}る'),
  solution: t('label', 'こたえ'),
  count: t('label', '<n>{問|もん}'),
  correct: t('label', '{正解|せいかい} <n>{回|かい}'),
  shown: t('label', '{出会|であ}った {回数|かいすう} <n>{回|かい}'),
  next: t('half', '{次|つぎ}の {問題|もんだい}'),
  list: t('half', '{一覧|いちらん}へ'),
  genres: t('wide', 'ジャンルへ'),
  more: t('wide', 'もっと {見|み}る'),
}
