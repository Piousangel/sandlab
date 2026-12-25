/**
 * Sandlab Blitz — High-FPS Decoupled Visual Juice (VFX) Layer.
 * Completely independent of the deterministic cellular grid:
 * - Multi-ring shockwaves & blast flash halos
 * - 250+ additive ballistic ember sparks with tapered motion trails
 * - Warm-lit volumetric billowing smoke plumes
 * - Tumbling wood/stone/crate/metal debris splinters
 * - Elastic spring-physics canvas-space score & chain callout popups
 * - Celebratory star-threshold golden flare bursts
 */
import { BLITZ_H, BLITZ_W, type BlitzVfxEvent } from './engine'
import { BM } from './materials'
import type { StageRect } from './biomes'

interface SparkParticle {
  x: number
  y: number
  vx: number
  vy: number
  px: number
  py: number
  age: number
  maxAge: number
  size: number
  color: string
  hotColor: string
}

interface SmokePuff {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  vr: number
  age: number
  maxAge: number
  heat: number // 0..1 orange underglow intensity
}

interface DebrisChunk {
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  vrot: number
  w: number
  h: number
  color: string
  hiColor: string
  age: number
  maxAge: number
}

interface ShockRing {
  x: number
  y: number
  maxR: number
  color: string
  coreColor: string
  age: number
  maxAge: number
  thick: number
}

interface LightFlash {
  x: number
  y: number
  radius: number
  color: string
  age: number
  maxAge: number
}

interface SpringPopup {
  x: number
  y: number
  vy: number
  text: string
  subtext?: string
  color: string
  glowColor: string
  scaleBase: number
  age: number
  maxAge: number
}

const MAX_SPARKS = 320
const MAX_SMOKE = 96
const MAX_DEBRIS = 110
const MAX_RINGS = 32
const MAX_FLASHES = 20
const MAX_POPUPS = 10

const DEBRIS_COLORS: Record<number, readonly [string, string]> = {
  [BM.wood]: ['#7a4824', '#b87640'],
  [BM.plank]: ['#ad743c', '#e0a965'],
  [BM.crate]: ['#d99c3f', '#ffe08a'],
  [BM.stone]: ['#757d8a', '#adb5c4'],
  [BM.metal]: ['#9aa8b8', '#dce8f5'],
  [BM.ice]: ['#7cd6eb', '#dcf9ff'],
  [BM.plant]: ['#39a349', '#7ee36f'],
  [BM.gunpowder]: ['#3a3c47', '#ffad42'],
}

export class BlitzVfx {
  private sparks: SparkParticle[] = []
  private smoke: SmokePuff[] = []
  private debris: DebrisChunk[] = []
  private rings: ShockRing[] = []
  private flashes: LightFlash[] = []
  private popups: SpringPopup[] = []
  private rngState = 0x9e3779b9
  private screenFlash = 0
  private lastComboPopupAt = -100
  private blastCountSincePopup = 0
  private scoreBurstAccum = 0

  private rand(): number {
    let x = this.rngState
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    this.rngState = x >>> 0
    return this.rngState / 0xffffffff
  }

  reset(): void {
    this.sparks = []
    this.smoke = []
    this.debris = []
    this.rings = []
    this.flashes = []
    this.popups = []
    this.screenFlash = 0
    this.lastComboPopupAt = -100
    this.blastCountSincePopup = 0
    this.scoreBurstAccum = 0
  }

  /** Consume newly emitted visual events from BlitzEngine after simulation ticks. */
  ingest(events: readonly BlitzVfxEvent[], tick: number, reducedMotion: boolean): void {
    for (const ev of events) {
      if (ev.kind === 'blast') {
        this.spawnBlast(ev.x, ev.y, ev.r, ev.fromPlayer, ev.combo, ev.scoreDelta, tick, reducedMotion)
      } else if (ev.kind === 'debris') {
        if (!reducedMotion && this.debris.length < MAX_DEBRIS) {
          this.spawnDebris(ev.x, ev.y, ev.matId)
        }
      } else if (ev.kind === 'drop') {
        this.spawnDropBurst(ev.x, ev.y, ev.r, ev.color, reducedMotion)
      } else if (ev.kind === 'combo') {
        this.spawnComboMilestone(ev.x, ev.y, ev.combo, tick)
      }
    }
  }

