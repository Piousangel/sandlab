/**
 * Sandlab Blitz — 10 Handcrafted 15-Second Chain-Reaction Arenas + Daily Blitz Generator.
 * Every arena is built procedurally onto a 320x180 Uint8Array grid for 0-asset,
 * 100% deterministic, instant-load execution.
 */
import { BLITZ_H, BLITZ_N, BLITZ_W } from './engine'
import { BM, type BlitzMatId, type TriggerToolId } from './materials'
import { createPrng, fnv1a32, todayDateKey } from './rng'

export interface BlitzArenaMeta {
  id: string
  index: number
  title: string
  tagline: string
  hint: string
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

  /** Build a liquid tank with specified wall & fill material. */
  tank(x: number, y: number, w: number, h: number, wall: BlitzMatId, fill: BlitzMatId): void {
    this.rect(x, y, w, h, wall)
    this.rect(x + 3, y + 2, Math.max(2, w - 6), Math.max(2, h - 5), fill)
  }
}

export const HANDCRAFTED_ARENAS: readonly BlitzArenaMeta[] = [
  {
    id: 'powder-keep',
    index: 1,
    title: 'Powder Keep',
    tagline: 'Twin black-powder vaults linked by red fuse lines.',
    hint: 'Spark the central fuse or upper oil vat for a full fortress collapse.',
    seed: 101,
    dropBudget: 2,
    tools: ['fire', 'bomb'],
    stars: [22000, 52000, 95000],
    build(g) {
      // Castle floor & stone battlements
      g.rect(50, 166, 220, 10, BM.stone)
      // Left & right towers
      for (const tx of [62, 206]) {
        g.rect(tx, 76, 52, 90, BM.wood)
        g.rect(tx + 4, 80, 44, 82, BM.empty)
        g.keg(tx + 8, 128, 36, 32)
        g.keg(tx + 10, 88, 32, 30)
        g.rect(tx - 4, 68, 60, 8, BM.plank)
        g.rect(tx + 8, 48, 36, 20, BM.crate)
      }
      // Central keep with oil vat & powder heart
      g.rect(120, 94, 80, 72, BM.plank)
      g.rect(125, 99, 70, 62, BM.empty)
      g.rect(130, 128, 60, 32, BM.gunpowder)
      g.tank(128, 56, 64, 34, BM.wood, BM.oil)
      // Red fuses connecting towers to central powder heart
      g.line(110, 110, 134, 135, 3, BM.fuse)
      g.line(210, 110, 186, 135, 3, BM.fuse)
      g.line(160, 90, 160, 132, 3, BM.fuse)
      // Decorative sand mounds
      g.circle(36, 168, 14, BM.sand)
      g.circle(284, 168, 14, BM.sand)
    },
  },
  {
    id: 'timber-dam',
    index: 2,
    title: 'Timber Dam',
    tagline: 'Oil reservoir perched above a wooden powder mill.',
    hint: 'Melt the wooden dam wall or ignite the upper oil channel.',
    seed: 202,
    dropBudget: 2,
    tools: ['fire', 'acid', 'bomb'],
    stars: [24000, 58000, 105000],
    build(g) {
      // Upper left oil reservoir held by timber dam
      g.rect(18, 92, 118, 8, BM.stone)
      g.rect(18, 34, 8, 64, BM.stone)
      g.rect(128, 36, 8, 56, BM.wood) // destructible dam gate
      g.rect(26, 42, 102, 50, BM.oil)
      // Sloped chute down to mill
      g.line(134, 96, 198, 126, 6, BM.plank)
      // Lower mill filled with crates, gunpowder & fuse
      g.rect(170, 126, 124, 50, BM.wood)
      g.rect(175, 130, 114, 42, BM.empty)
      g.keg(182, 140, 34, 30)
      g.keg(222, 140, 34, 30)
      g.rect(260, 134, 24, 36, BM.crate)
      g.line(136, 86, 194, 144, 3, BM.fuse)
      // Overhead hanging kegs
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
    tagline: 'Suspended acid vats over metal girders and powder crates.',
    hint: 'Eat through the metal valve floors to rain acid down the whole factory.',
    seed: 303,
    dropBudget: 2,
    tools: ['acid', 'bomb', 'fire'],
    stars: [22000, 52000, 96000],
    build(g) {
      // Top 3 acid vats resting on thin metal floors
      for (const vx of [44, 132, 220]) {
        g.rect(vx, 24, 56, 40, BM.metal)
        g.rect(vx + 4, 24, 48, 34, BM.acid)
        g.rect(vx + 10, 58, 36, 6, BM.plank) // weak floor seal
      }
      // Mid-level metal catwalk with crates & oil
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
    seed: 404,
    dropBudget: 2,
    tools: ['fire', 'lava', 'bomb'],
    stars: [26000, 62000, 112000],
    build(g) {
      // Bottom lava basin
      g.rect(60, 158, 200, 18, BM.lava)
      // Stepped wooden oil cauldrons
      g.tank(32, 34, 72, 36, BM.wood, BM.oil)
      g.tank(124, 54, 72, 36, BM.wood, BM.oil)
      g.tank(216, 34, 72, 36, BM.wood, BM.oil)
      // Lower powder & crate shelves
      g.rect(44, 106, 232, 8, BM.plank)
      g.keg(56, 80, 40, 26)
      g.keg(140, 114, 40, 32)
      g.keg(224, 80, 40, 26)
      g.rect(98, 114, 34, 34, BM.crate)
      g.rect(188, 114, 34, 34, BM.crate)
      // Fuse web
      g.line(76, 106, 160, 124, 3, BM.fuse)
      g.line(244, 106, 160, 124, 3, BM.fuse)
    },
  },
  {
    id: 'frost-citadel',
    index: 5,
    title: 'Frost Citadel',
    tagline: 'Glacial walls sealing volatile lava & gunpowder cores.',
    hint: 'Melt the ice seals with lava or blast the inner powder vaults.',
    seed: 505,
    dropBudget: 3,
    tools: ['lava', 'fire', 'bomb'],
    stars: [25000, 60000, 108000],
    build(g) {
      // Ice dome & pillars
      g.rect(46, 52, 228, 12, BM.ice)
      g.rect(46, 64, 14, 112, BM.ice)
      g.rect(260, 64, 14, 112, BM.ice)
      // Lava pocket perched on ice ceiling
      g.rect(118, 22, 84, 30, BM.stone)
      g.rect(124, 24, 72, 24, BM.lava)
      g.rect(134, 48, 52, 8, BM.ice) // ice plug holding lava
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
    seed: 606,
    dropBudget: 1,
    tools: ['fire'],
    stars: [24000, 56000, 102000],
    build(g) {
      // 5-story pagoda of powder kegs & oil balconies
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
      // Vertical central fuse spine
      g.line(BLITZ_W / 2, 40, BLITZ_W / 2, 166, 3, BM.fuse)
    },
  },
  {
    id: 'acid-silo',
    index: 7,
    title: 'Acid Silo',
    tagline: 'Double acid drums poised over a fortified metal bunker.',
    hint: 'Dissolve the bunker roof with Acid, then ignite the powder inside.',
    seed: 707,
    dropBudget: 2,
    tools: ['acid', 'fire', 'bomb'],
    stars: [23000, 54000, 98000],
    build(g) {
      // Twin elevated acid drums
      g.tank(52, 22, 76, 42, BM.metal, BM.acid)
      g.tank(192, 22, 76, 42, BM.metal, BM.acid)
      // Thin wood valves
      g.rect(74, 58, 32, 6, BM.wood)
      g.rect(214, 58, 32, 6, BM.wood)
      // Fortified bunker
      g.rect(40, 100, 240, 10, BM.metal)
      g.rect(40, 110, 10, 66, BM.stone)
      g.rect(270, 110, 10, 66, BM.stone)
      // Inside bunker: packed powder, crates, oil & plants
      g.keg(58, 126, 48, 44)
      g.tank(114, 126, 92, 44, BM.wood, BM.oil)
      g.keg(214, 126, 48, 44)
      g.rect(60, 76, 200, 20, BM.plant)
      g.line(106, 148, 214, 148, 3, BM.fuse)
    },
  },
  {
    id: 'canyon-bridge',
    index: 8,
    title: 'Canyon Bridge',
    tagline: 'Timber trestle loaded with oil tankers over a powder gorge.',
    hint: 'Snap the bridge deck to send burning tankers into the gorge.',
    seed: 808,
    dropBudget: 2,
    tools: ['bomb', 'fire', 'acid'],
    stars: [25000, 59000, 108000],
    build(g) {
      // Left & right canyon cliffs
      g.rect(3, 84, 46, 92, BM.stone)
      g.rect(271, 84, 46, 92, BM.stone)
      // Wooden bridge deck & trestle supports
      g.rect(46, 86, 228, 9, BM.plank)
      g.line(54, 95, 92, 168, 6, BM.wood)
      g.line(266, 95, 228, 168, 6, BM.wood)
      g.line(160, 95, 160, 168, 6, BM.wood)
      // 3 oil tankers on the bridge
      g.tank(62, 54, 58, 32, BM.wood, BM.oil)
      g.tank(131, 50, 58, 36, BM.wood, BM.oil)
      g.tank(200, 54, 58, 32, BM.wood, BM.oil)
      // Gorge floor packed with powder kegs & fuse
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
    tagline: 'Pressurized magma chamber above an overgrown timber town.',
    hint: 'Breach the magma seals and watch lava sweep the village.',
    seed: 909,
    dropBudget: 2,
    tools: ['bomb', 'acid', 'fire'],
    stars: [26000, 62000, 115000],
    build(g) {
      // Upper magma dome
      g.rect(84, 18, 152, 54, BM.stone)
      g.rect(92, 24, 136, 40, BM.lava)
      // Two destructible plugs in the magma floor
      g.rect(108, 64, 28, 10, BM.ice)
      g.rect(184, 64, 28, 10, BM.wood)
      // Village houses & forest below
      for (const hx of [26, 96, 174, 244]) {
        g.rect(hx, 126, 50, 48, BM.wood)
        g.rect(hx + 4, 130, 42, 40, BM.empty)
        g.keg(hx + 10, 142, 30, 26)
        g.rect(hx - 4, 118, 58, 8, BM.plank)
      }
      // Overgrown vines & oil barrels between houses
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
    tagline: 'Three-wing mega fortress: acid spire, oil moat & powder citadel.',
    hint: 'Coordinate 3 drops across all three wings for a ×10 chain mega-combo!',
    seed: 1010,
    dropBudget: 3,
    tools: ['fire', 'acid', 'bomb', 'lava'],
    stars: [35000, 82000, 148000],
    build(g) {
      // Left wing: Acid tower over metal & powder
      g.tank(20, 26, 68, 38, BM.metal, BM.acid)
      g.rect(38, 58, 32, 6, BM.plank)
      g.rect(18, 96, 74, 8, BM.metal)
      g.keg(26, 116, 58, 56)

      // Center citadel: 3-tier powder & oil pyramid
      g.tank(118, 24, 84, 34, BM.wood, BM.oil)
      g.keg(114, 66, 92, 34)
      g.rect(104, 104, 112, 8, BM.plank)
      g.keg(110, 118, 44, 54)
      g.keg(166, 118, 44, 54)
      g.rect(154, 118, 12, 54, BM.fuse)

      // Right wing: Ice dome with lava core over timber crates
      g.tank(232, 26, 68, 38, BM.ice, BM.lava)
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

/** Build a deterministic Daily Blitz arena for any YYYY-MM-DD date string. */
export function createDailyArena(dateKey: string = todayDateKey()): BlitzArenaMeta {
  const id = `daily-${dateKey}`
  const seed = fnv1a32(`sandlab-blitz:${id}`)
  return {
    id,
    index: 0,
    title: `Daily Blitz · ${dateKey}`,
    tagline: 'Fresh seeded chain-reaction fortress — identical for every player today.',
    hint: 'Scout the fuses and suspended vats, then trigger your biggest chain!',
    seed,
    dropBudget: 3,
    tools: ['fire', 'bomb', 'acid', 'lava'],
    stars: [26000, 62000, 115000],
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
        // Upper suspended vat
        if (topType === 0) {
          g.tank(cx + 8, 24 + Math.floor(rnd() * 14), colW - 16, 36, BM.wood, BM.oil)
        } else if (topType === 1) {
          g.tank(cx + 8, 24 + Math.floor(rnd() * 14), colW - 16, 36, BM.metal, BM.acid)
          g.rect(cx + 22, 56, colW - 44, 6, BM.plank)
        } else {
          g.tank(cx + 8, 24 + Math.floor(rnd() * 14), colW - 16, 36, BM.ice, BM.lava)
        }

        // Mid shelf
        const midY = 92 + Math.floor(rnd() * 14)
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

      // Cross-chamber fuses for guaranteed domino chain potential
      g.line(startX + colW - 8, 146, startX + colW + gap + 8, 146, 3, BM.fuse)
      g.line(startX + 2 * colW + gap - 8, 146, startX + 2 * (colW + gap) + 8, 146, 3, BM.fuse)
      g.line(startX + colW / 2, 62, startX + colW + gap + colW / 2, 86, 3, BM.fuse)
      g.line(startX + colW + gap + colW / 2, 86, startX + 2 * (colW + gap) + colW / 2, 62, 3, BM.fuse)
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
