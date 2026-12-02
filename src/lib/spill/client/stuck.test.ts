import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { parseTrack } from '../../../../worker/track'
import { LevelAside } from '../../../ui-next/play/LevelAside'
import { CLUSTER_CODES, FAIL_CODES, STUCK_EVENTS, failCode, failEvent, firstCluster, stuckEventFor } from './stuck'
import type { LevelDef } from '../level/define'
import type { PlayAction } from '../play/attempt'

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
    // #187: 본문 힌트 <details>는 게이트 조각(HintDetails)이 그린다 — 표시는 그 조각에(intro 판)
    expect(page).toContain('<HintDetails hint={level.hint}')
    expect(readFileSync(`${root}src/components/spill/AsideGate.tsx`, 'utf8')).toContain("data-sl-track={track && !g?.pull ? 'hint' : undefined}")
    expect(page).toContain('data-sl-track="guide"')
  })
  it('SpillPlayer가 실패·힌트·공략을 보낸다(플레이 모드 실패만)', () => {
    const src = readFileSync(`${root}src/components/spill/SpillPlayer.tsx`, 'utf8')
    // #199: 플레이 모드 실패만 보내고, value는 사유 코드 그대로 + x 덧붙임(attemptNo·첫 수 클러스터·원인)
    expect(src).toMatch(/if \(live\) \{\s*const st = ctl\.getState\(\)\s*const f = failEvent\(level\.id, e\.reason, st\.attempt, firstCluster\(level, \[\.\.\.st\.setup, \.\.\.st\.run\]\), CAUSE_CODES\[c\.cause\]\)\s*trackEvent\(f\.event, f\.ref, f\.value, f\.x\)/)
    expect(src).toContain("trackEvent('hint_open', level.id, stage)")
    expect(src).toContain('stuckEventFor(')
  })
})

describe('challenge_fail 덧붙임(#199) — attemptNo·첫 수 클러스터·원인, 이름·value 뜻은 #185 그대로', () => {
  const def = {
    id: 't', dev: [[0, 'dig', 9, 9, 9, 12]], decoys: [[[0, 'drop', 8, 25, 8, 25, 'ice']]],
  } as unknown as LevelDef
  const act = (verb: PlayAction['verb'], tx: number, ty: number, tx2 = tx, ty2 = ty, arg?: string): PlayAction => ({ tick: 0, verb, tx, ty, tx2, ty2, arg })
  it('첫 수: 함정·정답(1칸 오차 허용)·그 밖·없음', () => {
    expect(firstCluster(def, [])).toBe('none')
    expect(firstCluster(def, [act('drop', 9, 25, 9, 25, 'ice')])).toBe('decoy')
    expect(firstCluster(def, [act('dig', 9, 10, 10, 12), act('drop', 8, 25)])).toBe('solution')
    expect(firstCluster(def, [act('dig', 20, 9, 20, 12)])).toBe('other')
    expect(firstCluster(def, [act('drop', 30, 25)])).toBe('other')
    expect(new Set(Object.values(CLUSTER_CODES)).size).toBe(4)
  })
  it('failEvent: value = 사유 코드(그대로), x = [attemptNo, 클러스터, 원인]', () => {
    expect(failEvent('2-8', 'stalled', 3, 'decoy', 5)).toEqual({ event: 'challenge_fail', ref: '2-8', value: 1, x: [3, 1, 5] })
  })
  it('워커: challenge_fail만 x(정수 3개)를 받고, 틀리면 x만 버린다', () => {
    expect(parseTrack({ event: 'challenge_fail', ref: '2-8', value: 1, x: [3, 1, 5] })).toEqual({ event: 'challenge_fail', ref: '2-8', value: 1, extra: [3, 1, 5] })
    expect(parseTrack({ event: 'challenge_fail', ref: '2-8', value: 1, x: [3, 'a', 5] })).toEqual({ event: 'challenge_fail', ref: '2-8', value: 1 })
    expect(parseTrack({ event: 'challenge_fail', ref: '2-8', value: 1, x: [1, 2] })).toEqual({ event: 'challenge_fail', ref: '2-8', value: 1 })
    expect(parseTrack({ event: 'hint_open', ref: '2-8', value: 2, x: [1, 2, 3] })).toEqual({ event: 'hint_open', ref: '2-8', value: 2 })
  })
})
