/**
 * Sandlab 3.0 — 44-Element Emergent Matrix, 5 Ecosystems, Bespoke SVG Emblems & BFS Reachability.
 * Ported natively from approved Sandlab 3.0 Studio (SHA-256 454d260d...04).
 */

export type EcosystemId = 'primal' | 'weather' | 'life' | 'volt' | 'alchemy'

export interface EcosystemDef {
  readonly id: EcosystemId
  readonly label: string
  readonly short: string
  readonly description: string
}

export const ECOSYSTEMS: readonly EcosystemDef[] = [
  {
    id: 'primal',
    label: 'Primal',
    short: 'Primal',
    description: 'The six foundational elements available from the very first stroke in the Discovery Lab.',
  },
  {
    id: 'weather',
    label: 'Sky',
    short: 'Sky',
    description: 'Phase-changing atmospheric and cryogenic matter driven by heat, condensation, and crystallization.',
  },
  {
    id: 'life',
    label: 'Life',
    short: 'Life',
    description: 'Botanical and living specimens that sprout, pollinate, burrow, and glow inside the terrarium.',
  },
  {
    id: 'volt',
    label: 'Volt',
    short: 'Volt',
    description: 'Conductive metals, source-rooted electrical circuits, refracting prisms, lasers, and ionized plasma.',
  },
  {
    id: 'alchemy',
    label: 'Alchemy',
    short: 'Alch',
    description: 'High-energy reactions, molten minerals, corrosive reagents, explosives, and transmuted celestial fire.',
  },
] as const

export const EL = {
  EMPTY: 0,
  SAND: 1,
  WATER: 2,
  FIRE: 3,
  STONE: 4,
  SOIL: 5,
  OIL: 6,
  STEAM: 7,
  CLOUD: 8,
  RAIN: 9,
  SALT: 10,
  SNOW: 11,
  ICE: 12,
  CRYO: 13,
  SEED: 14,
  VINE: 15,
  WOOD: 16,
  MOSS: 17,
  FLOWER: 18,
  POLLEN: 19,
  FIREFLY: 20,
  ANT: 21,
  SPORE: 22,
  SLIME: 23,
  METAL: 24,
  WIRE: 25,
  SPARK: 26,
  BATTERY: 27,
  LAMP: 28,
  PRISM: 29,
  LASER: 30,
  PLASMA: 31,
  GLASS: 32,
  LAVA: 33,
  OBSIDIAN: 34,
  ASH: 35,
  SMOKE: 36,
  ACID: 37,
  METHANE: 38,
  GUNPOWDER: 39,
  FUSE: 40,
  THERMITE: 41,
  NITRO: 42,
  GOLD: 43,
  STARFIRE: 44,
} as const

export type ElementId = (typeof EL)[keyof typeof EL]

export type SoundVoice =
  | 'sand'
  | 'water'
  | 'fire'
  | 'solid'
  | 'steam'
  | 'chime'
  | 'glass'
  | 'bio'
  | 'electric'
  | 'laser'
  | 'lava'
  | 'acid'
  | 'boom'
  | 'discovery'
  | 'victory'

export interface ElementDef {
  readonly id: number
  readonly key: string
  readonly name: string
  readonly eco: EcosystemId
  readonly rgb: readonly [number, number, number]
  readonly glow: number
  readonly voice: SoundVoice
  readonly primal?: boolean
  readonly recipe?: readonly [number, number]
  readonly role: string
}

