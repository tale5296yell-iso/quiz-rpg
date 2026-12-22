// 進行中の旧ステージは、道中からぬしまで（修行の続きも含めて）開始時の技を保つ。
import type { Save } from '../data/saveSchema.ts'

export function modernSkills(save: Save): boolean {
  return save.run?.legacySkills !== true
}
