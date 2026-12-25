/**
 * Sandlab Blitz — 15-second chain-reaction cellular automata engine.
 *
 * Grid: 320 x 180 (exact 16:9).
 * Uses Margolus 2x2 movement + horizontal liquid spread + elemental reactions +
 * gunpowder blast shockwaves + real-time combo/score/hitstop tracking.
 */
import {
  BM,
  BURN_TICKS,
  DENSITY,
  DESTRUCTIBLE,
  LIFETIME,
  MAT_POINTS,
  MOVE,
  MV_GAS,
  MV_LIQUID,
  MV_POWDER,
  MV_STATIC,
  TOOL_BY_ID,
  WEIGHT,
  type TriggerToolId,
} from './materials'
import { hash32 } from './rng'

export const BLITZ_W = 320
export const BLITZ_H = 180
export const BLITZ_N = BLITZ_W * BLITZ_H
export const BLITZ_FPS = 60
export const BLITZ_DURATION_SEC = 15
export const BLITZ_MAX_TICKS = BLITZ_FPS * BLITZ_DURATION_SEC // 900 ticks

export interface PlacedDrop {
  tool: TriggerToolId
  x: number
  y: number
}

export interface VisualBurst {
  x: number
  y: number
  radius: number
  color: string
  age: number
  maxAge: number
}

export interface ScorePopup {
  x: number
  y: number
  text: string
  color: string
  age: number
  maxAge: number
}

export type BlitzVfxEvent =
  | {
      kind: 'blast'
      x: number
      y: number
      r: number
      fromPlayer: boolean
      combo: number
      scoreDelta: number
    }
  | {
      kind: 'debris'
      x: number
      y: number
      matId: number
    }
  | {
      kind: 'drop'
      x: number
      y: number
      r: number
      color: string
    }
  | {
      kind: 'combo'
      x: number
      y: number
      combo: number
    }

export interface BlitzStats {
  tick: number
  timeLeftSec: number
  score: number
  combo: number
  maxCombo: number
  comboEnergy: number // 0..1 bar
  initialTargets: number
  destroyedTargets: number
  destructionPct: number
  explosions: number
  reactions: number
  shake: number // 0..1 intensity
  hitstopFrames: number
  finished: boolean
}

const MOBILE = Uint8Array.from(MOVE, (m) => (m === MV_STATIC ? 0 : 1))
const LIQUID = Uint8Array.from(MOVE, (m) => (m === MV_LIQUID ? 1 : 0))
const GAS = Uint8Array.from(MOVE, (m, i) => (i !== BM.empty && m === MV_GAS ? 1 : 0))
const POWDER_OR_LIQ = Uint8Array.from(MOVE, (m) => (m === MV_POWDER || m === MV_LIQUID ? 1 : 0))

const OOB = 255
const REACTED = 2

export function computeComboMultiplier(comboEnergyPoints: number): number {
  if (comboEnergyPoints >= 900) return 10
  if (comboEnergyPoints >= 720) return 9
  if (comboEnergyPoints >= 560) return 8
  if (comboEnergyPoints >= 420) return 7
  if (comboEnergyPoints >= 300) return 6
  if (comboEnergyPoints >= 200) return 5
  if (comboEnergyPoints >= 120) return 4
  if (comboEnergyPoints >= 60) return 3
  if (comboEnergyPoints >= 20) return 2
  return 1
}

export function computeStars(score: number, thresholds: readonly [number, number, number]): 0 | 1 | 2 | 3 {
  if (score >= thresholds[2]) return 3
  if (score >= thresholds[1]) return 2
  if (score >= thresholds[0]) return 1
  return 0
}

export class BlitzEngine {
  readonly mat = new Uint8Array(BLITZ_N)
  readonly life = new Uint8Array(BLITZ_N)
  readonly moved = new Uint8Array(BLITZ_N)
  /** Original destructible mask for accurate destruction % tracking. */
  readonly targetMask = new Uint8Array(BLITZ_N)

  seed = 1337
  tick = 0
  score = 0
  combo = 1
  maxCombo = 1
  private comboCharge = 0
  initialTargets = 0
  destroyedTargets = 0
  explosions = 0
  reactions = 0
  shake = 0
  hitstopFrames = 0
  private hitstopCooldown = 0
  finished = false

