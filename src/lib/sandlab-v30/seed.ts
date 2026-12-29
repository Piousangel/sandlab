/**
 * Sandlab 3.0 — Reload-Safe RLE Contraption Seed URL Encoder & Decoder.
 */

import { TOTAL_ELEMENTS } from './elements'

export type StudioMode = 'diorama' | 'sandbox' | 'daily'

export interface RleSnapshot {
  gw: number
  gh: number
  rle: number[]
}

export interface SeedPayload {
  v: 30
  m: 'd' | 'p' | 's'
  i: number
  b: number
  lo: number
  hi: number
  gw?: number
  gh?: number
  rle?: number[]
}

function toBase64Url(json: string): string {
  const raw = typeof btoa === 'function' ? btoa(json) : Buffer.from(json, 'utf8').toString('base64')
  return raw.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(token: string): string {
  const b64 = token.replace(/-/g, '+').replace(/_/g, '/')
  return typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('utf8')
}

export function encodeGridRle(grid: Uint8Array, W: number, H: number, gw = 120, gh = 68): RleSnapshot {
  const runs: number[] = []
  let prev = -1
  let count = 0
  for (let sy = 0; sy < gh; sy++) {
    const gy = Math.min(H - 1, Math.floor(((sy + 0.5) * H) / gh))
    const row = gy * W
    for (let sx = 0; sx < gw; sx++) {
      const gx = Math.min(W - 1, Math.floor(((sx + 0.5) * W) / gw))
      const el = grid[row + gx]
      if (el === prev) count++
      else {
        if (prev >= 0) runs.push(prev, count)
        prev = el
        count = 1
        if (runs.length >= 1600) break
      }
    }
    if (runs.length >= 1600) break
  }
  if (prev >= 0 && runs.length < 1600) runs.push(prev, count)
  return { gw, gh, rle: runs }
}

export function decodeGridRle(
  gw: number,
  gh: number,
  rle: readonly number[],
  targetW: number,
  targetH: number,
  onCell: (x: number, y: number, el: number) => void,
): void {
  if (!Array.isArray(rle) || rle.length < 2 || !gw || !gh) return
  const total = gw * gh
  const src = new Uint8Array(total)
  let pos = 0
  for (let k = 0; k + 1 < rle.length && pos < total; k += 2) {
    const el = rle[k] | 0
    const cnt = Math.min(total - pos, Math.max(0, rle[k + 1] | 0))
    if (el >= 0 && el <= TOTAL_ELEMENTS) {
      for (let c = 0; c < cnt; c++) src[pos++] = el
    } else {
      pos += cnt
    }
  }
  for (let y = 0; y < targetH; y++) {
    const sy = Math.min(gh - 1, Math.floor((y * gh) / targetH))
    for (let x = 0; x < targetW; x++) {
      const sx = Math.min(gw - 1, Math.floor((x * gw) / targetW))
      const el = src[sy * gw + sx]
      if (el > 0) onCell(x, y, el)
    }
  }
}

export function encodeSeedPayload(opts: {
  mode: StudioMode
  dioramaIdx: number
  puzzleIdx: number
  brushEl: number
  discovered: ReadonlySet<number>
  grid?: Uint8Array
  W?: number
  H?: number
}): string {
  let maskLo = 0
  let maskHi = 0
  for (const id of opts.discovered) {
    if (id <= 30) maskLo |= 1 << (id - 1)
    else maskHi |= 1 << (id - 31)
  }
  const payload: SeedPayload = {
    v: 30,
    m: opts.mode === 'diorama' ? 'd' : opts.mode === 'daily' ? 'p' : 's',
    i: opts.mode === 'diorama' ? opts.dioramaIdx : opts.puzzleIdx,
    b: opts.brushEl,
    lo: maskLo >>> 0,
    hi: maskHi >>> 0,
  }
  if (opts.mode === 'sandbox' && opts.grid && opts.W && opts.H) {
    const snap = encodeGridRle(opts.grid, opts.W, opts.H)
    if (snap.rle.length > 2 || (snap.rle.length === 2 && snap.rle[0] !== 0)) {
      payload.gw = snap.gw
      payload.gh = snap.gh
      payload.rle = snap.rle
    }
  }
  return toBase64Url(JSON.stringify(payload))
}

export function decodeSeedHash(hashStr: string): SeedPayload | null {
  if (!hashStr || !hashStr.includes('sandlab=')) return null
  try {
    const raw = hashStr.split('sandlab=')[1].split('&')[0]
    const parsed = JSON.parse(fromBase64Url(raw)) as SeedPayload
    if (!parsed || parsed.v !== 30) return null
    return parsed
  } catch {
    return null
  }
}

/** Extract legacy shared scene ID from `#s=<id>` hashes (e.g., redirected from `/s/<id>`). */
export function parseLegacySceneId(hashStr: string): string | null {
  if (!hashStr) return null
  const m = hashStr.match(/(?:^|[#&])s=([A-Za-z0-9_-]{2,64})(?:&|$)/)
  return m ? m[1] : null
}

/** Deterministically map a legacy scene ID to one of the 3 living Sandlab 3.0 dioramas (0, 1, or 2). */
export function legacySceneDioramaIndex(sceneId: string): number {
  let h = 2166136261 >>> 0
  for (let i = 0; i < sceneId.length; i++) {
    h ^= sceneId.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h % 3
}
