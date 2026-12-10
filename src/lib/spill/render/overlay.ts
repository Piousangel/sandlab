import type { TargetKind } from '../level/define'
import type { ActionInput } from '../play/input'
import { stampSize, type GateBox } from '../play/input'
import { tilePath } from '../sim/actions'
import { TILE, TW } from '../sim/grid'
import { M } from '../sim/materials'
import type { CellRect } from '../sim/sensors'
import { boardHex, boardStyle, isBackdropTarget, isLayeredStyle } from './canvas'
import { GEM_COLOR, GEM_FACETS, POT_COLOR } from './board'
import { POT2 } from './terrain'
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

/** v2 냄비 표식 — 지름 SPRITE_MIN, 가운데 위. 테 윗선보다 1셀 더 위에 떠서 열린 입구·양쪽 테를 가리지 않는다(카드 #198, 좌우 대칭) */
export function rimBadgeBox(r: CellRect, cssPerCell: number, cssW: number, cssH: number): Box {
  const size = SPRITE_MIN
  const cx = (r.x + r.w / 2) * cssPerCell
  const x = Math.min(Math.max(0, cx - size / 2), Math.max(0, cssW - size))
  const y = Math.min(Math.max(0, (r.y - POT2.rimH - 1) * cssPerCell - size), Math.max(0, cssH - size))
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

/**
 * v1 냄비(카드 #183) — 물 채우기 목표 rect를 감싸는 그릇 실루엣(기기 해상도 벡터). CSS px.
 * 벽 두께 ≥ 3, 입구 테 높이 ≥ 3(390에서 셀 ≈ 2.1px이라 셀 단위로는 테가 안 보인다), 테는 몸통보다 양옆으로 `lip`만큼 넓다.
 */
export interface PotGeom { body: Box; wall: number; rim: Box; lip: number; radius: number }
export function potGeom(r: CellRect, cssPerCell: number): PotGeom {
  const wall = Math.max(3, Math.round(cssPerCell * 1.6 * 2) / 2)
  const rimH = Math.max(4, Math.round(cssPerCell * 2.2 * 2) / 2)
  const lip = Math.max(1.5, Math.round(cssPerCell * 0.7 * 2) / 2)
  const x = r.x * cssPerCell, y = r.y * cssPerCell, w = r.w * cssPerCell, h = r.h * cssPerCell
  const body = { x: x - wall, y, w: w + wall * 2, h: h + wall }
  const rim = { x: body.x - lip, y: y - rimH, w: body.w + lip * 2, h: rimH }
  return { body, wall, rim, lip, radius: Math.min(10, h / 2.5) }
}

/** v1 보석(카드 #183) — 스프라이트 상자를 꽉 채운 브릴리언트 컷 옆모습. 높이 = 상자 높이(≥ 24 CSS px) */
export function gemPoints(b: Box): { table: [number, number][]; girdleY: number; tip: [number, number]; cx: number; r: number } {
  const cx = b.x + b.w / 2
  const r = Math.min(b.w, b.h) / 2
  const top = b.y + b.h / 2 - r
  const girdleY = top + r * 0.62
  return {
    table: [[cx - r * 0.55, top], [cx + r * 0.55, top], [cx + r, girdleY], [cx - r, girdleY]],
    girdleY,
    tip: [cx, top + r * 2],
    cx,
    r,
  }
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
  /** src: 확대경이 그릴 보드 층(아래 → 위). 겹침 모드(v2)는 [지형 층, 셀 층] */
  loupe?: { x: number; y: number; src: CanvasImageSource | readonly CanvasImageSource[] } | null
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
    const st = boardStyle()
    const v1 = st !== 'classic'
    // v1 냄비는 덮개 벡터, v2 냄비는 지형 층에 박혀 구워진다(terrain.ts)
    if (st === 'v1') for (const t of v.targets) if (isBackdropTarget(t)) this.drawPot(t, v)
    for (const g of v.gems) if (v1) this.drawGemV1(g, v); else this.drawGem(g, v)
    if (fx) fx.trackTargets(v.targets.filter((t) => t.kind !== 'bad'), { reduced: !!v.reduced, muted: false })
    for (const t of v.targets) this.drawTarget(t, v, fx)
    for (const g of v.gates) this.drawGate(g, v)
    if (v.ghost) this.drawTiles(actionTiles(v.ghost.action), v.cssPerCell, v.ghost.ok ? OK : BAD, false)
    if (v.ghost && v.loupe) this.drawLoupe(v, v.ghost, v.loupe)
    if (fx) this.drawFx(fx, v)
  }

  private drawLoupe(v: OverlayView, g: OverlayGhost, l: { x: number; y: number; src: CanvasImageSource | readonly CanvasImageSource[] }): void {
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
    for (const src of Array.isArray(l.src) ? l.src : [l.src]) c.drawImage(src, 0, 0, v.cssW, v.cssH)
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

  /** v1 냄비: 도자기 그릇 실루엣(몸통 벽·바닥 + 넓은 입구 테). rect 안쪽(물이 차는 자리)은 칠하지 않는다 */
  private drawPot(t: OverlayTarget, v: OverlayView): void {
    const c = this.ctx
    const g = potGeom(t.rect, v.cssPerCell)
    const { body, wall, rim, radius } = g
    const ix = body.x + wall, iw = body.w - wall * 2, ih = body.h - wall
    const ink = 'rgba(28,16,12,0.9)'
    c.save()
    // 바닥 그림자
    c.fillStyle = 'rgba(0,0,0,0.28)'
    c.beginPath()
    c.ellipse(body.x + body.w / 2, body.y + body.h + 1.5, body.w / 2 + 2, 3, 0, 0, Math.PI * 2)
    c.fill()
    // 몸통 = 바깥 둥근 U에서 안쪽 rect를 뺀 띠(evenodd)
    c.beginPath()
    if (typeof c.roundRect === 'function') c.roundRect(body.x, body.y, body.w, body.h, [0, 0, radius + wall, radius + wall])
    else c.rect(body.x, body.y, body.w, body.h)
    c.rect(ix, body.y, iw, ih)
    const grad = c.createLinearGradient(body.x, 0, body.x + body.w, 0)
    grad.addColorStop(0, '#FFFFFF')
    grad.addColorStop(0.18, POT_COLOR)
    grad.addColorStop(0.75, '#D9CFC0')
    grad.addColorStop(1, '#A89C8C')
    c.fillStyle = grad
    c.fill('evenodd')
    c.lineWidth = 1.25
    c.strokeStyle = ink
    c.stroke()
    // 입구 테: 몸통보다 넓은 둥근 띠, 윗면 밝은 선
    c.beginPath()
    if (typeof c.roundRect === 'function') c.roundRect(rim.x, rim.y, rim.w, rim.h, rim.h / 2)
    else c.rect(rim.x, rim.y, rim.w, rim.h)
    const rg = c.createLinearGradient(0, rim.y, 0, rim.y + rim.h)
    rg.addColorStop(0, '#FFFFFF')
    rg.addColorStop(0.45, POT_COLOR)
    rg.addColorStop(1, '#B9AD9C')
    c.fillStyle = rg
    c.fill()
    c.stroke()
    c.restore()
  }

  /** v1 보석: 루비 브릴리언트 컷, 면 채움(윗면 밝게·왼쪽 밝게·오른쪽 어둡게) + 어두운 윤곽 + 반짝임 */
  private drawGemV1(g: OverlayGem, v: OverlayView): void {
    if (g.got) return
    const c = this.ctx
    const b = spriteBox(g.rect, v.cssPerCell)
    const { table, girdleY, tip, cx, r } = gemPoints(b)
    const p = pulse(v.timeMs + 300)
    c.save()
    // 뒤 후광(같은 색, 옅게) — 어두운 배경에서 먼저 눈에 띄게
    const halo = c.createRadialGradient(cx, girdleY, 0, cx, girdleY, r * 1.6)
    halo.addColorStop(0, hexAlpha(GEM_COLOR, 0.32 + 0.12 * p))
    halo.addColorStop(1, hexAlpha(GEM_COLOR, 0))
    c.fillStyle = halo
    c.fillRect(cx - r * 1.6, girdleY - r * 1.6, r * 3.2, r * 3.2)
    const [tl, tr, gr, gl] = table
    const poly = (pts: [number, number][], fill: string) => {
      c.beginPath()
      c.moveTo(pts[0][0], pts[0][1])
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1])
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    // 아래(파빌리온) 왼쪽 밝게·오른쪽 어둡게, 윗면(크라운) 밝게, 테이블 가장 밝게
    poly([gl, [cx, girdleY], tip], GEM_COLOR)
    poly([[cx, girdleY], gr, tip], GEM_FACETS.shade)
    poly([gl, gr, tr, tl], GEM_FACETS.crown)
    poly([[cx - r * 0.3, tl[1]], [cx + r * 0.3, tl[1]], [cx + r * 0.42, girdleY], [cx - r * 0.42, girdleY]], GEM_FACETS.table)
    // 윤곽
    c.beginPath()
    c.moveTo(tl[0], tl[1]); c.lineTo(tr[0], tr[1]); c.lineTo(gr[0], gr[1]); c.lineTo(tip[0], tip[1]); c.lineTo(gl[0], gl[1]); c.closePath()
    c.lineWidth = 1.5
    c.lineJoin = 'round'
    c.strokeStyle = GEM_FACETS.ink
    c.stroke()
    c.beginPath()
    c.moveTo(gl[0], gl[1]); c.lineTo(gr[0], gr[1])
    c.lineWidth = 1
    c.strokeStyle = 'rgba(58,15,26,0.55)'
    c.stroke()
    // 반짝임(왼쪽 위 별) — 펄스로 숨쉬듯
    c.globalAlpha = 0.55 + 0.45 * p
    c.fillStyle = '#FFFFFF'
    const sx = cx - r * 0.38, sy = tl[1] + r * 0.28, s = r * 0.22
    c.fillRect(sx - s, sy - 0.75, s * 2, 1.5)
    c.fillRect(sx - 0.75, sy - s, 1.5, s * 2)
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
      // v2: 냄비 테에 붙인 작은 표식(위에 뜬 원 배지는 스티커로 읽혔다 — 혹평 R1·R2)
      const b = isLayeredStyle() ? rimBadgeBox(t.rect, cpc, v.cssW, v.cssH) : badgeBox(t.rect, cpc, v.cssW, v.cssH)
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
    const v1 = boardStyle() !== 'classic'
    c.beginPath()
    c.arc(cx, cy, r - 1, 0, Math.PI * 2)
    // v1: 냄비와 같은 도자기 크림 원판(혹평 r1 '검은 원 배지가 스티커') — 글리프·링은 물색 그대로
    c.fillStyle = v1 ? 'rgba(243,238,230,0.94)' : 'rgba(7,9,13,0.72)'
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = v1 ? 'rgba(40,26,20,0.55)' : 'rgba(255,255,255,0.14)'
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
        if (boardStyle() !== 'classic') {
          // 채운 그릇 실루엣: 넓은 입구 테 + 둥근 몸통
          c.beginPath()
          if (typeof c.roundRect === 'function') c.roundRect(cx - k * 1.05, cy - k * 0.72, k * 2.1, k * 0.38, k * 0.19)
          else c.rect(cx - k * 1.05, cy - k * 0.72, k * 2.1, k * 0.38)
          c.fill()
          c.beginPath()
          c.moveTo(cx - k * 0.82, cy - k * 0.36)
          c.lineTo(cx + k * 0.82, cy - k * 0.36)
          c.quadraticCurveTo(cx + k * 0.86, cy + k * 0.82, cx, cy + k * 0.82)
          c.quadraticCurveTo(cx - k * 0.86, cy + k * 0.82, cx - k * 0.82, cy - k * 0.36)
          c.fill()
          break
        }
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
