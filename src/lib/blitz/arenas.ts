/**
 * Sandlab Blitz — 10 Handcrafted 15-Second Chain-Reaction Arenas + Daily Blitz Generator.
 * Every arena is built procedurally onto a 320x180 Uint8Array grid for 0-asset,
 * 100% deterministic, instant-load execution.
 *
 * Stability Invariant:
 *   All reactive vats use inert containment:
 *   - Acid vats: BM.wall shell + BM.sand stopper resting on a BM.plank release bar
 *     (acid never reacts with wall or sand; burning/blasting the plank releases the acid).
 *   - Lava vats: BM.stone shell (lava never reacts with stone; acid or bomb breaches the floor).
 */
import type { BiomeId } from './biomes'
import { BLITZ_H, BLITZ_N, BLITZ_W } from './engine'
import { BM, type BlitzMatId, type TriggerToolId } from './materials'
import { createPrng, fnv1a32, todayDateKey } from './rng'

export interface BlitzArenaMeta {
  id: string
  index: number
  title: string
  tagline: string
  hint: string
  biome: BiomeId
  sweetSpot: { x: number; y: number }
  seed: number
  dropBudget: number
  tools: readonly TriggerToolId[]
  stars: readonly [number, number, number]
  isDaily?: boolean
  build: (g: GridBuilder) => void
}

export class GridBuilder {
  readonly mat = new Uint8Array(BLITZ_N)

  constructor() {
    // Solid bedrock floor and side framing walls
    this.rect(0, BLITZ_H - 4, BLITZ_W, 4, BM.wall)
    this.rect(0, 0, 3, BLITZ_H, BM.wall)
    this.rect(BLITZ_W - 3, 0, 3, BLITZ_H, BM.wall)
  }

  set(x: number, y: number, m: BlitzMatId): void {
    const ix = Math.round(x)
    const iy = Math.round(y)
    if (ix < 0 || ix >= BLITZ_W || iy < 0 || iy >= BLITZ_H) return
    this.mat[iy * BLITZ_W + ix] = m
  }

  rect(x: number, y: number, w: number, h: number, m: BlitzMatId): void {
    const x0 = Math.max(0, Math.round(x))
    const y0 = Math.max(0, Math.round(y))
    const x1 = Math.min(BLITZ_W, Math.round(x + w))
    const y1 = Math.min(BLITZ_H, Math.round(y + h))
    for (let yy = y0; yy < y1; yy++) {
      this.mat.fill(m, yy * BLITZ_W + x0, yy * BLITZ_W + x1)
    }
  }

  circle(cx: number, cy: number, r: number, m: BlitzMatId): void {
    const r2 = r * r
    const y0 = Math.max(0, Math.floor(cy - r))
    const y1 = Math.min(BLITZ_H - 1, Math.ceil(cy + r))
    const x0 = Math.max(0, Math.floor(cx - r))
    const x1 = Math.min(BLITZ_W - 1, Math.ceil(cx + r))
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy
      const row = y * BLITZ_W
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx
        if (dx * dx + dy * dy <= r2) this.mat[row + x] = m
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, thickness: number, m: BlitzMatId): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)))
    const r = Math.max(0.6, thickness / 2)
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      this.circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, m)
    }
  }

  /** Build a powder keg box (wood frame + gunpowder core). */
  keg(x: number, y: number, w: number, h: number): void {
    this.rect(x, y, w, h, BM.wood)
    this.rect(x + 2, y + 2, Math.max(2, w - 4), Math.max(2, h - 4), BM.gunpowder)
  }

  /** Build a stable liquid tank with specified wall & fill material. */
  tank(x: number, y: number, w: number, h: number, wall: BlitzMatId, fill: BlitzMatId): void {
    this.rect(x, y, w, h, wall)
    this.rect(x + 3, y + 2, Math.max(2, w - 6), Math.max(2, h - 5), fill)
  }

  /**
   * Build a 100% stable suspended acid vat:
   * inert BM.wall cup + BM.sand plug resting on a BM.plank release valve.
   * Acid never touches plank/metal/stone at rest; igniting or blasting the plank releases the acid!
   */
  acidVat(x: number, y: number, w: number, h: number): void {
    const valveW = Math.max(12, Math.round(w * 0.42))
    const valveX = Math.round(x + (w - valveW) / 2)
    // Inert wall tank
    this.rect(x, y, w, h, BM.wall)
    this.rect(x + 3, y + 2, Math.max(2, w - 6), Math.max(2, h - 6), BM.acid)
    // Open drain channel at bottom center filled with inert sand stopper
    this.rect(valveX, y + h - 5, valveW, 5, BM.sand)
    // Destructible plank release bar directly under the sand stopper
    this.rect(valveX - 2, y + h, valveW + 4, 5, BM.plank)
  }

  /**
   * Build a 100% stable suspended lava chamber:
   * BM.stone walls + thin BM.stone floor plug (lava never reacts with stone).
   * Drop Acid or Bomb on the stone floor to unleash magma!
   */
  lavaVat(x: number, y: number, w: number, h: number): void {
    this.rect(x, y, w, h, BM.stone)
    this.rect(x + 4, y + 3, Math.max(2, w - 8), Math.max(2, h - 7), BM.lava)
  }
}

