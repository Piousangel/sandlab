/**
 * Sandlab 3.0 — 1200×675 Cream Parchment & Wax-Seal Trophy Card PNG,
 * Wordle-Grade Emoji Trophy, and 3s VP9/VP8 WebM Clip Recorder.
 */

import { TOTAL_ELEMENTS } from './elements'
import type { StudioMode } from './seed'

export const DIORAMA_NAMES = ['Volcano Terrarium', 'Optics & Fuse Lab', 'Firefly Sanctuary'] as const

export function getUtcDateStr(): string {
  const d = new Date()
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

export interface TrophyContext {
  mode: StudioMode
  dioramaIdx: number
  puzzleIdx: number
  puzzleTitle: string
  puzzleSolved: boolean
  puzzleElapsedSec: number
  discoveredCount: number
}

export function formatEmojiTrophy(ctx: TrophyContext): string {
  const dateStr = getUtcDateStr()
  const disc = ctx.discoveredCount
  const filled = Math.min(5, Math.ceil((disc / TOTAL_ELEMENTS) * 5))
  const bars = '🟨'.repeat(filled) + '⬜'.repeat(Math.max(0, 5 - filled))
  if (ctx.mode === 'daily') {
    const sec = ctx.puzzleElapsedSec.toFixed(1)
    const stars = ctx.puzzleSolved ? (Number(sec) < 25 ? '★★★' : Number(sec) < 55 ? '★★☆' : '★☆☆') : '☆☆☆'
    return `⚗️ Sandlab 3.0 · ${ctx.puzzleTitle}\n${stars} (${sec}s) · ${dateStr}\nCodex ${disc}/${TOTAL_ELEMENTS} ${bars}`
  }
  const modeName = ctx.mode === 'diorama' ? DIORAMA_NAMES[ctx.dioramaIdx] ?? DIORAMA_NAMES[0] : 'Discovery Lab'
  return `⚗️ Sandlab 3.0 · ${modeName}\nCodex ${disc}/${TOTAL_ELEMENTS} ${bars}\nAlchemist's Glass Terrarium · ${dateStr}`
}

export function generateTrophyCardDataUrl(sourceCanvas: HTMLCanvasElement, tctx: TrophyContext): string {
  const c = document.createElement('canvas')
  c.width = 1200
  c.height = 675
  const g = c.getContext('2d')
  if (!g) return ''

  // Warm cream parchment outer card with antique brass border
  const parGrad = g.createLinearGradient(0, 0, 0, 675)
  parGrad.addColorStop(0, '#f7eedb')
  parGrad.addColorStop(1, '#e6d3ae')
  g.fillStyle = parGrad
  g.fillRect(0, 0, 1200, 675)

  // Antique brass outer frame & double botanical inner rule
  g.strokeStyle = '#9b7738'
  g.lineWidth = 14
  g.strokeRect(7, 7, 1186, 661)
  g.strokeStyle = '#6e5225'
  g.lineWidth = 2
  g.strokeRect(24, 24, 1152, 627)

  // Live Terrarium snapshot framed on the left (760 x 500)
  const sx = 52
  const sy = 94
  const sw = 760
  const sh = 500
  g.fillStyle = '#2b1d14'
  g.fillRect(sx - 6, sy - 6, sw + 12, sh + 12)
  g.strokeStyle = '#b8924a'
  g.lineWidth = 3
  g.strokeRect(sx - 6, sy - 6, sw + 12, sh + 12)
  g.drawImage(sourceCanvas, sx, sy, sw, sh)

  // Header seal above snapshot
  g.fillStyle = '#2b1e14'
  g.font = 'bold 30px Georgia, serif'
  g.fillText('SANDLAB 3.0 · ALCHEMIST TROPHY', 52, 66)

  // Right Parchment Ledger Panel
  const rx = 846
  g.fillStyle = '#9b2c2c'
  g.font = 'bold 16px Georgia, serif'
  g.fillText(getUtcDateStr().toUpperCase(), rx, 124)

  const subtitle =
    tctx.mode === 'daily'
      ? tctx.puzzleTitle
      : tctx.mode === 'diorama'
        ? DIORAMA_NAMES[tctx.dioramaIdx] ?? DIORAMA_NAMES[0]
        : 'Discovery Lab'
  g.fillStyle = '#2b1e14'
  g.font = 'bold 28px Georgia, serif'
  g.fillText(subtitle, rx, 164)

  // Divider
  g.strokeStyle = 'rgba(110, 82, 37, 0.45)'
  g.lineWidth = 1.5
  g.beginPath()
  g.moveTo(rx, 184)
  g.lineTo(1148, 184)
  g.stroke()

  // Codex Progress Badge
  g.fillStyle = '#644d38'
  g.font = 'bold 15px -apple-system, sans-serif'
  g.fillText('ALCHEMY CODEX', rx, 224)
  g.fillStyle = '#2b1e14'
  g.font = 'bold 52px Georgia, serif'
  g.fillText(`${tctx.discoveredCount} / ${TOTAL_ELEMENTS}`, rx, 282)

  // Progress Bar
  g.fillStyle = 'rgba(43, 30, 20, 0.14)'
  g.fillRect(rx, 302, 300, 14)
  g.fillStyle = '#9b2c2c'
  g.fillRect(rx, 302, Math.round(300 * (tctx.discoveredCount / TOTAL_ELEMENTS)), 14)

  // Daily Stars or Ecosystem Stamp (zero competitor/pitch copy!)
  if (tctx.mode === 'daily') {
    const sec = tctx.puzzleElapsedSec.toFixed(1)
    const stars = tctx.puzzleSolved ? (Number(sec) < 25 ? '★★★' : Number(sec) < 55 ? '★★☆' : '★☆☆') : 'IN PROGRESS'
    g.fillStyle = '#b88218'
    g.font = 'bold 42px Georgia, serif'
    g.fillText(stars, rx, 392)
    g.fillStyle = '#644d38'
    g.font = 'bold 18px monospace'
    g.fillText(`TIME: ${sec}s`, rx, 428)
  } else {
    g.fillStyle = '#266b47'
    g.font = 'bold 18px Georgia, serif'
    g.fillText('44 Emergent Elements', rx, 374)
    g.fillStyle = '#644d38'
    g.font = '16px Georgia, serif'
    g.fillText('Emergent Physics · 5 Daily Stories', rx, 404)
    g.fillText('Living Glass Terrarium', rx, 430)
  }

  // Wax Seal Emblem bottom-right
  g.beginPath()
  g.arc(1088, 534, 44, 0, Math.PI * 2)
  g.fillStyle = '#9b2c2c'
  g.fill()
  g.lineWidth = 3
  g.strokeStyle = '#d4b26a'
  g.stroke()
  g.fillStyle = '#f5ebd6'
  g.font = 'bold 18px Georgia, serif'
  g.textAlign = 'center'
  g.fillText('v3.0', 1088, 540)
  g.textAlign = 'left'

  // Footer
  g.fillStyle = '#644d38'
  g.font = '15px Georgia, serif'
  g.fillText('sandlab.app · glass terrarium & emergent physics studio', 52, 628)

  return c.toDataURL('image/png')
}

export function recordWebmClip(canvas: HTMLCanvasElement, durationMs = 3000): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      resolve(null)
      return
    }
    const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || ''
    try {
      const stream = canvas.captureStream(30)
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      const chunks: Blob[] = []
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data)
      }
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' })
        resolve(blob)
      }
      rec.start(200)
      setTimeout(() => {
        if (rec.state !== 'inactive') rec.stop()
      }, durationMs)
    } catch {
      resolve(null)
    }
  })
}