  /** Trigger celebratory star flare on canvas when player crosses 1★, 2★, or 3★. */
  spawnStarUnlock(starNum: 1 | 2 | 3, reducedMotion: boolean): void {
    const cx = BLITZ_W * 0.5
    const cy = BLITZ_H * 0.28
    const starsLabel = starNum === 3 ? '3 STARS!!' : starNum === 2 ? '2 STARS!' : '1 STAR!'
    this.pushPopup({
      x: cx,
      y: cy,
      vy: -0.22,
      text: starsLabel,
      subtext: starNum === 3 ? 'LEGENDARY CHAIN' : undefined,
      color: '#fff6b8',
      glowColor: '#ffb326',
      scaleBase: starNum === 3 ? 1.42 : 1.18,
      age: 0,
      maxAge: 52,
    })
    if (!reducedMotion) {
      this.screenFlash = Math.min(0.45, this.screenFlash + 0.22)
      const count = starNum === 3 ? 42 : 24
      for (let i = 0; i < count; i++) {
        if (this.sparks.length >= MAX_SPARKS) break
        const ang = (Math.PI * 2 * i) / count + (this.rand() - 0.5) * 0.2
        const spd = 1.4 + this.rand() * 3.8
        this.sparks.push({
          x: cx + (this.rand() - 0.5) * 28,
          y: cy + (this.rand() - 0.5) * 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          px: cx,
          py: cy,
          age: 0,
          maxAge: 26 + Math.floor(this.rand() * 20),
          size: 1.5 + this.rand() * 1.4,
          color: '#ffbe30',
          hotColor: '#fff9cc',
        })
      }
    }
  }

