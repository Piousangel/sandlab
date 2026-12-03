import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../../../src/lib/spill/levels'
import { parseLevel } from '../../../src/lib/spill/level/parse'
import { gateBoxes } from '../../../src/lib/spill/play/input'
import { W } from '../../../src/lib/spill/sim/grid'
import { cssToPng, defaultVerb, expectedTapTick, inputToAction, pngToCss, shownSpeed, tileToPng, verbForLabel } from './convert'
import { compareAttempt, replaySession, type InputEvent, type RerunAttempt, type ScreenEnd } from './rerun'

const level = (id: string) => LEVELS.find((l) => l.id === id)!
// 390 본판 보드 박스와 같은 꼴(320×480, 타일 8px) — 위치는 일부러 0이 아니게
const RECT = { left: 35, top: 120, width: 320, height: 480 }

describe('픽셀 → 타일', () => {
  it('PNG 픽셀은 DPR 2로 CSS가 된다', () => {
    expect(pngToCss(780)).toBe(390)
    expect(cssToPng(195.5)).toBe(391)
  })

  it('드롭: 타일 중심을 누르면 그 타일에 놓인다(보정 없음) — 얼음 2×2 포함', () => {
    const d = level('2-5')
    for (const [tx, ty] of [[11, 23], [0, 0], [30, 50]]) {
      const p = tileToPng(tx, ty, RECT)
      const a = inputToAction(d, 'drop', p, p, RECT)!
      // 얼음은 2칸 도장이라 중심 반 칸 왼쪽·위로 붙는다(dropAnchor half=0.5) — 타일 중심을 누르면 그 타일이 오른쪽 아래 칸
      expect([a.tx, a.ty]).toEqual([Math.max(0, tx), Math.max(0, ty)])
      expect(a.arg).toBe('ice')
    }
  })

  // 12-03 회귀: 2-5 보정 첫 시도에서 대리가 (11,23) 타일 중심을 눌렀는데 옛 24px 보정 때문에 (11,21)에 놓였다(480 보드, 타일 12px)
  it('드롭 회귀(2-5): 480 보드에서 (11,23) 중심을 누르면 (11,23)에 놓인다 — (11,21) 아님', () => {
    const r480 = { left: 480, top: 64, width: 480, height: 720 }
    const p = tileToPng(11, 23, r480)
    const a = inputToAction(level('2-5'), 'drop', p, p, r480)!
    expect([a.tx, a.ty]).toEqual([11, 23])
  })

  it('드롭: 보드 밖 픽셀은 가장자리로 붙는다(페이지 dropAnchor와 같음)', () => {
    const a = inputToAction(level('2-6'), 'drop', { x: 0, y: 0 }, { x: 0, y: 0 }, RECT)!
    expect([a.tx, a.ty]).toEqual([0, 0])
  })

  it('파기: 누른 점 → 뗀 점을 maxLen까지 snapLine', () => {
    const d = level('1-5')
    const a = inputToAction(d, 'dig', tileToPng(25, 36, RECT), tileToPng(25, 39, RECT), RECT)!
    expect(a).toEqual({ verb: 'dig', tx: 25, ty: 36, tx2: 25, ty2: 39 })
    const long = inputToAction(d, 'dig', tileToPng(25, 30, RECT), tileToPng(25, 45, RECT), RECT)!
    expect(long.ty2 - long.ty).toBe(3) // maxLen 4
  })

  it('도구 버튼 이름 → 동사, 첫 선택 도구', () => {
    expect(verbForLabel(level('2-5'), 'Ice, 1 left')).toBe('drop')
    expect(verbForLabel(level('1-5'), 'Gate')).toBe('trigger')
    expect(verbForLabel(level('1-5'), 'Run')).toBeNull()
    expect(defaultVerb(level('1-5'))).toBe('dig')
    expect(defaultVerb(level('2-5'))).toBe('drop')
  })
})

describe("'지금' 탭 틱", () => {
  it('프레임 틱 + 15 × 표시 배속(#219 진전 없음 부스트 반영)', () => {
    expect(expectedTapTick(90, 1)).toBe(105)
    expect(expectedTapTick(240, shownSpeed({ speed: 1, speedCap: 4, boost: true }))).toBe(300)
    expect(expectedTapTick(240, shownSpeed({ speed: 1, speedCap: 2, boost: true }))).toBe(270)
    expect(expectedTapTick(240, shownSpeed({ speed: 2, speedCap: 4, boost: false }))).toBe(270)
  })

  it('끝 틱을 넘지 않는다', () => {
    expect(expectedTapTick(400, 4, 420)).toBe(420)
  })

  it('옛 임시 도구 frame*30+15는 부스트 구간에서 틀린다(오답 검사)', () => {
    const frame = 8 // 0.5초 프레임 8장 = 1배속이면 240틱
    const real = 240 + 3 * 120 // 4배 부스트로 3프레임을 더 본 실제 틱
    expect(frame * 30 + 15).not.toBe(expectedTapTick(real, 4))
  })
})

