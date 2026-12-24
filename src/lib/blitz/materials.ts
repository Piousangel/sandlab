/**
 * Sandlab Blitz — Material definitions derived from Sandlab's PRESETS palette.
 * Keeps 100% visual & elemental consistency with src/lib/sand/materials.ts while
 * providing fast Uint8Array lookup tables for 60 FPS deterministic CPU simulation.
 */
import { PRESETS } from '../sand/materials'

export type BlitzMovement = 'static' | 'powder' | 'liquid' | 'gas'

export interface BlitzMaterial {
  id: number
  slug: BlitzMatSlug
  name: string
  color: string
  rgb: readonly [number, number, number]
  density: number
  movement: BlitzMovement
  lifetime: number
  emissive: number
  burnTicks: number
  /** Whether destroying/transforming this cell counts toward arena destruction target. */
  destructible: boolean
  /** Score value when destroyed or ignited in a chain reaction. */
  points: number
}

export const BM = {
  empty: 0,
  wall: 1,
  stone: 2,
  metal: 3,
  wood: 4,
  plank: 5,
  plant: 6,
  ice: 7,
  sand: 8,
  gunpowder: 9,
  water: 10,
  oil: 11,
  acid: 12,
  lava: 13,
  fire: 14,
  steam: 15,
  smoke: 16,
  fuse: 17,
  crate: 18,
  spark: 19,
} as const

export type BlitzMatSlug = keyof typeof BM
export type BlitzMatId = (typeof BM)[BlitzMatSlug]

const presetColor = (slug: string, fallback: string): string =>
  PRESETS.find((p) => p.slug === slug)?.color ?? fallback

function parseHex(hex: string): readonly [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ] as const
}

interface RawMat {
  slug: BlitzMatSlug
  name: string
  color: string
  density: number
  movement: BlitzMovement
  lifetime: number
  emissive: number
  burnTicks: number
  destructible: boolean
  points: number
}

const RAW_MATS: RawMat[] = [
  { slug: 'empty', name: 'Empty', color: presetColor('empty', '#07090D'), density: 0, movement: 'gas', lifetime: 0, emissive: 0, burnTicks: 0, destructible: false, points: 0 },
  { slug: 'wall', name: 'Wall', color: presetColor('wall', '#525A6B'), density: 9, movement: 'static', lifetime: 0, emissive: 0, burnTicks: 0, destructible: false, points: 0 },
  { slug: 'stone', name: 'Stone', color: presetColor('stone', '#79808C'), density: 8, movement: 'static', lifetime: 0, emissive: 0, burnTicks: 0, destructible: true, points: 2 },
  { slug: 'metal', name: 'Metal', color: presetColor('metal', '#B9C2CE'), density: 9, movement: 'static', lifetime: 0, emissive: 0, burnTicks: 0, destructible: true, points: 4 },
  { slug: 'wood', name: 'Wood', color: presetColor('wood', '#6B4423'), density: 7, movement: 'static', lifetime: 0, emissive: 0, burnTicks: 38, destructible: true, points: 3 },
  { slug: 'plank', name: 'Plank', color: '#9A6B3A', density: 7, movement: 'static', lifetime: 0, emissive: 0, burnTicks: 28, destructible: true, points: 3 },
  { slug: 'plant', name: 'Plant', color: presetColor('plant', '#43B04A'), density: 6, movement: 'static', lifetime: 0, emissive: 0, burnTicks: 18, destructible: true, points: 3 },
  { slug: 'ice', name: 'Ice', color: presetColor('ice', '#A8E4EC'), density: 4, movement: 'static', lifetime: 0, emissive: 0.25, burnTicks: 0, destructible: true, points: 3 },
  { slug: 'sand', name: 'Sand', color: presetColor('sand', '#E8C87A'), density: 5, movement: 'powder', lifetime: 0, emissive: 0, burnTicks: 0, destructible: false, points: 1 },
  { slug: 'gunpowder', name: 'Gunpowder', color: '#3B3D44', density: 5, movement: 'powder', lifetime: 0, emissive: 0.12, burnTicks: 0, destructible: true, points: 6 },
  { slug: 'water', name: 'Water', color: presetColor('water', '#2E6FD9'), density: 3, movement: 'liquid', lifetime: 0, emissive: 0, burnTicks: 0, destructible: false, points: 1 },
  { slug: 'oil', name: 'Oil', color: '#614226', density: 2, movement: 'liquid', lifetime: 0, emissive: 0.08, burnTicks: 0, destructible: true, points: 5 },
  { slug: 'acid', name: 'Acid', color: presetColor('acid', '#8CFF2E'), density: 3, movement: 'liquid', lifetime: 0, emissive: 1.1, burnTicks: 0, destructible: false, points: 2 },
  { slug: 'lava', name: 'Lava', color: presetColor('lava', '#FF5A0A'), density: 6, movement: 'liquid', lifetime: 0, emissive: 2.6, burnTicks: 0, destructible: false, points: 2 },
  { slug: 'fire', name: 'Fire', color: presetColor('fire', '#FF7A18'), density: 1, movement: 'gas', lifetime: 26, emissive: 3.0, burnTicks: 0, destructible: false, points: 0 },
  { slug: 'steam', name: 'Steam', color: presetColor('steam', '#D6E2EA'), density: 1, movement: 'gas', lifetime: 85, emissive: 0.22, burnTicks: 0, destructible: false, points: 0 },
  { slug: 'smoke', name: 'Smoke', color: presetColor('smoke', '#4C5058'), density: 1, movement: 'gas', lifetime: 65, emissive: 0, burnTicks: 0, destructible: false, points: 0 },
  { slug: 'fuse', name: 'Fuse', color: '#D94B43', density: 9, movement: 'static', lifetime: 0, emissive: 0.2, burnTicks: 5, destructible: true, points: 4 },
  { slug: 'crate', name: 'Crate', color: '#D49A42', density: 7, movement: 'static', lifetime: 0, emissive: 0.1, burnTicks: 22, destructible: true, points: 5 },
  { slug: 'spark', name: 'Spark', color: '#FFE066', density: 1, movement: 'gas', lifetime: 14, emissive: 3.0, burnTicks: 0, destructible: false, points: 0 },
]