export const ELEMENTS: readonly (ElementDef | null)[] = [
  null,
  // Primal (1..6)
  { id: 1, key: 'SAND', name: 'Sand', eco: 'primal', rgb: [232, 193, 112], glow: 0, voice: 'sand', primal: true, role: 'Granular mineral powder that piles into dunes, sinks through water, and fuses into Glass under heat.' },
  { id: 2, key: 'WATER', name: 'Water', eco: 'primal', rgb: [48, 152, 245], glow: 0, voice: 'water', primal: true, role: 'Fluid liquid that levels out, quenches lava into Obsidian, conducts current, and nourishes seeds and vines.' },
  { id: 3, key: 'FIRE', name: 'Fire', eco: 'primal', rgb: [255, 132, 34], glow: 3, voice: 'fire', primal: true, role: 'Rising flame that ignites organics and fuels, boils water into Steam, and thermally stresses unprotected Glass.' },
  { id: 4, key: 'STONE', name: 'Stone', eco: 'primal', rgb: [126, 128, 138], glow: 0, voice: 'solid', primal: true, role: 'Dense structural rock that resists flame, melts into Lava under intense heat, and yields slowly to Acid.' },
  { id: 5, key: 'SOIL', name: 'Soil', eco: 'primal', rgb: [118, 78, 50], glow: 0, voice: 'sand', primal: true, role: 'Fertile earth that germinates Seeds when dampened and hosts burrowing Ants and mossy outcrops.' },
  { id: 6, key: 'OIL', name: 'Oil', eco: 'primal', rgb: [64, 52, 46], glow: 0, voice: 'water', primal: true, role: 'Light flammable hydrocarbon that floats above Water and burns into dense Smoke plumes.' },

  // Sky & Frost (7..13)
  { id: 7, key: 'STEAM', name: 'Steam', eco: 'weather', rgb: [212, 224, 236], glow: 0, voice: 'steam', recipe: [2, 3], role: 'Buoyant vapor rising from boiled water that condenses into drifting Clouds in the upper observatory sky.' },
  { id: 8, key: 'CLOUD', name: 'Cloud', eco: 'weather', rgb: [188, 198, 214], glow: 0, voice: 'steam', recipe: [7, 36], role: 'Drifting atmospheric bank that accumulates moisture and releases Rain showers across the terrarium below.' },
  { id: 9, key: 'RAIN', name: 'Rain', eco: 'weather', rgb: [92, 198, 255], glow: 1, voice: 'water', recipe: [8, 2], role: 'Falling droplets that awaken Vines into colorful Flowers, sprout Seeds, and replenish water basins.' },
  { id: 10, key: 'SALT', name: 'Salt', eco: 'weather', rgb: [238, 240, 245], glow: 0, voice: 'sand', recipe: [7, 4], role: 'Crystalline mineral powder that neutralizes Acid into harmless Water and chills clouds into Snow.' },
  { id: 11, key: 'SNOW', name: 'Snow', eco: 'weather', rgb: [234, 244, 255], glow: 0, voice: 'chime', recipe: [8, 10], role: 'Soft drifting frost flakes that blanket terrain and freeze standing Water into solid Ice.' },
  { id: 12, key: 'ICE', name: 'Ice', eco: 'weather', rgb: [134, 224, 255], glow: 1, voice: 'glass', recipe: [11, 2], role: 'Translucent frozen solid that gradually chills touching water and melts back into liquid near fire or lasers.' },
  { id: 13, key: 'CRYO', name: 'Cryo', eco: 'weather', rgb: [64, 240, 255], glow: 2, voice: 'chime', recipe: [12, 10], role: 'Supercooled liquid coolant that flash-freezes Water into Ice, snuffs Fire, and hardens Lava into Obsidian.' },

  // Life & Sanctuary (14..23)
  { id: 14, key: 'SEED', name: 'Seed', eco: 'life', rgb: [214, 176, 88], glow: 0, voice: 'bio', recipe: [5, 2], role: 'Dormant botanical grain that roots into Soil or Moss and sprouts climbing Vines upon touching moisture.' },
  { id: 15, key: 'VINE', name: 'Vine', eco: 'life', rgb: [56, 188, 96], glow: 0, voice: 'bio', recipe: [14, 2], role: 'Living foliage that grows upward when watered and blooms into Flowers under Rain or drifting Pollen.' },
  { id: 16, key: 'WOOD', name: 'Wood', eco: 'life', rgb: [148, 94, 52], glow: 0, voice: 'solid', recipe: [15, 5], role: 'Structural timber with warm grain that supports canopies, hosts Spores, and burns down into Ash.' },
  { id: 17, key: 'MOSS', name: 'Moss', eco: 'life', rgb: [84, 166, 86], glow: 0, voice: 'bio', recipe: [15, 4], role: 'Velvety living groundcover carpeting damp rock ledges and attracting glowing Fireflies near blossoms.' },
  { id: 18, key: 'FLOWER', name: 'Flower', eco: 'life', rgb: [244, 114, 182], glow: 1, voice: 'chime', recipe: [15, 9], role: 'Five-palette botanical blossom that releases airborne Pollen and draws Fireflies into living sanctuaries.' },
  { id: 19, key: 'POLLEN', name: 'Pollen', eco: 'life', rgb: [252, 224, 92], glow: 1, voice: 'bio', recipe: [18, 7], role: 'Golden botanical dust carried by gentle drafts that pollinates Vines into new Flowers on contact.' },
  { id: 20, key: 'FIREFLY', name: 'Firefly', eco: 'life', rgb: [222, 255, 92], glow: 3, voice: 'chime', recipe: [18, 17], role: 'Bioluminescent insect that steers organically toward blooming Flowers while casting soft chartreuse light.' },
  { id: 21, key: 'ANT', name: 'Ant', eco: 'life', rgb: [204, 88, 52], glow: 0, voice: 'bio', recipe: [16, 5], role: 'Autonomous tunneler that crawls along solid surfaces and carves branching galleries through Soil and Sand.' },
  { id: 22, key: 'SPORE', name: 'Spore', eco: 'life', rgb: [120, 232, 220], glow: 2, voice: 'bio', recipe: [17, 35], role: 'Luminous fungal mist that reproduces above damp Wood or Moss and condenses into Slime with Water.' },
  { id: 23, key: 'SLIME', name: 'Slime', eco: 'life', rgb: [46, 224, 152], glow: 1, voice: 'water', recipe: [22, 2], role: 'Viscous emerald gel that cushions falling Nitroglycerin from impact detonation and ferments Methane on Soil.' },

  // Volt & Optics (24..31)
  { id: 24, key: 'METAL', name: 'Metal', eco: 'volt', rgb: [158, 174, 192], glow: 0, voice: 'solid', recipe: [33, 35], role: 'Heat-conducting structural alloy that carries current, reflects lasers, boils water over lava, and corrodes in Acid.' },
  { id: 25, key: 'WIRE', name: 'Wire', eco: 'volt', rgb: [204, 128, 72], glow: 0, voice: 'electric', recipe: [24, 15], role: 'Copper electrical filament energized by source-rooted BFS circuits, emitting crackling arcs when powered.' },
  { id: 26, key: 'SPARK', name: 'Spark', eco: 'volt', rgb: [110, 234, 255], glow: 3, voice: 'electric', recipe: [4, 24], role: 'Transient electrical discharge that triggers conductors, ignites fuses, and ionizes Methane into Plasma.' },
  { id: 27, key: 'BATTERY', name: 'Battery', eco: 'volt', rgb: [52, 184, 162], glow: 2, voice: 'electric', recipe: [25, 26], role: 'Continuous power root that drives connected Wire, Metal, Gold, and Lamp circuits without ghost feedback loops.' },
  { id: 28, key: 'LAMP', name: 'Lamp', eco: 'volt', rgb: [162, 118, 48], glow: 0, voice: 'chime', recipe: [32, 25], role: 'Warm amber beacon illuminated by electrical current or direct Laser strikes, casting golden bounce light.' },
  { id: 29, key: 'PRISM', name: 'Prism', eco: 'volt', rgb: [188, 228, 255], glow: 2, voice: 'glass', recipe: [32, 9], role: 'Optical crystal that refracts an incoming Laser beam into three chromatic rays (cyan, gold, and magenta).' },
  { id: 30, key: 'LASER', name: 'Laser', eco: 'volt', rgb: [255, 62, 114], glow: 3, voice: 'laser', recipe: [28, 29], role: 'Rotatable coherent beam emitter that passes through Glass, splits on Prisms, bounces off Gold mirrors, and ignites Fuses.' },
  { id: 31, key: 'PLASMA', name: 'Plasma', eco: 'volt', rgb: [216, 112, 255], glow: 3, voice: 'electric', recipe: [26, 38], role: 'Superheated violet ionized gas that sustains itself in Methane clouds, melts Stone into Lava, and transmutes Gold.' },

  // Alchemy & Pyrotechnics (32..44)
  { id: 32, key: 'GLASS', name: 'Glass', eco: 'alchemy', rgb: [184, 224, 240], glow: 0, voice: 'glass', recipe: [1, 3], role: 'Transparent vitrified barrier immune to Acid and open to Laser beams, yet vulnerable to thermal shock and blasts.' },
  { id: 33, key: 'LAVA', name: 'Lava', eco: 'alchemy', rgb: [255, 86, 24], glow: 3, voice: 'lava', recipe: [4, 3], role: 'Incandescent molten magma that vitrifies Sand, ignites organics, heats Metal kettles, and cools to Obsidian in Water.' },
  { id: 34, key: 'OBSIDIAN', name: 'Obsidian', eco: 'alchemy', rgb: [66, 46, 88], glow: 0, voice: 'solid', recipe: [33, 2], role: 'Blast-proof volcanic glass impervious to explosions and Acid, ideal for heat shields and containment vaults.' },
  { id: 35, key: 'ASH', name: 'Ash', eco: 'alchemy', rgb: [154, 156, 162], glow: 0, voice: 'sand', recipe: [15, 3], role: 'Fine mineral cinder left by burned foliage and wood; combines with Oil into Gunpowder or Lava into Metal.' },
  { id: 36, key: 'SMOKE', name: 'Smoke', eco: 'alchemy', rgb: [88, 90, 98], glow: 0, voice: 'steam', recipe: [6, 3], role: 'Rising soot vapor from burning oil and blasts that seeds Steam into Clouds and condenses with Water into Acid.' },
  { id: 37, key: 'ACID', name: 'Acid', eco: 'alchemy', rgb: [144, 255, 62], glow: 2, voice: 'acid', recipe: [36, 2], role: 'Corrosive green reagent that rapidly dissolves bare Wire and Metal, eats Stone and Wood, yet stops at Glass, Gold, and Obsidian.' },
  { id: 38, key: 'METHANE', name: 'Methane', eco: 'alchemy', rgb: [92, 198, 178], glow: 0, voice: 'steam', recipe: [15, 37], role: 'Volatile teal gas that detonates explosively on open flame yet ionizes into swirling Plasma under electrical arcs.' },
  { id: 39, key: 'GUNPOWDER', name: 'Powder', eco: 'alchemy', rgb: [72, 68, 76], glow: 0, voice: 'boom', recipe: [35, 6], role: 'Dark explosive powder that detonates with shockwaves and embers when touched by fire, sparks, fuses, or lasers.' },
  { id: 40, key: 'FUSE', name: 'Fuse', eco: 'alchemy', rgb: [194, 156, 94], glow: 0, voice: 'fire', recipe: [15, 39], role: 'Braided slow-burning cord that carries ignition cleanly around corners to trigger Gunpowder, Nitro, or Thermite.' },
  { id: 41, key: 'THERMITE', name: 'Thermite', eco: 'alchemy', rgb: [192, 74, 58], glow: 1, voice: 'lava', recipe: [24, 39], role: 'White-hot metallic incendiary that melts straight downward through Metal, Stone, Glass, and even Obsidian.' },
  { id: 42, key: 'NITRO', name: 'Nitro', eco: 'alchemy', rgb: [244, 224, 126], glow: 1, voice: 'boom', recipe: [37, 6], role: 'Shock-sensitive golden liquid explosive that blasts wide craters on high drops unless cushioned gently by Slime.' },
  { id: 43, key: 'GOLD', name: 'Gold', eco: 'alchemy', rgb: [255, 208, 64], glow: 2, voice: 'chime', recipe: [24, 31], role: 'Noble corrosion-proof conductor and 45-degree optical mirror that shrugs off Acid while reflecting Laser beams.' },
  { id: 44, key: 'STARFIRE', name: 'Starfire', eco: 'alchemy', rgb: [255, 198, 255], glow: 3, voice: 'discovery', recipe: [43, 31], role: 'Apex celestial flame transmuted from Gold and Plasma that dances upward in luminous arcs and causes Vines to bloom.' },
] as const

