// 仮公開は常に通常の wrangler.jsonc。本番の公開検査だけで Wrangler の配信用設定を生成する。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

export function productionConfig(source: string) {
  const preview = '"iso-quest-preview-v1"'
  const target = '"iso-quest-production-v1"'
  if (
    source.split(preview).length !== 2 ||
    !source.includes('"SAVE_ENV": "preview"') ||
    source.includes('database_id') ||
    source.includes(target)
  )
    throw new Error('仮公開と本番の保存先を確認してください')
  return source
    .replace(preview, target)
    .replace('"SAVE_ENV": "preview"', '"SAVE_ENV": "production"')
    .replace('"3101"', '"3102"')
    .replace('"worker/index.ts"', '"../../worker/index.ts"')
    .replace('"./dist"', '"../../dist"')
}

// ローカルは pnpm release の --config だけを使い、後の仮公開に設定を残さない。
export function productionJob(env: NodeJS.ProcessEnv) {
  return (
    env.GITHUB_ACTIONS === 'true' &&
    env.GITHUB_WORKFLOW === '本番の公開' &&
    env.GITHUB_REF === 'refs/heads/main' &&
    env.GITHUB_EVENT_NAME === 'workflow_dispatch'
  )
}
export function prepareProduction() {
  const dir = '.wrangler/deploy'
  const config = productionConfig(readFileSync('wrangler.jsonc', 'utf8'))
  mkdirSync(dir, { recursive: true })
  writeFileSync(`${dir}/production.jsonc`, config)
  if (productionJob(process.env))
    writeFileSync(`${dir}/config.json`, JSON.stringify({ configPath: 'production.jsonc' }))
}