  private spawnDropBurst(x: number, y: number, r: number, color: string, reducedMotion: boolean): void {
    if (this.rings.length < MAX_RINGS) {
      this.rings.push({
        x,
        y,
        maxR: r * 1.9,
        color,
        coreColor: '#ffffff',
        age: 0,
        maxAge: 18,
        thick: 2.6,
      })
    }
    if (this.flashes.length < MAX_FLASHES) {
      this.flashes.push({ x, y, radius: r * 2.8, color, age: 0, maxAge: 14 })
    }
    if (!reducedMotion) {
      for (let i = 0; i < 18; i++) {
        if (this.sparks.length >= MAX_SPARKS) break
        const ang = this.rand() * Math.PI * 2
        const spd = 1.0 + this.rand() * 2.9
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.7,
          px: x,
          py: y,
          age: 0,
          maxAge: 18 + Math.floor(this.rand() * 16),
          size: 1.2 + this.rand() * 1.1,
          color,
          hotColor: '#fff7d6',
        })
      }
    }
  }

  private spawnBlast(
    x: number,
    y: number,
    r: number,
    fromPlayer: boolean,
    combo: number,
    scoreDelta: number,
    tick: number,
    reducedMotion: boolean,
  ): void {
    this.scoreBurstAccum += Math.max(0, scoreDelta)
    this.blastCountSincePopup++

    // Expanding shockwave ring(s)
    if (this.rings.length < MAX_RINGS) {
      this.rings.push({
        x,
        y,
        maxR: r * (fromPlayer ? 2.4 : 2.0),
        color: fromPlayer ? '#ff5938' : '#ffa72e',
        coreColor: '#fff6cc',
        age: 0,
        maxAge: fromPlayer ? 22 : 17,
        thick: fromPlayer ? 3.8 : 2.8,
      })
      if (!reducedMotion && (fromPlayer || combo >= 5) && this.rings.length < MAX_RINGS) {
        this.rings.push({
          x,
          y,
          maxR: r * 2.9,
          color: '#ffe066',
          coreColor: '#ffffff',
          age: -2,
          maxAge: 24,
          thick: 1.8,
        })
      }
    }

    // Dynamic radial light pool
    if (this.flashes.length < MAX_FLASHES) {
      this.flashes.push({
        x,
        y,
        radius: r * (fromPlayer ? 4.2 : 3.2),
        color: fromPlayer ? '#ff7c24' : '#ff9f2e',
        age: 0,
        maxAge: fromPlayer ? 16 : 12,
      })
    }

    if (!reducedMotion) {
      if (fromPlayer || combo >= 6) {
        this.screenFlash = Math.min(0.36, this.screenFlash + (fromPlayer ? 0.24 : 0.08))
      }

      // 28..46 ballistic glowing sparks per detonation (longer vivid trails!)
      const sparkCount = fromPlayer ? 44 : 28
      for (let i = 0; i < sparkCount; i++) {
        if (this.sparks.length >= MAX_SPARKS) {
          this.sparks.shift()
        }
        const ang = this.rand() * Math.PI * 2
        const spd = 1.4 + Math.pow(this.rand(), 0.7) * (fromPlayer ? 5.8 : 4.6)
        const ox = x + (this.rand() - 0.5) * (r * 0.55)
        const oy = y + (this.rand() - 0.5) * (r * 0.55)
        this.sparks.push({
          x: ox,
          y: oy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          px: ox,
          py: oy,
          age: 0,
          maxAge: 28 + Math.floor(this.rand() * 32),
          size: 1.3 + this.rand() * 1.7,
          color: this.rand() > 0.3 ? '#ff8b1f' : '#ff4726',
          hotColor: '#fff9d1',
        })
      }

      // Billowing volumetric smoke clouds
      const smokeCount = fromPlayer ? 8 : 5
      for (let i = 0; i < smokeCount; i++) {
        if (this.smoke.length >= MAX_SMOKE) this.smoke.shift()
        const ang = this.rand() * Math.PI * 2
        const dist = this.rand() * r * 0.6
        this.smoke.push({
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          vx: Math.cos(ang) * (0.18 + this.rand() * 0.35),
          vy: -0.35 - this.rand() * 0.55,
          r: 4.5 + this.rand() * 5.5,
          vr: 0.18 + this.rand() * 0.16,
          age: 0,
          maxAge: 42 + Math.floor(this.rand() * 30),
          heat: 0.9 + this.rand() * 0.1,
        })
      }
    }

    // Elastic spring score / chain callout popup — strict de-overlap & no duplicate headline spam!
    const nearPopup = this.popups.some(
      (p) => Math.hypot(p.x - x, p.y - y) < 58 || (Math.abs(p.y - y) < 24 && Math.abs(p.x - x) < 92),
    )
    const hasHeadline = this.popups.some(
      (p) => p.text.includes('MEGA') || p.text.includes('CHAIN') || p.text.includes('INFERNO'),
    )
    if (!nearPopup && (fromPlayer || this.blastCountSincePopup >= 3 || this.scoreBurstAccum >= 5500)) {
      const displayVal = Math.max(scoreDelta, this.scoreBurstAccum)
      const showHeadline = !hasHeadline && combo >= 5 && tick - this.lastComboPopupAt > 36
      const text = showHeadline
        ? combo >= 10
          ? 'MEGA BLAST ×10!!'
          : `CHAIN ×${combo}!`
        : displayVal >= 800
          ? `+${Math.round(displayVal).toLocaleString()}`
          : `BOOM ×${combo}!`
      const subtext =
        showHeadline && displayVal >= 1500 ? `+${Math.round(displayVal).toLocaleString()}` : undefined
      this.pushPopup({
        x: Math.max(54, Math.min(BLITZ_W - 54, x)),
        y: Math.max(28, y - 12),
        vy: -0.36,
        text,
        subtext,
        color: combo >= 8 ? '#fff6a8' : combo >= 4 ? '#ffe066' : '#ffd27d',
        glowColor: combo >= 8 ? '#ff4d24' : '#ff8c1a',
        scaleBase: showHeadline ? (combo >= 10 ? 1.24 : 1.1) : 0.96,
        age: 0,
        maxAge: 44,
      })
      if (showHeadline) this.lastComboPopupAt = tick
      this.blastCountSincePopup = 0
      this.scoreBurstAccum = 0
    }
  }

  private spawnComboMilestone(x: number, y: number, combo: number, tick: number): void {
    if (combo < 3 || tick - this.lastComboPopupAt < 32) return
    const hasHeadline = this.popups.some(
      (p) => p.text.includes('MEGA') || p.text.includes('CHAIN') || p.text.includes('INFERNO'),
    )
    if (hasHeadline) return
    const clampedX = Math.max(58, Math.min(BLITZ_W - 58, x))
    const clampedY = Math.max(30, y - 14)
    if (this.popups.some((p) => Math.hypot(p.x - clampedX, p.y - clampedY) < 58)) return
    this.lastComboPopupAt = tick
    const text =
      combo >= 10
        ? 'MEGA BLAST ×10!!'
        : combo >= 7
          ? `INFERNO ×${combo}!`
          : `CHAIN ×${combo}!`
    this.pushPopup({
      x: clampedX,
      y: clampedY,
      vy: -0.34,
      text,
      color: '#fff8c2',
      glowColor: combo >= 8 ? '#ff3b1f' : '#ff991f',
      scaleBase: combo >= 10 ? 1.28 : 1.08,
      age: 0,
      maxAge: 44,
    })
  }

  private spawnDebris(x: number, y: number, matId: number): void {
    const pal = DEBRIS_COLORS[matId]
    if (!pal) return
    const ang = -Math.PI * (0.15 + this.rand() * 0.7) + (this.rand() - 0.5) * 0.9
    const spd = 1.2 + this.rand() * 3.1
    this.debris.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 0.9,
      rot: this.rand() * Math.PI * 2,
      vrot: (this.rand() - 0.5) * 0.42,
      w: 1.6 + this.rand() * 2.4,
      h: 1.1 + this.rand() * 1.6,
      color: pal[0],
      hiColor: pal[1],
      age: 0,
      maxAge: 30 + Math.floor(this.rand() * 26),
    })
  }

  private pushPopup(p: SpringPopup): void {
    if (this.popups.length >= MAX_POPUPS) this.popups.shift()
    this.popups.push(p)
  }

  /** Advance all decoupled VFX particles by 1 frame (60Hz normalized). */
  update(dtScale = 1): void {
    const dt = Math.min(2, Math.max(0.25, dtScale))
    this.screenFlash = Math.max(0, this.screenFlash - 0.032 * dt)

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]
      s.px = s.x
      s.py = s.y
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vx *= Math.pow(0.955, dt)
      s.vy = s.vy * Math.pow(0.96, dt) + 0.11 * dt
      // Bounce off arena floor
      if (s.y > BLITZ_H - 5) {
        s.y = BLITZ_H - 5
        s.vy *= -0.45
        s.vx *= 0.72
      }
      s.age += dt
      if (s.age >= s.maxAge) this.sparks.splice(i, 1)
    }

    // Update smoke plumes
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const sm = this.smoke[i]
      sm.x += sm.vx * dt
      sm.y += sm.vy * dt
      sm.vx *= Math.pow(0.97, dt)
      sm.r += sm.vr * dt
      sm.heat = Math.max(0, sm.heat - 0.028 * dt)
      sm.age += dt
      if (sm.age >= sm.maxAge) this.smoke.splice(i, 1)
    }

    // Update tumbling debris
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vy += 0.16 * dt
      d.vx *= Math.pow(0.985, dt)
      d.rot += d.vrot * dt
      if (d.y > BLITZ_H - 5) {
        d.y = BLITZ_H - 5
        d.vy *= -0.32
        d.vx *= 0.65
        d.vrot *= 0.5
      }
      d.age += dt
      if (d.age >= d.maxAge) this.debris.splice(i, 1)
    }

    // Update shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]
      r.age += dt
      if (r.age >= r.maxAge) this.rings.splice(i, 1)
    }

    // Update light flashes
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i]
      f.age += dt
      if (f.age >= f.maxAge) this.flashes.splice(i, 1)
    }

    // Update spring popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i]
      p.age += dt
      p.y += p.vy * dt
      p.vy *= Math.pow(0.96, dt)
      if (p.age >= p.maxAge) this.popups.splice(i, 1)
    }
  }

  /** Render volumetric smoke & tumbling debris (under additive glow). */
  renderMidLayer(ctx: CanvasRenderingContext2D, stage: StageRect): void {
    const sx = stage.w / BLITZ_W
    const sy = stage.h / BLITZ_H

    // 1. Billowing smoke clouds with warm orange explosion under-lighting
    for (const sm of this.smoke) {
      const t = sm.age / sm.maxAge
      const alpha = Math.sin(Math.min(1, t * 4) * Math.PI * 0.5) * (1 - t) * 0.42
      if (alpha <= 0.01) continue
      const px = stage.x + sm.x * sx
      const py = stage.y + sm.y * sy
      const pr = sm.r * sx
      const grad = ctx.createRadialGradient(px, py + pr * 0.25, pr * 0.1, px, py, pr)
      if (sm.heat > 0.15) {
        const r = Math.round(70 + sm.heat * 180)
        const g = Math.round(52 + sm.heat * 95)
        const b = Math.round(54 + sm.heat * 20)
        grad.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 1.15).toFixed(3)})`)
        grad.addColorStop(0.55, `rgba(48, 42, 46, ${(alpha * 0.78).toFixed(3)})`)
        grad.addColorStop(1, 'rgba(32, 30, 36, 0)')
      } else {
        grad.addColorStop(0, `rgba(58, 56, 66, ${alpha.toFixed(3)})`)
        grad.addColorStop(0.6, `rgba(40, 40, 48, ${(alpha * 0.6).toFixed(3)})`)
        grad.addColorStop(1, 'rgba(28, 28, 36, 0)')
      }
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(px, py, pr, 0, Math.PI * 2)
      ctx.fill()
    }

    // 2. Tumbling wood / stone / crate / metal splinters
    for (const d of this.debris) {
      const t = d.age / d.maxAge
      const alpha = t > 0.7 ? Math.max(0, (1 - t) / 0.3) : 1
      const px = stage.x + d.x * sx
      const py = stage.y + d.y * sy
      const dw = d.w * sx
      const dh = d.h * sy
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(px, py)
      ctx.rotate(d.rot)
      ctx.fillStyle = d.color
      ctx.fillRect(-dw * 0.5, -dh * 0.5, dw, dh)
      ctx.fillStyle = d.hiColor
      ctx.fillRect(-dw * 0.5, -dh * 0.5, dw, dh * 0.42)
      ctx.restore()
    }
  }

  /** Render additive blast light pools, shockwaves, sparks & spring popups. */
  renderTopLayer(ctx: CanvasRenderingContext2D, stage: StageRect, cw: number, ch: number, reducedMotion: boolean): void {
    const sx = stage.w / BLITZ_W
    const sy = stage.h / BLITZ_H

    // 1. Dynamic radial explosion light pools (additive)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (const f of this.flashes) {
      const t = f.age / f.maxAge
      const inv = 1 - t
      const px = stage.x + f.x * sx
      const py = stage.y + f.y * sy
      const pr = f.radius * (0.45 + t * 0.85) * sx
      const grad = ctx.createRadialGradient(px, py, pr * 0.04, px, py, pr)
      grad.addColorStop(0, `rgba(255, 248, 206, ${(inv * inv * 0.62).toFixed(3)})`)
      grad.addColorStop(0.32, `rgba(255, 152, 46, ${(inv * 0.36).toFixed(3)})`)
      grad.addColorStop(1, 'rgba(255, 80, 16, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(px, py, pr, 0, Math.PI * 2)
      ctx.fill()
    }

    // 2. Expanding multi-layered shockwave rings
    for (const r of this.rings) {
      if (r.age < 0) continue
      const t = r.age / r.maxAge
      const easeOut = 1 - Math.pow(1 - t, 3)
      const rad = r.maxR * (0.2 + easeOut * 0.88) * sx
      const px = stage.x + r.x * sx
      const py = stage.y + r.y * sy
      const alpha = Math.max(0, 1 - t)

      // Outer colored shock ring
      ctx.globalAlpha = alpha * 0.82
      ctx.strokeStyle = r.color
      ctx.lineWidth = Math.max(1.5, r.thick * (1 - t * 0.72) * (sx / 2.2))
      ctx.beginPath()
      ctx.arc(px, py, rad, 0, Math.PI * 2)
      ctx.stroke()

      // Crisp incandescent inner rim early in blast
      if (t < 0.45) {
        ctx.globalAlpha = (1 - t / 0.45) * 0.9
        ctx.strokeStyle = r.coreColor
        ctx.lineWidth = Math.max(1, r.thick * 0.48 * (sx / 2.2))
        ctx.beginPath()
        ctx.arc(px, py, rad * 0.92, 0, Math.PI * 2)
        ctx.stroke()
      }
    }

    // 3. Additive glowing sparks with velocity-stretched trails
    ctx.lineCap = 'round'
    for (const s of this.sparks) {
      const t = s.age / s.maxAge
      const alpha = Math.max(0, 1 - t * t)
      const x1 = stage.x + s.x * sx
      const y1 = stage.y + s.y * sy
      const x0 = stage.x + (s.px - s.vx * 0.65) * sx
      const y0 = stage.y + (s.py - s.vy * 0.65) * sy

      ctx.globalAlpha = alpha * 0.95
      ctx.strokeStyle = t < 0.35 ? s.hotColor : s.color
      ctx.lineWidth = Math.max(1.2, s.size * (1 - t * 0.5) * (sx / 2.6))
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.stroke()
    }

    // Subtle warm full-screen impact flash on massive detonations
    if (!reducedMotion && this.screenFlash > 0.01) {
      ctx.globalAlpha = this.screenFlash * 0.28
      ctx.fillStyle = '#ffbe5c'
      ctx.fillRect(0, 0, cw, ch)
    }
    ctx.restore()

    // 4. Canvas-space elastic spring popups (+24,500, CHAIN ×5!, MEGA BLAST ×10!!)
    for (const p of this.popups) {
      const t = p.age / p.maxAge
      // Overshoot spring curve: 0 -> 1.24 -> 1.0
      const spring =
        t < 0.16
          ? (t / 0.16) * 1.24
          : t < 0.3
            ? 1.24 - ((t - 0.16) / 0.14) * 0.24
            : 1.0
      const alpha = t > 0.72 ? Math.max(0, (1 - t) / 0.28) : 1
      const px = stage.x + p.x * sx
      const py = stage.y + p.y * sy
      const fontSize = Math.max(14, Math.round(Math.min(sx, sy) * 5.6 * p.scaleBase))

      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(px, py)
      ctx.scale(spring, spring)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `900 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`

      // Outer warm glow shadow + crisp dark outline for instant legibility over flames
      ctx.lineJoin = 'round'
      ctx.lineWidth = Math.max(4, fontSize * 0.24)
      ctx.strokeStyle = 'rgba(12, 7, 14, 0.92)'
      ctx.strokeText(p.text, 0, 0)

      ctx.shadowColor = p.glowColor
      ctx.shadowBlur = 14
      ctx.fillStyle = p.color
      ctx.fillText(p.text, 0, 0)

      if (p.subtext) {
        ctx.shadowBlur = 6
        const subSize = Math.max(11, Math.round(fontSize * 0.56))
        ctx.font = `800 ${subSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`
        ctx.lineWidth = Math.max(3, subSize * 0.26)
        ctx.strokeStyle = 'rgba(12, 7, 14, 0.92)'
        ctx.strokeText(p.subtext, 0, fontSize * 0.78)
        ctx.fillStyle = '#fff5cc'
        ctx.fillText(p.subtext, 0, fontSize * 0.78)
      }
      ctx.restore()
    }
  }
}
