// 読めなかった絵（<img>）を隠す（M25 の D5）。森より後のエリアの背景は先に保存しないので、電波の無い所で初めて入ると
// 読めない。ブラウザによっては壊れた絵の印や枠が出るので、読めなかった img に印（data-broken）を付け、CSS で隠す
// （下の色の地がそのまま見える）。後で同じ img が読めたら印を外す。モンスターの絵は MonsterArt が絵文字に戻す（M8 の D7）

export const BROKEN_ATTR = 'data-broken'

export function watchBrokenImages(win: Window): void {
  const doc = win.document
  const mark = (broken: boolean) => (e: Event) => {
    const target = e.target
    if (!(target instanceof HTMLImageElement)) return
    if (broken) target.setAttribute(BROKEN_ATTR, '')
    else target.removeAttribute(BROKEN_ATTR)
  }
  // img の error・load は泡立たないので、捕まえる段（capture）で受ける
  doc.addEventListener('error', mark(true), true)
  doc.addEventListener('load', mark(false), true)
}
