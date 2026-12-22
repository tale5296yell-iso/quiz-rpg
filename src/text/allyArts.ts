// 仲間の技は同じ型でも仲間ごとに名前・回数・対象が違う。旧ステージは元の段別表示を維持する。
import type { AllyArt, Balance } from '../game/balance.ts'
import type { CompanionInfo } from '../game/party.ts'
import { say, t } from './entry.ts'
import { companionSkillName, companionSkillNote } from './names.ts'

const NAMES: Readonly<Record<AllyArt['n'], string>> = {
  '2倍': '2{倍|ばい}',
  かばう: 'かばう',
  星上げ: '{星|ほし}{上|あ}げ',
  得意呼び: '{得意|とくい}{呼|よ}び',
  早読み: '{早|はや}{読|よ}み',
  満ち潮: '{満|み}ち{潮|しお}',
  何度でも: '{何度|なんど}でも',
  本気: '{本気|ほんき}',
  知恵の教え: '{知恵|ちえ}の{教|おし}え',
  実りの歌: '{実|みの}りの{歌|うた}',
  連携: '{連携|れんけい}',
  応援: '{応援|おうえん}',
  踏ん張り: '{踏|ふ}ん{張|ば}り',
  囲炉裏端: '{囲炉裏|いろり}{端|ばた}',
  大にぎわい: '{大|おお}にぎわい',
  直し屋: '{直|なお}し{屋|や}',
  星読み: '{星|ほし}{読|よ}み',
  負けない2倍: '{負|ま}けない2{倍|ばい}',
  起こす: '{起|お}こす',
  開く本: '{開|ひら}く{本|ほん}',
  かけら集め: 'かけら{集|あつ}め',
  経験アップ: '{経験|けいけん}アップ',
  受け流し: '{受|う}け{流|なが}し',
  道しるべ: '{道|みち}しるべ',
  先駆け: '{先駆|さきが}け',
  傘のしずく: '{傘|かさ}のしずく',
  星拾い: '{星|ほし}{拾|ひろ}い',
  聞き耳: '{聞|き}き{耳|みみ}',
  追い打ち: '{追|お}い{打|う}ち',
  巣立ち: '{巣立|すだ}ち',
  湯けむり: '{湯|ゆ}けむり',
  雪の砦: '{雪|ゆき}の{砦|とりで}',
  小さな扉: '{小|ちい}さな{扉|とびら}',
  星火: '{星火|せいか}',
  もう一押し: 'もう{一押|ひとお}し',
  星の守り: '{星|ほし}の{守|まも}り',
  流れ星: '{流|なが}れ{星|ぼし}',
  引き比べ: '{引|ひ}き{比|くら}べ',
  大きな傘: '{大|おお}きな{傘|かさ}',
  遠吠え: '{遠吠|とおぼ}え',
}

export function skillNameOf(info: CompanionInfo): string {
  return info.art === null
    ? say(companionSkillName(info.monster.skill, info.evolved, info.tier))
    : NAMES[info.art.n]
}

