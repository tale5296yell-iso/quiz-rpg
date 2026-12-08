// 道中（一人称のフィールド）の文言（M10 の D2・D3）。分かち書き。大人が漢字で書く語は漢字＋ふりがな。

import { t } from './entry.ts'

export const FIELD = {
  /** エリアに入った最初の歩き（看板にエリアの名前） */
  walkIn: t('bubble', '<area>に やってきた！'),
  /** 2回目からの歩き（進み具合で順に選ぶ。fieldView.walkLineIndex） */
  walk0: t('bubble', '{奥|おく}へ {進|すす}んだ…'),
  walk1: t('bubble', 'ずんずん {進|すす}む…'),
  walk2: t('bubble', '{道|みち}を {進|すす}んだ…'),
  /** ボスの手前の歩き（奥に赤い目） */
  walkBoss: t('bubble', '{道|みち}の {先|さき}に {大|おお}きな {影|かげ}が…'),
  encounter: t('bubble', 'しげみから なにかが {飛|と}び{出|だ}して きた！'),
  lair: t('bubble', 'ぬしの すみかに ふみこんだ！'),
  /** 再開したときのフィールド（M10 の D2） */
  resume: t('bubble', '{先|さき}へ {進|すす}もう'),
  resumeBoss: t('bubble', 'この {先|さき}に ぬしが いる…'),
  advance: t('wide', '{進|すす}む'),
  advanceBoss: t('wide', 'ボスに {挑|いど}む'),
} as const
