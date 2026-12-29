/**
 * Curated Sandlab 3.0 Living Dioramas & RLE Contraption Showcase for /gallery.
 * Every exhibit encodes a verified `#sandlab=...` hash using `encodeSeedPayload`
 * so opening any card on `/` loads its distinct promised live simulation without
 * mutating visitor localStorage Codex progress.
 */

import { EL, PRIMAL_IDS } from './elements'
import { encodeSeedPayload, type StudioMode } from './seed'

export interface ShowcaseExhibit {
  readonly id: string
  readonly category: 'Living Diorama' | 'Contraption Seed'
  readonly title: string
  readonly summary: string
  readonly mechanics: string
  readonly elements: readonly number[]
  readonly expectedMode: StudioMode
  readonly expectedDioramaIdx: number
  readonly hash: string
}

const W = 120
const H = 68

function blankGrid(): Uint8Array {
  return new Uint8Array(W * H)
}

function fillRect(g: Uint8Array, x0: number, y0: number, x1: number, y1: number, el: number): void {
  const a0 = Math.max(0, Math.min(W - 1, Math.floor(x0)))
  const a1 = Math.max(0, Math.min(W - 1, Math.floor(x1)))
  const b0 = Math.max(0, Math.min(H - 1, Math.floor(y0)))
  const b1 = Math.max(0, Math.min(H - 1, Math.floor(y1)))
  for (let y = b0; y <= b1; y++) {
    const row = y * W
    for (let x = a0; x <= a1; x++) g[row + x] = el
  }
}

function drawDiag(g: Uint8Array, x0: number, y0: number, len: number, dx: number, dy: number, el: number): void {
  for (let i = 0; i < len; i++) {
    const cx = x0 + dx * i
    const cy = y0 + dy * i
    fillRect(g, cx - 1, cy - 1, cx + 1, cy + 1, el)
  }
}

function buildPrismFoundrySeed(): string {
  const g = blankGrid()
  // Obsidian optical bench floor & skylight frame
  fillRect(g, 8, 56, 111, 61, EL.OBSIDIAN)
  fillRect(g, 8, 12, 12, 56, EL.STONE)
  fillRect(g, 107, 12, 111, 56, EL.STONE)
  // Coherent laser emitter pedestal on left
  fillRect(g, 13, 33, 21, 55, EL.STONE)
  fillRect(g, 17, 29, 20, 32, EL.LASER)
  // Central crystal Prism suspended inside transparent Glass ring
  fillRect(g, 52, 22, 62, 24, EL.GLASS)
  fillRect(g, 54, 27, 60, 34, EL.PRISM)
  // 45-degree Gold reflector directing rays toward upper & lower Lamps
  drawDiag(g, 88, 24, 12, 1, 1, EL.GOLD)
  fillRect(g, 92, 49, 100, 55, EL.LAMP)
  fillRect(g, 54, 49, 62, 55, EL.LAMP)
  fillRect(g, 76, 14, 84, 19, EL.LAMP)
  return encodeSeedPayload({
    mode: 'sandbox',
    dioramaIdx: 0,
    puzzleIdx: 0,
    brushEl: EL.SAND,
    discovered: new Set(PRIMAL_IDS),
    grid: g,
    W,
    H,
  })
}

function buildCryoMagmaForgeSeed(): string {
  const g = blankGrid()
  // Twin stone crucibles pouring toward a central obsidian quenching basin
  fillRect(g, 12, 54, 107, 61, EL.OBSIDIAN)
  fillRect(g, 12, 34, 16, 54, EL.OBSIDIAN)
  fillRect(g, 103, 34, 107, 54, EL.OBSIDIAN)
  // Left Lava chute
  fillRect(g, 16, 22, 44, 26, EL.STONE)
  fillRect(g, 20, 12, 38, 21, EL.LAVA)
  // Right Cryo + Water crucible
  fillRect(g, 75, 22, 103, 26, EL.STONE)
  fillRect(g, 80, 12, 98, 17, EL.CRYO)
  fillRect(g, 80, 18, 98, 21, EL.WATER)
  // Central Sand bed awaiting vitrification & quenching
  fillRect(g, 42, 46, 77, 53, EL.SAND)
  return encodeSeedPayload({
    mode: 'sandbox',
    dioramaIdx: 0,
    puzzleIdx: 0,
    brushEl: EL.WATER,
    discovered: new Set(PRIMAL_IDS),
    grid: g,
    W,
    H,
  })
}

function buildVoltAcidBridgeSeed(): string {
  const g = blankGrid()
  // Left Battery tower & right Lamp sanctuary separated by an Acid trough
  fillRect(g, 10, 52, 109, 60, EL.OBSIDIAN)
  fillRect(g, 10, 32, 28, 52, EL.STONE)
  fillRect(g, 92, 32, 109, 52, EL.STONE)
  // Acid basin in the middle
  fillRect(g, 29, 43, 91, 51, EL.ACID)
  // Battery root + corrosion-proof Gold bridge + Wire terminals + Lamps
  fillRect(g, 15, 25, 22, 31, EL.BATTERY)
  fillRect(g, 23, 28, 34, 30, EL.WIRE)
  fillRect(g, 35, 28, 84, 30, EL.GOLD)
  fillRect(g, 85, 28, 95, 30, EL.WIRE)
  fillRect(g, 96, 23, 103, 31, EL.LAMP)
  // Protective Glass arch overhead
  fillRect(g, 34, 17, 85, 19, EL.GLASS)
  return encodeSeedPayload({
    mode: 'sandbox',
    dioramaIdx: 0,
    puzzleIdx: 0,
    brushEl: EL.FIRE,
    discovered: new Set(PRIMAL_IDS),
    grid: g,
    W,
    H,
  })
}

