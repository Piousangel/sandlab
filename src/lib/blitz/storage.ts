/**
 * Sandlab Blitz — Safe localStorage persistence (100% incognito & sandboxed-iframe safe).
 */

export interface ArenaRecord {
  bestScore: number
  stars: 0 | 1 | 2 | 3
  bestPct: number
}

export interface BlitzProgress {
  records: Record<string, ArenaRecord>
  muted: boolean
  instantDrop: boolean
}

const STORAGE_KEY = 'sandlab-blitz-v1'

const DEFAULT_PROGRESS: BlitzProgress = {
  records: {},
  muted: false,
  instantDrop: false,
}

export function loadProgress(storage?: Storage | null): BlitzProgress {
  try {
    const s = storage ?? (typeof window !== 'undefined' ? window.localStorage : null)
    if (!s) return { ...DEFAULT_PROGRESS, records: {} }
    const raw = s.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_PROGRESS, records: {} }
    const parsed = JSON.parse(raw) as Partial<BlitzProgress>
    return {
      records: parsed.records && typeof parsed.records === 'object' ? { ...parsed.records } : {},
      muted: Boolean(parsed.muted),
      instantDrop: Boolean(parsed.instantDrop),
    }
  } catch {
    return { ...DEFAULT_PROGRESS, records: {} }
  }
}

export function saveProgress(progress: BlitzProgress, storage?: Storage | null): boolean {
  try {
    const s = storage ?? (typeof window !== 'undefined' ? window.localStorage : null)
    if (!s) return false
    s.setItem(STORAGE_KEY, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

export function recordArenaRun(
  progress: BlitzProgress,
  arenaId: string,
  score: number,
  stars: 0 | 1 | 2 | 3,
  pct: number,
): { next: BlitzProgress; isNewBest: boolean } {
  const prev = progress.records[arenaId]
  const isNewBest = !prev || score > prev.bestScore
  const updated: ArenaRecord = {
    bestScore: Math.max(prev?.bestScore ?? 0, score),
    stars: Math.max(prev?.stars ?? 0, stars) as 0 | 1 | 2 | 3,
    bestPct: Math.max(prev?.bestPct ?? 0, pct),
  }
  return {
    next: {
      ...progress,
      records: { ...progress.records, [arenaId]: updated },
    },
    isNewBest,
  }
}