export const TOTAL_ELEMENTS = ELEMENTS.length - 1 // 44
export const PRIMAL_IDS: readonly number[] = [1, 2, 3, 4, 5, 6]

export const ALL_ELEMENTS: readonly ElementDef[] = ELEMENTS.filter((e): e is ElementDef => e !== null)

export const EMBLEM_PATHS: Readonly<Record<number, string>> = {
  1: '<path d="M3 19c4-6 8-7 10-4s5 2 8 4H3z" fill="#e8c170"/><circle cx="9" cy="11" r="1.4" fill="#fae2a4"/><circle cx="15" cy="9" r="1.2" fill="#e8c170"/><circle cx="12" cy="7" r="1.1" fill="#fff0c2"/>',
  2: '<path d="M12 3C8.5 8.5 6 12 6 15a6 6 0 0 0 12 0c0-3-2.5-6.5-6-12z" fill="#38a6f7"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" stroke="#cceeff" stroke-width="1.8" stroke-linecap="round"/>',
  3: '<path d="M12 2.5c2 4 6 6.2 6 11a6 6 0 1 1-12 0c0-3 1.8-5.4 3.4-7.2-.2 2.2 1 3.3 1.4 3.3.5-2.6 1.2-5 1.2-7.1z" fill="#ff741c"/><path d="M12 10.5c1.6 1.8 2.6 3 2.6 4.8a2.6 2.6 0 0 1-5.2 0c0-1.5 1-3 2.6-4.8z" fill="#ffe47a"/>',
  4: '<polygon points="4,17 6,8 13,5 20,9 19,18 10,20" fill="#8d929e" stroke="#4d515a" stroke-width="1.2"/><polygon points="6,8 13,5 15,11 8,13" fill="#b7bcc7"/>',
  5: '<path d="M3 14c3-2 6-3 9-2s6-1 9 2v6H3v-6z" fill="#825332"/><circle cx="7" cy="16" r="1.3" fill="#52321b"/><circle cx="15" cy="17" r="1.5" fill="#52321b"/><circle cx="11" cy="15" r="1.1" fill="#b37b50"/>',
  6: '<path d="M12 4C8.8 9 7 12.2 7 15a5 5 0 0 0 10 0c0-2.8-1.8-6-5-11z" fill="#41352f" stroke="#857165" stroke-width="1.2"/><path d="M10 15.5a2.2 2.2 0 0 0 2 1.8" stroke="#c9b4a4" stroke-width="1.5" stroke-linecap="round"/>',
  7: '<path d="M7 18c0-2.5 2-3 2-5.5S7 9.5 7 7m5 12c0-2.8 2-3.2 2-6s-2-3.2-2-6m5 11c0-2.2 2-2.8 2-5s-2-2.8-2-5" stroke="#d8e7f5" stroke-width="2" stroke-linecap="round"/>',
  8: '<path d="M7 18h10.5a3.5 3.5 0 0 0 .5-7 5 5 0 0 0-9.6-1.4A3.8 3.8 0 0 0 7 18z" fill="#cbd8e8" stroke="#899cb5" stroke-width="1.2"/>',
  9: '<path d="M8 6l-2 5m6-6l-2 6m6-5l-2 5M9 14l-1.8 5m6.8-5l-1.8 5" stroke="#62ccff" stroke-width="2.1" stroke-linecap="round"/>',
  10: '<polygon points="7,17 12,11 17,17" fill="#edf2f8"/><polygon points="4,19 9,14 13,19" fill="#d3deea"/><polygon points="11,19 16,13 20,19" fill="#ffffff"/><circle cx="12" cy="8" r="1.3" fill="#fff"/>',
  11: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" stroke="#e4f2ff" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="12" r="2.2" fill="#9cd8ff"/>',
  12: '<polygon points="12,3 20,8 18,19 6,19 4,8" fill="#8ce0ff" stroke="#d8f6ff" stroke-width="1.3"/><path d="M12 3v16M4 8l8 4 8-4" stroke="#e6fbff" stroke-width="1.1"/>',
  13: '<polygon points="12,2.5 18.5,12 12,21.5 5.5,12" fill="#3ef0ff" stroke="#c8ffff" stroke-width="1.3"/><polygon points="12,6.5 15.2,12 12,17.5 8.8,12" fill="#e6ffff"/>',
  14: '<ellipse cx="12" cy="13" rx="4.5" ry="6.5" transform="rotate(-18 12 13)" fill="#d9b259" stroke="#806224" stroke-width="1.2"/><path d="M11 8c1 3 1.5 6 1 9" stroke="#f7df99" stroke-width="1.3" stroke-linecap="round"/>',
  15: '<path d="M6 20c2-6 5-10 12-15" stroke="#39b860" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="10" cy="11" rx="3.2" ry="1.8" transform="rotate(-35 10 11)" fill="#5ce082"/><ellipse cx="15" cy="13" rx="3.2" ry="1.8" transform="rotate(20 15 13)" fill="#43c769"/>',
  16: '<rect x="5" y="5" width="14" height="14" rx="2.5" fill="#9c6338" stroke="#5e391d" stroke-width="1.3"/><path d="M8 5v14M13 5v14M16 5v14" stroke="#754725" stroke-width="1.2"/>',
  17: '<path d="M4 18c0-4 2.5-6 4.5-6 1-2.5 4.5-3 6-1 2.2-1 5.5.8 5.5 7H4z" fill="#5aa85c"/><circle cx="9" cy="14" r="1.4" fill="#88d688"/><circle cx="15" cy="15" r="1.5" fill="#77c779"/>',
  18: '<circle cx="12" cy="7.5" r="3" fill="#f472b6"/><circle cx="16.5" cy="11" r="3" fill="#f472b6"/><circle cx="14.8" cy="16" r="3" fill="#f472b6"/><circle cx="9.2" cy="16" r="3" fill="#f472b6"/><circle cx="7.5" cy="11" r="3" fill="#f472b6"/><circle cx="12" cy="12" r="2.6" fill="#ffd95a"/>',
  19: '<circle cx="8" cy="9" r="2.2" fill="#ffe15c"/><circle cx="16" cy="8" r="1.8" fill="#fff099"/><circle cx="13" cy="14" r="2.5" fill="#f6c73c"/><circle cx="7" cy="17" r="1.6" fill="#ffe878"/><circle cx="18" cy="16" r="1.8" fill="#f6c73c"/>',
  20: '<ellipse cx="12" cy="14" rx="3.5" ry="4.5" fill="#e2ff5c"/><ellipse cx="8" cy="9" rx="3.5" ry="1.8" transform="rotate(-25 8 9)" fill="#f7ffcf" opacity="0.85"/><ellipse cx="16" cy="9" rx="3.5" ry="1.8" transform="rotate(25 16 9)" fill="#f7ffcf" opacity="0.85"/><circle cx="12" cy="8.5" r="2" fill="#524124"/>',
  21: '<circle cx="7.5" cy="13" r="2.6" fill="#cc5834"/><circle cx="12.2" cy="12.5" r="2.1" fill="#b34424"/><circle cx="16.8" cy="12" r="2.3" fill="#cc5834"/><path d="M10 15l-2 4m4-4v4m2-4l2 4M18 10l2-2" stroke="#e88966" stroke-width="1.3" stroke-linecap="round"/>',
  22: '<path d="M5 13a7 7 0 0 1 14 0H5z" fill="#70e8dc"/><rect x="10.2" y="13" width="3.6" height="6.5" rx="1.4" fill="#d9faf6"/><circle cx="9" cy="10" r="1.2" fill="#fff"/><circle cx="14.5" cy="9.5" r="1.3" fill="#fff"/>',
  23: '<path d="M5 17c0-5 2.5-10 7-10s7 5 7 10c0 2-2 3-7 3s-7-1-7-3z" fill="#32e098"/><circle cx="9.5" cy="13" r="1.5" fill="#c7ffea"/><circle cx="14" cy="15.5" r="1.1" fill="#c7ffea"/>',
  24: '<polygon points="4,15 8,7 20,7 16,15" fill="#b6c6d9" stroke="#627387" stroke-width="1.2"/><polygon points="4,15 16,15 16,18 4,18" fill="#7c8ea3"/>',
  25: '<path d="M4 16c3-8 6-8 8 0s5 8 8 0" stroke="#d9894c" stroke-width="2.8" stroke-linecap="round" fill="none"/><circle cx="4" cy="16" r="2" fill="#f2b880"/><circle cx="20" cy="16" r="2" fill="#f2b880"/>',
  26: '<polygon points="13,2 6,13 11.5,13 10.5,22 18,10.5 12.5,10.5" fill="#74eeff" stroke="#e6fcff" stroke-width="1"/>',
  27: '<rect x="5" y="7" width="14" height="13" rx="2" fill="#36b5a0" stroke="#a6f5e6" stroke-width="1.2"/><rect x="9" y="4" width="6" height="3" rx="1" fill="#e8c370"/><path d="M12 10.5v6M9 13.5h6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>',
  28: '<path d="M12 4a5.5 5.5 0 0 0-3.5 9.7c.7.6 1 1.4 1 2.3h5c0-.9.3-1.7 1-2.3A5.5 5.5 0 0 0 12 4z" fill="#ffd966" stroke="#b58124" stroke-width="1.2"/><rect x="9.5" y="17" width="5" height="3" rx="1" fill="#9c8a72"/>',
  29: '<polygon points="12,3 21,19 3,19" fill="#bce6ff" stroke="#fff" stroke-width="1.3"/><path d="M12 3l3 16M12 3l-3 16" stroke="#7dd3fc" stroke-width="1.1"/><path d="M17 11l4-1M18 14l4 1" stroke="#f472b6" stroke-width="1.6" stroke-linecap="round"/>',
  30: '<rect x="3" y="9" width="8" height="6" rx="1.5" fill="#9ba6b8" stroke="#4c5563" stroke-width="1.1"/><path d="M11 12h10" stroke="#ff3d75" stroke-width="3" stroke-linecap="round"/><path d="M11 12h10" stroke="#ffd1df" stroke-width="1.1" stroke-linecap="round"/>',
  31: '<circle cx="12" cy="12" r="7.5" fill="#c868ff" opacity="0.38"/><circle cx="12" cy="12" r="4.8" fill="#e094ff"/><circle cx="12" cy="12" r="2.2" fill="#ffffff"/>',
  32: '<rect x="5" y="4" width="14" height="16" rx="2" fill="#b4e0f2" fill-opacity="0.72" stroke="#e4f7ff" stroke-width="1.4"/><path d="M8 8l4-2m-4 6l8-4" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>',
  33: '<path d="M4 18c1-5 3-11 8-11s7 6 8 11H4z" fill="#ff5818"/><path d="M7 18c1-3 2.5-6 5-6s4 3 5 6H7z" fill="#ffd452"/>',
  34: '<polygon points="12,3 19,8 17,19 7,19 5,8" fill="#462e5e" stroke="#9e78c9" stroke-width="1.2"/><polygon points="12,3 15,10 12,15 8,9" fill="#6b4b8f"/>',
  35: '<path d="M4 18c2-4 5-6 8-6s6 2 8 6H4z" fill="#9c9ea6"/><circle cx="9" cy="10" r="1.2" fill="#c8cad1"/><circle cx="15" cy="9" r="1.3" fill="#b5b7bf"/>',
  36: '<circle cx="9" cy="15" r="4" fill="#666975"/><circle cx="14.5" cy="13.5" r="4.5" fill="#7c808f"/><circle cx="12" cy="9" r="3.5" fill="#9296a6"/>',
  37: '<path d="M9 4h6v3l4 10a2.5 2.5 0 0 1-2.3 3.5H7.3A2.5 2.5 0 0 1 5 17l4-10V4z" fill="#2d3a24" stroke="#96ff42" stroke-width="1.3"/><path d="M6.5 16h11l1 1.5A1.8 1.8 0 0 1 17 20H7a1.8 1.8 0 0 1-1.5-2.5L6.5 16z" fill="#96ff42"/>',
  38: '<circle cx="9" cy="14" r="3.5" fill="#5ec7b2" opacity="0.8"/><circle cx="15" cy="10" r="4" fill="#7be0cb" opacity="0.75"/><circle cx="13" cy="16" r="2.8" fill="#a8f5e5" opacity="0.85"/>',
  39: '<circle cx="11" cy="14" r="6" fill="#494650" stroke="#858091" stroke-width="1.2"/><path d="M15 9l3-3" stroke="#d9a452" stroke-width="2" stroke-linecap="round"/><circle cx="19" cy="5" r="2" fill="#ffd152"/>',
  40: '<path d="M4 18c4-1 6-6 9-9s4-3 6-4" stroke="#c9a05d" stroke-width="2.8" stroke-linecap="round" fill="none"/><circle cx="19" cy="5" r="2.4" fill="#ff9e2c"/><circle cx="19" cy="5" r="1.1" fill="#fff3b0"/>',
  41: '<path d="M5 18l7-12 7 12H5z" fill="#c74a3a" stroke="#ff9c70" stroke-width="1.2"/><circle cx="12" cy="14" r="2.5" fill="#fff0b8"/>',
  42: '<rect x="7" y="4" width="10" height="16" rx="3" fill="#f5e07a" stroke="#b89828" stroke-width="1.3"/><path d="M10 10h4m-2-2v4" stroke="#9b2c2c" stroke-width="1.8" stroke-linecap="round"/>',
  43: '<polygon points="4,16 7,9 17,9 20,16" fill="#ffd242" stroke="#a67814" stroke-width="1.2"/><polygon points="7,9 17,9 15,12 9,12" fill="#fff0a8"/>',
  44: '<polygon points="12,2 14.6,9.2 22,12 14.6,14.8 12,22 9.4,14.8 2,12 9.4,9.2" fill="#ffc4ff" stroke="#ffffff" stroke-width="1"/><circle cx="12" cy="12" r="2.5" fill="#fff6b8"/>',
}

