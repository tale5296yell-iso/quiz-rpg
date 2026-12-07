// M0 の仮画面。画面の文言は M3 で src/text/ に移し、ふりがな記法で書く。
export function App() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 bg-amber-50 p-6 text-stone-800">
      <h1 className="text-center text-4xl font-bold tracking-wide">クイズRPG（かり）</h1>
      <button
        type="button"
        disabled
        className="min-h-14 rounded-2xl bg-emerald-600 px-10 text-xl font-bold text-white opacity-60"
      >
        はじめる（じゅんびちゅう）
      </button>
    </main>
  )
}
