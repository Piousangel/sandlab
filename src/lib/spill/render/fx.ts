import { boardHex } from './canvas'
import { M } from '../sim/materials'

/** 완료 표시색 기본값 — 보드 물 표시색(BOARD_COLOR, 카드 #153·#155) */
export const DONE_DEFAULT = boardHex(M.water)

export interface FxOpts {
  reduced: boolean
  muted: boolean
}

export interface LatchPlan {
  flashMs: number
  flashAlpha: number
  shakePx: number
  particles: number
}

export interface ClearPlan extends LatchPlan {
  slowmoRate: number
  slowmoMs: number
  zoom: number
  zoomMs: number
  cardDelayMs: number
  starGapMs: number
  totalMs: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  size: number
  color: string
  /** 채움 반짝임 — 중력 없이 천천히 떠오르고 십자 모양으로 반짝인다 */
  spark?: boolean
}

/** 목표 테두리 빛 길이(ms) — 결과 카드(풀 400ms, #295) 뒤까지 꼬리가 남는다 */
export const RIM_MS = 900
const RIM_RISE_MS = 90
/** 채움 반짝임 수 상한 — 작은 비커에서 물보다 반짝임이 먼저 읽히지 않게(카드 #155 혹평) */
const SPARK_MAX = 5

export interface RimTarget {
  id: string
  rect: { x: number; y: number; w: number; h: number }
  latched: boolean
}

/**
 * 테두리 빛 세기 0..1 — 90ms에 차오르고 RIM_MS까지 고르게(직선) 잦아든다.
 * 예전 제곱 감쇠는 300ms 만에 절반 아래로 꺼져 결과 시트가 오기 전에 여운이 없었다(카드 #152 G4 → #155)
 */
export function rimEnvelope(e: number): number {
  if (!(e >= 0) || e >= RIM_MS) return 0
  if (e < RIM_RISE_MS) return 0.35 + 0.65 * (e / RIM_RISE_MS)
  return 1 - (e - RIM_RISE_MS) / (RIM_MS - RIM_RISE_MS)
}

export const MUTED_BOOST = 1.5
const GRAVITY = 0.00018
const SHAKE_MS = 220

function tune<T extends LatchPlan>(p: T, o: FxOpts): T {
  const boost = o.muted ? MUTED_BOOST : 1
  return {
    ...p,
    // reduced-motion: 번쩍임·파편 없음(카드 #152 G4 지적 — 깜빡임은 움직임 민감 사용자에게 가장 거슬린다)
    flashAlpha: o.reduced ? 0 : p.flashAlpha * boost,
    particles: o.reduced ? 0 : Math.round(p.particles * boost),
    shakePx: o.reduced ? 0 : p.shakePx,
  }
}

export function latchPlan(o: FxOpts): LatchPlan {
  return tune({ flashMs: 60, flashAlpha: 0.22, shakePx: 2, particles: 16 }, o)
}

/**
 * 풀 클리어 결과 카드 지연 상한(#295, D-1209-01). 슬로모·줌은 카드가 오기 전에 끝난다(zoomMs·slowmoMs ≤ cardDelayMs) —
 * 시트의 보드 축소가 부푼 판에서 시작하지 않게. 별 간격(starGapMs)은 그대로 두고 결과 판 간격은 result/model.ts가 정한다.
 */
export const CARD_DELAY_MAX = 400

export function clearPlan(kind: 'full' | 'short', o: FxOpts): ClearPlan {
  const base: ClearPlan =
    kind === 'full'
      ? { flashMs: RIM_MS, flashAlpha: 0.34, shakePx: 3, particles: 0, slowmoRate: 0.25, slowmoMs: CARD_DELAY_MAX, zoom: 0.06, zoomMs: CARD_DELAY_MAX, cardDelayMs: CARD_DELAY_MAX, starGapMs: 250, totalMs: 2200 }
      : { flashMs: RIM_MS, flashAlpha: 0.26, shakePx: 0, particles: 0, slowmoRate: 1, slowmoMs: 0, zoom: 0, zoomMs: 0, cardDelayMs: 150, starGapMs: 0, totalMs: 600 }
  const p = tune(base, o)
  if (o.reduced) {
    p.slowmoRate = 1
    p.slowmoMs = 0
    p.zoom = 0
    p.zoomMs = 0
    if (kind === 'full') p.cardDelayMs = 200
  }
  return p
}

interface Flash {
  t0: number
  ms: number
  alpha: number
  color: string
  /** 번쩍임 중심(셀) — 화면 전체가 아니라 목표 주변만 밝힌다 */
  x: number
  y: number
}

