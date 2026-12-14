import { describe, it, expect } from 'vitest'
import { CARD_DELAY_MAX, Fx, clearPlan, latchPlan, MUTED_BOOST, RIM_MS, rimEnvelope } from './fx'

const plain = { reduced: false, muted: false }
const muted = { reduced: false, muted: true }
const reduced = { reduced: true, muted: false }

describe('latchPlan (§3.4 타깃 래치마다)', () => {
  it('플래시 60ms, 흔들림 2px, 파티클', () => {
    const p = latchPlan(plain)
    expect(p.flashMs).toBe(60)
    expect(p.shakePx).toBe(2)
    expect(p.particles).toBeGreaterThan(0)
  })
  it('음소거면 플래시와 파티클 1.5배', () => {
    const a = latchPlan(plain)
    const b = latchPlan(muted)
    expect(MUTED_BOOST).toBe(1.5)
    expect(b.flashAlpha).toBeCloseTo(a.flashAlpha * 1.5, 9)
    expect(b.particles).toBe(Math.round(a.particles * 1.5))
  })
  it('reduced-motion이면 흔들림 0, 플래시 약하게', () => {
    const a = latchPlan(plain)
    const r = latchPlan(reduced)
    expect(r.shakePx).toBe(0)
    expect(r.flashAlpha).toBeLessThan(a.flashAlpha)
  })
})

describe('clearPlan (§3.4 풀/축약)', () => {
  it('풀: 렌더 전용 0.25x 슬로모 0.4s, 줌 6%, 후광 = 테두리 빛과 같은 0.9s(카드 #155), 흔들림 3px, 카드 t=0.4(#295), 별 250ms 간격, 약 2.2초', () => {
    const p = clearPlan('full', plain)
    expect(p.slowmoRate).toBe(0.25)
    expect(p.slowmoMs).toBe(400)
    expect(p.zoom).toBeCloseTo(0.06, 9)
    expect(p.flashMs).toBe(RIM_MS)
    expect(p.shakePx).toBe(3)
    expect(p.cardDelayMs).toBe(400)
    expect(p.starGapMs).toBe(250)
    expect(p.totalMs).toBeGreaterThanOrEqual(2000)
    expect(p.totalMs).toBeLessThanOrEqual(2400)
  })
  it('축약: 0.6초, 슬로모·줌 없음, 카드 바로', () => {
    const p = clearPlan('short', plain)
    expect(p.totalMs).toBeLessThanOrEqual(600)
    expect(p.slowmoMs).toBe(0)
    expect(p.zoom).toBe(0)
    expect(p.cardDelayMs).toBeLessThan(600)
    expect(p.flashMs).toBeGreaterThan(0)
  })
  it('reduced-motion: 줌·슬로모·흔들림 끔, 플래시 약하게, 카드는 남김', () => {
    const f = clearPlan('full', plain)
    const p = clearPlan('full', reduced)
    expect(p.zoom).toBe(0)
    expect(p.slowmoMs).toBe(0)
    expect(p.slowmoRate).toBe(1)
    expect(p.shakePx).toBe(0)
    expect(p.flashAlpha).toBeLessThan(f.flashAlpha)
    expect(p.cardDelayMs).toBeGreaterThanOrEqual(0)
  })
  it('불변식(#295, D-1209-01): 카드 ≤400ms, 줌·슬로모는 카드 전에 끝남, 별 간격 250 그대로 — 풀·축약 × 기본·음소거·reduced-motion', () => {
    expect(CARD_DELAY_MAX).toBeLessThanOrEqual(400)
    for (const kind of ['full', 'short'] as const) {
      for (const o of [plain, muted, reduced]) {
        const p = clearPlan(kind, o)
        expect(p.cardDelayMs).toBeLessThanOrEqual(CARD_DELAY_MAX)
        expect(p.zoomMs).toBeLessThanOrEqual(p.cardDelayMs)
        expect(p.slowmoMs).toBeLessThanOrEqual(p.cardDelayMs)
        expect(p.starGapMs).toBe(kind === 'full' ? 250 : 0)
      }
    }
  })
  it('냄비 래치 버스트 ≤24(음소거 1.5배 포함), reduced-motion 0', () => {
    expect(latchPlan(plain).particles).toBeLessThanOrEqual(24)
    expect(latchPlan(muted).particles).toBeLessThanOrEqual(24)
    expect(latchPlan(reduced).particles).toBe(0)
  })
  it('음소거면 시각 강화', () => {
    expect(clearPlan('full', muted).flashAlpha).toBeCloseTo(clearPlan('full', plain).flashAlpha * 1.5, 9)
    expect(clearPlan('short', muted).particles).toBe(Math.round(clearPlan('short', plain).particles * 1.5))
  })
})

