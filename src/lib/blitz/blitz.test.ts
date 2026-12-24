import { describe, expect, it } from 'vitest'
import {
  buildArenaGrid,
  createDailyArena,
  getArenaById,
  HANDCRAFTED_ARENAS,
} from './arenas'
import {
  BLITZ_MAX_TICKS,
  BLITZ_N,
  BlitzEngine,
  computeComboMultiplier,
  computeStars,
  type PlacedDrop,
} from './engine'
import { loadProgress, recordArenaRun, saveProgress } from './storage'
import {
  decodeChallengeCode,
  decodeDrops,
  decodeShareQuery,
  encodeChallengeCode,
  encodeDrops,
  encodeShareQuery,
} from './url'

describe('Sandlab Blitz — 10 Handcrafted Arenas & Determinism', () => {
  it('defines exactly 10 unique handcrafted arenas with destructible targets', () => {
    expect(HANDCRAFTED_ARENAS).toHaveLength(10)
    const ids = new Set<string>()
    for (const arena of HANDCRAFTED_ARENAS) {
      expect(ids.has(arena.id)).toBe(false)
      ids.add(arena.id)
      expect(arena.dropBudget).toBeGreaterThanOrEqual(1)
      expect(arena.dropBudget).toBeLessThanOrEqual(3)
      expect(arena.tools.length).toBeGreaterThanOrEqual(1)

      const grid = buildArenaGrid(arena)
      expect(grid.length).toBe(BLITZ_N)

      const engine = new BlitzEngine()
      engine.resetFromGrid(grid, arena.seed)
      expect(engine.initialTargets).toBeGreaterThan(500)
    }
  })

  it('produces bit-identical deterministic simulation across repeated runs', () => {
    const arena = HANDCRAFTED_ARENAS[0] // powder-keep
    const drops: PlacedDrop[] = [
      { tool: 'fire', x: 160, y: 120 },
      { tool: 'bomb', x: 90, y: 140 },
    ]

    const runOnce = () => {
      const eng = new BlitzEngine()
      eng.resetFromGrid(buildArenaGrid(arena), arena.seed)
      eng.applyDrops(drops)
      for (let t = 0; t < 240; t++) eng.step()
      return { hash: eng.stateHash(), stats: eng.getStats() }
    }

    const r1 = runOnce()
    const r2 = runOnce()
    expect(r1.hash).toBe(r2.hash)
    expect(r1.stats.score).toBe(r2.stats.score)
    expect(r1.stats.destroyedTargets).toBe(r2.stats.destroyedTargets)
    expect(r1.stats.score).toBeGreaterThan(5000)
    expect(r1.stats.explosions).toBeGreaterThan(0)
  }, 30_000)
})

describe('Sandlab Blitz — Scoring, Combo & 15s Timer', () => {
  it('scales combo multiplier monotonically from x1 to x10', () => {
    expect(computeComboMultiplier(0)).toBe(1)
    expect(computeComboMultiplier(25)).toBe(2)
    expect(computeComboMultiplier(65)).toBe(3)
    expect(computeComboMultiplier(210)).toBe(5)
    expect(computeComboMultiplier(950)).toBe(10)
  })

  it('computes 0..3 star ratings accurately', () => {
    const thresholds: readonly [number, number, number] = [20000, 50000, 90000]
    expect(computeStars(0, thresholds)).toBe(0)
    expect(computeStars(19999, thresholds)).toBe(0)
    expect(computeStars(20000, thresholds)).toBe(1)
    expect(computeStars(50000, thresholds)).toBe(2)
    expect(computeStars(90000, thresholds)).toBe(3)
  })

  it('finishes cleanly at BLITZ_MAX_TICKS (15.0s) with chain-reaction score & combo', () => {
    const arena = getArenaById('fuse-spire')
    const eng = new BlitzEngine()
    eng.resetFromGrid(buildArenaGrid(arena), arena.seed)
    eng.applyDrops([{ tool: 'fire', x: 160, y: 150 }])

    // Step enough frames (accounting for brief hitstop frames)
    let guard = 0
    while (!eng.finished && guard < BLITZ_MAX_TICKS + 200) {
      eng.step()
      guard++
    }
    const stats = eng.getStats()
    expect(stats.finished).toBe(true)
    expect(stats.timeLeftSec).toBe(0)
    expect(stats.score).toBeGreaterThan(10000)
    expect(stats.maxCombo).toBeGreaterThanOrEqual(2)
    expect(stats.destructionPct).toBeGreaterThan(10)
  }, 30_000)
})

