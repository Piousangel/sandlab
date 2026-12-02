import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { parseTrack } from '../../../../worker/track'
import { LevelAside } from '../../../ui-next/play/LevelAside'
import { FAIL_CODES, STUCK_EVENTS, failCode, stuckEventFor } from './stuck'

const root = fileURLToPath(new URL('../../../../', import.meta.url))

/** closest만 흉내 내는 가짜 요소 — selector 문자열에 맞는 조상 하나를 돌려준다 */
function el(match: string, attrs: Record<string, string> = {}, open?: boolean) {
  const node = { getAttribute: (n: string) => attrs[n] ?? null, open }
  return { closest: (sel: string) => (sel === match ? node : null) }
}

describe('막힘 계측 3종(#185)', () => {
  it('워커가 세 이벤트를 받는다: ref = 레벨 id, value 정수만(식별자 없음)', () => {
    for (const event of STUCK_EVENTS) expect(parseTrack({ event, ref: '2-7', value: 1 })).toEqual({ event, ref: '2-7', value: 1 })
    expect(parseTrack({ event: 'challenge_fail', ref: 'Bad Id' })).toBeNull()
    expect(parseTrack({ event: 'hint_open' })).toBeNull()
    expect(parseTrack({ event: 'guide_open', ref: '2-7', value: 'x' })?.value).toBe(0)
  })
  it('실패 사유 코드: 사유마다 다르고 0은 모름', () => {
    expect(new Set(Object.values(FAIL_CODES)).size).toBe(Object.keys(FAIL_CODES).length)
    expect(failCode('stalled')).toBe(1)
    expect(failCode(null)).toBe(0)
  })
  it('힌트는 열 때만, 단계 값을 싣는다', () => {
    expect(stuckEventFor('toggle', el('details[data-sl-track="hint"]', {}, true), '1-1')).toEqual({ event: 'hint_open', ref: '1-1', value: 1 })
    expect(stuckEventFor('toggle', el('details[data-sl-track="hint"]', { 'data-sl-hint': '2' }, true), '1-1')?.value).toBe(2)
    expect(stuckEventFor('toggle', el('details[data-sl-track="hint"]', {}, false), '1-1')).toBeNull()
    expect(stuckEventFor('toggle', el('details.other', {}, true), '1-1')).toBeNull()
  })
  it('공략 링크 클릭만 guide_open', () => {
    expect(stuckEventFor('click', el('a[data-sl-track="guide"]'), '2-7')).toEqual({ event: 'guide_open', ref: '2-7', value: 0 })
    expect(stuckEventFor('click', el('a.next'), '2-7')).toBeNull()
    expect(stuckEventFor('click', null, '2-7')).toBeNull()
  })
  it('새 셸 패널과 classic 패널 모두 힌트·공략 링크에 표시가 달려 있다', () => {
    const html = renderToStaticMarkup(createElement(LevelAside, {
      id: '1-1', name: 'First Drop', world: 1, worldName: 'Flow', summary: 's', verbs: [], materials: [], hint: 'h', guide: true, next: null, readOnly: false,
    }))
    expect(html).toContain('data-sl-track="hint"')
    expect(html).toContain('data-sl-track="guide"')
    const page = readFileSync(`${root}src/app/play/[id]/page.tsx`, 'utf8')
    expect(page).toContain('data-sl-track="hint"')
    expect(page).toContain('data-sl-track="guide"')
  })
  it('SpillPlayer가 실패·힌트·공략을 보낸다(플레이 모드 실패만)', () => {
    const src = readFileSync(`${root}src/components/spill/SpillPlayer.tsx`, 'utf8')
    expect(src).toMatch(/if \(live\) trackEvent\('challenge_fail', level\.id, failCode\(e\.reason\)\)/)
    expect(src).toContain('stuckEventFor(')
  })
})