export function getElSvg(id: number, size = 22): string {
  const inner = EMBLEM_PATHS[id] || '<circle cx="12" cy="12" r="7" fill="#ccc"/>'
  return `<svg class="vial-svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${inner}</svg>`
}

export const RECIPE_MAP = new Map<number, number>()
for (let i = 1; i <= TOTAL_ELEMENTS; i++) {
  const e = ELEMENTS[i]
  if (e?.recipe) {
    const [a, b] = e.recipe
    const k1 = (a << 8) | b
    const k2 = (b << 8) | a
    if (!RECIPE_MAP.has(k1)) RECIPE_MAP.set(k1, e.id)
    if (!RECIPE_MAP.has(k2)) RECIPE_MAP.set(k2, e.id)
  }
}

export interface ReachabilityResult {
  total: number
  reachable: number
  unreachable: string[]
  rounds: number
}

export function verifyReachability(): ReachabilityResult {
  const owned = new Set<number>(PRIMAL_IDS)
  let changed = true
  let rounds = 0
  while (changed && rounds < 20) {
    changed = false
    rounds++
    for (let i = 1; i <= TOTAL_ELEMENTS; i++) {
      if (owned.has(i)) continue
      const r = ELEMENTS[i]?.recipe
      if (r && owned.has(r[0]) && owned.has(r[1])) {
        owned.add(i)
        changed = true
      }
    }
  }
  const unreachable: string[] = []
  for (let i = 1; i <= TOTAL_ELEMENTS; i++) {
    if (!owned.has(i)) unreachable.push(ELEMENTS[i]?.name ?? String(i))
  }
  return { total: TOTAL_ELEMENTS, reachable: owned.size, unreachable, rounds }
}

export function getCraftableUndiscovered(discovered: ReadonlySet<number>): ElementDef[] {
  const craftable: ElementDef[] = []
  for (let i = 1; i <= TOTAL_ELEMENTS; i++) {
    if (discovered.has(i)) continue
    const e = ELEMENTS[i]
    if (e?.recipe && discovered.has(e.recipe[0]) && discovered.has(e.recipe[1])) {
      craftable.push(e)
    }
  }
  return craftable
}
