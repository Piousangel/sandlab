/**
 * Sandlab Blitz — Compact URL & Challenge Code encoder/decoder.
 * Format:
 *   URL params: ?blitz=<arenaId>&drops=<t.x.y_t.x.y>[&s=<targetScore>]
 *   Share code (portal-safe, 0 external links): BLITZ:<arenaId>:<drops>[:<score>]
 */
import { BLITZ_H, BLITZ_W, type PlacedDrop } from './engine'
import { TOOL_BY_CODE, TOOL_BY_ID } from './materials'

export interface BlitzSharePayload {
  arenaId: string
  drops: PlacedDrop[]
  targetScore?: number
}

const VALID_ARENA_RE = /^[a-z0-9-]{2,32}$/

export function encodeDrops(drops: readonly PlacedDrop[]): string {
  return drops
    .slice(0, 6)
    .map((d) => {
      const code = TOOL_BY_ID[d.tool]?.code ?? 0
      const x = Math.max(0, Math.min(BLITZ_W - 1, Math.round(d.x)))
      const y = Math.max(0, Math.min(BLITZ_H - 1, Math.round(d.y)))
      return `${code}.${x.toString(36)}.${y.toString(36)}`
    })
    .join('_')
}

export function decodeDrops(raw: string | null | undefined): PlacedDrop[] {
  if (!raw || typeof raw !== 'string') return []
  const parts = raw.trim().split('_').filter(Boolean).slice(0, 6)
  const out: PlacedDrop[] = []
  for (const part of parts) {
    const [cStr, xStr, yStr] = part.split('.')
    if (cStr === undefined || xStr === undefined || yStr === undefined) continue
    const code = Number.parseInt(cStr, 10)
    const x = Number.parseInt(xStr, 36)
    const y = Number.parseInt(yStr, 36)
    const tool = TOOL_BY_CODE[code]
    if (!tool || !Number.isFinite(x) || !Number.isFinite(y)) continue
    out.push({
      tool: tool.id,
      x: Math.max(2, Math.min(BLITZ_W - 3, x)),
      y: Math.max(2, Math.min(BLITZ_H - 3, y)),
    })
  }
  return out
}

export function encodeShareQuery(payload: BlitzSharePayload): string {
  const params = new URLSearchParams()
  params.set('blitz', payload.arenaId)
  params.set('drops', encodeDrops(payload.drops))
  if (payload.targetScore && payload.targetScore > 0) {
    params.set('s', Math.round(payload.targetScore).toString(36))
  }
  return `?${params.toString()}`
}

export function decodeShareQuery(search: string): BlitzSharePayload | null {
  if (!search) return null
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
  // Support compact ?r=<BLITZ:...> challenge/replay links as well as ?blitz=...&drops=...
  const compactR = params.get('r')?.trim()
  if (compactR) {
    const fromCode = decodeChallengeCode(compactR)
    if (fromCode) return fromCode
  }
  const arenaId = params.get('blitz')?.trim() ?? ''
  if (!VALID_ARENA_RE.test(arenaId)) return null
  const drops = decodeDrops(params.get('drops'))
  if (drops.length === 0) return null
  const rawScore = params.get('s')
  const parsedScore = rawScore ? Number.parseInt(rawScore, 36) : undefined
  const targetScore = parsedScore && Number.isFinite(parsedScore) && parsedScore > 0 ? parsedScore : undefined
  return { arenaId, drops, targetScore }
}

/**
 * Returns true when the URL carries a replay/challenge link (?r=... or ?blitz=...&drops=...)
 * so the game bypasses the title screen and enters gameplay immediately.
 */
export function shouldBypassTitle(search: string): boolean {
  if (!search) return false
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
  if (params.has('r')) return true
  return decodeShareQuery(search) !== null
}

/** Portal-safe challenge code (no http/https URLs). */
export function encodeChallengeCode(payload: BlitzSharePayload): string {
  const base = `BLITZ:${payload.arenaId}:${encodeDrops(payload.drops)}`
  return payload.targetScore && payload.targetScore > 0
    ? `${base}:${Math.round(payload.targetScore).toString(36)}`
    : base
}

export function decodeChallengeCode(input: string): BlitzSharePayload | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  // Also accept query-string style (?blitz=...&drops=...)
  if (trimmed.includes('blitz=') && trimmed.includes('drops=')) {
    const qIdx = trimmed.indexOf('?')
    return decodeShareQuery(qIdx >= 0 ? trimmed.slice(qIdx) : trimmed)
  }
  if (!trimmed.toUpperCase().startsWith('BLITZ:')) return null
  const parts = trimmed.split(':')
  if (parts.length < 3) return null
  const arenaId = parts[1].trim()
  if (!VALID_ARENA_RE.test(arenaId)) return null
  const drops = decodeDrops(parts[2])
  if (drops.length === 0) return null
  const parsedScore = parts[3] ? Number.parseInt(parts[3], 36) : undefined
  const targetScore = parsedScore && Number.isFinite(parsedScore) && parsedScore > 0 ? parsedScore : undefined
  return { arenaId, drops, targetScore }
}
