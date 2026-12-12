// 画面のどこを押しても［次へ］（いその要望 2026-12-11）：押された所が、自分の働きを持つ部品の中かどうか。
// ボタン・リンク・入力・開いている窓（role="dialog"）の中を押したら、その部品の働きだけにして［次へ］は送らない
// （設定・仲間の顔・スキル・旗などが、今どおり動き、一緒に進まないように）。
// 窓の外の暗い所（.qmodal）も窓の一部とみなす：そこを押して窓を閉じたときに、［次へ］まで一緒に進まないように。
// 連打の守り（場面が変わった直後・演出の再生中）は、呼び出し側の guard と seq の照合がそのまま受け持つ。

/** 自分の働きを持つ部品（ここに入っていれば［次へ］にしない） */
export const OWN_TAP_SELECTOR =
  'button, a, input, select, textarea, label, [role="dialog"], .qmodal, [data-own-tap]'

/** closest を持つもの（DOM の Element。テストでは置き換える） */
export type TapTarget = { readonly closest: (selector: string) => unknown }

/** 押された所で［次へ］にしてよいか */
export function tapAdvances(target: TapTarget | null): boolean {
  return target !== null && target.closest(OWN_TAP_SELECTOR) === null
}