  bursts: VisualBurst[] = []
  popups: ScorePopup[] = []
  /** Purely observational visual events consumed by the VFX layer (never affects physics). */
  vfxEvents: BlitzVfxEvent[] = []
  private lastActionX = BLITZ_W >> 1
  private lastActionY = BLITZ_H >> 1
  private debrisSampleCounter = 0

  /** Pending blasts queued during reaction pass to avoid mutating mid-scan. */
  private pendingBlasts: Array<{ x: number; y: number; r: number; key: number }> = []
  private queuedBlastKeys = new Set<number>()
  /** Audio event counters reset each step so UI can trigger WebAudio SFX. */
  stepEvents = { explosions: 0, ignitions: 0, acidHiss: 0, comboUp: 0 }

  resetFromGrid(initialMat: Uint8Array, seed: number): void {
    this.mat.set(initialMat)
    this.life.fill(0)
    this.moved.fill(0)
    this.targetMask.fill(0)
    let targets = 0
    for (let i = 0; i < BLITZ_N; i++) {
      const m = this.mat[i]
      if (LIFETIME[m] > 0) this.life[i] = LIFETIME[m]
      if (DESTRUCTIBLE[m]) {
        this.targetMask[i] = 1
        targets++
      }
    }
    this.seed = seed >>> 0
    this.tick = 0
    this.score = 0
    this.combo = 1
    this.maxCombo = 1
    this.comboCharge = 0
    this.initialTargets = targets
    this.destroyedTargets = 0
    this.explosions = 0
    this.reactions = 0
    this.shake = 0
    this.hitstopFrames = 0
    this.hitstopCooldown = 0
    this.finished = false
    this.bursts = []
    this.popups = []
    this.vfxEvents = []
    this.lastActionX = BLITZ_W >> 1
    this.lastActionY = BLITZ_H >> 1
    this.debrisSampleCounter = 0
    this.pendingBlasts = []
    this.queuedBlastKeys.clear()
    this.stepEvents = { explosions: 0, ignitions: 0, acidHiss: 0, comboUp: 0 }
  }

  private queueChainBlast(x: number, y: number, r: number): void {
    if (this.pendingBlasts.length >= 40) return
    const key = ((y >> 3) << 8) | (x >> 3)
    if (this.queuedBlastKeys.has(key)) return
    this.queuedBlastKeys.add(key)
    this.pendingBlasts.push({ x, y, r, key })
  }

  private hasBlastFuel(cx: number, cy: number, radius: number): boolean {
    const r = Math.max(4, radius >> 1)
    const y0 = Math.max(1, cy - r)
    const y1 = Math.min(BLITZ_H - 2, cy + r)
    const x0 = Math.max(1, cx - r)
    const x1 = Math.min(BLITZ_W - 2, cx + r)
    for (let y = y0; y <= y1; y += 2) {
      const row = y * BLITZ_W
      for (let x = x0; x <= x1; x += 2) {
        const m = this.mat[row + x]
        if (m === BM.gunpowder || m === BM.oil || DESTRUCTIBLE[m]) return true
      }
    }
    return false
  }

  /** Apply all player drops at the start of the 15-second chain phase. */
  applyDrops(drops: readonly PlacedDrop[]): void {
    for (const d of drops) {
      const cx = Math.max(2, Math.min(BLITZ_W - 3, Math.round(d.x)))
      const cy = Math.max(2, Math.min(BLITZ_H - 3, Math.round(d.y)))
      const tool = TOOL_BY_ID[d.tool]
      if (d.tool === 'bomb') {
        this.detonate(cx, cy, tool.radius, true)
      } else if (d.tool === 'fire') {
        this.paintCircle(cx, cy, tool.radius, BM.fire, true)
        this.bursts.push({ x: cx, y: cy, radius: tool.radius * 1.4, color: tool.color, age: 0, maxAge: 18 })
        this.pushVfx({ kind: 'drop', x: cx, y: cy, r: tool.radius, color: tool.color })
        this.stepEvents.ignitions++
      } else if (d.tool === 'acid') {
        this.paintCircle(cx, cy, tool.radius, BM.acid, false)
        this.bursts.push({ x: cx, y: cy, radius: tool.radius * 1.3, color: tool.color, age: 0, maxAge: 16 })
        this.pushVfx({ kind: 'drop', x: cx, y: cy, r: tool.radius, color: tool.color })
        this.stepEvents.acidHiss++
      } else if (d.tool === 'lava') {
        this.paintCircle(cx, cy, tool.radius, BM.lava, false)
        this.bursts.push({ x: cx, y: cy, radius: tool.radius * 1.3, color: tool.color, age: 0, maxAge: 16 })
        this.pushVfx({ kind: 'drop', x: cx, y: cy, r: tool.radius, color: tool.color })
        this.stepEvents.ignitions++
      } else if (d.tool === 'water') {
        this.paintCircle(cx, cy, tool.radius, BM.water, false)
        this.bursts.push({ x: cx, y: cy, radius: tool.radius * 1.3, color: tool.color, age: 0, maxAge: 16 })
        this.pushVfx({ kind: 'drop', x: cx, y: cy, r: tool.radius, color: tool.color })
      }
    }
  }