export class Fx {
  particles: Particle[] = []
  private t = 0
  private seed: number
  private flashes: Flash[] = []
  private shakeAt = -1
  private shakeAmp = 0
  private slowUntil = -1
  private slowRate = 1
  private zoomAt = -1
  private zoomMs = 0
  private zoomAmt = 0
  private zx = 0
  private zy = 0
  /** 목표별 직전 latched — false→true 전환에서만 빛을 켠다 */
  private seen = new Map<string, boolean>()
  private rims = new Map<string, number>()

  constructor(seed = 1) {
    this.seed = seed >>> 0 || 1
  }

  private rand(): number {
    let s = this.seed
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    this.seed = s >>> 0
    return this.seed / 4294967296
  }

  get now(): number {
    return this.t
  }

  get busy(): boolean {
    return this.particles.length > 0 || this.rims.size > 0 || this.flashAlpha() > 0 || this.shakeActive() || this.timeScale() !== 1 || this.zoom().k !== 1
  }

  reset(): void {
    this.particles = []
    this.seen.clear()
    this.rims.clear()
    this.flashes = []
    this.shakeAt = -1
    this.shakeAmp = 0
    this.slowUntil = -1
    this.slowRate = 1
    this.zoomAt = -1
    this.zoomAmt = 0
  }

  skip(): void {
    this.slowUntil = -1
    this.slowRate = 1
    this.zoomAt = -1
    this.zoomAmt = 0
  }

