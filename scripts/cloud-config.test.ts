import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { productionConfig, productionJob } from './cloud-config.ts'

it('既定の仮公開と本番で保存先を分け、URLは維持する', () => {
  const source = readFileSync('wrangler.jsonc', 'utf8')
  const prod = productionConfig(source)
  expect(source).toContain('iso-quest-preview-v1')
  expect(prod).not.toContain('iso-quest-preview-v1')
  expect(prod).toContain('iso-quest-production-v1')
  expect(prod).toContain('"SAVE_ENV": "production"')
  expect(prod).toContain('"name": "shitteru-quest"')
  expect(() => productionConfig(prod)).toThrow()
  expect(() => productionConfig(source.replace('database_name', 'database_id'))).toThrow()
})

it('本番公開の手動ジョブだけが自動で本番設定に切り替わる', () => {
  const job = {
    GITHUB_ACTIONS: 'true',
    GITHUB_WORKFLOW: '本番の公開',
    GITHUB_REF: 'refs/heads/main',
    GITHUB_EVENT_NAME: 'workflow_dispatch',
  }
  expect(productionJob(job)).toBe(true)
  expect(productionJob({})).toBe(false)
  expect(productionJob({ ...job, GITHUB_EVENT_NAME: 'pull_request' })).toBe(false)
  expect(productionJob({ ...job, GITHUB_WORKFLOW: '仮公開' })).toBe(false)
})