  private paintCircle(cx: number, cy: number, r: number, matId: number, igniteTouch: boolean): void {
    const r2 = r * r
    const y0 = Math.max(1, cy - r)
    const y1 = Math.min(BLITZ_H - 2, cy + r)
    const x0 = Math.max(1, cx - r)
    const x1 = Math.min(BLITZ_W - 2, cx + r)
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy
      const row = y * BLITZ_W
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx
        if (dx * dx + dy * dy > r2) continue
        const idx = row + x
        const cur = this.mat[idx]
        if (cur === BM.wall) continue
        if (igniteTouch && cur === BM.gunpowder) {
          this.queueChainBlast(x, y, 14)
          continue
        }
        if (igniteTouch && BURN_TICKS[cur] > 0) {
          if (this.life[idx] === 0) this.life[idx] = Math.max(2, BURN_TICKS[cur] >> 1)
          continue
        }
        if (cur === BM.empty || cur === BM.smoke || cur === BM.steam || matId === BM.acid || matId === BM.lava) {
          if (cur !== BM.metal && cur !== BM.stone) {
            this.setCell(idx, matId)
          }
        }
      }
    }
  }

  private pushVfx(ev: BlitzVfxEvent): void {
    if (this.vfxEvents.length < 72) this.vfxEvents.push(ev)
  }

  /** Drain queued visual events for the decoupled VFX renderer. */
  drainVfxEvents(): BlitzVfxEvent[] {
    if (this.vfxEvents.length === 0) return []
    const out = this.vfxEvents
    this.vfxEvents = []
    return out
  }

  private setCell(idx: number, m: number): void {
    const prev = this.mat[idx]
    if (prev !== m && this.targetMask[idx] === 1 && !DESTRUCTIBLE[m]) {
      this.targetMask[idx] = 2 // marked destroyed
      this.destroyedTargets++
      const cx = idx % BLITZ_W
      const cy = (idx / BLITZ_W) | 0
      this.lastActionX = cx
      this.lastActionY = cy
      this.debrisSampleCounter++
      if (
        (this.debrisSampleCounter & 31) === 0 &&
        (prev === BM.wood ||
          prev === BM.plank ||
          prev === BM.crate ||
          prev === BM.stone ||
          prev === BM.metal ||
          prev === BM.ice ||
          prev === BM.plant)
      ) {
        this.pushVfx({ kind: 'debris', x: cx, y: cy, matId: prev })
      }
      this.awardPoints(MAT_POINTS[prev] || 2)
    }
    this.mat[idx] = m
    this.life[idx] = LIFETIME[m]
  }

  private awardPoints(base: number): void {
    this.comboCharge = Math.min(1050, this.comboCharge + base * 0.55)
    const nextCombo = computeComboMultiplier(this.comboCharge)
    if (nextCombo > this.combo) {
      this.combo = nextCombo
      if (this.combo > this.maxCombo) this.maxCombo = this.combo
      this.stepEvents.comboUp = this.combo
      this.pushVfx({
        kind: 'combo',
        x: this.lastActionX,
        y: this.lastActionY,
        combo: this.combo,
      })
      if (this.hitstopCooldown === 0) {
        this.hitstopFrames = Math.max(this.hitstopFrames, 2)
        this.hitstopCooldown = 28
      }
    }
    this.score += base * this.combo
  }

  private detonate(cx: number, cy: number, radius: number, fromPlayer = false): void {
    const scoreBefore = this.score
    const r2 = radius * radius
    const y0 = Math.max(1, cy - radius)
    const y1 = Math.min(BLITZ_H - 2, cy + radius)
    const x0 = Math.max(1, cx - radius)
    const x1 = Math.min(BLITZ_W - 2, cx + radius)

    let chainTriggered = 0
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy
      const row = y * BLITZ_W
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx
        const d2 = dx * dx + dy * dy
        if (d2 > r2) continue
        const idx = row + x
        const cur = this.mat[idx]
        if (cur === BM.wall) continue
        const h = hash32(x, y, this.tick, this.seed ^ 0x4b1d9)
        if (cur === BM.gunpowder && d2 > 9 && chainTriggered < 3 && (h & 7) === 0) {
          chainTriggered++
          this.queueChainBlast(x, y, 14)
        }
        // Metal resists outer rim of small blasts
        if (cur === BM.metal && d2 > r2 * 0.45) continue
        if (d2 < r2 * 0.55) {
          this.setCell(idx, (h & 3) === 0 ? BM.spark : BM.fire)
        } else if ((h & 1) === 0) {
          this.setCell(idx, (h & 4) === 0 ? BM.fire : BM.smoke)
        } else if (BURN_TICKS[cur] > 0 && this.life[idx] === 0) {
          this.life[idx] = Math.max(3, BURN_TICKS[cur] >> 2)
        }
      }
    }

    this.explosions++
    this.stepEvents.explosions++
    this.shake = Math.min(1, this.shake + (fromPlayer ? 0.62 : 0.38))
    if (fromPlayer || this.hitstopCooldown === 0) {
      this.hitstopFrames = Math.max(this.hitstopFrames, fromPlayer ? 2 : 1)
      this.hitstopCooldown = 25
    }
    this.pushVfx({
      kind: 'blast',
      x: cx,
      y: cy,
      r: radius,
      fromPlayer,
      combo: this.combo,
      scoreDelta: Math.round(this.score - scoreBefore),
    })
    if (this.bursts.length < 28) {
      this.bursts.push({
        x: cx,
        y: cy,
        radius: radius * 1.45,
        color: fromPlayer ? '#FF6B4A' : '#FFAE42',
        age: 0,
        maxAge: 16,
      })
    }
    const hasNearbyPopup = this.popups.some((p) => Math.hypot(p.x - cx, p.y - cy) < 34)
    if (!hasNearbyPopup && this.popups.length < 4 && (fromPlayer || this.explosions % 4 === 1)) {
      this.popups.push({
        x: cx,
        y: Math.max(18, cy - 8),
        text: `BOOM ×${this.combo}`,
        color: '#FFE066',
        age: 0,
        maxAge: 30,
      })
    }
  }

  /** Advance one deterministic simulation tick (1/60s). */
  step(): void {
    this.stepEvents = { explosions: 0, ignitions: 0, acidHiss: 0, comboUp: 0 }

    // Decay visual effects even during hitstop
    this.shake = Math.max(0, this.shake * 0.86 - 0.01)
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].age++
      if (this.bursts[i].age >= this.bursts[i].maxAge) this.bursts.splice(i, 1)
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].age++
      this.popups[i].y -= 0.35
      if (this.popups[i].age >= this.popups[i].maxAge) this.popups.splice(i, 1)
    }

    if (this.finished) return
    if (this.hitstopCooldown > 0) this.hitstopCooldown--
    if (this.hitstopFrames > 0) {
      this.hitstopFrames--
      return
    }

    // Drain any queued chain explosions (deduped, capped, and verified against live fuel)
    if (this.pendingBlasts.length > 0) {
      const batch = this.pendingBlasts.splice(0, 6)
      for (const b of batch) {
        this.queuedBlastKeys.delete(b.key)
        if (this.hasBlastFuel(b.x, b.y, b.r)) {
          this.detonate(b.x, b.y, b.r, false)
        }
      }
    }

    this.moved.fill(0)
    this.margolusPass()
    this.spreadLiquidPass()
    this.reactAndBurnPass()
    this.agePass()

    // Combo decay
    this.comboCharge = Math.max(0, this.comboCharge - 2.1)
    this.combo = computeComboMultiplier(this.comboCharge)

    this.tick++
    if (this.tick >= BLITZ_MAX_TICKS) {
      this.finished = true
    }
  }

  private margolusPass(): void {
    const mat = this.mat
    const life = this.life
    const moved = this.moved
    const o = this.tick & 1
    const W = BLITZ_W
    const H = BLITZ_H
    const tick = this.tick
    const seed = this.seed

    for (let by = -o; by < H; by += 2) {
      const topIn = by >= 0
      const botIn = by + 1 < H
      for (let bx = -o; bx < W; bx += 2) {
        const leftIn = bx >= 0
        const rightIn = bx + 1 < W
        const ia = topIn && leftIn ? by * W + bx : -1
        const ib = topIn && rightIn ? by * W + bx + 1 : -1
        const ic = botIn && leftIn ? (by + 1) * W + bx : -1
        const id = botIn && rightIn ? (by + 1) * W + bx + 1 : -1

        let a = ia >= 0 ? mat[ia] : OOB
        let b = ib >= 0 ? mat[ib] : OOB
        let c = ic >= 0 ? mat[ic] : OOB
        let d = id >= 0 ? mat[id] : OOB

        if ((a | b | c | d) === 0) continue
        if (MOBILE[a] + MOBILE[b] + MOBILE[c] + MOBILE[d] === 0) continue

        let la = ia >= 0 ? life[ia] : 0
        let lb = ib >= 0 ? life[ib] : 0
        let lc = ic >= 0 ? life[ic] : 0
        let ld = id >= 0 ? life[id] : 0
        let mv = 0
        let t = 0
        const h = hash32(bx >> 1, by >> 1, tick, seed)

        const sinksAC = a !== OOB && c !== OOB && MOBILE[a] === 1 && MOBILE[c] === 1 && WEIGHT[a] > WEIGHT[c]
        if (sinksAC) { t = a; a = c; c = t; t = la; la = lc; lc = t; mv |= 5 }
        const sinksBD = b !== OOB && d !== OOB && MOBILE[b] === 1 && MOBILE[d] === 1 && WEIGHT[b] > WEIGHT[d]
        if (sinksBD) { t = b; b = d; d = t; t = lb; lb = ld; ld = t; mv |= 10 }

        const canAD = () => a !== OOB && d !== OOB && MOBILE[a] === 1 && MOBILE[d] === 1 && WEIGHT[a] > WEIGHT[d] && !(c !== OOB && MOBILE[c] === 1 && WEIGHT[a] > WEIGHT[c])
        const canBC = () => b !== OOB && c !== OOB && MOBILE[b] === 1 && MOBILE[c] === 1 && WEIGHT[b] > WEIGHT[c] && !(d !== OOB && MOBILE[d] === 1 && WEIGHT[b] > WEIGHT[d])

        if (h & 1) {
          if (canAD()) { t = a; a = d; d = t; t = la; la = ld; ld = t; mv |= 9 }
          if (canBC()) { t = b; b = c; c = t; t = lb; lb = lc; lc = t; mv |= 6 }
        } else {
          if (canBC()) { t = b; b = c; c = t; t = lb; lb = lc; lc = t; mv |= 6 }
          if (canAD()) { t = a; a = d; d = t; t = la; la = ld; ld = t; mv |= 9 }
        }

        if (a !== OOB && b !== OOB && (LIQUID[a] | LIQUID[b]) !== 0) {
          if (LIQUID[a] && DENSITY[a] > DENSITY[b] && MOBILE[b] && (h & 2)) {
            t = a; a = b; b = t; t = la; la = lb; lb = t; mv |= 3
          } else if (LIQUID[b] && DENSITY[b] > DENSITY[a] && MOBILE[a] && (h & 4)) {
            t = a; a = b; b = t; t = la; la = lb; lb = t; mv |= 3
          }
        }
        if (c !== OOB && d !== OOB) {
          if (LIQUID[c] && DENSITY[c] > DENSITY[d] && MOBILE[d] && (h & 8)) {
            t = c; c = d; d = t; t = lc; lc = ld; ld = t; mv |= 12
          } else if (LIQUID[d] && DENSITY[d] > DENSITY[c] && MOBILE[c] && (h & 16)) {
            t = c; c = d; d = t; t = lc; lc = ld; ld = t; mv |= 12
          } else if (GAS[c] && d === BM.empty && (h & 32)) {
            t = c; c = d; d = t; t = lc; lc = ld; ld = t; mv |= 12
          } else if (GAS[d] && c === BM.empty && (h & 64)) {
            t = c; c = d; d = t; t = lc; lc = ld; ld = t; mv |= 12
          }
        }

        if (mv === 0) continue
        if (mv & 1) { mat[ia] = a; life[ia] = la; moved[ia] = 1 }
        if (mv & 2) { mat[ib] = b; life[ib] = lb; moved[ib] = 1 }
        if (mv & 4) { mat[ic] = c; life[ic] = lc; moved[ic] = 1 }
        if (mv & 8) { mat[id] = d; life[id] = ld; moved[id] = 1 }
      }
    }
  }

  private spreadLiquidPass(): void {
    const mat = this.mat
    const life = this.life
    const W = BLITZ_W
    const H = BLITZ_H
    const dir = (this.tick & 1) === 0 ? 1 : -1

    for (let y = H - 2; y >= 1; y--) {
      const row = y * W
      const xStart = dir > 0 ? 1 : W - 2
      const xEnd = dir > 0 ? W - 1 : 0
      for (let x = xStart; x !== xEnd; x += dir) {
        const i = row + x
        const m = mat[i]
        if (!LIQUID[m]) continue
        // Only spread horizontally if supported below
        if (mat[i + W] === BM.empty) continue
        const nx = x + dir
        const ni = row + nx
        if (mat[ni] === BM.empty && (y > 0 && POWDER_OR_LIQ[mat[i - W]] || ((x + y + this.tick) & 1) === 0)) {
          mat[ni] = m
          life[ni] = life[i]
          mat[i] = BM.empty
          life[i] = 0
        }
      }
    }
  }

  private reactAndBurnPass(): void {
    const mat = this.mat
    const life = this.life
    const moved = this.moved
    const W = BLITZ_W
    const H = BLITZ_H
    const tick = this.tick
    const seed = this.seed
    const offsets = [-W, W, -1, 1]

    for (let y = 1; y < H - 1; y++) {
      const row = y * W
      for (let x = 1; x < W - 1; x++) {
        const i = row + x
        const m = mat[i]
        if (m === BM.empty || m === BM.wall || (moved[i] & REACTED) !== 0) continue

        // 1. Burning solids (wood, plank, plant, fuse, crate)
        if (BURN_TICKS[m] > 0 && life[i] > 0) {
          if (life[i] <= 1) {
            this.setCell(i, BM.fire)
            moved[i] |= REACTED
            continue
          }
          life[i]--
          const h = hash32(x, y, tick, seed ^ 0x27d4eb2f)
          // Emit upward flame
          if (mat[i - W] === BM.empty && (h & 7) === 0) {
            this.setCell(i - W, BM.fire)
            moved[i - W] |= REACTED
          }
          // Spread to 4 neighbors (zero allocations)
          for (let k = 0; k < 4; k++) {
            const ni = i + offsets[k]
            const nm = mat[ni]
            if (nm === BM.gunpowder) {
              this.setCell(ni, BM.fire)
              this.queueChainBlast(ni % W, (ni / W) | 0, 15)
              moved[ni] |= REACTED
            } else if (nm === BM.oil && ((h >>> (k * 3)) & 3) !== 0) {
              this.setCell(ni, BM.fire)
              moved[ni] |= REACTED
              this.reactions++
            } else if (BURN_TICKS[nm] > 0 && life[ni] === 0) {
              const spreadMask = m === BM.fuse && nm === BM.fuse ? 1 : k === 0 ? 3 : 7
              if (((h >>> (k * 4)) & spreadMask) === 0) {
                life[ni] = BURN_TICKS[nm]
                moved[ni] |= REACTED
                this.reactions++
              }
            }
          }
          continue
        }

        // 2. Active reactive elements: fire, spark, lava, acid, water
        if (m !== BM.fire && m !== BM.spark && m !== BM.lava && m !== BM.acid && m !== BM.water) continue

        const h = hash32(x, y, tick, seed ^ 0x5bd1e995)
        for (let k = 0; k < 4; k++) {
          const ni = i + offsets[k]
          const nm = mat[ni]
          if (nm === BM.empty || nm === BM.wall || (moved[ni] & REACTED) !== 0) continue

          if (m === BM.fire || m === BM.spark) {
            if (nm === BM.gunpowder) {
              this.setCell(ni, BM.fire)
              this.queueChainBlast(ni % W, (ni / W) | 0, 15)
              moved[ni] |= REACTED
              this.reactions++
              break
            } else if (nm === BM.oil && ((h >>> k) & 1) === 0) {
              this.setCell(ni, BM.fire)
              moved[ni] |= REACTED
              this.reactions++
              this.stepEvents.ignitions++
            } else if (BURN_TICKS[nm] > 0 && life[ni] === 0 && ((h >>> (k * 2)) & 3) === 0) {
              life[ni] = BURN_TICKS[nm]
              moved[ni] |= REACTED
              this.reactions++
              this.stepEvents.ignitions++
            } else if (nm === BM.ice && ((h >>> (k * 2)) & 7) === 0) {
              this.setCell(ni, BM.water)
              this.setCell(i, BM.steam)
              moved[ni] |= REACTED
              this.reactions++
              break
            }
          } else if (m === BM.lava) {
            if (nm === BM.gunpowder) {
              this.setCell(ni, BM.fire)
              this.queueChainBlast(ni % W, (ni / W) | 0, 15)
              moved[ni] |= REACTED
              this.reactions++
              break
            } else if (nm === BM.oil) {
              this.setCell(ni, BM.fire)
              moved[ni] |= REACTED
              this.reactions++
              this.stepEvents.ignitions++
            } else if (BURN_TICKS[nm] > 0 && life[ni] === 0 && ((h >>> k) & 1) === 0) {
              life[ni] = Math.max(4, BURN_TICKS[nm] >> 1)
              moved[ni] |= REACTED
              this.reactions++
            } else if (nm === BM.ice) {
              this.setCell(ni, BM.water)
              this.setCell(i, BM.steam)
              moved[ni] |= REACTED
              this.reactions++
              break
            } else if (nm === BM.water) {
              this.setCell(ni, BM.steam)
              this.setCell(i, BM.stone)
              moved[ni] |= REACTED
              this.reactions++
              break
            }
          } else if (m === BM.acid) {
            if (nm === BM.metal || nm === BM.stone || nm === BM.wood || nm === BM.plank || nm === BM.crate || nm === BM.ice) {
              const rateMask = nm === BM.stone ? 7 : 3
              if (((h >>> (k * 3)) & rateMask) === 0) {
                this.setCell(ni, BM.smoke)
                moved[ni] |= REACTED
                this.reactions++
                this.stepEvents.acidHiss++
                if (((h >>> 12) & 3) === 0) {
                  this.setCell(i, BM.empty)
                  break
                }
              }
            } else if (nm === BM.water && ((h >>> k) & 7) === 0) {
              this.setCell(ni, BM.steam)
              this.setCell(i, BM.steam)
              moved[ni] |= REACTED
              this.reactions++
              break
            }
          } else if (m === BM.water) {
            if (nm === BM.fire && ((h >>> k) & 1) === 0) {
              this.setCell(ni, BM.steam)
              moved[ni] |= REACTED
              this.reactions++
            }
          }
        }
      }
    }
  }

  private agePass(): void {
    const mat = this.mat
    const life = this.life
    for (let i = 0; i < BLITZ_N; i++) {
      const m = mat[i]
      if (m === BM.empty || LIFETIME[m] === 0) continue
      if (life[i] <= 1) {
        mat[i] = BM.empty
        life[i] = 0
      } else {
        life[i]--
      }
    }
  }

  getStats(): BlitzStats {
    const destructionPct =
      this.initialTargets > 0
        ? Math.min(100, Math.round((this.destroyedTargets / this.initialTargets) * 100))
        : 0
    return {
      tick: this.tick,
      timeLeftSec: Math.max(0, (BLITZ_MAX_TICKS - this.tick) / BLITZ_FPS),
      score: Math.round(this.score),
      combo: this.combo,
      maxCombo: this.maxCombo,
      comboEnergy: Math.min(1, this.comboCharge / 900),
      initialTargets: this.initialTargets,
      destroyedTargets: this.destroyedTargets,
      destructionPct,
      explosions: this.explosions,
      reactions: this.reactions,
      shake: this.shake,
      hitstopFrames: this.hitstopFrames,
      finished: this.finished,
    }
  }

  /** Count cells currently containing material id m. */
  countMaterial(m: number): number {
    let n = 0
    for (let i = 0; i < BLITZ_N; i++) {
      if (this.mat[i] === m) n++
    }
    return n
  }

  /** Fast FNV-1a32 state hash for determinism tests. */
  stateHash(): string {
    let h = 0x811c9dc5
    for (let i = 0; i < BLITZ_N; i++) {
      h ^= this.mat[i]
      h = Math.imul(h, 0x01000193)
    }
    h ^= this.score & 0xffff
    h = Math.imul(h, 0x01000193)
    return (h >>> 0).toString(16).padStart(8, '0')
  }
}
