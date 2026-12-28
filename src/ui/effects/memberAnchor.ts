/** 縦のタブレットで名前を併記するときだけ、演出の基準を左に寄った顔に合わせる。 */
export function memberAnchor(card: Element): Element {
  return card.querySelector<HTMLElement>('.face-name')?.offsetWidth
    ? (card.querySelector('.face-bust') ?? card)
    : card
}