/** 재실행 결과를 '화면'처럼 만든다(오답 검사의 기준선) */
const asScreen = (r: RerunAttempt): ScreenEnd => ({ cleared: r.cleared, reason: r.reason, endTick: r.endTick, salt: r.salt, lh: r.lh, cause: r.cause, causeSrc: r.cause ? 'page-state' : null, causeText: r.causeText, actions: r.actions })

function gatePng(id: string, name: string) {
  const b = gateBoxes(parseLevel(level(id))).find((g) => g.name === name)!
  const css = RECT.width / W
  return { x: cssToPng(RECT.left + (b.x + b.w / 2) * css), y: cssToPng(RECT.top + (b.y + b.h / 2) * css) }
}

// 시뮬을 끝까지 돌린다 — 부하(로컬 verify 병렬)에서 기본 5초를 넘는다
describe('재검증(evaluate·failCause)', { timeout: 120_000 }, () => {
  it('2-5 dev 수를 픽셀로 두면 클리어하고, evaluate·salt·lh가 같다', () => {
    const p = tileToPng(11, 23, RECT)
    const [a] = replaySession(level('2-5'), [{ k: 'place', at: p, rect: RECT }, { k: 'run' }])
    expect(a.cleared).toBe(true)
    expect(a.evaluate.cleared).toBe(true)
    expect(a.evaluate.ticks).toBe(a.endTick)
    expect(a.salt).toBe(level('2-5').salt)
    expect(compareAttempt(asScreen(a), a).ok).toBe(true)
  })

  it('오답 검사: 틀린 좌표(다른 타일)는 불일치로 잡힌다', () => {
    const ok = replaySession(level('2-5'), [{ k: 'place', at: tileToPng(11, 23, RECT), rect: RECT }, { k: 'run' }])[0]
    const bad = replaySession(level('2-5'), [{ k: 'place', at: tileToPng(20, 10, RECT), rect: RECT }, { k: 'run' }])[0]
    const c = compareAttempt(asScreen(ok), bad)
    expect(c.ok).toBe(false)
    expect(c.diffs.some((x) => x.startsWith('actions'))).toBe(true)
  })

  it('1-5: 실패 시도는 원인 코드를 failCause로 계산하고, 틀린 탭 틱은 불일치로 잡힌다', () => {
    const d = level('1-5')
    const dig: InputEvent = { k: 'drag', from: tileToPng(25, 36, RECT), to: tileToPng(25, 39, RECT), rect: RECT }
    const tap = (tick: number): InputEvent => ({ k: 'tap', at: gatePng('1-5', 'g1'), rect: RECT, tick, frameTick: tick - 15, speed: 1 })
    const [good] = replaySession(d, [dig, { k: 'run' }, tap(100)])
    expect(good.cleared).toBe(true)
    expect(good.actions.find((a) => a.verb === 'trigger')?.tick).toBe(100)
    const [none] = replaySession(d, [dig, { k: 'run' }])
    expect(none.cleared).toBe(false)
    expect(none.cause).toBe('gates')
    expect(none.causeText).toMatch(/gate/)
    // 같은 판에 탭 틱만 틀리게(+300) — 결과·끝 틱·수 중 하나 이상이 어긋나야 한다
    const [late] = replaySession(d, [dig, { k: 'run' }, tap(400)])
    const c = compareAttempt(asScreen(good), late)
    expect(c.ok).toBe(false)
  })

  it('Retry는 설치 수를 유지하고, 시도마다 결과를 낸다', () => {
    const d = level('1-5')
    const dig: InputEvent = { k: 'drag', from: tileToPng(25, 36, RECT), to: tileToPng(25, 39, RECT), rect: RECT }
    const tap: InputEvent = { k: 'tap', at: gatePng('1-5', 'g1'), rect: RECT, tick: 100, frameTick: 85, speed: 1 }
    const r = replaySession(d, [dig, { k: 'run' }, { k: 'retry' }, { k: 'run' }, tap])
    expect(r.map((a) => a.cleared)).toEqual([false, true])
    expect(r[1].actions.filter((a) => a.verb === 'dig')).toHaveLength(1)
  })
})

describe('대리 지시문 템플릿', () => {
  it('금지어(좌표·지도·함정·타이밍·시뮬 값)가 없다', () => {
    const t = readFileSync(new URL('./brief.md', import.meta.url), 'utf8')
    for (const w of ['좌표', '지도', '격자', '타일', '함정', '타이밍', 'legend', 'par', 'knower', 'decoy', 'dev', 'trap', 'timing', 'tick', '틱']) expect(t.toLowerCase()).not.toContain(w)
  })
})