function effect(art: AllyArt, info: CompanionInfo, balance: Balance): string {
  const { n, turns, amt, extra } = art
  const { evolved } = info
  const { allyRules: rules, starPreview } = balance
  const skills = balance.party.skills
  const next = `{次|つぎ}の ${turns}{問|もん}`
  const exp = Number(info.expRate.toFixed(2))
  switch (n) {
    case '2倍':
    case '本気':
      return `${next}は みんなの ダメージが ${n === '本気' ? skills.honki.power : skills.double.power}{倍|ばい}。{間違|まちが}えると {終|お}わり`
    case '負けない2倍':
    case '何度でも':
      return `${turns}{回|かい} {正解|せいかい}するまで みんなの ダメージが 2{倍|ばい}。{間違|まちが}えても {消|き}えない`
    case '星上げ':
    case '星読み':
      return `${next}は {攻撃|こうげき}の ★＋${n === '星上げ' ? skills.starUp.power : skills.starRead.power}（★5まで）。{間違|まちが}えると {終|お}わり`
    case '星火':
    case '星拾い':
      if (!starPreview)
        return `{次|つぎ}の 1{問|もん}で {正解|せいかい}すると みんなの {力|ちから}＋${rules.hiddenPower}`
      return n === '星火'
        ? `{次|つぎ}の 1{問|もん}で ★${rules.fireStar}か ★5に {正解|せいかい}すると みんなの {力|ちから}＋${rules.firePower}`
        : `{次|つぎ}の 1{問|もん}で ★1か ★2に {正解|せいかい}すると ★${amt}の {強|つよ}さで {攻撃|こうげき}`
    case '星の守り':
      return `{次|つぎ}の 1{問|もん}は {正解|せいかい}で {攻撃|こうげき}の ★＋1。{外|はず}すと {直後|ちょくご}の ダメージを ${amt}％ {減|へ}らす`
    case '連携':
      return `{次|つぎ}の 1{問|もん}で {得意|とくい}が {合|あ}う {人数|にんずう}を みんなの {力|ちから}に {足|た}す${extra ? '。1{匹|ぴき}でも {合|あ}えば さらに＋1' : ''}`
    case '引き比べ':
      return `{次|つぎ}の 1{問|もん}で {仲間|なかま}の {得意|とくい}に {正解|せいかい}すると {得意|とくい}の {種類|しゅるい}だけ {力|ちから}が {増|ふ}える（＋${amt}まで）`
    case '先駆け':
    case '追い打ち':
      return `{次|つぎ}の 1{問|もん}で {正解|せいかい}すると {力|ちから}＋${amt}。{敵|てき}の HPが {半分|はんぶん}${n === '先駆け' ? 'より {多|おお}ければ' : '{以下|いか}なら'} ＋${amt + rules.halfBonus}`
    case '遠吠え':
      return `{次|つぎ}に {正解|せいかい}した {時|とき}に みんなの {力|ちから}＋${amt}。{気絶|きぜつ}した {仲間|なかま}が いれば ＋${rules.howlMax}`
    case '実りの歌':
      return `${turns}{回|かい} {正解|せいかい}するまで みんなの {力|ちから}＋1。{間違|まちが}えても {消|き}えない`
    case '大にぎわい':
      return '{次|つぎ}の 3{問|もん}は {正解|せいかい}するたび {力|ちから}が ＋1、＋2、＋3。{間違|まちが}えると {終|お}わり'
    case '早読み':
    case '直し屋':
      return `いその {通常|つうじょう}スキルの {待|ま}ちを ${n === '直し屋' ? '0に する' : `${amt}{問分|もんぶん} {減|へ}らす`}。{盾|たて}と {回復|かいふく}の {短縮|たんしゅく}は {各|かく}${rules.cutLimit}{問|もん}まで`
    case '傘のしずく':
      return `いその {盾|たて}を ${extra}{問|もん}、ほかを ${amt}{問|もん} {早|はや}める。{盾|たて}を {早|はや}めたら {弱|よわ}った 1{匹|ぴき}の HPを ${Math.round(rules.dropsHeal * 100)}％ {回復|かいふく}`
    case '聞き耳':
      return `いその {二|ふた}つ{消|け}しを ${extra}{問|もん}、{別|べつ}の{道|みち}を ${rules.earSwap[evolved ? 1 : 0]}{問|もん}、ほかを ${amt}{問|もん} {早|はや}める`
    case 'もう一押し':
      return 'いちばん {待|ま}つ {仲間|なかま} 1{匹|ぴき}の スキルを すぐに ためる'
    case '知恵の教え':
      return '{他|ほか}の {仲間|なかま}の スキルを すぐに ためる。{早|はや}める {技|わざ}には {効|き}かない'
    case '応援':
      return `{他|ほか}の {仲間|なかま}の スキルを ${amt}{正解分|せいかいぶん} {早|はや}める。{早|はや}める {技|わざ}には {効|き}かない`
    case '湯けむり':
      return `{弱|よわ}った {仲間|なかま} 1{匹|ぴき}の スキルを ${rules.steamCut}{正解分|せいかいぶん} {早|はや}め、HPを ${amt}％ {回復|かいふく}`
    case 'かばう':
      return `${turns}{回|かい} かばい、ダメージを ${Math.round(rules.coverRate * 100)}％ {減|へ}らす。{全体攻撃|ぜんたいこうげき}は みんなの {分|ぶん}を 1{匹|ぴき}で {受|う}ける`
    case '受け流し':
      return `{次|つぎ}の 1{匹|ぴき}への {攻撃|こうげき}を {代|か}わりに {受|う}け、ダメージを ${amt}％ {減|へ}らす`
    case '大きな傘':
      return `{次|つぎ}に {受|う}ける ダメージを ${amt}％、{全体攻撃|ぜんたいこうげき}なら ${rules.sweepPercent[evolved ? 1 : 0]}％ {減|へ}らす`
    case '雪の砦':
      return `{次|つぎ}の 1{匹|ぴき}への {攻撃|こうげき}で {倒|たお}れそうな {仲間|なかま}の HPを ${Math.round(rules.fortRate * 100)}％ {残|のこ}す`
    case '起こす':
      return `{気絶|きぜつ}した {仲間|なかま}で {最大|さいだい}HPが いちばん {高|たか}い 1{匹|ぴき}を HP${evolved ? '{満|まん}タン' : '{半分|はんぶん}'}で {起|お}こす`
    case '得意呼び':
      return `{仲間|なかま}の {得意|とくい}を ${amt}つまで {呼|よ}ぶ${extra ? '（★＋1）' : ''}。もう あれば その 1つを ★＋1`
    case '満ち潮':
      return `{仲間|なかま}の {得意|とくい}を ${amt}つまで {呼|よ}んで ★＋1。もう ある {得意|とくい}も 1つ ★＋1`
    case '道しるべ':
      return `{分|わ}かった {弱点|じゃくてん}を {呼|よ}ぶ。もう あるか {不明|ふめい}なら {仲間|なかま}の {得意|とくい}を {呼|よ}ぶ${extra ? '（★＋1）' : ''}`
    case '小さな扉':
      return `{仲間|なかま}の {得意|とくい}を ${amt}つまで ★2で {呼|よ}ぶ。★の {多|おお}い {得意|とくい}も ★2に できる`
    case 'かけら集め':
      return `クリアで もらえる {星|ほし}の かけらが ${info.shardsAmount}{個|こ} {増|ふ}える`
    case '経験アップ':
      return `{戦|たたか}いで もらえる {経験値|けいけんち}が ${exp}{倍|ばい}に なる`
    case '巣立ち':
      return `{連|つ}れている {仲間|なかま}で いちばん Lvの {低|ひく}い 1{匹|ぴき}の {経験値|けいけんち}が ${exp}{倍|ばい}に なる`
    case '流れ星':
      return `{控|ひか}えの {仲間|なかま}だけ {経験値|けいけんち}を ${exp}{倍|ばい}に してから {半分|はんぶん}に する`
    case '開く本':
    case '踏ん張り':
    case '囲炉裏端':
      return companionSkillNote(info.monster.skill, info.tier).text
  }
}

export function skillNoteOf(info: CompanionInfo, balance: Balance): string {
  return info.art === null
    ? say(companionSkillNote(info.monster.skill, info.tier))
    : say(t('note', effect(info.art, info, balance)))
}