describe('Fx 상태', () => {
  it('래치하면 플래시·흔들림·파티클이 생기고 시간이 지나면 사라진다', () => {
    const fx = new Fx(7)
    fx.latch(50, 60, '#2e6fd9', plain)
    expect(fx.flashAlpha()).toBeGreaterThan(0)
    expect(fx.particles.length).toBe(latchPlan(plain).particles)
    expect(fx.busy).toBe(true)
    fx.step(30)
    const s = fx.shake()
    expect(Math.abs(s.x) + Math.abs(s.y)).toBeGreaterThan(0)
    fx.step(5000)
    expect(fx.flashAlpha()).toBe(0)
    expect(fx.particles.length).toBe(0)
    expect(fx.shake()).toEqual({ x: 0, y: 0 })
    expect(fx.busy).toBe(false)
  })
  it('흔들림 진폭은 계획값을 넘지 않는다', () => {
    const fx = new Fx(1)
    fx.clear('full', 10, 10, plain)
    for (let t = 0; t < 400; t += 7) {
      fx.step(7)
      const s = fx.shake()
      expect(Math.abs(s.x)).toBeLessThanOrEqual(3 + 1e-9)
      expect(Math.abs(s.y)).toBeLessThanOrEqual(3 + 1e-9)
    }
  })
  it('풀 클리어: 슬로모 동안 timeScale 0.25, 이후 1. 줌은 타깃 중심으로', () => {
    const fx = new Fx(2)
    fx.clear('full', 80, 200, plain)
    expect(fx.timeScale()).toBe(0.25)
    const z = fx.zoom()
    expect(z.k).toBeGreaterThan(1)
    expect(z.k).toBeLessThanOrEqual(1.06 + 1e-9)
    expect(z.cx).toBe(80)
    expect(z.cy).toBe(200)
    fx.step(601)
    expect(fx.timeScale()).toBe(1)
  })
  it('reduced-motion 풀 클리어: 줌 1, 흔들림 0, timeScale 1', () => {
    const fx = new Fx(2)
    fx.clear('full', 80, 200, reduced)
    expect(fx.zoom().k).toBe(1)
    expect(fx.timeScale()).toBe(1)
    fx.step(20)
    expect(fx.shake()).toEqual({ x: 0, y: 0 })
  })
  it('같은 시드 → 같은 파티클', () => {
    const a = new Fx(9)
    const b = new Fx(9)
    a.gem(10, 10, plain)
    b.gem(10, 10, plain)
    a.step(16)
    b.step(16)
    expect(a.particles).toEqual(b.particles)
  })
  it('skip은 슬로모·줌을 즉시 끝낸다(탭하면 스킵)', () => {
    const fx = new Fx(3)
    fx.clear('full', 1, 1, plain)
    fx.skip()
    expect(fx.timeScale()).toBe(1)
    expect(fx.zoom().k).toBe(1)
  })
  it('reset은 전부 지운다', () => {
    const fx = new Fx(3)
    fx.fail(plain)
    fx.reset()
    expect(fx.busy).toBe(false)
  })
})

describe('목표 테두리 빛·채움 반짝임 (카드 #152, 브리프 §5 9초)', () => {
  const rect = { x: 40, y: 200, w: 30, h: 20 }
  const tgt = (latched: boolean) => [{ id: 'pot', rect, latched }]

  it('오답 검사: latched 전 프레임에는 테두리 빛이 0이고 반짝임도 없다', () => {
    const f = new Fx(7)
    for (let i = 0; i < 120; i++) {
      f.trackTargets(tgt(false), plain)
      expect(f.rimGlow('pot')).toBe(0)
      expect(f.particles.length).toBe(0)
      f.step(16)
    }
  })

  it('latched로 바뀐 그 프레임부터 빛이 켜지고, 반짝임은 목표 rect 안에서 난다', () => {
    const f = new Fx(7)
    f.trackTargets(tgt(false), plain)
    f.step(16)
    f.trackTargets(tgt(true), plain)
    expect(f.rimGlow('pot')).toBeGreaterThan(0)
    expect(f.particles.length).toBeGreaterThan(0)
    for (const q of f.particles) {
      expect(q.x).toBeGreaterThanOrEqual(rect.x)
      expect(q.x).toBeLessThanOrEqual(rect.x + rect.w)
      expect(q.y).toBeGreaterThanOrEqual(rect.y)
      expect(q.y).toBeLessThanOrEqual(rect.y + rect.h)
    }
    f.step(120)
    f.trackTargets(tgt(true), plain)
    const peak = f.rimGlow('pot')
    expect(peak).toBeGreaterThan(0.5)
    f.step(RIM_MS)
    f.trackTargets(tgt(true), plain)
    expect(f.rimGlow('pot')).toBe(0)
    expect(f.busy).toBe(false)
  })

  it('처음 본 프레임부터 latched면(이미 찬 상태로 시작) 빛을 켜지 않는다', () => {
    const f = new Fx(7)
    f.trackTargets(tgt(true), plain)
    expect(f.rimGlow('pot')).toBe(0)
  })

  it('reduced-motion이면 빛·반짝임 생략', () => {
    const f = new Fx(7)
    f.trackTargets(tgt(false), reduced)
    f.trackTargets(tgt(true), reduced)
    expect(f.rimGlow('pot')).toBe(0)
    expect(f.particles.length).toBe(0)
  })

  it('reset(다시 시도)하면 빛을 지우고 다음 latched에서 다시 켠다', () => {
    const f = new Fx(7)
    f.trackTargets(tgt(false), plain)
    f.trackTargets(tgt(true), plain)
    f.reset()
    expect(f.rimGlow('pot')).toBe(0)
    f.trackTargets(tgt(false), plain)
    f.trackTargets(tgt(true), plain)
    expect(f.rimGlow('pot')).toBeGreaterThan(0)
  })
})