export const HANDCRAFTED_ARENAS: readonly BlitzArenaMeta[] = [
  {
    id: 'powder-keep',
    index: 1,
    title: 'Powder Keep',
    tagline: 'Twin black-powder vaults linked by red fuse lines.',
    hint: 'Spark the central fuse or upper oil vat for a full fortress collapse.',
    biome: 'sunset-keep',
    sweetSpot: { x: 160, y: 122 },
    seed: 101,
    dropBudget: 2,
    tools: ['fire', 'bomb'],
    stars: [25000, 70000, 140000],
    build(g) {
      g.rect(50, 166, 220, 10, BM.stone)
      for (const tx of [62, 206]) {
        g.rect(tx, 76, 52, 90, BM.wood)
        g.rect(tx + 4, 80, 44, 82, BM.empty)
        g.keg(tx + 8, 128, 36, 32)
        g.keg(tx + 10, 88, 32, 30)
        g.rect(tx - 4, 68, 60, 8, BM.plank)
        g.rect(tx + 8, 48, 36, 20, BM.crate)
      }
      g.rect(120, 94, 80, 72, BM.plank)
      g.rect(125, 99, 70, 62, BM.empty)
      g.rect(130, 128, 60, 32, BM.gunpowder)
      g.tank(128, 56, 64, 34, BM.wood, BM.oil)
      g.line(110, 110, 134, 135, 3, BM.fuse)
      g.line(210, 110, 186, 135, 3, BM.fuse)
      g.line(160, 90, 160, 132, 3, BM.fuse)
      g.circle(36, 168, 14, BM.sand)
      g.circle(284, 168, 14, BM.sand)
    },
  },
  {
    id: 'timber-dam',
    index: 2,
    title: 'Timber Dam',
    tagline: 'Oil reservoir perched above a wooden powder mill.',
    hint: 'Ignite the wooden dam gate or blast the upper oil reservoir.',
    biome: 'canyon-dusk',
    sweetSpot: { x: 132, y: 68 },
    seed: 202,
    dropBudget: 2,
    tools: ['fire', 'acid', 'bomb'],
    stars: [25000, 70000, 140000],
    build(g) {
      g.rect(18, 92, 118, 8, BM.stone)
      g.rect(18, 34, 8, 64, BM.stone)
      g.rect(128, 36, 8, 56, BM.wood)
      g.rect(26, 42, 102, 50, BM.oil)
      g.line(134, 96, 198, 126, 6, BM.plank)
      g.rect(170, 126, 124, 50, BM.wood)
      g.rect(175, 130, 114, 42, BM.empty)
      g.keg(182, 140, 34, 30)
      g.keg(222, 140, 34, 30)
      g.rect(260, 134, 24, 36, BM.crate)
      g.line(136, 86, 194, 144, 3, BM.fuse)
      g.keg(196, 56, 36, 26)
      g.keg(246, 72, 36, 26)
      g.line(214, 82, 214, 132, 2, BM.fuse)
      g.line(264, 98, 250, 136, 2, BM.fuse)
    },
  },
  {
    id: 'chem-works',
    index: 3,
    title: 'Chem Works',
    tagline: 'Sealed acid vats suspended over metal girders and powder vaults.',
    hint: 'Burn or blast the plank valves under the acid vats to flood the factory.',
    biome: 'acid-dome',
    sweetSpot: { x: 160, y: 60 },
    seed: 303,
    dropBudget: 2,
    tools: ['fire', 'bomb', 'acid'],
    stars: [25000, 70000, 140000],
    build(g) {
      // Top 3 stable acid vats with sand-plugged plank release valves
      for (const vx of [44, 132, 220]) {
        g.acidVat(vx, 22, 56, 36)
      }
      // Connect the 3 plank valves with a horizontal fuse line
      g.line(72, 60, 248, 60, 3, BM.fuse)
      // Mid-level metal catwalk with crates & powder keg
      g.rect(28, 96, 264, 8, BM.metal)
      g.rect(48, 72, 48, 24, BM.crate)
      g.keg(136, 68, 48, 28)
      g.rect(224, 72, 48, 24, BM.crate)
      // Lower floor stone chambers packed with oil & powder
      g.tank(42, 126, 74, 48, BM.stone, BM.oil)
      g.keg(126, 128, 68, 46)
      g.tank(204, 126, 74, 48, BM.stone, BM.oil)
      g.line(116, 148, 206, 148, 3, BM.fuse)
    },
  },
  {
    id: 'oil-foundry',
    index: 4,
    title: 'Oil Foundry',
    tagline: 'Cascading oil cauldrons suspended above a lava pit.',
    hint: 'Crack the cauldron bottoms or drop lava from the roof.',
    biome: 'volcano-forge',
    sweetSpot: { x: 160, y: 68 },
    seed: 404,
    dropBudget: 2,
    tools: ['fire', 'lava', 'bomb'],
    stars: [28000, 75000, 150000],
    build(g) {
      // Bottom lava basin contained safely in stone walls with clear air gap above
      g.rect(56, 154, 208, 22, BM.stone)
      g.rect(62, 158, 196, 18, BM.lava)
      // Stepped wooden oil cauldrons well above the lava basin
      g.tank(32, 30, 72, 34, BM.wood, BM.oil)
      g.tank(124, 46, 72, 34, BM.wood, BM.oil)
      g.tank(216, 30, 72, 34, BM.wood, BM.oil)
      // Lower powder & crate shelves
      g.rect(44, 102, 232, 8, BM.plank)
      g.keg(56, 76, 40, 26)
      g.keg(140, 110, 40, 30)
      g.keg(224, 76, 40, 26)
      g.rect(98, 110, 34, 30, BM.crate)
      g.rect(188, 110, 34, 30, BM.crate)
      g.line(76, 102, 160, 120, 3, BM.fuse)
      g.line(244, 102, 160, 120, 3, BM.fuse)
    },
  },
  {
    id: 'frost-citadel',
    index: 5,
    title: 'Frost Citadel',
    tagline: 'Glacial fortress beneath a stone-sealed magma crucible.',
    hint: 'Breach the stone magma crucible with Bomb or Acid to melt the citadel.',
    biome: 'frost-citadel',
    sweetSpot: { x: 160, y: 44 },
    seed: 505,
    dropBudget: 3,
    tools: ['bomb', 'acid', 'fire', 'lava'],
    stars: [28000, 75000, 150000],
    build(g) {
      // Stable stone magma crucible perched above the ice dome (4px air gap!)
      g.lavaVat(116, 16, 88, 30)
      // Ice dome & pillars separated from lava by air gap
      g.rect(46, 54, 228, 10, BM.ice)
      g.rect(46, 64, 14, 112, BM.ice)
      g.rect(260, 64, 14, 112, BM.ice)
      // Interior wooden & powder tiers
      g.rect(68, 114, 184, 8, BM.plank)
      g.keg(76, 82, 46, 32)
      g.keg(198, 82, 46, 32)
      g.tank(130, 82, 60, 32, BM.ice, BM.oil)
      g.keg(84, 134, 52, 38)
      g.keg(184, 134, 52, 38)
      g.rect(142, 134, 36, 38, BM.crate)
      g.line(122, 98, 198, 98, 3, BM.fuse)
      g.line(136, 152, 184, 152, 3, BM.fuse)
    },
  },
  {
    id: 'fuse-spire',
    index: 6,
    title: 'Fuse Spire',
    tagline: 'One spark. Five stories of domino powder kegs.',
    hint: 'A single well-placed Fire drop can chain the entire tower!',
    biome: 'sunset-keep',
    sweetSpot: { x: 160, y: 150 },
    seed: 606,
    dropBudget: 1,
    tools: ['fire'],
    stars: [25000, 75000, 160000],
    build(g) {
      const floors = [146, 118, 90, 62, 34]
      floors.forEach((fy, idx) => {
        const w = 220 - idx * 28
        const x = Math.round((BLITZ_W - w) / 2)
        g.rect(x, fy + 22, w, 6, BM.plank)
        g.keg(x + 8, fy, 34, 22)
        g.keg(x + w - 42, fy, 34, 22)
        if (idx % 2 === 0) {
          g.tank(BLITZ_W / 2 - 24, fy, 48, 22, BM.wood, BM.oil)
        } else {
          g.keg(BLITZ_W / 2 - 22, fy, 44, 22)
        }
        if (idx < floors.length - 1) {
          g.line(x + 24, fy, x + 34, fy - 12, 3, BM.fuse)
          g.line(x + w - 24, fy, x + w - 34, fy - 12, 3, BM.fuse)
        }
      })
      g.line(BLITZ_W / 2, 40, BLITZ_W / 2, 166, 3, BM.fuse)
    },
  },
  {
    id: 'acid-silo',
    index: 7,
    title: 'Acid Silo',
    tagline: 'Twin sealed acid drums poised over a fortified metal bunker.',
    hint: 'Ignite the release planks under the acid drums, then spark the bunker!',
    biome: 'acid-dome',
    sweetSpot: { x: 160, y: 58 },
    seed: 707,
    dropBudget: 2,
    tools: ['fire', 'bomb', 'acid'],
    stars: [25000, 70000, 140000],
    build(g) {
      // Twin stable acid vats with plank release valves
      g.acidVat(52, 20, 76, 36)
      g.acidVat(192, 20, 76, 36)
      g.line(90, 58, 230, 58, 3, BM.fuse)
      // Overgrown canopy & fortified metal bunker
      g.rect(60, 76, 200, 20, BM.plant)
      g.rect(40, 100, 240, 10, BM.metal)
      g.rect(40, 110, 10, 66, BM.stone)
      g.rect(270, 110, 10, 66, BM.stone)
      // Inside bunker: packed powder, oil & fuse
      g.keg(58, 126, 48, 44)
      g.tank(114, 126, 92, 44, BM.wood, BM.oil)
      g.keg(214, 126, 48, 44)
      g.line(106, 148, 214, 148, 3, BM.fuse)
    },
  },
  {
    id: 'canyon-bridge',
    index: 8,
    title: 'Canyon Bridge',
    tagline: 'Timber trestle loaded with oil tankers over a powder gorge.',
    hint: 'Snap the bridge deck to send burning tankers into the gorge.',
    biome: 'canyon-dusk',
    sweetSpot: { x: 160, y: 86 },
    seed: 808,
    dropBudget: 2,
    tools: ['bomb', 'fire', 'acid'],
    stars: [28000, 75000, 150000],
    build(g) {
      g.rect(3, 84, 46, 92, BM.stone)
      g.rect(271, 84, 46, 92, BM.stone)
      g.rect(46, 86, 228, 9, BM.plank)
      g.line(54, 95, 92, 168, 6, BM.wood)
      g.line(266, 95, 228, 168, 6, BM.wood)
      g.line(160, 95, 160, 168, 6, BM.wood)
      g.tank(62, 54, 58, 32, BM.wood, BM.oil)
      g.tank(131, 50, 58, 36, BM.wood, BM.oil)
      g.tank(200, 54, 58, 32, BM.wood, BM.oil)
      g.keg(64, 142, 46, 32)
      g.keg(137, 140, 46, 34)
      g.keg(210, 142, 46, 32)
      g.line(64, 156, 254, 156, 3, BM.fuse)
      g.line(160, 86, 160, 142, 3, BM.fuse)
    },
  },
  {
    id: 'volcano-vault',
    index: 9,
    title: 'Volcano Vault',
    tagline: 'Pressurized stone magma chamber above an overgrown timber town.',
    hint: 'Blast or corrode the stone magma floor to unleash lava on the village.',
    biome: 'volcano-forge',
    sweetSpot: { x: 160, y: 64 },
    seed: 909,
    dropBudget: 2,
    tools: ['bomb', 'acid', 'fire'],
    stars: [28000, 75000, 155000],
    build(g) {
      // 100% stable stone magma chamber (lava never reacts with stone!)
      g.lavaVat(84, 18, 152, 48)
      // Village houses & forest below
      for (const hx of [26, 96, 174, 244]) {
        g.rect(hx, 126, 50, 48, BM.wood)
        g.rect(hx + 4, 130, 42, 40, BM.empty)
        g.keg(hx + 10, 142, 30, 26)
        g.rect(hx - 4, 118, 58, 8, BM.plank)
      }
      g.rect(76, 110, 20, 64, BM.plant)
      g.tank(146, 128, 28, 44, BM.wood, BM.oil)
      g.rect(224, 110, 20, 64, BM.plant)
      g.line(48, 150, 272, 150, 3, BM.fuse)
    },
  },
  {
    id: 'grand-dominion',
    index: 10,
    title: 'Grand Dominion',
    tagline: 'Three-wing mega fortress: acid spire, oil moat & magma vault.',
    hint: 'Coordinate 3 drops across all three wings for a ×10 mega-combo!',
    biome: 'sunset-keep',
    sweetSpot: { x: 160, y: 82 },
    seed: 1010,
    dropBudget: 3,
    tools: ['fire', 'bomb', 'acid', 'lava'],
    stars: [40000, 110000, 220000],
    build(g) {
      // Left wing: stable acid vat over metal & powder
      g.acidVat(20, 22, 68, 34)
      g.rect(18, 96, 74, 8, BM.metal)
      g.keg(26, 116, 58, 56)

      // Center citadel: 3-tier powder & oil pyramid
      g.tank(118, 24, 84, 34, BM.wood, BM.oil)
      g.keg(114, 66, 92, 34)
      g.rect(104, 104, 112, 8, BM.plank)
      g.keg(110, 118, 44, 54)
      g.keg(166, 118, 44, 54)
      g.rect(154, 118, 12, 54, BM.fuse)

      // Right wing: stable stone lava vault over timber crates & powder
      g.lavaVat(232, 22, 68, 34)
      g.rect(228, 96, 74, 8, BM.plank)
      g.rect(236, 70, 58, 26, BM.crate)
      g.keg(236, 116, 58, 56)

      // Cross-fortress fuse network
      g.line(84, 138, 114, 138, 3, BM.fuse)
      g.line(206, 138, 236, 138, 3, BM.fuse)
      g.line(86, 82, 118, 82, 3, BM.fuse)
      g.line(202, 82, 234, 82, 3, BM.fuse)
    },
  },
]