export const BLITZ_MATS: readonly BlitzMaterial[] = RAW_MATS.map((m, id) => ({
  ...m,
  id,
  rgb: parseHex(m.color),
}))

export const BLITZ_MAT_COUNT = BLITZ_MATS.length

export const MV_STATIC = 0
export const MV_POWDER = 1
export const MV_LIQUID = 2
export const MV_GAS = 3

const MV_MAP: Record<BlitzMovement, number> = {
  static: MV_STATIC,
  powder: MV_POWDER,
  liquid: MV_LIQUID,
  gas: MV_GAS,
}

export const MOVE = Uint8Array.from(BLITZ_MATS, (m) => MV_MAP[m.movement])
export const WEIGHT = Uint8Array.from(BLITZ_MATS, (m) => (m.id === BM.empty ? 3 : m.density * 2))
export const DENSITY = Uint8Array.from(BLITZ_MATS, (m) => m.density)
export const LIFETIME = Uint8Array.from(BLITZ_MATS, (m) => m.lifetime)
export const BURN_TICKS = Uint8Array.from(BLITZ_MATS, (m) => m.burnTicks)
export const DESTRUCTIBLE = Uint8Array.from(BLITZ_MATS, (m) => (m.destructible ? 1 : 0))
export const MAT_POINTS = Uint8Array.from(BLITZ_MATS, (m) => m.points)
export const EMISSIVE = Float32Array.from(BLITZ_MATS, (m) => m.emissive)

/** Precomputed RGBA little-endian packed uint32 colors (ABGR in memory on LE). */
export const MAT_RGBA = Uint32Array.from(BLITZ_MATS, (m) => {
  const [r, g, b] = m.rgb
  return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
})

export type TriggerToolId = 'fire' | 'bomb' | 'acid' | 'lava' | 'water'

export interface TriggerTool {
  id: TriggerToolId
  code: number
  label: string
  shortLabel: string
  color: string
  accent: string
  radius: number
  desc: string
}

export const TRIGGER_TOOLS: readonly TriggerTool[] = [
  {
    id: 'fire',
    code: 0,
    label: 'Ignition Spark',
    shortLabel: 'FIRE',
    color: '#FF7A18',
    accent: '#FFE066',
    radius: 10,
    desc: 'Ignites fuses, gunpowder, oil & wood',
  },
  {
    id: 'bomb',
    code: 1,
    label: 'Blast Charge',
    shortLabel: 'BOMB',
    color: '#FF4757',
    accent: '#FFB8B8',
    radius: 16,
    desc: 'Detonates a shockwave & sparks',
  },
  {
    id: 'acid',
    code: 2,
    label: 'Acid Surge',
    shortLabel: 'ACID',
    color: '#8CFF2E',
    accent: '#D8FF9C',
    radius: 11,
    desc: 'Melts metal, stone & wooden seals',
  },
  {
    id: 'lava',
    code: 3,
    label: 'Lava Orb',
    shortLabel: 'LAVA',
    color: '#FF5A0A',
    accent: '#FFC078',
    radius: 10,
    desc: 'Sinks heavy, melts ice & lights oil',
  },
  {
    id: 'water',
    code: 4,
    label: 'Hydro Burst',
    shortLabel: 'WATER',
    color: '#2E6FD9',
    accent: '#8EC5FF',
    radius: 13,
    desc: 'Floods chambers & turns lava to steam',
  },
] as const

export const TOOL_BY_ID: Record<TriggerToolId, TriggerTool> = Object.fromEntries(
  TRIGGER_TOOLS.map((t) => [t.id, t]),
) as Record<TriggerToolId, TriggerTool>

export const TOOL_BY_CODE: readonly TriggerTool[] = TRIGGER_TOOLS
