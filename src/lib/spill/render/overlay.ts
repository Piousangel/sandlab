import type { TargetKind } from '../level/define'
import type { ActionInput } from '../play/input'
import { stampSize, type GateBox } from '../play/input'
import { tilePath } from '../sim/actions'
import { TILE, TW } from '../sim/grid'
import { M } from '../sim/materials'
import type { CellRect } from '../sim/sensors'
import { boardHex, isBackdropTarget } from './canvas'
import type { Fx, Particle } from './fx'
import type { GateWindowState } from '../play/gatewin'

export const SPRITE_MIN = 24
export const BADGE_GAP = 2

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export type Glyph = 'pot' | 'torch' | 'bell' | 'crate' | 'skull'

export function glyphFor(kind: TargetKind): Glyph {
  switch (kind) {
    case 'fill': return 'pot'
    case 'ignite': return 'torch'
    case 'reach': return 'bell'
    case 'protect': return 'crate'
    default: return 'skull'
  }
}

export function spriteBox(r: CellRect, cssPerCell: number, min = SPRITE_MIN): Box {
  const w = Math.max(r.w * cssPerCell, min)
  const h = Math.max(r.h * cssPerCell, min)
  const cx = (r.x + r.w / 2) * cssPerCell
  const cy = (r.y + r.h / 2) * cssPerCell
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

export function badgeBox(r: CellRect, cssPerCell: number, cssW: number, cssH: number, size = SPRITE_MIN + 4): Box {
  const cx = (r.x + r.w / 2) * cssPerCell
  let x = cx - size / 2
  let y = r.y * cssPerCell - size - BADGE_GAP
  if (y < 0) y = (r.y + r.h) * cssPerCell + BADGE_GAP
  x = Math.min(Math.max(0, x), Math.max(0, cssW - size))
  y = Math.min(Math.max(0, y), Math.max(0, cssH - size))
  return { x, y, w: size, h: size }
}

export function tileRectCss(tx: number, ty: number, cssPerCell: number): Box {
  const s = TILE * cssPerCell
  return { x: tx * s, y: ty * s, w: s, h: s }
}

export function actionTiles(a: ActionInput): [number, number][] {
  if (a.verb === 'dig' || a.verb === 'line') return tilePath(a.tx, a.ty, a.tx2, a.ty2)
  if (a.verb === 'drop') {
    const n = stampSize(a.arg ?? 'spark')
    const out: [number, number][] = []
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out.push([a.tx + x, a.ty + y])
    return out
  }
  return []
}

export function ringProgress(t: { progress: number; need: number; latched: boolean }): number {
  if (t.latched) return 1
  if (!(t.need > 0)) return 0
  return Math.min(1, Math.max(0, t.progress / t.need))
}

/** 목표 중심 번쩍임 반경(CSS px) — 짧은 변의 30% */
export function flashRadius(cssW: number, cssH: number): number {
  return Math.max(24, Math.min(cssW, cssH) * 0.3)
}

/** 채움 반짝임 투명도 — age<0(대기)·수명 끝 0, 가운데 1 */
export function sparkAlpha(q: { age: number; life: number }): number {
  if (q.age <= 0 || q.age >= q.life) return 0
  return Math.sin((q.age / q.life) * Math.PI)
}

export function pulse(ms: number): number {
  return 0.5 + 0.5 * Math.sin((ms / 900) * Math.PI * 2)
}

export const LOUPE_SIZE = 112
export const LOUPE_ZOOM = 2.5
export const LOUPE_LIFT = 56

export function loupeBox(px: number, py: number, cssW: number, cssH: number): Box {
  const n = LOUPE_SIZE
  let y = py - LOUPE_LIFT - n
  if (y < 0) y = py + LOUPE_LIFT
  const x = Math.min(Math.max(0, px - n / 2), Math.max(0, cssW - n))
  y = Math.min(Math.max(0, y), Math.max(0, cssH - n))
  return { x, y, w: n, h: n }
}

export function loupeFocus(a: ActionInput, cssPerCell: number): { x: number; y: number } {
  const tiles = actionTiles(a)
  const s = TILE * cssPerCell
  if (!tiles.length) return { x: (a.tx + 0.5) * s, y: (a.ty + 0.5) * s }
  const xs = tiles.map((t) => t[0])
  const ys = tiles.map((t) => t[1])
  return { x: ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * s, y: ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * s }
}

export interface GateLook {
  fill: number
  dim: boolean
}

export function gateLook(win: GateWindowState, running: boolean, ms: number): GateLook {
  if (!running) return { fill: 0.25 + 0.45 * 0.3, dim: false }
  if (win === 'before') return { fill: 0.1, dim: true }
  if (win === 'after') return { fill: 0.25 + 0.45 * 0.3, dim: false }
  return { fill: 0.25 + 0.45 * pulse(ms * 2.2), dim: false }
}

export interface OverlayTarget {
  id: string
  kind: TargetKind
  rect: CellRect
  mat: number
  progress: number
  need: number
  latched: boolean
}

export interface OverlayGem {
  rect: CellRect
  mat: number
  got: boolean
}

export interface OverlayGate {
  box: GateBox
  open: boolean
  tappable: boolean
  win?: GateWindowState
}

export interface OverlayGhost {
  action: ActionInput
  ok: boolean
}

export interface OverlayView {
  timeMs: number
  cssW: number
  cssH: number
  cssPerCell: number
  phase: string
  targets: readonly OverlayTarget[]
  gems: readonly OverlayGem[]
  gates: readonly OverlayGate[]
  ghost: OverlayGhost | null
  oldGhosts: readonly ActionInput[]
  legal: Uint8Array | null
  loupe?: { x: number; y: number; src: CanvasImageSource } | null
  /** 본 층에 목표 셀 영역(backdrop)이 구워졌으면 true — 물 채우기 목표의 점선 사각형을 생략한다(카드 #139) */
  backdrop?: boolean
  /** prefers-reduced-motion — 채움 완료 테두리 빛·반짝임을 생략한다(카드 #152) */
  reduced?: boolean
}

const OK = 'rgba(238,241,246,0.55)'
const BAD = 'rgba(255,72,64,0.62)'
const SKULL = '#ff4a3d'

/** 목표 재료의 보드 표시색(BOARD_COLOR, #153) — 재료가 없는 목표는 물. 차오름·완료가 보드 위 재료와 같은 색으로 읽힌다 */
function matColor(m: number): string {
  return boardHex(m === 0 ? M.water : m)
}

/** 완료 표시 색 — 한 목표의 완료에 쓰는 모든 색(카드 #155). 차오름 색 한 가지: 초록 완료선·흰 섞인 빛·회백색 후광 없음 */
export interface CompleteLook {
  /** 덮개 배지 진행 링(완료 = 한 바퀴) */
  badgeRing: string
  /** 배지 안 그릇 글리프 */
  badgeGlyph: string
  /** 채움 완료 테두리(빛이 잦아든 뒤 남는 선) */
  latchedStroke: string
  /** reduced-motion 완료 테두리(빛 없이 바로 이 선) */
  reducedStroke: string
  /** 클리어 순간 목표 중심 후광(fx.clear 번쩍임 색) */
  halo: string
  /** 테두리 빛(후광 번짐·선) */
  rim: string
}

export function completeLook(mat: number): CompleteLook {
  const c = matColor(mat)
  return { badgeRing: c, badgeGlyph: c, latchedStroke: c, reducedStroke: c, halo: c, rim: c }
}

/** '#RRGGBB' → 같은 색의 rgba(투명도 a) — 후광 바깥을 흰·회색 쪽이 아니라 같은 색 그대로 투명하게(카드 #155 혹평 '회청색 안개') */
export function hexAlpha(hex: string, a: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return `rgba(255,255,255,${a})`
  const n = parseInt(m[1], 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

/** 완료 테두리 = 위가 열린 그릇(U) — 물이 rect 꼭대기까지 차지 않아도 윗변이 수면 위에 가로선으로 뜨지 않게(카드 #155) */
function vesselPath(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x, y + h)
  c.lineTo(x + w, y + h)
  c.lineTo(x + w, y)
}

/** 셀 영역이 목표를 그리고 있으면 덮개의 점선 사각형은 그리지 않는다. 채움 완료(latched) 실선은 그대로 */
export function skipTargetStroke(t: { kind: TargetKind; mat: number; latched: boolean }, backdrop: boolean | undefined): boolean {
  return !!backdrop && !t.latched && isBackdropTarget(t)
}

export class OverlayRenderer {
  private ctx: CanvasRenderingContext2D
  private dpr = 1

  constructor(readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2d context unavailable')
    this.ctx = ctx
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    this.dpr = dpr > 0 ? dpr : 1
    const w = Math.max(1, Math.round(cssW * this.dpr))
    const h = Math.max(1, Math.round(cssH * this.dpr))
    if (this.canvas.width !== w) this.canvas.width = w
    if (this.canvas.height !== h) this.canvas.height = h
    this.canvas.style.width = `${cssW}px`
    this.canvas.style.height = `${cssH}px`
  }

  draw(v: OverlayView, fx: Fx | null): void {
    const c = this.ctx
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, v.cssW, v.cssH)
    if (v.legal) this.drawLegal(v)
    for (const a of v.oldGhosts) this.drawTiles(actionTiles(a), v.cssPerCell, 'rgba(160,190,255,0.22)', true)
    for (const g of v.gems) this.drawGem(g, v)
    if (fx) fx.trackTargets(v.targets.filter((t) => t.kind !== 'bad'), { reduced: !!v.reduced, muted: false })
    for (const t of v.targets) this.drawTarget(t, v, fx)
    for (const g of v.gates) this.drawGate(g, v)
    if (v.ghost) this.drawTiles(actionTiles(v.ghost.action), v.cssPerCell, v.ghost.ok ? OK : BAD, false)
    if (v.ghost && v.loupe) this.drawLoupe(v, v.ghost, v.loupe)
    if (fx) this.drawFx(fx, v)
  }

  private drawLoupe(v: OverlayView, g: OverlayGhost, l: { x: number; y: number; src: CanvasImageSource }): void {
    const c = this.ctx
    const b = loupeBox(l.x, l.y, v.cssW, v.cssH)
    const f = loupeFocus(g.action, v.cssPerCell)
    const r = 14
    c.save()
    c.beginPath()
    if (typeof c.roundRect === 'function') c.roundRect(b.x, b.y, b.w, b.h, r)
    else c.rect(b.x, b.y, b.w, b.h)
    c.fillStyle = '#07090D'
    c.fill()
    c.clip()
    c.translate(b.x + b.w / 2, b.y + b.h / 2)
    c.scale(LOUPE_ZOOM, LOUPE_ZOOM)
    c.translate(-f.x, -f.y)
    c.imageSmoothingEnabled = false
    c.drawImage(l.src, 0, 0, v.cssW, v.cssH)
    this.drawTiles(actionTiles(g.action), v.cssPerCell, g.ok ? 'rgba(238,241,246,0.7)' : BAD, false)
    c.restore()
    c.save()
    c.beginPath()
    if (typeof c.roundRect === 'function') c.roundRect(b.x, b.y, b.w, b.h, r)
    else c.rect(b.x, b.y, b.w, b.h)
    c.lineWidth = 2
    c.strokeStyle = g.ok ? 'rgba(238,241,246,0.85)' : '#ff4a3d'
    c.stroke()
    c.restore()
  }

  private drawLegal(v: OverlayView): void {
    const c = this.ctx
    const m = v.legal!
    const s = TILE * v.cssPerCell
    c.fillStyle = 'rgba(245,166,35,0.09)'
    for (let i = 0; i < m.length; i++) {
      if (!m[i]) continue
      const tx = i % TW
      const ty = (i - tx) / TW
      c.fillRect(tx * s + 0.5, ty * s + 0.5, s - 1, s - 1)
    }
  }

  private drawTiles(tiles: [number, number][], cpc: number, color: string, dashed: boolean): void {
    const c = this.ctx
    const s = TILE * cpc
    c.save()
    if (dashed) {
      c.strokeStyle = color
      c.setLineDash([3, 3])
      c.lineWidth = 1
      for (const [tx, ty] of tiles) c.strokeRect(tx * s + 0.5, ty * s + 0.5, s - 1, s - 1)
    } else {
      c.fillStyle = color
      for (const [tx, ty] of tiles) c.fillRect(tx * s, ty * s, s, s)
    }
    c.restore()
  }

  private drawGem(g: OverlayGem, v: OverlayView): void {
    if (g.got) return
    const c = this.ctx
    const b = spriteBox(g.rect, v.cssPerCell)
    const cx = b.x + b.w / 2
    const cy = b.y + b.h / 2
    const r = Math.min(b.w, b.h) / 2 - 2
    const p = pulse(v.timeMs + 300)
    c.save()
    c.globalAlpha = 0.75 + 0.25 * p
    c.beginPath()
    c.moveTo(cx, cy - r)
    c.lineTo(cx + r * 0.8, cy - r * 0.2)
    c.lineTo(cx, cy + r)
    c.lineTo(cx - r * 0.8, cy - r * 0.2)
    c.closePath()
    c.fillStyle = 'rgba(127,240,255,0.28)'
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = '#7ff0ff'
    c.stroke()
    c.beginPath()
    c.moveTo(cx - r * 0.8, cy - r * 0.2)
    c.lineTo(cx + r * 0.8, cy - r * 0.2)
    c.lineWidth = 1
    c.stroke()
    c.restore()
  }

  /** 채움 완료 순간 테두리 빛 — 완료색(보드 물색) 한 가지로 번지고, rect 안은 같은 색으로 옅게 밝힌다 */
  private drawRim(t: OverlayTarget, v: OverlayView, g: number): void {
    const c = this.ctx
    const cpc = v.cssPerCell
    const color = completeLook(t.mat).rim
    const x = t.rect.x * cpc
    const y = t.rect.y * cpc
    const w = t.rect.w * cpc
    const h = t.rect.h * cpc
    const grow = 3 * g
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = 0.3 * g
    c.fillStyle = color
    c.fillRect(x, y, w, h)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = Math.min(1, g)
    c.shadowColor = color
    c.shadowBlur = 10 + 22 * g
    c.strokeStyle = color
    c.lineWidth = 2.5 + 2.5 * g
    c.lineJoin = 'round'
    vesselPath(c, x - grow, y, w + grow * 2, h + grow)
    c.stroke()
    c.stroke()
    c.restore()
  }

  private drawTarget(t: OverlayTarget, v: OverlayView, fx: Fx | null = null): void {
    const c = this.ctx
    const cpc = v.cssPerCell
    const bad = t.kind === 'bad'
    const look = completeLook(t.mat)
    const done = v.reduced ? look.reducedStroke : look.latchedStroke
    const color = bad ? SKULL : t.latched ? done : matColor(t.mat)
    const p = t.latched ? 1 : pulse(v.timeMs)
    const glow = fx && t.latched && !bad ? fx.rimGlow(t.id) : 0
    if (skipTargetStroke(t, v.backdrop)) {
      const b = badgeBox(t.rect, cpc, v.cssW, v.cssH)
      this.drawBadge(b, glyphFor(t.kind), color, ringProgress(t), false, look)
      return
    }
    c.save()
    c.lineWidth = t.latched ? 3 : 1.5
    c.strokeStyle = color
    // 테두리 빛이 잦아드는 만큼 완료선이 같은 색으로 이어받는다 — 빛과 선이 한 색이라 바뀌는 순간이 보이지 않는다
    c.globalAlpha = t.latched ? 0.9 * (1 - Math.min(1, glow)) : 0.45 + 0.45 * p
    const rx = t.rect.x * cpc + 0.75
    const ry = t.rect.y * cpc + 0.75
    const rw = t.rect.w * cpc - 1.5
    const rh = t.rect.h * cpc - 1.5
    if (t.latched && !bad) {
      // 물과 같은 색이라 rect 안쪽에 그리면 물에 묻힌다 — 바깥으로 1.5px 내어 비커 벽(회색) 위에 얹는다(reduced에서도 완료가 읽히게)
      c.lineJoin = 'round'
      vesselPath(c, rx - 1.5, ry, rw + 3, rh + 1.5)
      c.stroke()
    } else {
      if (!t.latched) c.setLineDash([4, 3])
      c.strokeRect(rx, ry, rw, rh)
    }
    c.restore()
    if (glow > 0) this.drawRim(t, v, glow)
    const b = badgeBox(t.rect, cpc, v.cssW, v.cssH)
    this.drawBadge(b, glyphFor(t.kind), color, bad ? 0 : ringProgress(t), t.latched && !bad, look)
  }

  private drawBadge(b: Box, glyph: Glyph, color: string, frac: number, done: boolean, look: CompleteLook): void {
    const c = this.ctx
    const cx = b.x + b.w / 2
    const cy = b.y + b.h / 2
    const r = b.w / 2
    c.save()
    c.beginPath()
    c.arc(cx, cy, r - 1, 0, Math.PI * 2)
    c.fillStyle = 'rgba(7,9,13,0.72)'
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = 'rgba(255,255,255,0.14)'
    c.stroke()
    if (frac > 0) {
      c.beginPath()
      c.arc(cx, cy, r - 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac)
      c.strokeStyle = done ? look.badgeRing : color
      c.lineWidth = 3
      c.stroke()
    }
    c.fillStyle = done ? look.badgeGlyph : color
    c.strokeStyle = done ? look.badgeGlyph : color
    c.lineWidth = 1.6
    const k = r * 0.5
    switch (glyph) {
      case 'pot':
        c.beginPath()
        c.moveTo(cx - k, cy - k * 0.6)
        c.lineTo(cx - k * 0.8, cy + k * 0.8)
        c.lineTo(cx + k * 0.8, cy + k * 0.8)
        c.lineTo(cx + k, cy - k * 0.6)
        c.stroke()
        break
      case 'torch':
        c.beginPath()
        c.moveTo(cx, cy - k)
        c.quadraticCurveTo(cx + k * 0.8, cy, cx, cy + k * 0.4)
        c.quadraticCurveTo(cx - k * 0.8, cy, cx, cy - k)
        c.fill()
        c.fillRect(cx - 1, cy + k * 0.4, 2, k * 0.6)
        break
      case 'bell':
        c.beginPath()
        c.moveTo(cx - k * 0.8, cy + k * 0.5)
        c.quadraticCurveTo(cx - k * 0.7, cy - k, cx, cy - k)
        c.quadraticCurveTo(cx + k * 0.7, cy - k, cx + k * 0.8, cy + k * 0.5)
        c.closePath()
        c.fill()
        c.beginPath()
        c.arc(cx, cy + k * 0.75, k * 0.18, 0, Math.PI * 2)
        c.fill()
        break
      case 'crate':
        c.strokeRect(cx - k * 0.75, cy - k * 0.75, k * 1.5, k * 1.5)
        c.beginPath()
        c.moveTo(cx - k * 0.75, cy - k * 0.75)
        c.lineTo(cx + k * 0.75, cy + k * 0.75)
        c.stroke()
        break
      case 'skull':
        c.beginPath()
        c.arc(cx, cy - k * 0.15, k * 0.75, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = 'rgba(7,9,13,0.9)'
        c.beginPath()
        c.arc(cx - k * 0.3, cy - k * 0.2, k * 0.18, 0, Math.PI * 2)
        c.arc(cx + k * 0.3, cy - k * 0.2, k * 0.18, 0, Math.PI * 2)
        c.fill()
        break
    }
    if (done) {
      c.strokeStyle = '#07090D'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(cx + r * 0.25, cy + r * 0.45)
      c.lineTo(cx + r * 0.42, cy + r * 0.62)
      c.lineTo(cx + r * 0.75, cy + r * 0.25)
      c.stroke()
    }
    c.restore()
  }

  private drawGate(g: OverlayGate, v: OverlayView): void {
    if (g.open || !g.tappable || g.box.w === 0) return
    const c = this.ctx
    const cpc = v.cssPerCell
    const cx = (g.box.x + g.box.w / 2) * cpc
    const cy = (g.box.y + g.box.h / 2) * cpc
    const look = gateLook(g.win ?? 'always', v.phase === 'run' || v.phase === 'paused', v.timeMs)
    c.save()
    c.beginPath()
    c.arc(cx, cy, 13, 0, Math.PI * 2)
    c.fillStyle = `rgba(201,162,39,${look.fill})`
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = look.dim ? 'rgba(255,213,74,0.4)' : '#ffd54a'
    c.stroke()
    c.fillStyle = '#07090D'
    c.beginPath()
    c.moveTo(cx + 2, cy - 8)
    c.lineTo(cx - 4, cy + 1)
    c.lineTo(cx, cy + 1)
    c.lineTo(cx - 2, cy + 8)
    c.lineTo(cx + 4, cy - 1)
    c.lineTo(cx, cy - 1)
    c.closePath()
    c.fill()
    c.restore()
  }

  /** 채움 반짝임 — 십자 별, 나타났다 사라진다(sin 봉투). age<0은 아직 대기 */
  private drawSpark(q: Particle, cpc: number): void {
    const a = sparkAlpha(q)
    if (a <= 0) return
    const c = this.ctx
    const cx = q.x * cpc
    const cy = q.y * cpc
    const r = q.size * cpc * (0.6 + 0.4 * a)
    c.globalAlpha = a
    c.fillStyle = q.color
    c.fillRect(cx - r, cy - 0.75, r * 2, 1.5)
    c.fillRect(cx - 0.75, cy - r, 1.5, r * 2)
    c.fillRect(cx - 1, cy - 1, 2, 2)
  }

  private drawFx(fx: Fx, v: OverlayView): void {
    const c = this.ctx
    const cpc = v.cssPerCell
    c.save()
    for (const q of fx.particles) {
      if (q.spark) {
        this.drawSpark(q, cpc)
        continue
      }
      c.globalAlpha = Math.max(0, 1 - q.age / q.life)
      c.fillStyle = q.color
      const s = q.size * cpc
      c.fillRect(q.x * cpc - s / 2, q.y * cpc - s / 2, s, s)
    }
    c.globalAlpha = 1
    const a = fx.flashAlpha()
    if (a > 0) {
      const at = fx.flashAt()
      c.globalAlpha = Math.min(1, a)
      if (at) {
        // 목표 주변만 번쩍 — 화면 전체를 바래게 해 테두리 빛을 덮지 않게(카드 #152 G4 지적)
        const cx = at.x * cpc
        const cy = at.y * cpc
        const r = flashRadius(v.cssW, v.cssH)
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, r)
        g.addColorStop(0, fx.flashColor())
        g.addColorStop(1, hexAlpha(fx.flashColor(), 0))
        c.fillStyle = g
        c.fillRect(cx - r, cy - r, r * 2, r * 2)
      } else {
        c.fillStyle = fx.flashColor()
        c.fillRect(0, 0, v.cssW, v.cssH)
      }
    }
    c.restore()
  }
}