/** Build a deterministic, 100% self-stable Daily Blitz arena for any YYYY-MM-DD date string. */
export function createDailyArena(dateKey: string = todayDateKey()): BlitzArenaMeta {
  const id = `daily-${dateKey}`
  const seed = fnv1a32(`sandlab-blitz:${id}`)
  return {
    id,
    index: 0,
    title: `Daily Blitz · ${dateKey}`,
    tagline: 'Fresh seeded chain-reaction fortress — identical for every player today.',
    hint: 'Scout the fuses and sealed vats, then trigger your biggest chain!',
    biome: 'daily-alchemy',
    sweetSpot: { x: 160, y: 102 },
    seed,
    dropBudget: 3,
    tools: ['fire', 'bomb', 'acid', 'lava'],
    stars: [35000, 95000, 190000],
    isDaily: true,
    build(g) {
      const rnd = createPrng(seed)
      const cols = 3
      const colW = 84
      const startX = 24
      const gap = 10

      for (let c = 0; c < cols; c++) {
        const cx = startX + c * (colW + gap)
        const topType = Math.floor(rnd() * 3)
        const topY = 20 + Math.floor(rnd() * 10)
        // Upper suspended vat — always 100% stable containment!
        if (topType === 0) {
          g.tank(cx + 8, topY, colW - 16, 34, BM.wood, BM.oil)
        } else if (topType === 1) {
          g.acidVat(cx + 8, topY, colW - 16, 32)
        } else {
          g.lavaVat(cx + 8, topY, colW - 16, 34)
        }

        // Mid shelf (always safely below the top vat)
        const midY = 96 + Math.floor(rnd() * 10)
        g.rect(cx, midY, colW, 8, rnd() > 0.4 ? BM.plank : BM.wood)
        if (rnd() > 0.35) {
          g.keg(cx + 12, midY - 26, colW - 24, 26)
        } else {
          g.rect(cx + 12, midY - 24, colW - 24, 24, BM.crate)
        }

        // Lower powder chamber
        g.keg(cx + 8, 128, colW - 16, 44)
        // Vertical fuse connecting shelf to lower chamber
        g.line(cx + colW / 2, midY + 4, cx + colW / 2, 134, 3, BM.fuse)
      }

      // Cross-chamber fuses (positioned strictly below the top vats so they never touch lava/acid!)
      g.line(startX + colW - 8, 146, startX + colW + gap + 8, 146, 3, BM.fuse)
      g.line(startX + 2 * colW + gap - 8, 146, startX + 2 * (colW + gap) + 8, 146, 3, BM.fuse)
      g.line(startX + colW / 2, 102, startX + colW + gap + colW / 2, 102, 3, BM.fuse)
      g.line(startX + colW + gap + colW / 2, 102, startX + 2 * (colW + gap) + colW / 2, 102, 3, BM.fuse)
    },
  }
}

export function getArenaById(id: string): BlitzArenaMeta {
  if (id.startsWith('daily-')) {
    const datePart = id.slice('daily-'.length)
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      return createDailyArena(datePart)
    }
    return createDailyArena()
  }
  const found = HANDCRAFTED_ARENAS.find((a) => a.id === id)
  return found ?? HANDCRAFTED_ARENAS[0]
}

export function buildArenaGrid(arena: BlitzArenaMeta): Uint8Array {
  const builder = new GridBuilder()
  arena.build(builder)
  return builder.mat
}
