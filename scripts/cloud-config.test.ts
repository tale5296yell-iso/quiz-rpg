import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { productionConfig } from './cloud-config.ts'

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
