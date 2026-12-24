/**
 * Sandlab Blitz — High-contrast 16:9 Canvas 2D Renderer.
 * Renders the 320x180 cellular automata grid with subtle material grain,
 * burning ember tint, shockwave rings, placed trigger markers, and score popups.
 */
import { BLITZ_H, BLITZ_W, type BlitzEngine, type PlacedDrop } from './engine'
import { BM, BURN_TICKS, MAT_RGBA, TOOL_BY_ID } from './materials'

/** Precompute subtle grain variants (+/- brightness) per cell index for tactile sand/stone look. */
const GRAIN = new Int8Array(BLITZ_W * BLITZ_H)
for (let y = 0; y < BLITZ_H; y++) {
  for (let x = 0; x < BLITZ_W; x++) {
    const h = ((x * 73856093) ^ (y * 19349663)) & 15
    GRAIN[y * BLITZ_W + x] = h - 7
  }
}

function packModulated(rgba: number, delta: number): number {
  const r = Math.max(0, Math.min(255, (rgba & 0xff) + delta))
  const g = Math.max(0, Math.min(255, ((rgba >>> 8) & 0xff) + delta))
  const b = Math.max(0, Math.min(255, ((rgba >>> 16) & 0xff) + delta))
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
}

export class BlitzRenderer {
  private offscreen: HTMLCanvasElement
  private offCtx: CanvasRenderingContext2D
  private imgData: ImageData
  private buf32: Uint32Array

  constructor() {
    this.offscreen = document.createElement('canvas')
    this.offscreen.width = BLITZ_W
    this.offscreen.height = BLITZ_H
    const ctx = this.offscreen.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('Could not initialize 2D offscreen canvas')
    this.offCtx = ctx
    this.imgData = ctx.createImageData(BLITZ_W, BLITZ_H)
    this.buf32 = new Uint32Array(this.imgData.data.buffer)
  }

  render(
    canvas: HTMLCanvasElement,
    engine: BlitzEngine,
    opts: {
      phase: 'plan' | 'running' | 'finished'
      drops: readonly PlacedDrop[]
      hover?: { x: number; y: number; tool: PlacedDrop['tool'] } | null
      reducedMotion: boolean
      nowMs: number
    },
  ): void {
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const mat = engine.mat
    const life = engine.life
    const buf = this.buf32
    const tick = engine.tick

    for (let i = 0; i < buf.length; i++) {
      const m = mat[i]
      if (m === BM.empty) {
        // Subtle dark lab gradient background
        const y = (i / BLITZ_W) | 0
        const bg = 9 + ((y * 12) / BLITZ_H) | 0
        buf[i] = ((255 << 24) | ((bg + 6) << 16) | ((bg + 2) << 8) | bg) >>> 0
        continue
      }
      if (BURN_TICKS[m] > 0 && life[i] > 0) {
        // Glowing ember orange for burning wood/plank/fuse/crate
        const flicker = ((tick + i) & 3) * 14
        const r = Math.min(255, 235 + flicker)
        const g = Math.min(255, 92 + flicker * 2)
        const b = 18
        buf[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
        continue
      }
      const base = MAT_RGBA[m]
      if (m === BM.fire || m === BM.spark || m === BM.lava || m === BM.acid) {
        const pulse = (((tick * 7 + i * 13) & 15) - 6) * 2
        buf[i] = packModulated(base, pulse)
      } else {
        buf[i] = packModulated(base, GRAIN[i])
      }
    }

    this.offCtx.putImageData(this.imgData, 0, 0)

    const cw = canvas.width
    const ch = canvas.height
    ctx.save()
    ctx.fillStyle = '#07090D'
    ctx.fillRect(0, 0, cw, ch)

    // Subtle screen shake (disabled under prefers-reduced-motion)
    if (!opts.reducedMotion && engine.shake > 0.02) {
      const mag = engine.shake * Math.min(cw, ch) * 0.016
      const sx = Math.sin(opts.nowMs * 0.07) * mag
      const sy = Math.cos(opts.nowMs * 0.09) * mag
      ctx.translate(sx, sy)
    }

    ctx.imageSmoothingEnabled = false
    ctx.drawImage(this.offscreen, 0, 0, cw, ch)

    const scaleX = cw / BLITZ_W
    const scaleY = ch / BLITZ_H

    // Shockwave & burst glow rings
    for (const b of engine.bursts) {
      const t = b.age / b.maxAge
      const r = b.radius * (0.35 + t * 1.15) * scaleX
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - t) * 0.78
      ctx.strokeStyle = b.color
      ctx.lineWidth = Math.max(2, (1 - t) * 4 * (scaleX / 2))
      ctx.beginPath()
      ctx.arc(b.x * scaleX, b.y * scaleY, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    // Placed drop markers in plan phase
    if (opts.phase === 'plan') {
      const pulse = opts.reducedMotion ? 1 : 0.9 + Math.sin(opts.nowMs * 0.008) * 0.12
      opts.drops.forEach((d, idx) => {
        const tool = TOOL_BY_ID[d.tool]
        const px = d.x * scaleX
        const py = d.y * scaleY
        const r = tool.radius * scaleX * pulse
        ctx.save()
        ctx.fillStyle = tool.color
        ctx.globalAlpha = 0.24
        ctx.beginPath()
        ctx.arc(px, py, r, 0, Math.PI * 2)
        ctx.fill()

        ctx.globalAlpha = 0.95
        ctx.strokeStyle = tool.accent
        ctx.lineWidth = Math.max(2, scaleX * 0.7)
        ctx.beginPath()
        ctx.arc(px, py, r, 0, Math.PI * 2)
        ctx.stroke()

        // Drop number badge
        ctx.fillStyle = '#07090D'
        ctx.beginPath()
        ctx.arc(px, py, Math.max(9, scaleX * 3.8), 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = tool.color
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = '#FFFFFF'
        ctx.font = `700 ${Math.max(11, Math.round(scaleX * 4))}px ui-sans-serif, system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(idx + 1), px, py + 0.5)
        ctx.restore()
      })

      // Live cursor preview
      if (opts.hover) {
        const tool = TOOL_BY_ID[opts.hover.tool]
        const px = opts.hover.x * scaleX
        const py = opts.hover.y * scaleY
        const r = tool.radius * scaleX
        ctx.save()
        ctx.strokeStyle = tool.color
        ctx.globalAlpha = 0.75
        ctx.setLineDash([5, 4])
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(px, py, r, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
    }

    // Floating score / combo popups
    for (const p of engine.popups) {
      const t = p.age / p.maxAge
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - t * t)
      ctx.font = `800 ${Math.max(13, Math.round(scaleX * 5.2))}px ui-sans-serif, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(7, 9, 13, 0.82)'
      ctx.fillText(p.text, p.x * scaleX + 1.5, p.y * scaleY + 1.5)
      ctx.fillStyle = p.color
      ctx.fillText(p.text, p.x * scaleX, p.y * scaleY)
      ctx.restore()
    }

    ctx.restore()
  }
}