describe('Sandlab Blitz — Daily Blitz Determinism', () => {
  it('generates identical arenas for the same date key and different ones for different dates', () => {
    const d1a = createDailyArena('2026-12-25')
    const d1b = createDailyArena('2026-12-25')
    const d2 = createDailyArena('2026-12-26')

    expect(d1a.seed).toBe(d1b.seed)
    expect(d1a.seed).not.toBe(d2.seed)

    const g1a = buildArenaGrid(d1a)
    const g1b = buildArenaGrid(d1b)
    const g2 = buildArenaGrid(d2)

    expect(Buffer.from(g1a).equals(Buffer.from(g1b))).toBe(true)
    expect(Buffer.from(g1a).equals(Buffer.from(g2))).toBe(false)
    expect(getArenaById('daily-2026-12-25').seed).toBe(d1a.seed)
  })
})

describe('Sandlab Blitz — URL & Challenge Code Round-Trip', () => {
  it('round-trips drops, arenaId, and score via query string and challenge code', () => {
    const drops: PlacedDrop[] = [
      { tool: 'fire', x: 160, y: 112 },
      { tool: 'acid', x: 74, y: 58 },
      { tool: 'bomb', x: 245, y: 140 },
    ]
    const encodedDrops = encodeDrops(drops)
    expect(decodeDrops(encodedDrops)).toEqual(drops)

    const query = encodeShareQuery({ arenaId: 'grand-dominion', drops, targetScore: 84250 })
    const decodedQuery = decodeShareQuery(query)
    expect(decodedQuery).toEqual({ arenaId: 'grand-dominion', drops, targetScore: 84250 })

    const code = encodeChallengeCode({ arenaId: 'daily-2026-12-25', drops, targetScore: 61500 })
    expect(code.startsWith('BLITZ:daily-2026-12-25:')).toBe(true)
    expect(decodeChallengeCode(code)).toEqual({
      arenaId: 'daily-2026-12-25',
      drops,
      targetScore: 61500,
    })
  })

  it('rejects malformed queries/codes safely and clamps out-of-bounds coordinates', () => {
    expect(decodeShareQuery('')).toBeNull()
    expect(decodeShareQuery('?blitz=../etc/passwd&drops=0.5.5')).toBeNull()
    expect(decodeChallengeCode('NOT_A_CODE')).toBeNull()
    expect(decodeDrops('99.zzz.zzz')).toEqual([])

    const clamped = decodeDrops('0.zz.zz')
    expect(clamped).toHaveLength(1)
    expect(clamped[0].x).toBeLessThan(320)
    expect(clamped[0].y).toBeLessThan(180)
  })
})

describe('Sandlab Blitz — Safe localStorage Persistence (Incognito Safe)', () => {
  it('never throws when localStorage throws SecurityError or QuotaExceededError', () => {
    const throwingStorage = {
      get length() {
        return 0
      },
      clear() {
        throw new Error('SecurityError')
      },
      getItem() {
        throw new Error('SecurityError')
      },
      key() {
        throw new Error('SecurityError')
      },
      removeItem() {
        throw new Error('SecurityError')
      },
      setItem() {
        throw new Error('QuotaExceededError')
      },
    } as Storage

    const loaded = loadProgress(throwingStorage)
    expect(loaded).toEqual({ records: {}, muted: false, instantDrop: false })
    expect(saveProgress(loaded, throwingStorage)).toBe(false)
  })

  it('persists and updates best score & stars cleanly when storage works', () => {
    const mem = new Map<string, string>()
    const mockStorage = {
      get length() {
        return mem.size
      },
      clear: () => mem.clear(),
      getItem: (k: string) => mem.get(k) ?? null,
      key: (i: number) => Array.from(mem.keys())[i] ?? null,
      removeItem: (k: string) => mem.delete(k),
      setItem: (k: string, v: string) => mem.set(k, v),
    } as Storage

    const initial = loadProgress(mockStorage)
    const { next: after1, isNewBest: nb1 } = recordArenaRun(initial, 'powder-keep', 42000, 1, 58)
    expect(nb1).toBe(true)
    expect(saveProgress(after1, mockStorage)).toBe(true)

    const reloaded = loadProgress(mockStorage)
    expect(reloaded.records['powder-keep']).toEqual({ bestScore: 42000, stars: 1, bestPct: 58 })

    const { next: after2, isNewBest: nb2 } = recordArenaRun(reloaded, 'powder-keep', 30000, 1, 40)
    expect(nb2).toBe(false)
    expect(after2.records['powder-keep'].bestScore).toBe(42000)
  })
})
