// 同じ名前でも仲間ごとに進化する部分が違う。仲良しの段は同じまま、Lvだけを変えて比べる。
import type { GameContext } from '../game/context.ts'
import { type CompanionInfo, companionAtLevel, tierValue } from '../game/party.ts'
import { skillNameOf } from './allyArts.ts'
import { say } from './entry.ts'
import { COMPANIONS } from './screens.ts'

export function skillGrowth(
  info: CompanionInfo,
  ctx: GameContext,
  display: 'result' | 'detail' = 'result',
): string {
  const { balance } = ctx
  const level = balance.party.evolveLevel
  const atLevel = (lv: number) =>
    companionAtLevel(info.monster, lv, info.visits, info.art !== null, ctx)
  const before = info.evolved ? atLevel(level - 1) : info
  const after = info.evolved ? info : atLevel(level)
  const a = before.art
  const b = after.art

  const changes: string[] = []
  const compare = (label: string, x: number, y: number, unit = '') => {
    if (x !== y) changes.push(`${label} ${x}${unit} → ${y}${unit}`)
  }
  if (before.cooldown !== after.cooldown) {
    // 詳細では今の正解数をスキル名の横に出すので、進化欄にはもう一方だけを載せる。
    if (display === 'detail') {
      changes.push(
        info.evolved
          ? say(COMPANIONS.skillBefore, { n: before.cooldown })
          : say(COMPANIONS.skillEvery, { n: after.cooldown }),
      )
    } else {
      compare('{必要|ひつよう}な {正解|せいかい}', before.cooldown, after.cooldown, '{回|かい}')
    }
  }
  if (!a || !b) {
    changes.unshift(`${skillNameOf(before)} → ${skillNameOf(after)}`)
    return changes.join('　')
  }
  if (before.cooldown === after.cooldown && a.ct !== b.ct) {
    // 正解数が下限に届くと、★2の効き目が待ち時間短縮から最大HP増加に替わる。
    changes.push(
      `★2の {効果|こうか}が {最大|さいだい}HP＋${Math.round(balance.bond.maxHpRate * 100)}％に`,
    )
  }
  const {
    allyRules: rules,
    party: { skills },
  } = balance
  if (a.turns !== b.turns) {
    switch (a.n) {
      case 'かばう':
      case '守りの輪':
      case '波の壁':
        compare('{守|まも}れる {回数|かいすう}', a.turns, b.turns, '{回|かい}')
        break
      case '氷の心':
        compare('{間違|まちが}えても いい {回数|かいすう}', a.turns, b.turns, '{回|かい}')
        break
      case '負けない2倍':
      case '実りの歌':
        compare('{正解|せいかい}', a.turns, b.turns, '{回分|かいぶん}')
        break
      default:
        compare('{効果|こうか}', a.turns, b.turns, '{問|もん}')
    }
  }
  switch (a.n) {
    case 'かけら集め':
      compare('かけら', before.shardsAmount, after.shardsAmount, '{個|こ}')
      break
    case '経験アップ':
    case '流れ星':
    case '巣立ち':
      compare(
        '{経験値|けいけんち}の {倍率|ばいりつ}',
        Number(before.expRate.toFixed(2)),
        Number(after.expRate.toFixed(2)),
        '{倍|ばい}',
      )
      break
    case '起こす': {
      const rate = (i: CompanionInfo) => tierValue(skills.revive, i.tier).healRate * 100
      compare('{起|お}こした ときの HP', rate(before), rate(after), '％')
      break
    }
    case '聞き耳':
      compare('{別|べつ}の{道|みち}の {短縮|たんしゅく}', ...rules.earSwap, '{問分|もんぶん}')
      break
    case '得意呼び':
    case '道しるべ':
    case '満ち潮':
    case '小さな扉':
      compare(
        a.n === '得意呼び' ? '{新|あら}たに {出|だ}せる {数|かず}' : '{得意|とくい}ジャンル',
        a.amt,
        b.amt,
        'つ',
      )
      if (a.extra !== b.extra) changes.push('{出|だ}した {得意|とくい}に ★＋1')
      break
    case '先駆け':
    case '追い打ち':
      compare('ふだんの {力|ちから}', a.amt, b.amt)
      compare('{条件|じょうけん}を {満|み}たすと', a.amt + rules.halfBonus, b.amt + rules.halfBonus)
      break
    case '遠吠え':
      compare('{気絶|きぜつ}なしの {力|ちから}', a.amt, b.amt)
      break
    case '星拾い':
      if (balance.starPreview) changes.push(`{攻撃|こうげき}の {強|つよ}さ ★${a.amt} → ★${b.amt}`)
      else changes.push('★を {表示|ひょうじ}する ときに {効果|こうか}アップ')
      break
    case '連携':
      if (a.extra !== b.extra)
        changes.push(`{得意|とくい}な {仲間|なかま}が いれば さらに ＋${b.extra - a.extra}`)
      break
    case '大きな傘':
      compare('1{匹|ぴき}の {軽減|けいげん}', a.amt, b.amt, '％')
      compare('{全員|ぜんいん}の {軽減|けいげん}', ...rules.sweepPercent, '％')
      break
    case '星の守り':
    case '受け流し':
      compare('ダメージ{軽減|けいげん}', a.amt, b.amt, '％')
      break
    case '早読み':
      compare('いその スキルの {短縮|たんしゅく}', a.amt, b.amt, '{問分|もんぶん}')
      break
    case '応援':
      compare('{仲間|なかま}の スキルの {短縮|たんしゅく}', a.amt, b.amt, '{回分|かいぶん}')
      break
    case '湯けむり':
      compare('HP{回復|かいふく}', a.amt, b.amt, '％')
      break
    case '踏ん張り':
      compare('{残|のこ}る HP', a.amt, b.amt)
      break
    case '引き比べ':
      compare('{力|ちから}の {上限|じょうげん}', a.amt, b.amt)
      break
  }
  return changes.join('　')
}
