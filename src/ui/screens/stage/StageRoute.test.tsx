import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { say } from '../../../text/entry.ts'
import { STAGE } from '../../../text/screens.ts'
import { type StageChip, stageMissions } from '../../view/stageView.ts'
import { RouteMarker } from './StageRoute.tsx'

function marker(selected: boolean, state: 'locked' | 'next' | 'cleared') {
  const chip: StageChip = {
    index: 3,
    name: null,
    field: undefined,
    guide: null,
    record: null,
    noDamage: false,
    reachable: state !== 'locked',
    boss: false,
    next: state === 'next',
    cleared: state === 'cleared',
    missions: stageMissions(null, [{ kind: 'quick', questions: 20 }]),
  }
  const title = say(STAGE.name, { n: 4 })
  return renderToStaticMarkup(
    <RouteMarker
      chip={chip}
      selected={selected}
      title={title}
      badge={chip.next ? say(STAGE.nextBadge) : null}
      guide={null}
      mode="furigana"
      label={title}
      onSelect={() => {}}
    />,
  )
}

it('他の面を選んでいても次の面に案内を残し、空の札を出さない', () => {
  const next = marker(false, 'next')
  expect(next).toContain('route-badge')
  expect(next).not.toContain('route-sign')
  expect(marker(true, 'next')).toContain('route-sign')
})

it('クリア済みの面にだけ王冠を添え、鍵のかかった面も詳細を開ける', () => {
  expect(marker(false, 'cleared')).toContain('crown-row')
  expect(marker(true, 'next')).not.toContain('crown-row')
  const locked = marker(true, 'locked')
  expect(locked).toContain('route-locked')
  expect(locked).not.toContain('crown-row')
  expect(locked).not.toContain('disabled')
})