export const GALLERY_SHOWCASE: readonly ShowcaseExhibit[] = [
  {
    id: 'volcano-weather-terrarium',
    category: 'Living Diorama',
    title: 'Volcano Weather Terrarium',
    summary:
      'An erupting magma cone continuously boils a deep crater lake into buoyant Steam, seeding drifting Clouds that rain down onto a lush hillside tree and blooming blossoms.',
    mechanics: 'Demonstrates closed-loop hydrological circulation, Lava-to-Obsidian quenching, and Rain-driven botanical blooms.',
    elements: [EL.LAVA, EL.WATER, EL.STEAM, EL.CLOUD, EL.RAIN, EL.FLOWER],
    expectedMode: 'diorama',
    expectedDioramaIdx: 0,
    hash: `#sandlab=${encodeSeedPayload({
      mode: 'diorama',
      dioramaIdx: 0,
      puzzleIdx: 0,
      brushEl: EL.WATER,
      discovered: new Set(PRIMAL_IDS),
    })}`,
  },
  {
    id: 'optics-prism-vault',
    category: 'Living Diorama',
    title: 'Optics & Prism Vault',
    summary:
      'A coherent Laser beam passes cleanly through clear Glass, splits inside an optical Prism into cyan, gold, and magenta rays, and bounces off forty-five-degree Gold mirrors into a lantern alcove.',
    mechanics: 'Highlights multi-bounce optical raytracing, chromatic dispersion, Glass transparency, and 45-degree specular reflection.',
    elements: [EL.LASER, EL.PRISM, EL.GOLD, EL.GLASS, EL.LAMP, EL.FUSE],
    expectedMode: 'diorama',
    expectedDioramaIdx: 1,
    hash: `#sandlab=${encodeSeedPayload({
      mode: 'diorama',
      dioramaIdx: 1,
      puzzleIdx: 0,
      brushEl: EL.FIRE,
      discovered: new Set(PRIMAL_IDS),
    })}`,
  },
  {
    id: 'firefly-glass-sanctuary',
    category: 'Living Diorama',
    title: 'Firefly Glass Sanctuary',
    summary:
      'A damp botanical cavern lined with mossy ledges, climbing Vines, blooming five-palette Flowers, tunneling Ants carving galleries in fertile Soil, and glowing Fireflies casting chartreuse bounce light.',
    mechanics: 'Showcases autonomous mobile agents (Fireflies and Ants), moisture-driven Vine growth, and coarse real-time bounce lighting.',
    elements: [EL.SOIL, EL.VINE, EL.MOSS, EL.FLOWER, EL.FIREFLY, EL.ANT],
    expectedMode: 'diorama',
    expectedDioramaIdx: 2,
    hash: `#sandlab=${encodeSeedPayload({
      mode: 'diorama',
      dioramaIdx: 2,
      puzzleIdx: 0,
      brushEl: EL.WATER,
      discovered: new Set(PRIMAL_IDS),
    })}`,
  },
  {
    id: 'chromatic-prism-foundry',
    category: 'Contraption Seed',
    title: 'Chromatic Prism Foundry',
    summary:
      'A custom RLE sandbox optical chamber suspending a crystal Prism under a Glass canopy with a 45-degree Gold reflector directing split chromatic beams onto three amber Lamp beacons.',
    mechanics: 'Loaded directly from a compact RLE `#sandlab=` seed in visitor preview mode—try erasing the mirror or pouring Sand into the beam path.',
    elements: [EL.LASER, EL.PRISM, EL.GOLD, EL.GLASS, EL.LAMP, EL.OBSIDIAN],
    expectedMode: 'sandbox',
    expectedDioramaIdx: 0,
    hash: `#sandlab=${buildPrismFoundrySeed()}`,
  },
  {
    id: 'cryo-magma-forge',
    category: 'Contraption Seed',
    title: 'Cryo-Magma Quenching Forge',
    summary:
      'Twin elevated Stone crucibles pour incandescent Lava from the left and supercooled Cryo plus Water from the right onto a silica Sand bed inside a blast-proof Obsidian basin.',
    mechanics: 'Watch rapid Obsidian crust formation, Glass vitrification, and dense Steam plumes collide live in the Discovery Lab.',
    elements: [EL.LAVA, EL.CRYO, EL.WATER, EL.SAND, EL.OBSIDIAN, EL.STEAM],
    expectedMode: 'sandbox',
    expectedDioramaIdx: 0,
    hash: `#sandlab=${buildCryoMagmaForgeSeed()}`,
  },
  {
    id: 'volt-acid-bridge',
    category: 'Contraption Seed',
    title: 'Alchemist Volt & Acid Bridge',
    summary:
      'A persistent Battery bastion drives source-rooted BFS electrical current across a corrosion-proof Gold span suspended directly above an active Acid basin to illuminate a vaulted Lamp.',
    mechanics: 'Compare noble Gold against bare copper Wire: drop Acid on the Gold span and the circuit holds, or sever the Wire terminal and watch power decay cleanly to zero.',
    elements: [EL.BATTERY, EL.WIRE, EL.GOLD, EL.ACID, EL.LAMP, EL.GLASS],
    expectedMode: 'sandbox',
    expectedDioramaIdx: 0,
    hash: `#sandlab=${buildVoltAcidBridgeSeed()}`,
  },
] as const
