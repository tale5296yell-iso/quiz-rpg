/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 物語を入れた版なら '1'、本番は ''（vite.config.ts の define。M22 の D1）。読むのは App.tsx だけ */
  readonly VITE_STORY: string
  /** ビルドしたコミットの番号（vite.config.ts の define）。読むのは TitleScreen.tsx だけ */
  readonly VITE_COMMIT: string
}
