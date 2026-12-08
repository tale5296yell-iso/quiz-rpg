import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// vite.config.ts は mode で設定を変える関数なので、テスト用の mode で呼んでから合わせる
export default mergeConfig(
  viteConfig({ command: 'serve', mode: 'test' }),
  defineConfig({
    test: {
      environment: 'node',
      // さんすうの1万件の生成やパイプラインのテストは、PC が混んでいると5秒（既定）を超えるので、長めにする
      testTimeout: 60_000,
      // 画面の判断は純粋な関数に寄せて node でテストする。.test.tsx は react-dom/server で描画を確かめる（M3 の D15）
      include: [
        'src/**/*.test.ts',
        'src/**/*.test.tsx',
        'scripts/**/*.test.ts',
        'tests/**/*.test.ts',
      ],
    },
  }),
)