  private burst(x: number, y: number, n: number, colors: readonly string[], speed: number): void {
    for (let i = 0; i < n; i++) {
      const a = this.rand() * Math.PI * 2
      const v = speed * (0.35 + this.rand() * 0.65)
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.6, age: 0,
        life: 420 + this.rand() * 380, size: 1 + this.rand() * 1.5, color: colors[i % colors.length],
      })
    }
  }

  private apply(p: LatchPlan, x: number, y: number, colors: readonly string[], flashColor: string, speed: number): void {
    if (p.flashAlpha > 0) this.flashes.push({ t0: this.t, ms: p.flashMs, alpha: p.flashAlpha, color: flashColor, x, y })
    if (p.shakePx > 0) {
      this.shakeAt = this.t
      this.shakeAmp = Math.max(p.shakePx, this.shakeActive() ? this.shakeAmp : 0)
    }
    this.burst(x, y, p.particles, colors, speed)
  }

  latch(x: number, y: number, color: string, o: FxOpts): LatchPlan {
    const p = latchPlan(o)
    this.apply(p, x, y, [color, '#ffffff', '#ffe27a'], '#ffffff', 0.05)
    return p
  }

  gem(x: number, y: number, o: FxOpts): LatchPlan {
    const p = latchPlan(o)
    this.apply({ ...p, shakePx: 0 }, x, y, ['#7ff0ff', '#ffffff', '#c7a6ff'], '#bff6ff', 0.045)
    return p
  }

  /**
   * 클리어 — 후광은 완료색(보드 물색) 한 가지. 흩어지는 파편은 없다(클리어 파편이 사라지며 회색으로 남던 문제, 카드 #155):
   * 완료의 반짝임은 trackTargets의 채움 반짝임(rect 안 십자 별)이 맡는다.
   */
  clear(kind: 'full' | 'short', x: number, y: number, o: FxOpts, halo: string = DONE_DEFAULT): ClearPlan {
    const p = clearPlan(kind, o)
    this.apply(p, x, y, [halo], halo, 0.06)
    if (p.slowmoMs > 0) {
      this.slowUntil = this.t + p.slowmoMs
      this.slowRate = p.slowmoRate
    }
    if (p.zoom > 0) {
      this.zoomAt = this.t
      this.zoomMs = p.zoomMs
      this.zoomAmt = p.zoom
      this.zx = x
      this.zy = y
    }
    return p
  }

  /**
   * 매 프레임 목표 상태를 받아 채움 완료 순간(latched false→true)에만 테두리 빛과 채움 반짝임을 켠다.
   * 처음 본 프레임이 이미 latched면 켜지 않는다. reduced-motion이면 빛·반짝임 모두 생략.
   */
  trackTargets(targets: readonly RimTarget[], o: FxOpts): void {
    for (const t of targets) {
      const was = this.seen.get(t.id)
      this.seen.set(t.id, t.latched)
      if (!t.latched || was !== false || o.reduced) continue
      this.rims.set(t.id, this.t)
      this.sparkle(t.rect)
    }
  }

  rimGlow(id: string): number {
    const t0 = this.rims.get(id)
    return t0 === undefined ? 0 : rimEnvelope(this.t - t0)
  }

  private sparkle(r: RimTarget['rect']): void {
    const n = Math.min(SPARK_MAX, Math.max(3, Math.round((r.w * r.h) / 60)))
    for (let i = 0; i < n; i++) {
      // 앞의 3개는 완료 프레임에 바로 크게 보이고(수명 35% 지점에서 시작), 나머지는 150ms 안에 순차로
      const lead = i < 3
      const life = 520 + this.rand() * 260
      this.particles.push({
        x: r.x + 1 + this.rand() * Math.max(0, r.w - 2),
        y: r.y + 1 + this.rand() * Math.max(0, r.h - 2),
        vx: 0, vy: -(0.002 + this.rand() * 0.004), age: lead ? life * 0.35 : -this.rand() * 150,
        life, size: lead ? 2.6 : 1.4 + this.rand() * 1.2, color: i % 3 === 0 ? '#bff6ff' : '#ffffff', spark: true,
      })
    }
  }

  fail(o: FxOpts): void {
    this.flashes.push({ t0: this.t, ms: 90, alpha: 0.18 * (o.muted ? MUTED_BOOST : 1) * (o.reduced ? 0.5 : 1), color: '#ff3b30', x: NaN, y: NaN })
  }

  step(dtMs: number): void {
    const dt = dtMs > 0 ? dtMs : 0
    this.t += dt
    const out: Particle[] = []
    for (const q of this.particles) {
      const age = q.age + dt
      if (age >= q.life) continue
      out.push({ ...q, age, x: q.x + q.vx * dt, y: q.y + q.vy * dt, vy: q.spark ? q.vy : q.vy + GRAVITY * dt })
    }
    this.particles = out
    for (const [id, t0] of this.rims) if (this.t - t0 >= RIM_MS) this.rims.delete(id)
    this.flashes = this.flashes.filter((f) => this.t - f.t0 < f.ms)
    if (this.t >= this.slowUntil) { this.slowUntil = -1; this.slowRate = 1 }
    if (this.zoomAt >= 0 && this.t - this.zoomAt >= this.zoomMs) { this.zoomAt = -1; this.zoomAmt = 0 }
  }

  flashAlpha(): number {
    let a = 0
    for (const f of this.flashes) {
      const p = (this.t - f.t0) / f.ms
      if (p >= 0 && p < 1) a = Math.max(a, f.alpha * (1 - p))
    }
    return a
  }

  /** 마지막 번쩍임 중심(셀). 실패 번쩍임처럼 중심이 없으면 null = 화면 전체 */
  flashAt(): { x: number; y: number } | null {
    const f = this.flashes[this.flashes.length - 1]
    return f && Number.isFinite(f.x) && Number.isFinite(f.y) ? { x: f.x, y: f.y } : null
  }

  flashColor(): string {
    return this.flashes.length ? this.flashes[this.flashes.length - 1].color : '#ffffff'
  }

  private shakeActive(): boolean {
    return this.shakeAt >= 0 && this.t - this.shakeAt < SHAKE_MS
  }

  shake(): { x: number; y: number } {
    if (!this.shakeActive() || this.shakeAmp === 0) return { x: 0, y: 0 }
    const e = this.t - this.shakeAt
    const amp = this.shakeAmp * (1 - e / SHAKE_MS)
    return { x: amp * Math.sin(e * 0.11), y: amp * Math.cos(e * 0.083) }
  }

  zoom(): { k: number; cx: number; cy: number } {
    if (this.zoomAt < 0 || this.zoomAmt === 0) return { k: 1, cx: this.zx, cy: this.zy }
    const e = this.t - this.zoomAt
    const ms = this.zoomMs || 1
    // 0.4ms 동안 다가갔다가 ms(=결과 시트가 오는 순간)까지 1로 돌아온다 — 시트의 보드 축소가 부푼 판에서 시작하지 않게(카드 #155)
    const up = ms * 0.4
    const env = e < up ? 0.25 + 0.75 * (e / up) : Math.max(0, 1 - (e - up) / (ms - up))
    return { k: 1 + this.zoomAmt * env, cx: this.zx, cy: this.zy }
  }

  timeScale(): number {
    return this.slowUntil >= 0 && this.t < this.slowUntil ? this.slowRate : 1
  }
}
