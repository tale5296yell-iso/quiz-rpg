// 仮公開の開発用の版（NODE_ENV=development pnpm build:story。PR ごとの pr-<番号>-dev-…）のタイトル画面に出す近道（2026-12-17、いその依頼）。
// スマホでは URL に ?debug・?story を書き足しにくいので、タイトル画面から開けるようにする。
// App.tsx から動的 import でだけ読む（本番のビルドには入らない）。開発サーバーと e2e 用のビルドは物語が無いので出さない

const LINKS = [
  { href: '/?debug', label: '開発用パネル', note: '?debug' },
  { href: '/?story', label: '物語の 一覧', note: '?story' },
] as const

export default function DevTitleLinks() {
  return (
    <nav className="fixed top-2 left-2 z-50 flex gap-1 text-xs" aria-label="開発用の近道">
      {LINKS.map((link) => (
        <a
          key={link.href}
          className="flex min-h-11 flex-col justify-center rounded border border-stone-400 bg-stone-50/90 px-2 py-1 text-stone-900 shadow"
          href={link.href}
        >
          <span>{link.label}</span>
          <small className="text-stone-500">{link.note}</small>
        </a>
      ))}
    </nav>
  )
}