describe('클리어 번쩍임 (카드 #152 G4 지적)', () => {
  it('클리어 번쩍임은 목표 중심에 묶인다(화면 전체 아님), 실패 번쩍임은 전체', () => {
    const f = new Fx(3)
    f.clear('full', 27, 50, plain)
    expect(f.flashAt()).toEqual({ x: 27, y: 50 })
    const g = new Fx(3)
    g.fail(plain)
    expect(g.flashAt()).toBeNull()
  })
  it('reduced-motion 클리어·래치: 번쩍임 0, 파편 0', () => {
    const f = new Fx(3)
    f.clear('full', 27, 50, reduced)
    f.latch(27, 50, '#5be38a', reduced)
    expect(f.flashAlpha()).toBe(0)
    expect(f.particles.length).toBe(0)
  })
})

describe('완료 후광·감쇠·파편 (카드 #155)', () => {
  const WATER = '#3C93F5'
  const tgt = (latched: boolean) => [{ id: 'pot', rect: { x: 40, y: 200, w: 30, h: 20 }, latched }]
  it('클리어 후광은 넘겨받은 완료색(물색) — 회백색(#ffffff) 아님', () => {
    const f = new Fx(3)
    f.clear('full', 27, 50, plain, WATER)
    expect(f.flashAlpha()).toBeGreaterThan(0)
    expect(f.flashColor()).toBe(WATER)
  })
  it('클리어 뒤 회색 파편(반짝임이 아닌 입자) 0 — 풀·축약·음소거 모두', () => {
    for (const kind of ['full', 'short'] as const) {
      for (const o of [plain, muted]) {
        const f = new Fx(3)
        f.clear(kind, 27, 50, o, WATER)
        expect(f.particles.filter((q) => !q.spark).length).toBe(0)
      }
    }
  })
  it('큰 후광도 테두리 빛과 같은 0.9초 동안 고르게 사라진다(한 프레임에 꺼지지 않게)', () => {
    const f = new Fx(3)
    f.clear('full', 27, 50, plain, WATER)
    const a0 = f.flashAlpha()
    f.step(RIM_MS / 2)
    expect(f.flashAlpha() / a0).toBeGreaterThan(0.4)
    expect(f.flashAlpha() / a0).toBeLessThan(0.6)
    f.step(RIM_MS / 2)
    expect(f.flashAlpha()).toBe(0)
  })
  it('클리어 줌은 결과 시트가 오는 순간(cardDelayMs)까지 1로 돌아온다 — 시트의 보드 축소가 부푼 판에서 시작하지 않게', () => {
    const f = new Fx(3)
    const p = f.clear('full', 27, 50, plain, WATER)
    f.step(p.zoomMs * 0.4)
    expect(f.zoom().k).toBeGreaterThan(1.05)
    f.step(p.cardDelayMs - p.zoomMs * 0.4)
    expect(f.zoom().k).toBe(1)
  })
  it('결과 카드가 오는 순간(cardDelayMs) 마지막 냄비 테두리 빛이 아직 켜져 있다 — 카드 뒤까지 여운(#295)', () => {
    const f = new Fx(3)
    f.trackTargets(tgt(false), plain)
    f.trackTargets(tgt(true), plain)
    const p = f.clear('full', 27, 50, plain, WATER)
    f.step(p.cardDelayMs)
    f.trackTargets(tgt(true), plain)
    expect(f.rimGlow('pot')).toBeGreaterThan(0.5)
    expect(f.zoom().k).toBe(1)
    expect(f.timeScale()).toBe(1)
  })
  it('테두리 빛은 0.9초 동안 고르게 잦아든다(100ms마다 줄어드는 양이 거의 같고, 절반 지점에 절반쯤 남는다)', () => {
    const drops: number[] = []
    for (let e = 100; e < RIM_MS; e += 100) drops.push(rimEnvelope(e) - rimEnvelope(e + 100))
    for (const d of drops) expect(d).toBeGreaterThan(0)
    expect(Math.max(...drops) / Math.min(...drops)).toBeLessThan(1.3)
    expect(rimEnvelope(RIM_MS / 2)).toBeGreaterThan(0.4)
    expect(rimEnvelope(RIM_MS / 2)).toBeLessThan(0.65)
    expect(rimEnvelope(RIM_MS)).toBe(0)
  })
})
