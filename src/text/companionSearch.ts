import { t } from './entry.ts'

export const SEARCH = {
  open: t('label', '{絞|しぼ}り{込|こ}み'),
  title: t('label', '{仲間|なかま}を {探|さが}す'),
  query: t('label', '{仲間|なかま}の {名前|なまえ}・スキル{名|めい}'),
  role: t('label', 'どんな スキル？'),
  any: t('label', '{選|えら}んだ どれかに {合|あ}う {仲間|なかま}'),
  exact: t('label', 'さらに {絞|しぼ}る'),
  all: t('label', 'すべて'),
  heal: t('label', 'HP{回復|かいふく}'),
  revive: t('label', '{気絶|きぜつ}から {復活|ふっかつ}'),
  genre: t('label', '{得意|とくい}ジャンル'),
  area: t('label', '{出会|であ}った エリア'),
  kind: t('label', '{仲間|なかま}の {種類|しゅるい}'),
  evo: t('label', 'スキルの {進化|しんか}'),
  more: t('label', 'ほかの {条件|じょうけん}'),
  reset: t('label', 'クリア'),
  clear: t('label', '{全解除|ぜんかいじょ}'),
  apply: t('wide', '<n>{匹|ひき}の {仲間|なかま}を {見|み}る'),
  none: t('label', '{見|み}つかりません'),
  hint: t('note', '{条件|じょうけん}を ひとつ {外|はず}してみよう'),
  order: t('label', 'エリア{順|じゅん}'),
}
export const SEARCH_ROLES = [
  ['{攻撃|こうげき}', '{力|ちから}や ★を {上|あ}げる'],
  ['{守|まも}り', 'ダメージを {防|ふせ}ぐ'],
  ['{回復|かいふく}・{復活|ふっかつ}', 'HPを {戻|もど}す・{起|お}こす'],
  ['スキル{短縮|たんしゅく}', '{早|はや}く {使|つか}える'],
  ['{出題変更|しゅつだいへんこう}', 'ジャンルを {替|か}える'],
  ['{経験値|けいけんち}・かけら', '{連|つ}れていくと {効|き}く'],
] as const
export const SEARCH_KINDS = { normal: 'ふつう', rare: 'レア', boss: 'ぬし' }
export const SEARCH_EVOLUTION = { before: '{進化前|しんかまえ}', after: '{進化|しんか}ずみ' }
