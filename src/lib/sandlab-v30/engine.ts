/**
 * Sandlab 3.0 — Complete 44-Element Emergent Cellular Automata Engine,
 * 3 Living Dioramas, 5 Sculpted Daily Story Challenges, Source-Rooted BFS Electricity,
 * 45° Optics Laser Engine, Real-Time Bounce Light Grid, and Canvas Pixel Renderer.
 *
 * Works both attached to an HTMLCanvasElement (browser) and headless (Vitest).
 */

import {
  EL,
  ELEMENTS,
  PRIMAL_IDS,
  RECIPE_MAP,
  TOTAL_ELEMENTS,
  type EcosystemId,
} from './elements'
import { SoundEngine } from './sound'
import {
  decodeGridRle,
  decodeSeedHash,
  encodeSeedPayload,
  legacySceneDioramaIndex,
  parseLegacySceneId,
  type StudioMode,
} from './seed'

export interface Emitter {
  x: number
  y: number
  el: number
  rate: number
  radius: number
}

export interface LaserBeam {
  x0: number
  y0: number
  x1: number
  y1: number
  color: string
}

export interface Particle {
  gx: number
  gy: number
  vx: number
  vy: number
  r: number
  g: number
  b: number
  life: number
  maxLife: number
  size: number
  kind: 'ember' | 'wisp' | 'droplet' | 'shard' | 'star'
}

export interface Shockwave {
  gx: number
  gy: number
  r: number
  maxR: number
  color: string
  alpha: number
}

export interface ElectricArc {
  x0: number
  y0: number
  x1: number
  y1: number
  life: number
}

export interface PuzzleEval {
  m1: string
  m1Class: '' | 'ok' | 'danger'
  m2: string
  m2Class: '' | 'ok' | 'danger'
  failMsg?: string
}

export interface PuzzleState {
  type: 'glass_bridge' | 'rainmaker' | 'vault_circuit' | 'prism_vault' | 'magma_dam'
  startedAt: number
  solved: boolean
  failed: boolean
  bridgeCells?: number[]
  bridgeBounds?: { gx0: number; gx1: number; gy0: number; gy1: number }
  beaconCells?: number[]
  beaconCenter?: { x: number; y: number }
  bridgePct?: number
  beaconLit?: boolean
  chargeTicks?: number
  chargeTarget?: number
  terraceBox?: { x0: number; x1: number; y0: number; y1: number }
  kettleCenter?: { x: number; y: number }
  flowers?: number
  clouds?: number
  lampGroups?: number[][]
  lampCenters?: { x: number; y: number }[]
  litCount?: number
  holdTicks?: number
  holdTarget?: number
  initialGp?: number
  remainingGp?: number
  laserRefracted?: boolean
  vaultBox?: { x0: number; x1: number; y0: number; y1: number }
  sanctuaryBox?: { x0: number; x1: number; y0: number; y1: number }
  breachPoint?: { x: number; y: number }
  surviveTicks?: number
  surviveTarget?: number
}

export interface PuzzleSpec {
  readonly id: number
  readonly roman: string
  readonly title: string
  readonly allowed: readonly number[]
  readonly icon1: number
  readonly icon2: number
}

export const PUZZLES: readonly PuzzleSpec[] = [
  {
    id: 0,
    roman: 'I',
    title: 'I · The Glass Crossing',
    allowed: [EL.WIRE, EL.METAL, EL.WATER, EL.OBSIDIAN, EL.STONE, EL.GUNPOWDER],
    icon1: EL.GLASS,
    icon2: EL.LAMP,
  },
  {
    id: 1,
    roman: 'II',
    title: 'II · The Dry Sanctuary',
    // Strictly NO EL.STEAM — players must boil Water in the 2-row conductive metal kettle!
    allowed: [EL.FIRE, EL.WATER, EL.SEED, EL.SOIL],
    icon1: EL.CLOUD,
    icon2: EL.FLOWER,
  },
  {
    id: 2,
    roman: 'III',
    title: 'III · The Acid Vault',
    allowed: [EL.WIRE, EL.METAL, EL.GOLD, EL.GLASS, EL.OBSIDIAN, EL.SALT],
    icon1: EL.LAMP,
    icon2: EL.BATTERY,
  },
  {
    id: 3,
    roman: 'IV',
    title: 'IV · The Sun Mirror',
    allowed: [EL.PRISM, EL.GOLD, EL.METAL, EL.GLASS, EL.STONE],
    icon1: EL.PRISM,
    icon2: EL.GUNPOWDER,
  },
  {
    id: 4,
    roman: 'V',
    title: 'V · The Magma Dam',
    allowed: [EL.CRYO, EL.WATER, EL.ICE, EL.STONE, EL.OBSIDIAN, EL.SAND],
    icon1: EL.FLOWER,
    icon2: EL.CRYO,
  },
] as const

export interface EngineCallbacks {
  onDiscovery?: (elId: number, aId: number, bId: number) => void
  onDailyHud?: (ev: PuzzleEval) => void
  onPuzzleResult?: (won: boolean, failMsg?: string) => void
  onSealedVaultCue?: () => void
  onLegacySeedFallback?: (sceneId: string, dioramaIdx: number) => void
  onStateChange?: () => void
}

const FLOWER_PALETTES: readonly (readonly [number, number, number])[] = [
  [246, 108, 166], // Rose Coral
  [255, 212, 74], // Marigold Gold
  [152, 168, 255], // Periwinkle Iris
  [255, 178, 198], // Sakura Blush
  [204, 128, 255], // Violet Orchid
]

function hash2D(ix: number, iy: number): number {
  let h = (ix * 374761393 + iy * 668265263) ^ 0x5bf03635
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash2D(ix, iy)
  const b = hash2D(ix + 1, iy)
  const c = hash2D(ix, iy + 1)
  const d = hash2D(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0
}

function packABGR(r: number, g: number, b: number, a = 255): number {
  return ((a & 255) << 24) | (clamp255(b) << 16) | (clamp255(g) << 8) | clamp255(r)
}

export function isLiquid(el: number): boolean {
  return (
    el === EL.WATER ||
    el === EL.OIL ||
    el === EL.ACID ||
    el === EL.LAVA ||
    el === EL.CRYO ||
    el === EL.SLIME ||
    el === EL.NITRO ||
    el === EL.RAIN
  )
}

export function isGas(el: number): boolean {
  return (
    el === EL.STEAM ||
    el === EL.SMOKE ||
    el === EL.METHANE ||
    el === EL.CLOUD ||
    el === EL.POLLEN ||
    el === EL.SPORE ||
    el === EL.FIRE ||
    el === EL.STARFIRE ||
    el === EL.PLASMA
  )
}

export function isConductive(el: number): boolean {
  return el === EL.METAL || el === EL.WIRE || el === EL.GOLD || el === EL.WATER || el === EL.SALT
}

export function isFlammable(el: number): boolean {
  return (
    el === EL.OIL ||
    el === EL.WOOD ||
    el === EL.VINE ||
    el === EL.FLOWER ||
    el === EL.MOSS ||
    el === EL.SEED ||
    el === EL.GUNPOWDER ||
    el === EL.FUSE ||
    el === EL.METHANE ||
    el === EL.NITRO ||
    el === EL.THERMITE
  )
}

export const STORAGE_KEY = 'sandlab_v30_state_v1'

export class SandlabEngine {
  W = 310
  H = 194
  N = 310 * 194

  grid = new Uint8Array(this.N)
  meta = new Uint8Array(this.N)
  colorVar = new Uint8Array(this.N)
  lock = new Uint8Array(this.N)
  stamp = new Uint8Array(this.N)
  texNoise = new Float32Array(this.N)

  LW = 78
  LH = 49
  lightR = new Float32Array(78 * 49)
  lightG = new Float32Array(78 * 49)
  lightB = new Float32Array(78 * 49)
  lightTmpR = new Float32Array(78 * 49)
  lightTmpG = new Float32Array(78 * 49)
  lightTmpB = new Float32Array(78 * 49)

  emitters: Emitter[] = []
  laserBeams: LaserBeam[] = []
  particles: Particle[] = []
  shockwaves: Shockwave[] = []
  electricArcs: ElectricArc[] = []
  private undoStack: { grid: Uint8Array; meta: Uint8Array; colorVar: Uint8Array }[] = []
  private readonly MAX_UNDO = 12

  private elecVisited = new Uint8Array(0)
  private elecQueue = new Int32Array(0)

  // Application state
  mode: StudioMode = 'diorama'
  dioramaIdx = 0
  puzzleIdx = 0
  activeEco: EcosystemId = 'primal'
  brushEl: number = EL.FIRE
  brushSize = 4
  laserDir = 0
  erasing = false
  paused = false
  godMode = false
  viewingSharedSeed = false
  hasPaintedInLab = false
  discovered = new Set<number>(PRIMAL_IDS)
  recentRecipes: { id: number; a: number; b: number }[] = []
  dailyClears: Record<string, { time: number; stars: number }> = {}
  puzzleState: PuzzleState | null = null
  lastPoppedEl = 0
  tick = 0
  shakeMag = 0

  readonly audio = new SoundEngine()
  private callbacks: EngineCallbacks

  // Browser canvas buffers (null when headless)
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private pixelCanvas: HTMLCanvasElement | null = null
  private pixelCtx: CanvasRenderingContext2D | null = null
  private imgData: ImageData | null = null
  private img32: Uint32Array | null = null
  private bgCanvas: HTMLCanvasElement | null = null
  private bgCtx: CanvasRenderingContext2D | null = null
  private glowCanvas: HTMLCanvasElement | null = null
  private glowCtx: CanvasRenderingContext2D | null = null

  constructor(callbacks: EngineCallbacks = {}) {
    this.callbacks = callbacks
    this.buildTexNoise()
  }

  attachCanvas(canvas: HTMLCanvasElement): void {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d', { alpha: false })
    this.pixelCanvas = document.createElement('canvas')
    this.pixelCtx = this.pixelCanvas.getContext('2d')
    this.bgCanvas = document.createElement('canvas')
    this.bgCtx = this.bgCanvas.getContext('2d')
    this.glowCanvas = document.createElement('canvas')
    this.glowCtx = this.glowCanvas.getContext('2d')
  }

  loadSavedState(): void {
    if (typeof window === 'undefined') return
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const saved = JSON.parse(raw)
      if (Array.isArray(saved.discovered)) {
        this.discovered = new Set<number>(PRIMAL_IDS)
        for (const id of saved.discovered) {
          if (id >= 1 && id <= TOTAL_ELEMENTS) this.discovered.add(id)
        }
      }
      if (Array.isArray(saved.recentRecipes)) this.recentRecipes = saved.recentRecipes.slice(0, 24)
      if (saved.dailyClears && typeof saved.dailyClears === 'object') this.dailyClears = saved.dailyClears
    } catch {
      /* ignore storage errors */
    }
  }

  saveState(): void {
    if (this.viewingSharedSeed || typeof window === 'undefined') return
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          discovered: [...this.discovered],
          recentRecipes: this.recentRecipes.slice(0, 24),
          dailyClears: this.dailyClears,
        }),
      )
    } catch {
      /* ignore storage errors */
    }
  }

  private buildTexNoise(): void {
    this.texNoise = new Float32Array(this.N)
    for (let y = 0; y < this.H; y++) {
      const row = y * this.W
      for (let x = 0; x < this.W; x++) {
        const n1 = valueNoise2D(x * 0.09, y * 0.14)
        const n2 = valueNoise2D(x * 0.24 + 17.3, y * 0.26 + 9.1)
        const n3 = valueNoise2D(x * 0.55 + 41.7, y * 0.55 + 23.4)
        this.texNoise[row + x] = (n1 * 0.52 + n2 * 0.32 + n3 * 0.16) * 2 - 1
      }
    }
  }

  resizeGrid(preserve = false, stageW = 1428, stageH = 888): void {
    const cw = Math.max(240, Math.round(stageW))
    const ch = Math.max(240, Math.round(stageH))

    const targetPitch = cw < 600 ? 2.95 : 4.45
    const newW = Math.max(108, Math.min(340, Math.round(cw / targetPitch)))
    const newH = Math.max(108, Math.min(320, Math.round(ch / targetPitch)))

    const oldGrid = preserve ? this.grid : null
    const oldMeta = preserve ? this.meta : null
    const oldCV = preserve ? this.colorVar : null
    const oldLock = preserve ? this.lock : null
    const oldW = this.W
    const oldH = this.H

    this.W = newW
    this.H = newH
    this.N = newW * newH

    this.LW = Math.ceil(this.W / 4)
    this.LH = Math.ceil(this.H / 4)
    this.lightR = new Float32Array(this.LW * this.LH)
    this.lightG = new Float32Array(this.LW * this.LH)
    this.lightB = new Float32Array(this.LW * this.LH)
    this.lightTmpR = new Float32Array(this.LW * this.LH)
    this.lightTmpG = new Float32Array(this.LW * this.LH)
    this.lightTmpB = new Float32Array(this.LW * this.LH)

    this.grid = new Uint8Array(this.N)
    this.meta = new Uint8Array(this.N)
    this.colorVar = new Uint8Array(this.N)
    this.lock = new Uint8Array(this.N)
    this.stamp = new Uint8Array(this.N)
    this.buildTexNoise()

    if (preserve && oldGrid && oldMeta && oldCV && oldLock) {
      const copyW = Math.min(oldW, this.W)
      const copyH = Math.min(oldH, this.H)
      for (let y = 0; y < copyH; y++) {
        for (let x = 0; x < copyW; x++) {
          const ni = y * this.W + x
          const oi = y * oldW + x
          this.grid[ni] = oldGrid[oi]
          this.meta[ni] = oldMeta[oi]
          this.colorVar[ni] = oldCV[oi]
          this.lock[ni] = oldLock[oi]
        }
      }
    }

    if (this.canvas && this.pixelCanvas && this.pixelCtx && this.glowCanvas) {
      this.canvas.width = cw
      this.canvas.height = ch
      this.pixelCanvas.width = this.W
      this.pixelCanvas.height = this.H
      this.imgData = this.pixelCtx.createImageData(this.W, this.H)
      this.img32 = new Uint32Array(this.imgData.data.buffer)
      this.glowCanvas.width = Math.max(48, Math.round(this.W / 3))
      this.glowCanvas.height = Math.max(48, Math.round(this.H / 3))
      this.buildObservatoryBackdrop(cw, ch)
    }
  }

  clearGrid(): void {
    this.grid.fill(0)
    this.meta.fill(0)
    this.colorVar.fill(0)
    this.lock.fill(0)
    this.stamp.fill(0)
    this.emitters = []
    this.laserBeams = []
    this.particles = []
    this.shockwaves = []
    this.electricArcs = []
  }

  pushUndo(): void {
    this.undoStack.push({
      grid: new Uint8Array(this.grid),
      meta: new Uint8Array(this.meta),
      colorVar: new Uint8Array(this.colorVar),
    })
    if (this.undoStack.length > this.MAX_UNDO) this.undoStack.shift()
  }

  popUndo(): void {
    if (!this.undoStack.length) return
    const snap = this.undoStack.pop()!
    if (snap.grid.length !== this.N) return
    for (let i = 0; i < this.N; i++) {
      if (!this.lock[i]) {
        this.grid[i] = snap.grid[i]
        this.meta[i] = snap.meta[i]
        this.colorVar[i] = snap.colorVar[i]
      }
    }
  }

  forceCell(x: number, y: number, el: number, m = 0, locked = 0): void {
    if (x < 0 || x >= this.W || y < 0 || y >= this.H) return
    const i = y * this.W + x
    this.grid[i] = el
    this.meta[i] = m
    this.colorVar[i] = (Math.random() * 255) | 0
    this.lock[i] = locked
  }

  fillRectRel(x0: number, y0: number, x1: number, y1: number, el: number, m = 0, locked = 0): void {
    const ix0 = Math.max(0, Math.floor(x0 * this.W))
    const iy0 = Math.max(0, Math.floor(y0 * this.H))
    const ix1 = Math.min(this.W - 1, Math.floor(x1 * this.W))
    const iy1 = Math.min(this.H - 1, Math.floor(y1 * this.H))
    for (let y = iy0; y <= iy1; y++) {
      for (let x = ix0; x <= ix1; x++) this.forceCell(x, y, el, m, locked)
    }
  }

  fillCircleRel(cx: number, cy: number, rRel: number, el: number, m = 0, locked = 0): void {
    const ix = Math.floor(cx * this.W)
    const iy = Math.floor(cy * this.H)
    const r = Math.max(2, Math.round(rRel * Math.min(this.W, this.H)))
    const r2 = r * r
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r2) this.forceCell(ix + dx, iy + dy, el, m, locked)
      }
    }
  }

  drawLineGrid(x0: number, y0: number, x1: number, y1: number, r: number, el: number, m = 0, locked = 0): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)))
    const r2 = r * r
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const cx = Math.round(x0 + (x1 - x0) * t)
      const cy = Math.round(y0 + (y1 - y0) * t)
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy <= r2) this.forceCell(cx + dx, cy + dy, el, m, locked)
        }
      }
    }
  }

  private sculptArchCorbel(x0Rel: number, y0Rel: number, x1Rel: number, y1Rel: number, el: number = EL.STONE): void {
    const ix0 = Math.floor(x0Rel * this.W)
    const iy0 = Math.floor(y0Rel * this.H)
    const ix1 = Math.floor(x1Rel * this.W)
    const iy1 = Math.floor(y1Rel * this.H)
    for (let y = iy0; y <= iy1; y++) {
      const t = (y - iy0) / Math.max(1, iy1 - iy0)
      const shrink = Math.floor(t * (ix1 - ix0) * 0.45)
      for (let x = ix0 + shrink; x <= ix1 - shrink; x++) this.forceCell(x, y, el, 0, 1)
    }
  }

  spawnParticle(
    gx: number,
    gy: number,
    vx: number,
    vy: number,
    r: number,
    g: number,
    b: number,
    life = 28,
    size = 2.2,
    kind: Particle['kind'] = 'ember',
  ): void {
    if (this.particles.length > 360) this.particles.shift()
    this.particles.push({ gx, gy, vx, vy, r, g, b, life, maxLife: life, size, kind })
  }

  spawnShockwave(gx: number, gy: number, maxR: number, color = 'rgba(255, 206, 112, 0.9)'): void {
    if (this.shockwaves.length > 14) this.shockwaves.shift()
    this.shockwaves.push({ gx, gy, r: 2, maxR, color, alpha: 1 })
  }

  spawnElectricArc(x0: number, y0: number, x1: number, y1: number): void {
    if (this.electricArcs.length > 24) this.electricArcs.shift()
    this.electricArcs.push({ x0, y0, x1, y1, life: 6 })
  }

  unlockDiscovery(elId: number, aId: number, bId: number, gx = -1, gy = -1): void {
    // Strictly award discoveries ONLY during active Sandbox Discovery Lab (0 Diorama Codex leaks!)
    if (this.mode !== 'sandbox') return
    if (this.discovered.has(elId)) return
    this.discovered.add(elId)
    this.lastPoppedEl = elId
    this.recentRecipes.unshift({ id: elId, a: aId, b: bId })
    if (this.recentRecipes.length > 24) this.recentRecipes.pop()
    this.saveState()

    if (gx >= 0 && gy >= 0) {
      for (let k = 0; k < 18; k++) {
        const ang = (k / 18) * Math.PI * 2 + Math.random() * 0.25
        const spd = 1.2 + Math.random() * 2.2
        this.spawnParticle(gx, gy, Math.cos(ang) * spd, Math.sin(ang) * spd - 0.5, 255, 224, 118, 36, 3.0, 'star')
      }
      this.spawnShockwave(gx, gy, 16, 'rgba(248, 214, 116, 0.85)')
    }

    this.audio.play('discovery', 0.95)
    this.callbacks.onDiscovery?.(elId, aId, bId)
    this.callbacks.onStateChange?.()
  }

  explodeAt(cx: number, cy: number, radius: number, power = 1): void {
    this.audio.play('boom', Math.min(1, power))
    this.shakeMag = Math.min(8, this.shakeMag + 3.6 * power)
    this.spawnShockwave(cx, cy, radius * 2.4, 'rgba(255, 198, 92, 0.92)')
    for (let k = 0; k < 22; k++) {
      const ang = Math.random() * Math.PI * 2
      const spd = 1.4 + Math.random() * 3.8 * power
      this.spawnParticle(
        cx,
        cy,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 0.8,
        255,
        185 + ((Math.random() * 65) | 0),
        75,
        24 + ((Math.random() * 18) | 0),
        2.5,
        'ember',
      )
    }
    for (let k = 0; k < 8; k++) {
      this.spawnParticle(
        cx + (Math.random() - 0.5) * 4,
        cy + (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 0.8,
        -0.5 - Math.random() * 0.9,
        130,
        126,
        134,
        34,
        4.5,
        'wisp',
      )
    }
    const r2 = radius * radius
    for (let dy = -radius; dy <= radius; dy++) {
      const y = cy + dy
      if (y <= 1 || y >= this.H - 2) continue
      for (let dx = -radius; dx <= radius; dx++) {
        const x = cx + dx
        if (x <= 1 || x >= this.W - 2) continue
        const d2 = dx * dx + dy * dy
        if (d2 > r2) continue
        const idx = y * this.W + x
        if (this.lock[idx]) continue
        const cell = this.grid[idx]
        if (cell === EL.OBSIDIAN) continue
        if (cell === EL.GLASS) {
          this.grid[idx] = EL.EMPTY
          this.meta[idx] = 0
          if (Math.random() < 0.25) {
            this.spawnParticle(x, y, dx * 0.28, dy * 0.28 - 1.2, 200, 244, 255, 22, 2.2, 'shard')
          }
          continue
        }
        if (cell === EL.THERMITE) {
          this.meta[idx] = 52
          continue
        }
        if (d2 < r2 * 0.55) {
          this.grid[idx] = Math.random() < 0.58 ? EL.FIRE : EL.SMOKE
          this.meta[idx] = 28 + ((Math.random() * 20) | 0)
        } else if (cell !== EL.STONE || power >= 1.3) {
          if (Math.random() < 0.68) {
            this.grid[idx] = Math.random() < 0.35 ? EL.FIRE : EL.EMPTY
            this.meta[idx] = 20
          }
        }
      }
    }
  }

  ensureValidActiveEco(): void {
    if (this.mode === 'daily' || this.godMode) return
    const hasAny = ELEMENTS.some((e) => e && e.eco === this.activeEco && this.discovered.has(e.id))
    if (!hasAny) {
      this.activeEco = 'primal'
    }
    if (!this.discovered.has(this.brushEl)) {
      const fallback = ELEMENTS.find((e) => e && e.eco === this.activeEco && this.discovered.has(e.id))
      this.brushEl = fallback ? fallback.id : this.mode === 'diorama' ? EL.FIRE : EL.SAND
    }
  }

  /* =========================================================================
     3 LIVING INTERACTIVE DIORAMAS
     ========================================================================= */
  loadDiorama(idx: number, skipHash = false): void {
    this.mode = 'diorama'
    if (!skipHash) this.viewingSharedSeed = false
    this.dioramaIdx = ((idx % 3) + 3) % 3
    this.puzzleState = null
    this.ensureValidActiveEco()
    this.clearGrid()

    const W = this.W
    const H = this.H

    if (this.dioramaIdx === 0) {
      // DIORAMA 1: VOLCANO WEATHER TERRARIUM
      const surfaceY = new Int32Array(W)
      for (let x = 0; x < W; x++) {
        const rx = x / W
        let topY = 0.87
        if (rx < 0.34) {
          const d = Math.abs(rx - 0.16)
          topY = 0.87 - Math.max(0, 0.38 - d * 2.15)
          if (d < 0.048) topY += (0.048 - d) * 1.6
        } else if (rx > 0.58) {
          const d = Math.abs(rx - 0.79)
          const plateau = d < 0.09 ? 0.31 : Math.max(0, 0.31 - (d - 0.09) * 1.9)
          topY = 0.87 - plateau
        }
        const yStart = Math.floor(topY * H)
        surfaceY[x] = yStart
        for (let y = yStart; y < H; y++) {
          let el: number = EL.STONE
          if (rx > 0.6 && y < yStart + Math.max(5, Math.floor(H * 0.055))) el = EL.SOIL
          else if (rx > 0.3 && rx < 0.64 && y < yStart + 4) el = EL.SAND
          this.forceCell(x, y, el, 0, y >= H - 2 ? 1 : 0)
        }
      }
      for (let x = Math.floor(0.28 * W); x < Math.floor(0.66 * W); x++) {
        for (let y = Math.floor(0.69 * H); y < Math.floor(0.87 * H); y++) {
          if (this.grid[y * W + x] === EL.EMPTY) this.forceCell(x, y, EL.WATER)
        }
      }
      const calX = Math.floor(0.16 * W)
      const calY = surfaceY[calX] + 1
      this.fillCircleRel(0.16, calY / H, 0.05, EL.LAVA)
      this.drawLineGrid(Math.floor(0.19 * W), calY, Math.floor(0.31 * W), Math.floor(0.7 * H), 2, EL.LAVA)

      const cloudClusters = [
        [0.42, 0.17, 0.052],
        [0.46, 0.155, 0.058],
        [0.51, 0.175, 0.048],
        [0.68, 0.16, 0.05],
        [0.73, 0.145, 0.058],
        [0.78, 0.165, 0.048],
      ]
      for (const [cx, cy, cr] of cloudClusters) this.fillCircleRel(cx, cy, cr, EL.CLOUD, 175)
      for (let k = 0; k < 28; k++) {
        this.forceCell(
          Math.floor((0.4 + Math.random() * 0.42) * W),
          Math.floor((0.23 + Math.random() * 0.28) * H),
          EL.RAIN,
        )
      }

      const tx = Math.floor(0.79 * W)
      const ty = surfaceY[tx] + 2
      const trunkH = Math.max(12, Math.min(Math.floor(0.16 * H), Math.floor(0.22 * W)))
      this.drawLineGrid(tx, ty, tx, ty - trunkH, 2, EL.WOOD)
      this.drawLineGrid(
        tx,
        ty - Math.floor(trunkH * 0.65),
        tx - Math.max(6, Math.floor(0.045 * W)),
        ty - Math.floor(trunkH * 1.15),
        1,
        EL.WOOD,
      )
      this.drawLineGrid(
        tx,
        ty - Math.floor(trunkH * 0.7),
        tx + Math.max(6, Math.floor(0.045 * W)),
        ty - Math.floor(trunkH * 1.1),
        1,
        EL.WOOD,
      )

      const canopyCY = ty - Math.floor(trunkH * 1.18)
      const cr = Math.max(6, Math.floor(0.064 * Math.min(W, H)))
      const subLobes = [
        [tx, canopyCY - Math.floor(cr * 0.25), cr * 1.15],
        [tx - Math.floor(cr * 0.95), canopyCY + Math.floor(cr * 0.15), cr * 0.85],
        [tx + Math.floor(cr * 0.95), canopyCY + Math.floor(cr * 0.1), cr * 0.85],
      ]
      for (const [lx, ly, lr] of subLobes) {
        const ri = Math.ceil(lr)
        for (let dy = -ri; dy <= ri; dy++) {
          for (let dx = -ri; dx <= ri; dx++) {
            const d = Math.hypot(dx / 1.15, dy)
            if (d <= lr && (d < lr * 0.78 || Math.random() < 0.7)) {
              const px = Math.round(lx + dx)
              const py = Math.round(ly + dy)
              if (px > 1 && px < W - 2 && py > 1 && py < H - 2 && this.grid[py * W + px] === EL.EMPTY) {
                this.forceCell(px, py, EL.VINE, 0)
              }
            }
          }
        }
      }
      const blossomTufts = [
        [tx - Math.floor(cr * 0.6), canopyCY - Math.floor(cr * 0.55), 0],
        [tx + Math.floor(cr * 0.45), canopyCY - Math.floor(cr * 0.7), 50],
        [tx - Math.floor(cr * 1.1), canopyCY + Math.floor(cr * 0.05), 150],
        [tx + Math.floor(cr * 1.05), canopyCY - Math.floor(cr * 0.1), 0],
        [tx, canopyCY - Math.floor(cr * 0.15), 50],
      ]
      for (const [bx, by, pal] of blossomTufts) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (Math.abs(dx) + Math.abs(dy) <= 1) this.forceCell(bx + dx, by + dy, EL.FLOWER, pal)
          }
        }
      }
      for (let x = Math.floor(0.67 * W); x < Math.floor(0.9 * W); x++) {
        const sy = surfaceY[x] - 1
        if (sy > 1 && this.grid[sy * W + x] === EL.EMPTY) {
          if (Math.random() < 0.72) this.forceCell(x, sy, EL.MOSS)
          else if (Math.random() < 0.14) this.forceCell(x, sy, EL.FLOWER, (x % 2) * 50)
        }
      }
      for (let k = 0; k < 18; k++) {
        const fx = Math.floor((0.66 + Math.random() * 0.26) * W)
        const fy = Math.max(4, canopyCY - cr + Math.floor((Math.random() - 0.2) * cr * 2.2))
        if (this.grid[fy * W + fx] === EL.EMPTY) this.forceCell(fx, fy, EL.FIREFLY, (k * 17) & 255)
      }
      this.emitters.push({ x: calX, y: Math.max(3, calY - 3), el: EL.LAVA, rate: 5, radius: 2 })
      this.emitters.push({ x: Math.floor(0.32 * W), y: Math.floor(0.66 * H), el: EL.STEAM, rate: 4, radius: 2 })
      this.emitters.push({ x: Math.floor(0.45 * W), y: Math.floor(0.82 * H), el: EL.WATER, rate: 10, radius: 2 })
    } else if (this.dioramaIdx === 1) {
      // DIORAMA 2: OPTICS & FUSE LAB
      this.fillRectRel(0.0, 0.92, 1.0, 1.0, EL.STONE, 0, 1)
      this.fillRectRel(0.05, 0.26, 0.42, 0.29, EL.STONE)
      this.fillRectRel(0.05, 0.62, 0.36, 0.65, EL.STONE)

      this.fillRectRel(0.08, 0.2, 0.12, 0.26, EL.BATTERY, 0, 1)
      this.drawLineGrid(Math.floor(0.12 * W), Math.floor(0.23 * H), Math.floor(0.38 * W), Math.floor(0.23 * H), 1, EL.WIRE)
      this.fillCircleRel(0.24, 0.2, 0.025, EL.LAMP, 48)
      this.fillCircleRel(0.38, 0.2, 0.025, EL.LAMP, 48)

      const beamY = Math.floor(0.495 * H)
      const prismX = Math.floor(0.42 * W)
      const prismR = Math.max(4, Math.round(0.036 * Math.min(W, H)))
      this.fillRectRel(0.08, 0.48, 0.11, 0.51, EL.LASER, 0, 1)
      this.fillCircleRel(0.42, 0.495, 0.036, EL.PRISM, 0, 1)

      const splitOriginX = prismX - prismR + 6
      const tanA = Math.tan(0.48)

      const lampY = Math.floor(0.24 * H)
      const lampX = Math.min(W - 14, Math.round(splitOriginX + (beamY - lampY) / tanA))
      this.fillCircleRel(lampX / W, lampY / H, 0.03, EL.LAMP, 48)

      // 45-degree diagonal '\' Gold Mirror reflecting center golden beam cleanly DOWN into target Lamp!
      const mirX = Math.floor(0.84 * W)
      const mirHalf = Math.max(6, Math.round(0.045 * Math.min(W, H)))
      this.drawLineGrid(mirX - mirHalf, beamY - mirHalf, mirX + mirHalf, beamY + mirHalf, 2, EL.GOLD, 0, 1)
      this.fillCircleRel(0.84, 0.85, 0.028, EL.LAMP, 48, 1)
      this.fillRectRel(0.8, 0.88, 0.88, 0.92, EL.OBSIDIAN, 0, 1)

      const fuseY = Math.floor(0.69 * H)
      const fuseStartX = Math.min(
        W - 44,
        Math.max(prismX + prismR + 10, Math.round(splitOriginX + (fuseY - beamY) / tanA)),
      )
      const shelfX0 = Math.min(W - 30, fuseStartX + 3)
      const shelfX1 = Math.min(W - 4, Math.floor(0.95 * W))
      const shelfY0 = fuseY + 2
      for (let y = shelfY0; y <= shelfY0 + 3; y++) {
        for (let x = shelfX0; x <= shelfX1; x++) this.forceCell(x, y, EL.OBSIDIAN, 0, 0)
      }
      const fuseEndX = Math.min(shelfX1 - 24, fuseStartX + Math.max(16, Math.floor(0.14 * W)))
      this.drawLineGrid(fuseStartX - 2, fuseY, fuseEndX, fuseY, 1, EL.FUSE)
      this.forceCell(fuseStartX, fuseY - 1, EL.FUSE)
      this.forceCell(fuseStartX, fuseY + 1, EL.FUSE)

      const gpX0 = fuseEndX + 1
      const gpX1 = Math.min(shelfX1 - 12, gpX0 + Math.max(12, Math.floor(0.065 * W)))
      const thX0 = gpX1 + 1
      const thX1 = Math.min(shelfX1 - 2, thX0 + Math.max(10, Math.floor(0.06 * W)))
      for (let y = fuseY - 9; y <= fuseY + 1; y++) {
        for (let x = gpX0; x <= gpX1; x++) this.forceCell(x, y, EL.GUNPOWDER)
        for (let x = thX0; x <= thX1; x++) this.forceCell(x, y, EL.THERMITE)
      }
      for (let y = shelfY0 + 4; y <= shelfY0 + 10; y++) {
        for (let x = gpX0 - 2; x <= thX1 + 2; x++) this.forceCell(x, y, EL.METAL)
      }

      this.fillRectRel(0.08, 0.7, 0.32, 0.91, EL.GLASS)
      this.fillRectRel(0.1, 0.72, 0.3, 0.89, EL.EMPTY)
      this.fillRectRel(0.11, 0.85, 0.29, 0.89, EL.SOIL)
      this.fillRectRel(0.14, 0.8, 0.26, 0.85, EL.VINE)
      this.fillCircleRel(0.2, 0.78, 0.024, EL.STARFIRE, 44)
      this.emitters.push({ x: Math.floor(0.2 * W), y: Math.floor(0.84 * H), el: EL.STARFIRE, rate: 10, radius: 1 })
    } else {
      // DIORAMA 3: FIREFLY GLASS SANCTUARY
      const cx = W * 0.5
      const cy = H * 0.55
      const rx = W * 0.35
      const ry = H * 0.38
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const dx = (x - cx) / rx
          const dy = (y - cy) / ry
          const d = dx * dx + dy * dy
          if (d >= 0.88 && d <= 1.02) this.forceCell(x, y, EL.GLASS, 0, 1)
          else if (d < 0.88 && y > H * 0.68) this.forceCell(x, y, y > H * 0.83 ? EL.STONE : EL.SOIL)
        }
      }
      for (let x = Math.floor(0.31 * W); x <= Math.floor(0.41 * W); x++) {
        const t = (x - 0.36 * W) / (0.055 * W)
        const h = Math.round((1 - t * t) * 0.055 * H)
        if (h <= 0) continue
        const base = Math.floor(0.69 * H)
        for (let y = base - h; y <= base + 2; y++) {
          this.forceCell(x, y, y <= base - h + 1 ? EL.MOSS : EL.STONE)
        }
      }
      this.fillCircleRel(0.64, 0.71, 0.052, EL.WATER)
      const tx = Math.floor(0.5 * W)
      const ty = Math.floor(0.71 * H)
      const trunkH = Math.max(18, Math.min(Math.floor(0.22 * H), Math.floor(0.26 * W)))
      this.drawLineGrid(tx, ty, tx - 2, ty - Math.floor(trunkH * 0.55), 2, EL.WOOD)
      this.drawLineGrid(tx - 2, ty - Math.floor(trunkH * 0.55), tx + 1, ty - trunkH, 2, EL.WOOD)
      this.drawLineGrid(
        tx - 1,
        ty - Math.floor(trunkH * 0.65),
        tx - Math.max(10, Math.floor(0.08 * W)),
        ty - Math.floor(trunkH * 1.05),
        1,
        EL.WOOD,
      )
      this.drawLineGrid(
        tx,
        ty - Math.floor(trunkH * 0.72),
        tx + Math.max(10, Math.floor(0.08 * W)),
        ty - Math.floor(trunkH * 1.08),
        1,
        EL.WOOD,
      )
      const lobes = [
        [tx, ty - Math.floor(trunkH * 1.12), Math.max(8, Math.floor(0.08 * Math.min(W, H)))],
        [tx - Math.max(8, Math.floor(0.072 * W)), ty - Math.floor(trunkH * 0.98), Math.max(6, Math.floor(0.064 * Math.min(W, H)))],
        [tx + Math.max(8, Math.floor(0.072 * W)), ty - Math.floor(trunkH * 1.0), Math.max(6, Math.floor(0.064 * Math.min(W, H)))],
      ]
      for (const [lx, ly, lr] of lobes) {
        for (let dy = -lr; dy <= lr; dy++) {
          for (let dx = -Math.floor(lr * 1.3); dx <= Math.floor(lr * 1.3); dx++) {
            const norm = (dx * dx) / (lr * lr * 1.75) + (dy * dy) / (lr * lr)
            if (norm <= 1.0 && (norm < 0.72 || Math.random() < 0.72)) {
              const px = lx + dx
              const py = ly + dy
              if (px > 2 && px < W - 3 && py > 2 && py < H - 3 && this.grid[py * W + px] === EL.EMPTY) {
                this.forceCell(px, py, EL.VINE, 0)
              }
            }
          }
        }
        const pal = lx < tx ? 0 : lx > tx ? 150 : 50
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (Math.abs(dx) + Math.abs(dy) <= 1) this.forceCell(lx + dx, ly - Math.floor(lr * 0.45) + dy, EL.FLOWER, pal)
          }
        }
      }
      for (let x = Math.floor(0.28 * W); x < Math.floor(0.72 * W); x++) {
        const sy = Math.floor(0.68 * H)
        if (this.grid[sy * W + x] === EL.EMPTY && this.grid[(sy + 1) * W + x] === EL.SOIL && Math.random() < 0.65) {
          this.forceCell(x, sy, Math.random() < 0.16 ? EL.FLOWER : EL.MOSS, (x % 3) * 50)
        }
      }
      this.fillCircleRel(0.5, 0.26, 0.044, EL.CLOUD, 175)
      for (let k = 0; k < 24; k++) {
        this.forceCell(
          Math.floor((0.32 + Math.random() * 0.36) * W),
          Math.floor((0.32 + Math.random() * 0.3) * H),
          EL.FIREFLY,
          (k * 13) & 255,
        )
      }
      for (let k = 0; k < 18; k++) {
        this.forceCell(
          Math.floor((0.32 + Math.random() * 0.28) * W),
          Math.floor((0.7 + Math.random() * 0.06) * H),
          EL.ANT,
          k % 2,
        )
      }
      this.emitters.push({ x: Math.floor(0.5 * W), y: Math.floor(0.29 * H), el: EL.POLLEN, rate: 18, radius: 2 })
    }

    this.callbacks.onStateChange?.()
  }

  /* =========================================================================
     5 SCULPTED DAILY ALCHEMY CHALLENGES
     ========================================================================= */
  private buildPuzzle(idx: number): PuzzleState {
    this.clearGrid()
    const W = this.W
    const H = this.H

    if (idx === 0) {
      // I · The Glass Crossing
      this.fillRectRel(0.0, 0.9, 1.0, 1.0, EL.STONE, 0, 1)
      this.fillRectRel(0.24, 0.39, 0.76, 0.44, EL.STONE, 0, 1)
      this.fillRectRel(0.28, 0.35, 0.72, 0.39, EL.STONE, 0, 1)
      this.fillRectRel(0.45, 0.32, 0.55, 0.35, EL.OBSIDIAN, 0, 1)
      this.fillRectRel(0.03, 0.56, 0.22, 0.9, EL.STONE, 0, 1)
      this.fillRectRel(0.03, 0.53, 0.06, 0.56, EL.STONE, 0, 1)
      this.sculptArchCorbel(0.18, 0.58, 0.24, 0.66, EL.STONE)
      this.fillRectRel(0.08, 0.48, 0.13, 0.55, EL.BATTERY, 0, 1)
      this.drawLineGrid(Math.floor(0.13 * W), Math.floor(0.53 * H), Math.floor(0.21 * W), Math.floor(0.53 * H), 1, EL.WIRE, 0, 1)

      this.fillRectRel(0.78, 0.56, 0.97, 0.9, EL.STONE, 0, 1)
      this.fillRectRel(0.94, 0.53, 0.97, 0.56, EL.STONE, 0, 1)
      this.sculptArchCorbel(0.76, 0.58, 0.82, 0.66, EL.STONE)
      const bx0 = Math.floor(0.84 * W)
      const by0 = Math.floor(0.46 * H)
      const bx1 = Math.floor(0.9 * W)
      const by1 = Math.floor(0.55 * H)
      const beaconCells: number[] = []
      for (let y = by0; y <= by1; y++) {
        for (let x = bx0; x <= bx1; x++) {
          this.forceCell(x, y, EL.LAMP, 0, 1)
          beaconCells.push(y * W + x)
        }
      }
      this.fillRectRel(0.22, 0.69, 0.78, 0.89, EL.LAVA)

      const gx0 = Math.floor(0.22 * W)
      const gx1 = Math.floor(0.78 * W)
      const gy0 = Math.floor(0.55 * H)
      const gy1 = Math.max(gy0 + 2, Math.floor(0.58 * H))
      const bridgeCells: number[] = []
      for (let y = gy0; y <= gy1; y++) {
        for (let x = gx0; x <= gx1; x++) {
          this.forceCell(x, y, EL.GLASS, 0, 0)
          bridgeCells.push(y * W + x)
        }
      }
      return {
        type: 'glass_bridge',
        startedAt: performance.now(),
        solved: false,
        failed: false,
        bridgeCells,
        bridgeBounds: { gx0, gx1, gy0, gy1 },
        beaconCells,
        beaconCenter: { x: (bx0 + bx1) * 0.5, y: (by0 + by1) * 0.5 },
        bridgePct: 100,
        beaconLit: false,
        chargeTicks: 0,
        chargeTarget: 185,
      }
    }

    if (idx === 1) {
      // II · The Dry Sanctuary
      this.fillRectRel(0.0, 0.92, 1.0, 1.0, EL.STONE, 0, 1)
      this.fillRectRel(0.06, 0.6, 0.1, 0.92, EL.STONE, 0, 1)
      this.fillRectRel(0.04, 0.58, 0.11, 0.61, EL.OBSIDIAN, 0, 1)
      this.fillRectRel(0.46, 0.6, 0.5, 0.92, EL.STONE, 0, 1)
      this.fillRectRel(0.45, 0.58, 0.52, 0.61, EL.OBSIDIAN, 0, 1)
      const bx0 = Math.floor(0.1 * W)
      const bx1 = Math.ceil(0.46 * W)
      const lavaTop = Math.floor(0.84 * H)
      const lavaBot = Math.floor(0.91 * H)
      const waterTop = Math.floor(0.7 * H)
      for (let y = lavaTop; y <= lavaBot; y++) for (let x = bx0; x <= bx1; x++) this.forceCell(x, y, EL.LAVA, 0, 0)
      for (let y = lavaTop - 2; y <= lavaTop - 1; y++) for (let x = bx0; x <= bx1; x++) this.forceCell(x, y, EL.METAL, 0, 1)
      for (let y = waterTop; y <= lavaTop - 3; y++) for (let x = bx0; x <= bx1; x++) this.forceCell(x, y, EL.WATER, 0, 0)

      const tx0 = Math.floor(0.54 * W)
      const tx1 = Math.floor(0.95 * W)
      const floorY0 = Math.floor(0.48 * H)
      const floorY1 = Math.floor(0.53 * H)
      const rimTopY = Math.floor(0.4 * H)
      for (let y = floorY0; y <= floorY1; y++) for (let x = tx0; x <= tx1; x++) this.forceCell(x, y, EL.STONE, 0, 1)
      this.sculptArchCorbel(0.55, 0.53, 0.66, 0.62, EL.STONE)
      this.sculptArchCorbel(0.83, 0.53, 0.94, 0.62, EL.STONE)
      for (let y = rimTopY; y <= floorY0; y++) {
        for (let dx = 0; dx < 3; dx++) {
          this.forceCell(tx0 + dx, y, EL.STONE, 0, 1)
          this.forceCell(tx1 - dx, y, EL.STONE, 0, 1)
        }
      }
      for (let y = rimTopY + 2; y < floorY0; y++) for (let x = tx0 + 3; x <= tx1 - 3; x++) this.forceCell(x, y, EL.SOIL)
      const soilSurfaceY = rimTopY + 1
      const span = Math.max(8, tx1 - 6 - (tx0 + 6))
      for (let k = 0; k < 12; k++) {
        const vx = tx0 + 6 + Math.floor((k / 11) * span)
        for (let dx = -1; dx <= 1; dx++) {
          this.forceCell(vx + dx, soilSurfaceY, EL.VINE)
          this.forceCell(vx + dx, soilSurfaceY - 1, EL.VINE)
        }
        this.forceCell(vx, soilSurfaceY - 2, EL.VINE)
      }
      return {
        type: 'rainmaker',
        startedAt: performance.now(),
        solved: false,
        failed: false,
        terraceBox: { x0: tx0, x1: tx1, y0: Math.floor(0.14 * H), y1: floorY0 },
        kettleCenter: { x: (bx0 + bx1) * 0.5, y: waterTop },
        flowers: 0,
        clouds: 0,
      }
    }

    if (idx === 2) {
      // III · The Acid Vault
      this.fillRectRel(0.0, 0.9, 1.0, 1.0, EL.STONE, 0, 1)
      this.fillRectRel(0.03, 0.58, 0.22, 0.9, EL.STONE, 0, 1)
      this.sculptArchCorbel(0.18, 0.6, 0.24, 0.68, EL.STONE)
      this.fillRectRel(0.08, 0.5, 0.14, 0.57, EL.BATTERY, 0, 1)
      this.drawLineGrid(Math.floor(0.14 * W), Math.floor(0.55 * H), Math.floor(0.22 * W), Math.floor(0.55 * H), 1, EL.WIRE, 0, 1)

      this.fillRectRel(0.42, 0.08, 0.56, 0.13, EL.STONE, 0, 1)
      this.fillRectRel(0.44, 0.12, 0.54, 0.16, EL.OBSIDIAN, 0, 1)
      this.emitters.push({ x: Math.floor(0.49 * W), y: Math.floor(0.17 * H), el: EL.ACID, rate: 1, radius: 3 })

      this.fillRectRel(0.74, 0.58, 0.97, 0.9, EL.OBSIDIAN, 0, 1)
      this.sculptArchCorbel(0.72, 0.6, 0.78, 0.68, EL.OBSIDIAN)
      this.fillRectRel(0.74, 0.56, 0.97, 0.58, EL.STONE, 0, 1)
      const lampGroups: number[][] = []
      const lampCenters: { x: number; y: number }[] = []
      const positions = [
        [0.77, 0.5],
        [0.84, 0.5],
        [0.91, 0.5],
      ]
      for (const [lx, ly] of positions) {
        const cells: number[] = []
        const cx = Math.floor(lx * W)
        const cy = Math.floor(ly * H)
        lampCenters.push({ x: cx, y: cy })
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            this.forceCell(cx + dx, cy + dy, EL.LAMP, 0, 1)
            cells.push((cy + dy) * W + (cx + dx))
          }
        }
        lampGroups.push(cells)
      }
      return {
        type: 'vault_circuit',
        startedAt: performance.now(),
        solved: false,
        failed: false,
        lampGroups,
        lampCenters,
        litCount: 0,
        holdTicks: 0,
        holdTarget: 155,
      }
    }

    if (idx === 3) {
      // IV · The Sun Mirror
      this.fillRectRel(0.0, 0.9, 1.0, 1.0, EL.STONE, 0, 1)
      this.fillRectRel(0.02, 0.54, 0.14, 0.9, EL.STONE, 0, 1)
      this.fillRectRel(0.01, 0.52, 0.15, 0.54, EL.OBSIDIAN, 0, 1)
      this.fillRectRel(0.06, 0.47, 0.11, 0.52, EL.LASER, 0, 1)
      this.fillRectRel(0.43, 0.38, 0.48, 0.9, EL.STONE, 0, 1)
      this.fillRectRel(0.41, 0.82, 0.5, 0.9, EL.OBSIDIAN, 0, 1)
      this.fillRectRel(0.44, 0.36, 0.47, 0.38, EL.OBSIDIAN, 0, 1)

      const vx0 = Math.floor(0.62 * W)
      const vx1 = Math.floor(0.92 * W)
      const roofY = Math.floor(0.52 * H)
      const floorY = Math.floor(0.7 * H)
      for (let y = roofY; y <= roofY + 2; y++) for (let x = vx0; x <= vx1; x++) this.forceCell(x, y, EL.GLASS, 0, 1)
      for (let y = roofY; y <= floorY + 3; y++) {
        for (let dx = 0; dx < 3; dx++) {
          this.forceCell(vx0 + dx, y, EL.STONE, 0, 1)
          this.forceCell(vx1 - dx, y, EL.STONE, 0, 1)
        }
      }
      for (let y = floorY; y <= floorY + 3; y++) for (let x = vx0; x <= vx1; x++) this.forceCell(x, y, EL.OBSIDIAN, 0, 1)
      this.sculptArchCorbel(0.62, 0.73, 0.7, 0.81, EL.STONE)
      this.sculptArchCorbel(0.84, 0.73, 0.92, 0.81, EL.STONE)

      const fuseY = floorY - 2
      this.drawLineGrid(vx0 + 5, fuseY, vx1 - 5, fuseY, 1, EL.FUSE, 0, 0)
      let initialGp = 0
      for (let y = floorY - 10; y < floorY; y++) {
        for (let x = Math.floor(0.74 * W); x <= Math.floor(0.84 * W); x++) {
          this.forceCell(x, y, EL.GUNPOWDER, 0, 0)
          initialGp++
        }
        for (let x = Math.floor(0.85 * W); x <= vx1 - 4; x++) this.forceCell(x, y, EL.THERMITE, 0, 0)
      }
      return {
        type: 'prism_vault',
        startedAt: performance.now(),
        solved: false,
        failed: false,
        initialGp,
        remainingGp: initialGp,
        laserRefracted: false,
        vaultBox: { x0: vx0, x1: vx1, y0: roofY, y1: floorY + 3 },
      }
    }

    // V · The Magma Dam
    this.fillRectRel(0.0, 0.9, 1.0, 1.0, EL.STONE, 0, 1)
    this.fillRectRel(0.03, 0.16, 0.07, 0.48, EL.STONE, 0, 1)
    this.fillRectRel(0.03, 0.44, 0.36, 0.49, EL.STONE, 0, 1)
    this.sculptArchCorbel(0.06, 0.49, 0.16, 0.58, EL.STONE)
    this.sculptArchCorbel(0.24, 0.49, 0.34, 0.58, EL.STONE)
    this.fillRectRel(0.32, 0.16, 0.36, 0.34, EL.STONE, 0, 1)
    this.fillRectRel(0.07, 0.22, 0.32, 0.43, EL.LAVA)
    this.emitters.push({ x: Math.floor(0.25 * W), y: Math.floor(0.27 * H), el: EL.LAVA, rate: 1, radius: 3 })

    this.drawLineGrid(Math.floor(0.34 * W), Math.floor(0.46 * H), Math.floor(0.55 * W), Math.floor(0.61 * H), 2, EL.STONE, 0, 1)
    this.drawLineGrid(Math.floor(0.33 * W), Math.floor(0.4 * H), Math.floor(0.58 * W), Math.floor(0.6 * H), 3, EL.LAVA, 0, 0)
    this.drawLineGrid(Math.floor(0.55 * W), Math.floor(0.6 * H), Math.floor(0.62 * W), Math.floor(0.75 * H), 4, EL.LAVA, 0, 0)
    this.drawLineGrid(Math.floor(0.51 * W), Math.floor(0.64 * H), Math.floor(0.67 * W), Math.floor(0.74 * H), 2, EL.LAVA, 0, 0)

    const sx0 = Math.floor(0.45 * W)
    const sx1 = Math.floor(0.78 * W)
    const soilY = Math.floor(0.81 * H)
    this.fillRectRel(0.45, 0.81, 0.78, 0.9, EL.SOIL)
    this.fillRectRel(0.43, 0.72, 0.45, 0.9, EL.STONE, 0, 1)
    this.fillRectRel(0.78, 0.72, 0.8, 0.9, EL.STONE, 0, 1)
    this.fillRectRel(0.42, 0.7, 0.46, 0.72, EL.OBSIDIAN, 0, 1)
    this.fillRectRel(0.77, 0.7, 0.81, 0.72, EL.OBSIDIAN, 0, 1)

    const mStart = Math.floor(0.48 * W)
    const mEnd = Math.floor(0.74 * W)
    for (let x = mStart; x <= mEnd; x++) this.forceCell(x, soilY - 1, EL.VINE)
    let initFlowers = 0
    const totalTarget = 18
    const span = Math.max(1, mEnd - mStart)
    for (let k = 0; k < totalTarget; k++) {
      const fx = Math.round(mStart + (k / (totalTarget - 1)) * span)
      const fy = k % 2 === 0 ? soilY - 2 : soilY - 3
      if (this.grid[fy * W + fx] !== EL.FLOWER) {
        if (fy === soilY - 3) this.forceCell(fx, soilY - 2, EL.VINE)
        this.forceCell(fx, fy, EL.FLOWER, (k % 5) * 50)
        initFlowers++
      }
    }
    for (let k = 0; k < 10; k++) {
      this.forceCell(
        Math.floor((0.48 + Math.random() * 0.26) * W),
        Math.floor((0.64 + Math.random() * 0.12) * H),
        EL.FIREFLY,
        (k * 23) & 255,
      )
    }
    return {
      type: 'magma_dam',
      startedAt: performance.now(),
      solved: false,
      failed: false,
      sanctuaryBox: { x0: sx0, x1: sx1, y0: soilY - 8, y1: soilY },
      breachPoint: { x: Math.floor(0.35 * W), y: Math.floor(0.4 * H) },
      flowers: initFlowers,
      surviveTicks: 0,
      surviveTarget: 240,
    }
  }

  evaluatePuzzle(ps: PuzzleState): PuzzleEval {
    const W = this.W
    const H = this.H

    if (ps.type === 'glass_bridge') {
      const bb = ps.bridgeBounds!
      if (this.tick % 7 === 0 && !ps.solved && !ps.failed) {
        for (let x = bb.gx0; x <= bb.gx1; x += 2) {
          let exposedLava = false
          let lavaY = -1
          for (let y = bb.gy1 + 1; y < Math.min(H - 2, bb.gy1 + 36); y++) {
            const c = this.grid[y * W + x]
            if (c === EL.LAVA) {
              exposedLava = true
              lavaY = y
              break
            }
            if (
              c === EL.WATER ||
              c === EL.OBSIDIAN ||
              c === EL.STONE ||
              c === EL.ICE ||
              c === EL.CRYO ||
              c === EL.METAL ||
              c === EL.GOLD
            ) {
              break
            }
          }
          if (exposedLava) {
            const gIdx = bb.gy1 * W + x
            if (this.grid[gIdx] === EL.GLASS) this.meta[gIdx] = Math.min(24, this.meta[gIdx] + 1)
            const gIdx2 = bb.gy0 * W + x
            if (this.grid[gIdx2] === EL.GLASS && Math.random() < 0.4) this.meta[gIdx2] = Math.min(24, this.meta[gIdx2] + 1)
            if (Math.random() < 0.08) this.spawnParticle(x, lavaY - 1, (Math.random() - 0.5) * 0.5, -1.3, 255, 168, 56, 20, 1.7, 'ember')
          }
        }
      }

      let intact = 0
      for (let k = 0; k < ps.bridgeCells!.length; k++) if (this.grid[ps.bridgeCells![k]] === EL.GLASS) intact++
      ps.bridgePct = Math.round((intact / Math.max(1, ps.bridgeCells!.length)) * 100)
      let lit = 0
      for (let k = 0; k < ps.beaconCells!.length; k++) if (this.meta[ps.beaconCells![k]] > 5) lit++
      ps.beaconLit = lit >= 2
      const target = ps.chargeTarget ?? 185
      if (ps.beaconLit && ps.bridgePct >= 95) ps.chargeTicks = Math.min(target, (ps.chargeTicks ?? 0) + 1)
      else ps.chargeTicks = Math.max(0, (ps.chargeTicks ?? 0) - 2)

      if (ps.bridgePct < 95 && !ps.solved) ps.failed = true
      if ((ps.chargeTicks ?? 0) >= target && ps.bridgePct >= 95 && !ps.failed) ps.solved = true
      const chgPct = Math.round(((ps.chargeTicks ?? 0) / target) * 100)
      return {
        m1: `${ps.bridgePct}%`,
        m1Class: ps.bridgePct >= 95 ? 'ok' : 'danger',
        m2: `${chgPct}%`,
        m2Class: chgPct >= 100 ? 'ok' : '',
        failMsg: 'The Glass Bridge cracked below 95%! Quench the Lava with Water or build an Obsidian heat shield first.',
      }
    }

    if (ps.type === 'rainmaker') {
      let flowers = 0
      let clouds = 0
      const b = ps.terraceBox!
      for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (this.grid[y * W + x] === EL.FLOWER) flowers++
      for (let y = 0; y < Math.floor(0.32 * H); y++) for (let x = 0; x < W; x++) if (this.grid[y * W + x] === EL.CLOUD) clouds++
      ps.flowers = flowers
      ps.clouds = clouds
      if (flowers >= 12) ps.solved = true
      return {
        m1: `${clouds}`,
        m1Class: clouds > 10 ? 'ok' : '',
        m2: `${Math.min(12, flowers)}/12`,
        m2Class: flowers >= 12 ? 'ok' : '',
      }
    }

    if (ps.type === 'vault_circuit') {
      let litCount = 0
      for (const group of ps.lampGroups!) {
        for (let k = 0; k < group.length; k++) {
          if (this.meta[group[k]] > 5) {
            litCount++
            break
          }
        }
      }
      ps.litCount = litCount
      const target = ps.holdTarget ?? 155
      if (litCount === 3) ps.holdTicks = Math.min(target, (ps.holdTicks ?? 0) + 1)
      else ps.holdTicks = Math.max(0, (ps.holdTicks ?? 0) - 3)
      if ((ps.holdTicks ?? 0) >= target) ps.solved = true
      const holdPct = Math.round(((ps.holdTicks ?? 0) / target) * 100)
      return {
        m1: `${litCount}/3`,
        m1Class: litCount === 3 ? 'ok' : '',
        m2: `${holdPct}%`,
        m2Class: holdPct >= 100 ? 'ok' : '',
      }
    }

    if (ps.type === 'prism_vault') {
      if (this.laserBeams.length >= 2) ps.laserRefracted = true
      let rem = 0
      for (let i = 0; i < this.N; i++) if (this.grid[i] === EL.GUNPOWDER) rem++
      ps.remainingGp = rem
      const pct = Math.min(100, Math.round((((ps.initialGp ?? 1) - rem) / Math.max(1, (ps.initialGp ?? 1) * 0.45)) * 100))
      if (pct >= 100 && ps.laserRefracted) ps.solved = true
      return {
        m1: `${this.laserBeams.length}`,
        m1Class: this.laserBeams.length >= 2 ? 'ok' : '',
        m2: `${pct}%`,
        m2Class: pct >= 100 && ps.laserRefracted ? 'ok' : '',
      }
    }

    // magma_dam
    let fl = 0
    for (let i = 0; i < this.N; i++) if (this.grid[i] === EL.FLOWER) fl++
    ps.flowers = fl
    const target = ps.surviveTarget ?? 240
    if (fl < 10 && !ps.solved) ps.failed = true
    else if (fl >= 10 && !ps.failed) {
      ps.surviveTicks = Math.min(target, (ps.surviveTicks ?? 0) + 1)
      if (ps.surviveTicks >= target) ps.solved = true
    }
    const sec = ((ps.surviveTicks ?? 0) / 60).toFixed(1)
    return {
      m1: `${fl}`,
      m1Class: fl >= 10 ? 'ok' : 'danger',
      m2: `${sec}/4.0s`,
      m2Class: (ps.surviveTicks ?? 0) >= target ? 'ok' : '',
      failMsg: 'Magma burned the Sanctuary Flowers below 10! Seal the spillway with Cryo, Water, or Obsidian.',
    }
  }

  loadDailyPuzzle(idx: number, skipHash = false): void {
    this.mode = 'daily'
    if (!skipHash) this.viewingSharedSeed = false
    this.puzzleIdx = ((idx % PUZZLES.length) + PUZZLES.length) % PUZZLES.length
    this.godMode = false
    this.erasing = false
    const p = PUZZLES[this.puzzleIdx]
    this.puzzleState = this.buildPuzzle(this.puzzleIdx)
    if (this.puzzleIdx === 2) {
      for (let k = 0; k < 35; k++) this.stepSimulation()
      this.puzzleState.startedAt = performance.now()
    }
    this.brushEl = p.allowed[0]
    this.activeEco = ELEMENTS[this.brushEl]?.eco ?? 'primal'
    const ev = this.evaluatePuzzle(this.puzzleState)
    this.callbacks.onDailyHud?.(ev)
    this.callbacks.onStateChange?.()
  }

  enterSandbox(clear = true, skipHash = false): void {
    this.mode = 'sandbox'
    if (!skipHash) this.viewingSharedSeed = false
    this.puzzleState = null
    if (clear) this.clearGrid()
    this.ensureValidActiveEco()
    if (!this.godMode && !this.discovered.has(this.brushEl)) {
      this.brushEl = EL.SAND
      this.activeEco = 'primal'
    }
    this.callbacks.onStateChange?.()
  }

  /* =========================================================================
     PHYSICS ENGINE (44 ELEMENTS + SOURCE-ROOTED BFS ELECTRICITY + LASERS)
     ========================================================================= */
  private swap(a: number, b: number, tk: number): void {
    const tg = this.grid[a]
    const tm = this.meta[a]
    const tv = this.colorVar[a]
    this.grid[a] = this.grid[b]
    this.meta[a] = this.meta[b]
    this.colorVar[a] = this.colorVar[b]
    this.grid[b] = tg
    this.meta[b] = tm
    this.colorVar[b] = tv
    this.stamp[a] = tk
    this.stamp[b] = tk
  }

  private tryRecipe(i: number, ni: number, a: number, b: number): boolean {
    const prod = RECIPE_MAP.get((a << 8) | b)
    if (!prod) return false
    if (this.lock[i] && this.lock[ni]) return false
    if (
      this.mode === 'daily' &&
      (prod === EL.LAMP ||
        prod === EL.WIRE ||
        prod === EL.BATTERY ||
        prod === EL.PRISM ||
        prod === EL.LASER ||
        prod === EL.SPARK ||
        prod === EL.WOOD ||
        prod === EL.ANT ||
        prod === EL.MOSS)
    ) {
      return false
    }
    if (
      (prod === EL.SEED ||
        prod === EL.WOOD ||
        prod === EL.MOSS ||
        prod === EL.ANT ||
        prod === EL.FIREFLY ||
        prod === EL.SALT ||
        prod === EL.PRISM ||
        prod === EL.WIRE ||
        prod === EL.LAMP ||
        prod === EL.LASER ||
        prod === EL.BATTERY) &&
      Math.random() > 0.16
    ) {
      return false
    }

    const gx = i % this.W
    const gy = (i / this.W) | 0

    if (prod === EL.OBSIDIAN) {
      const target = !this.lock[i] ? i : ni
      const other = target === i ? ni : i
      this.grid[target] = EL.OBSIDIAN
      this.meta[target] = 0
      this.colorVar[target] = (Math.random() * 255) | 0
      if (!this.lock[other]) {
        this.grid[other] = EL.STEAM
        this.meta[other] = 75
      }
      this.unlockDiscovery(EL.OBSIDIAN, EL.LAVA, EL.WATER, gx, gy)
      this.unlockDiscovery(EL.STEAM, EL.WATER, EL.FIRE, gx, gy)
      this.audio.play('steam', 0.65)
      this.spawnParticle(gx, gy, (Math.random() - 0.5) * 1.1, -1.2, 220, 232, 245, 26, 3.6, 'wisp')
      return true
    }

    if (prod === EL.FIREFLY) {
      if (gy > 2 && this.grid[i - this.W] === EL.EMPTY) {
        this.grid[i - this.W] = EL.FIREFLY
        this.meta[i - this.W] = (Math.random() * 255) | 0
        this.unlockDiscovery(EL.FIREFLY, EL.FLOWER, EL.MOSS, gx, gy)
        return true
      }
      return false
    }

    if (prod === EL.ANT) {
      if (gy > 2 && this.grid[i - this.W] === EL.EMPTY) {
        this.grid[i - this.W] = EL.ANT
        this.meta[i - this.W] = Math.random() < 0.5 ? 0 : 1
        this.unlockDiscovery(EL.ANT, EL.WOOD, EL.SOIL, gx, gy)
        return true
      }
      return false
    }

    if (prod === EL.SEED) {
      if (gy > 2 && this.grid[i - this.W] === EL.EMPTY && Math.random() < 0.08) {
        this.grid[i - this.W] = EL.SEED
        this.meta[i - this.W] = 0
        this.unlockDiscovery(EL.SEED, EL.SOIL, EL.WATER, gx, gy)
        return true
      }
      return false
    }

    if (prod === EL.PLASMA) {
      const target = !this.lock[i] ? i : ni
      const other = target === i ? ni : i
      this.grid[target] = EL.PLASMA
      this.meta[target] = 68
      this.colorVar[target] = (Math.random() * 255) | 0
      if (!this.lock[other]) {
        this.grid[other] = EL.PLASMA
        this.meta[other] = 64
        this.colorVar[other] = (Math.random() * 255) | 0
      }
      this.unlockDiscovery(EL.PLASMA, EL.SPARK, EL.METHANE, gx, gy)
      this.audio.play('electric', 0.7)
      this.spawnParticle(gx, gy, (Math.random() - 0.5) * 2.2, -0.8 - Math.random(), 224, 132, 255, 24, 2.2, 'ember')
      return true
    }

    const target = !this.lock[i] ? i : ni
    this.grid[target] = prod
    this.meta[target] =
      prod === EL.CLOUD
        ? 120
        : prod === EL.FIRE || prod === EL.PLASMA || prod === EL.STARFIRE
          ? 44
          : prod === EL.FLOWER
            ? ((Math.random() * 5) | 0) * 50
            : 0
    this.colorVar[target] = (Math.random() * 255) | 0
    if (!this.lock[ni] && target === i && (isGas(b) || isLiquid(b) || b === EL.FIRE || b === EL.SPARK)) {
      if (Math.random() < 0.65) {
        this.grid[ni] = EL.EMPTY
        this.meta[ni] = 0
      }
    }
    this.unlockDiscovery(prod, a, b, gx, gy)
    const prodDef = ELEMENTS[prod]
    if (prodDef) this.audio.play(prodDef.voice, 0.55)
    return true
  }

  private updateElectricity(): void {
    if (this.elecVisited.length !== this.N) {
      this.elecVisited = new Uint8Array(this.N)
      this.elecQueue = new Int32Array(this.N)
    }
    this.elecVisited.fill(0)
    let head = 0
    let tail = 0
    for (let i = 0; i < this.N; i++) {
      const el = this.grid[i]
      if (el === EL.BATTERY || el === EL.SPARK) {
        this.elecVisited[i] = 1
        this.elecQueue[tail++] = i
      }
    }
    if (tail === 0) return

    const W = this.W
    const H = this.H
    while (head < tail) {
      const i = this.elecQueue[head++]
      const x = i % W
      const y = (i / W) | 0
      const neighbors = [y > 0 ? i - W : -1, y < H - 1 ? i + W : -1, x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1]
      for (let d = 0; d < 4; d++) {
        const n = neighbors[d]
        if (n < 0 || this.elecVisited[n]) continue
        const nel = this.grid[n]
        if (isConductive(nel)) {
          this.elecVisited[n] = 1
          this.meta[n] = ((x + y - this.tick * 2) & 15) < 5 ? 10 : 3
          this.elecQueue[tail++] = n
          if (nel === EL.WIRE && Math.random() < 0.004) {
            this.spawnElectricArc(x, y, x + ((Math.random() * 9 - 4) | 0), y + ((Math.random() * 9 - 4) | 0))
          }
        } else if (nel === EL.LAMP) {
          this.elecVisited[n] = 1
          this.meta[n] = 16
          this.elecQueue[tail++] = n
        } else if (nel === EL.FUSE && this.meta[n] === 0) {
          this.meta[n] = 7
        } else if (nel === EL.METHANE) {
          this.grid[n] = EL.PLASMA
          this.meta[n] = 68
          this.colorVar[n] = (Math.random() * 255) | 0
          this.unlockDiscovery(EL.PLASMA, EL.SPARK, EL.METHANE, n % W, (n / W) | 0)
        } else if (nel === EL.GUNPOWDER || nel === EL.NITRO) {
          this.explodeAt(n % W, (n / W) | 0, nel === EL.NITRO ? 14 : 9, nel === EL.NITRO ? 1.4 : 1.0)
        }
      }
    }
  }

  private updateLasers(): void {
    this.laserBeams = []
    const W = this.W
    const H = this.H
    const sources: { x: number; y: number; dir: number }[] = []
    const visitedLaser = new Uint8Array(this.N)
    for (let i = 0; i < this.N; i++) {
      if (this.grid[i] === EL.LASER && !visitedLaser[i]) {
        const q = [i]
        visitedLaser[i] = 1
        let sumX = 0
        let sumY = 0
        let cnt = 0
        const dir = this.meta[i] & 3
        while (q.length > 0) {
          const c = q.pop()!
          const cx = c % W
          const cy = (c / W) | 0
          sumX += cx
          sumY += cy
          cnt++
          const ns = [cx > 0 ? c - 1 : -1, cx < W - 1 ? c + 1 : -1, cy > 0 ? c - W : -1, cy < H - 1 ? c + W : -1]
          for (const n of ns) {
            if (n >= 0 && !visitedLaser[n] && this.grid[n] === EL.LASER) {
              visitedLaser[n] = 1
              q.push(n)
            }
          }
        }
        sources.push({ x: Math.round(sumX / cnt), y: Math.round(sumY / cnt), dir })
        if (sources.length >= 12) break
      }
    }

    const castRay = (sx: number, sy: number, dx: number, dy: number, color: string, depth: number) => {
      if (depth > 3 || this.laserBeams.length > 42) return
      let x = sx + dx * 3.0
      let y = sy + dy * 3.0
      const maxSteps = Math.max(W, H) * 1.4
      let endX = x
      let endY = y

      for (let step = 0; step < maxSteps; step++) {
        x += dx
        y += dy
        const ix = Math.round(x)
        const iy = Math.round(y)
        if (ix < 0 || ix >= W || iy < 0 || iy >= H) break
        endX = x
        endY = y
        const idx = iy * W + ix
        const cell = this.grid[idx]
        if (
          cell === EL.EMPTY ||
          cell === EL.GLASS ||
          cell === EL.STEAM ||
          cell === EL.SMOKE ||
          cell === EL.RAIN ||
          cell === EL.POLLEN ||
          cell === EL.WATER ||
          cell === EL.LASER
        ) {
          continue
        }
        if (cell === EL.PRISM) {
          const px = ix + dx * 6
          const py = iy + dy * 6
          const baseAng = Math.atan2(dy, dx)
          const splits = [
            { a: baseAng - 0.48, c: '#38bdf8' },
            { a: baseAng, c: '#fde047' },
            { a: baseAng + 0.48, c: '#f472b6' },
          ]
          for (const sp of splits) {
            castRay(px + Math.cos(sp.a) * 6, py + Math.sin(sp.a) * 6, Math.cos(sp.a), Math.sin(sp.a), sp.c, depth + 1)
          }
          if (Math.random() < 0.14) {
            this.spawnParticle(ix, iy, (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.8, 220, 245, 255, 16, 1.9, 'shard')
          }
          break
        }
        if (cell === EL.METAL || cell === EL.GOLD) {
          const leftS = ix > 0 && this.grid[idx - 1] === cell
          const rightS = ix < W - 1 && this.grid[idx + 1] === cell
          const upS = iy > 0 && this.grid[idx - W] === cell
          const dnS = iy < H - 1 && this.grid[idx + W] === cell
          const ulS = ix > 0 && iy > 0 && this.grid[idx - W - 1] === cell
          const drS = ix < W - 1 && iy < H - 1 && this.grid[idx + W + 1] === cell
          const urS = ix < W - 1 && iy > 0 && this.grid[idx - W + 1] === cell
          const dlS = ix > 0 && iy < H - 1 && this.grid[idx + W - 1] === cell
          let rdx: number
          let rdy: number
          const diagBack = ulS && drS && !(urS && dlS)
          const diagFwd = urS && dlS && !(ulS && drS)
          if (diagBack && !(leftS && rightS && !upS && !dnS)) {
            rdx = dy
            rdy = dx
          } else if (diagFwd && !(leftS && rightS && !upS && !dnS)) {
            rdx = -dy
            rdy = -dx
          } else if (leftS && rightS) {
            rdx = dx
            rdy = -dy
          } else {
            rdx = -dx
            rdy = dy
          }
          castRay(ix + rdx * 2.5, iy + rdy * 2.5, rdx, rdy, color, depth + 1)
          break
        }
        if (cell === EL.LAMP) {
          for (let oy = -4; oy <= 4; oy++) {
            for (let ox = -4; ox <= 4; ox++) {
              const nx = ix + ox
              const ny = iy + oy
              if (nx >= 0 && nx < W && ny >= 0 && ny < H && this.grid[ny * W + nx] === EL.LAMP) {
                this.meta[ny * W + nx] = 48
              }
            }
          }
          break
        }
        if (cell === EL.FUSE) {
          if (this.meta[idx] === 0) this.meta[idx] = 7
          if (Math.random() < 0.35) {
            this.spawnParticle(ix, iy, (Math.random() - 0.5) * 2.5, -Math.random() * 2.5, 255, 220, 90, 16, 2.0, 'ember')
          }
          break
        }
        if (cell === EL.GUNPOWDER || cell === EL.NITRO || cell === EL.METHANE) {
          this.explodeAt(ix, iy, cell === EL.NITRO ? 14 : 9, cell === EL.NITRO ? 1.5 : 1.0)
          break
        }
        if (cell === EL.ICE || cell === EL.SNOW) {
          if (!this.lock[idx]) this.grid[idx] = EL.WATER
          break
        }
        if (cell === EL.OIL || cell === EL.WOOD || cell === EL.VINE || cell === EL.THERMITE) {
          if (Math.random() < 0.14 && !this.lock[idx]) {
            if (cell === EL.THERMITE) this.meta[idx] = 40
            else {
              this.grid[idx] = EL.FIRE
              this.meta[idx] = 24
            }
          }
          if (Math.random() < 0.3) {
            this.spawnParticle(ix, iy, (Math.random() - 0.5) * 2, -Math.random() * 2, 255, 130, 80, 14, 1.8, 'ember')
          }
          break
        }
        if (Math.random() < 0.18) {
          this.spawnParticle(ix, iy, -dx * 1.6 + (Math.random() - 0.5), -dy * 1.6 - 0.5, 255, 120, 160, 12, 1.8, 'ember')
        }
        break
      }
      this.laserBeams.push({ x0: sx, y0: sy, x1: endX, y1: endY, color })
    }

    const dirs: readonly [number, number][] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]
    for (const s of sources) {
      const [dx, dy] = dirs[s.dir] ?? [1, 0]
      castRay(s.x, s.y, dx, dy, '#ff3b7a', 0)
    }
  }

  stepSimulation(): void {
    this.tick++
    const tk = (this.tick & 254) + 1
    const W = this.W
    const H = this.H

    for (let eIdx = 0; eIdx < this.emitters.length; eIdx++) {
      const em = this.emitters[eIdx]
      if (this.tick % em.rate !== 0) continue
      for (let dy = -em.radius; dy <= em.radius; dy++) {
        for (let dx = -em.radius; dx <= em.radius; dx++) {
          const nx = em.x + dx
          const ny = em.y + dy
          if (nx > 1 && nx < W - 2 && ny > 1 && ny < H - 2) {
            const idx = ny * W + nx
            if (this.grid[idx] === EL.EMPTY && Math.random() < 0.55) {
              this.grid[idx] = em.el
              this.meta[idx] = em.el === EL.STEAM ? 90 : em.el === EL.STARFIRE ? 48 : 0
              this.colorVar[idx] = (Math.random() * 255) | 0
            }
          }
        }
      }
    }

    const flipX = (this.tick & 1) === 1
    for (let y = H - 1; y >= 0; y--) {
      const row = y * W
      for (let xi = 0; xi < W; xi++) {
        const x = flipX ? W - 1 - xi : xi
        const i = row + x
        const el = this.grid[i]
        if (el === EL.EMPTY || this.stamp[i] === tk) continue
        this.stamp[i] = tk

        const below = y < H - 1 ? i + W : -1
        const above = y > 0 ? i - W : -1
        const left = x > 0 ? i - 1 : -1
        const right = x < W - 1 ? i + 1 : -1

        const nDir = (Math.random() * 4) | 0
        const ni = nDir === 0 ? above : nDir === 1 ? below : nDir === 2 ? left : right
        if (ni >= 0 && this.grid[ni] !== EL.EMPTY && this.grid[ni] !== el) {
          if (this.tryRecipe(i, ni, el, this.grid[ni])) continue
        }

        switch (el) {
          case EL.SAND:
          case EL.SOIL:
          case EL.SALT:
          case EL.ASH:
          case EL.SEED:
          case EL.GUNPOWDER:
          case EL.THERMITE: {
            if (el === EL.THERMITE && this.meta[i] > 0) {
              this.meta[i]--
              if (Math.random() < 0.5) {
                this.spawnParticle(x, y, (Math.random() - 0.5) * 3.5, -Math.random() * 3.5, 255, 250, 220, 18, 2.2, 'ember')
              }
              const tDirs = [above, below, left, right]
              for (let d = 0; d < 4; d++) {
                const tn = tDirs[d]
                if (tn >= 0 && this.grid[tn] === EL.THERMITE && this.meta[tn] === 0 && Math.random() < 0.35) {
                  this.meta[tn] = 52
                }
              }
              if (below >= 0 && !this.lock[below]) {
                const bel = this.grid[below]
                if (bel === EL.METAL || bel === EL.STONE || bel === EL.OBSIDIAN || bel === EL.GLASS || bel === EL.WOOD) {
                  this.grid[below] = Math.random() < 0.35 ? EL.LAVA : EL.EMPTY
                  this.meta[below] = 0
                  this.audio.play('lava', 0.6)
                } else if (bel === EL.EMPTY) {
                  this.swap(i, below, tk)
                }
              }
              if (this.meta[i] === 0) {
                this.grid[i] = EL.LAVA
                this.meta[i] = 0
              }
              break
            }
            if (el === EL.SALT && ni >= 0) {
              if (this.grid[ni] === EL.ACID) {
                this.grid[ni] = EL.WATER
                this.grid[i] = EL.EMPTY
                this.meta[i] = 0
                this.audio.play('steam', 0.4)
                break
              }
              if (this.grid[ni] === EL.WATER && Math.random() < 0.03) {
                this.grid[i] = EL.WATER
                this.meta[i] = 0
                this.colorVar[i] = 240
                break
              }
            }
            if (el === EL.SEED && below >= 0 && (this.grid[below] === EL.SOIL || this.grid[below] === EL.MOSS) && Math.random() < 0.018) {
              if (
                (left >= 0 && (this.grid[left] === EL.WATER || this.grid[left] === EL.RAIN)) ||
                (right >= 0 && (this.grid[right] === EL.WATER || this.grid[right] === EL.RAIN)) ||
                (above >= 0 && (this.grid[above] === EL.WATER || this.grid[above] === EL.RAIN))
              ) {
                this.grid[i] = EL.VINE
                this.unlockDiscovery(EL.VINE, EL.SEED, EL.WATER, x, y)
                break
              }
            }
            if (below >= 0) {
              const bel = this.grid[below]
              if (bel === EL.EMPTY || (isLiquid(bel) && bel !== EL.LAVA && Math.random() < 0.65) || isGas(bel)) {
                this.swap(i, below, tk)
              } else {
                const d1 = Math.random() < 0.5 ? -1 : 1
                const bx1 = x + d1
                const bx2 = x - d1
                if (bx1 >= 0 && bx1 < W && (this.grid[below + d1] === EL.EMPTY || isLiquid(this.grid[below + d1]))) {
                  this.swap(i, below + d1, tk)
                } else if (bx2 >= 0 && bx2 < W && (this.grid[below - d1] === EL.EMPTY || isLiquid(this.grid[below - d1]))) {
                  this.swap(i, below - d1, tk)
                }
              }
            }
            break
          }

          case EL.ICE: {
            if (ni >= 0 && !this.lock[ni] && this.grid[ni] === EL.WATER && Math.random() < 0.045) {
              this.grid[ni] = EL.ICE
              this.meta[ni] = 0
              this.colorVar[ni] = (Math.random() * 255) | 0
            }
            break
          }

          case EL.GLASS: {
            if (this.meta[i] > 0) {
              if ((above >= 0 && this.grid[above] === EL.WATER) || (below >= 0 && this.grid[below] === EL.WATER)) {
                this.meta[i] = 0
              } else if (this.meta[i] >= 14 && !this.lock[i]) {
                this.grid[i] = EL.EMPTY
                this.meta[i] = 0
                this.audio.play('glass', 0.55)
                this.spawnParticle(x, y, (Math.random() - 0.5) * 2.5, -Math.random() * 2.2, 200, 240, 255, 20, 2.2, 'shard')
              }
            }
            break
          }

          case EL.SNOW: {
            if (below >= 0) {
              const drift = Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0
              const nx = x + drift
              if (nx >= 0 && nx < W && this.grid[below + drift] === EL.EMPTY) this.swap(i, below + drift, tk)
              else if (this.grid[below] === EL.EMPTY) this.swap(i, below, tk)
            }
            break
          }

          case EL.WATER:
          case EL.RAIN:
          case EL.OIL:
          case EL.ACID:
          case EL.CRYO:
          case EL.SLIME:
          case EL.NITRO: {
            if (el === EL.RAIN) {
              if (below >= 0) {
                const bel = this.grid[below]
                if (bel === EL.VINE && Math.random() < 0.85) {
                  this.grid[i] = EL.FLOWER
                  this.meta[i] = ((Math.random() * 5) | 0) * 50
                  this.unlockDiscovery(EL.FLOWER, EL.VINE, EL.RAIN, x, y)
                  break
                }
                if (bel === EL.SEED) {
                  this.grid[below] = EL.VINE
                  this.grid[i] = EL.EMPTY
                  this.unlockDiscovery(EL.VINE, EL.SEED, EL.WATER, x, y)
                  break
                }
                if (bel === EL.SOIL) {
                  if (Math.random() < 0.25) {
                    this.grid[i] = EL.SEED
                    this.unlockDiscovery(EL.SEED, EL.SOIL, EL.WATER, x, y)
                  } else {
                    this.grid[i] = EL.WATER
                  }
                  break
                }
                if (bel === EL.EMPTY) {
                  this.swap(i, below, tk)
                  if (y + 2 < H && this.grid[i + W * 2] === EL.EMPTY) this.swap(below, i + W * 2, tk)
                  break
                }
                if (Math.random() < 0.16) {
                  this.spawnParticle(x, y, (Math.random() - 0.5) * 1.4, -0.9 - Math.random() * 0.9, 130, 218, 255, 14, 1.6, 'droplet')
                }
                this.grid[i] = EL.WATER
              } else {
                this.grid[i] = EL.EMPTY
              }
              break
            }

            if (el === EL.NITRO) {
              if (below >= 0 && this.grid[below] === EL.EMPTY) {
                this.meta[i] = Math.min(25, this.meta[i] + 1)
                this.swap(i, below, tk)
                break
              } else if (below >= 0 && this.grid[below] === EL.SLIME) {
                this.meta[i] = 0
              } else if (this.meta[i] > 14) {
                this.explodeAt(x, y, 13, 1.5)
                break
              } else {
                this.meta[i] = 0
              }
            }

            if (el === EL.SLIME && ni >= 0 && this.grid[ni] === EL.SOIL && above >= 0 && this.grid[above] === EL.EMPTY && Math.random() < 0.008) {
              this.grid[above] = EL.METHANE
              this.meta[above] = 0
              this.unlockDiscovery(EL.METHANE, EL.VINE, EL.ACID, x, y)
            }

            if (el === EL.ACID) {
              const checkDirs = [below, left, right, above]
              let ate = false
              for (let d = 0; d < 4; d++) {
                const ti = checkDirs[d]
                if (ti < 0 || this.lock[ti]) continue
                const nel = this.grid[ti]
                if (nel === EL.WIRE || nel === EL.METAL) {
                  if (Math.random() < 0.88) {
                    this.grid[ti] = EL.EMPTY
                    this.meta[ti] = 0
                    const deep = ti + W
                    if (deep < this.N && !this.lock[deep] && (this.grid[deep] === EL.WIRE || this.grid[deep] === EL.METAL)) {
                      this.grid[deep] = EL.EMPTY
                      this.meta[deep] = 0
                    }
                    if (Math.random() < 0.14) this.grid[i] = EL.EMPTY
                    this.audio.play('acid', 0.45)
                    if (Math.random() < 0.25) {
                      this.spawnParticle(x, y, (Math.random() - 0.5) * 1.6, -1.3, 160, 255, 80, 14, 1.8, 'wisp')
                    }
                    ate = true
                    break
                  }
                } else if (nel === EL.STONE || nel === EL.WOOD || nel === EL.SOIL || nel === EL.VINE || nel === EL.SAND) {
                  if (Math.random() < 0.24) {
                    this.grid[ti] = Math.random() < 0.18 ? EL.SMOKE : EL.EMPTY
                    this.meta[ti] = 24
                    if (Math.random() < 0.42) this.grid[i] = EL.EMPTY
                    this.audio.play('acid', 0.45)
                    ate = true
                    break
                  }
                }
              }
              if (ate) break
            }

            if (el === EL.CRYO && ni >= 0 && !this.lock[ni]) {
              const nel = this.grid[ni]
              if (nel === EL.WATER || nel === EL.RAIN) {
                this.grid[ni] = EL.ICE
                this.unlockDiscovery(EL.ICE, EL.SNOW, EL.WATER, x, y)
              } else if (nel === EL.FIRE) {
                this.grid[ni] = EL.EMPTY
              } else if (nel === EL.LAVA) {
                this.grid[ni] = EL.OBSIDIAN
              }
            }

            if (el === EL.OIL && above >= 0 && this.grid[above] === EL.WATER) {
              this.swap(i, above, tk)
              break
            }

            if (below >= 0) {
              const bel = this.grid[below]
              if (bel === EL.EMPTY || isGas(bel) || (el === EL.WATER && bel === EL.OIL)) {
                this.swap(i, below, tk)
                break
              }
            }
            const spread = el === EL.SLIME ? 1 : el === EL.OIL ? 2 : 4
            const dir = Math.random() < 0.5 ? -1 : 1
            for (let s = 1; s <= spread; s++) {
              const tx = x + dir * s
              if (tx < 0 || tx >= W) break
              const ti = row + tx
              if (this.grid[ti] === EL.EMPTY || isGas(this.grid[ti])) {
                this.swap(i, ti, tk)
                break
              } else if (this.grid[ti] !== el) {
                break
              }
            }
            break
          }

          case EL.LAVA: {
            if (ni >= 0 && !this.lock[ni]) {
              const nel = this.grid[ni]
              if (nel === EL.ICE || nel === EL.SNOW) {
                this.grid[ni] = EL.STEAM
                this.meta[ni] = 75
              } else if (nel === EL.SAND && Math.random() < 0.08) {
                this.grid[ni] = EL.GLASS
                this.unlockDiscovery(EL.GLASS, EL.SAND, EL.FIRE, x, y)
              } else if (nel === EL.GUNPOWDER || nel === EL.NITRO || nel === EL.METHANE) {
                this.explodeAt(x, y, 9, 1.1)
                break
              } else if (nel === EL.THERMITE) {
                this.meta[ni] = 45
              } else if (isFlammable(nel) && Math.random() < 0.25) {
                this.grid[ni] = EL.FIRE
                this.meta[ni] = 24
              }
            }
            if (Math.random() < 0.068 && above >= 0 && this.grid[above] === EL.EMPTY) {
              this.grid[above] = EL.FIRE
              this.meta[above] = 36
              if (Math.random() < 0.22) {
                this.spawnParticle(x, y - 1, (Math.random() - 0.5) * 0.9, -1.1 - Math.random() * 1.1, 255, 178, 64, 28, 1.9, 'ember')
              }
            }
            if (this.tick % 2 === 0) {
              if (below >= 0 && (this.grid[below] === EL.EMPTY || isGas(this.grid[below]))) this.swap(i, below, tk)
              else {
                const dir = Math.random() < 0.5 ? -1 : 1
                const nx = x + dir
                if (nx >= 0 && nx < W && this.grid[row + nx] === EL.EMPTY) this.swap(i, row + nx, tk)
              }
            }
            break
          }

          case EL.FIRE:
          case EL.PLASMA:
          case EL.STARFIRE: {
            if (this.meta[i] === 0) this.meta[i] = el === EL.FIRE ? 26 : 44
            this.meta[i]--

            if (el === EL.FIRE && Math.random() < 0.014) {
              this.spawnParticle(x, y, (Math.random() - 0.5) * 0.7, -0.9 - Math.random() * 1.0, 255, 198, 76, 24, 1.6, 'ember')
            }

            if (ni >= 0 && !this.lock[ni]) {
              const nel = this.grid[ni]
              if (el === EL.STARFIRE) {
                if (nel === EL.VINE && Math.random() < 0.22) {
                  this.grid[ni] = EL.FLOWER
                  this.meta[ni] = 50
                }
              } else {
                if (el === EL.PLASMA && nel === EL.METHANE) {
                  this.grid[ni] = EL.PLASMA
                  this.meta[ni] = 56
                  this.colorVar[ni] = (Math.random() * 255) | 0
                  this.unlockDiscovery(EL.PLASMA, EL.SPARK, EL.METHANE, ni % W, (ni / W) | 0)
                } else if (nel === EL.GUNPOWDER || nel === EL.NITRO || (nel === EL.METHANE && el === EL.FIRE)) {
                  this.explodeAt(ni % W, (ni / W) | 0, nel === EL.NITRO ? 14 : 9, nel === EL.NITRO ? 1.5 : 1.0)
                  break
                }
                if (nel === EL.FUSE && this.meta[ni] === 0) this.meta[ni] = 20
                else if (nel === EL.THERMITE && this.meta[ni] === 0) this.meta[ni] = 52
                else if (nel === EL.ICE || nel === EL.SNOW) this.grid[ni] = EL.WATER
                else if (nel === EL.WOOD && Math.random() < 0.09) {
                  this.grid[ni] = Math.random() < 0.45 ? EL.ASH : EL.FIRE
                  this.meta[ni] = this.grid[ni] === EL.FIRE ? 35 : 0
                  if (this.grid[ni] === EL.ASH) this.unlockDiscovery(EL.ASH, EL.VINE, EL.FIRE, x, y)
                } else if (nel === EL.OIL && Math.random() < 0.35) {
                  this.grid[ni] = EL.FIRE
                  this.meta[ni] = 32
                } else if ((nel === EL.FLOWER || nel === EL.VINE) && Math.random() < 0.38) {
                  this.grid[ni] = EL.FIRE
                  this.meta[ni] = 24
                } else if (el === EL.PLASMA && nel === EL.STONE && Math.random() < 0.14) {
                  this.grid[ni] = EL.LAVA
                } else if (nel === EL.GLASS && ni === above) {
                  if (this.mode === 'daily') this.meta[ni] = Math.min(24, this.meta[ni] + 5)
                  this.grid[i] = EL.EMPTY
                  this.meta[i] = 0
                  break
                }
              }
            }

            if (this.meta[i] <= 1) {
              this.grid[i] = el === EL.FIRE && Math.random() < 0.12 ? EL.SMOKE : EL.EMPTY
              this.meta[i] = this.grid[i] === EL.SMOKE ? 36 : 0
              break
            }
            if (above >= 0) {
              const drift = el === EL.STARFIRE ? Math.round(Math.sin(this.tick * 0.16 + y * 0.2)) : ((Math.random() * 3) | 0) - 1
              const nx = Math.max(0, Math.min(W - 1, x + drift))
              const ti = above - x + nx
              if (this.grid[ti] === EL.EMPTY) this.swap(i, ti, tk)
              else if (this.grid[above] === EL.EMPTY) this.swap(i, above, tk)
            }
            break
          }

          case EL.STEAM:
          case EL.SMOKE:
          case EL.METHANE:
          case EL.POLLEN:
          case EL.SPORE: {
            if (el === EL.STEAM && y < Math.floor(H * 0.2) && Math.random() < 0.12) {
              this.grid[i] = EL.CLOUD
              this.meta[i] = 145
              this.unlockDiscovery(EL.CLOUD, EL.STEAM, EL.SMOKE, x, y)
              break
            }
            if (el === EL.POLLEN && ni >= 0 && this.grid[ni] === EL.VINE && Math.random() < 0.25) {
              this.grid[i] = EL.FLOWER
              this.meta[i] = ((Math.random() * 5) | 0) * 50
              this.unlockDiscovery(EL.FLOWER, EL.VINE, EL.RAIN, x, y)
              break
            }
            if (el === EL.SPORE && below >= 0 && (this.grid[below] === EL.WOOD || this.grid[below] === EL.MOSS)) {
              if (Math.random() < 0.02 && above >= 0 && this.grid[above] === EL.EMPTY) this.grid[above] = EL.SPORE
              break
            }
            if (el === EL.SMOKE && this.meta[i] > 0) {
              this.meta[i]--
              if (this.meta[i] === 1 && Math.random() < 0.45) {
                this.grid[i] = EL.EMPTY
                break
              }
            }
            if (el === EL.STEAM && y < Math.floor(H * 0.22) && this.meta[i] > 0) {
              this.meta[i]--
              if (this.meta[i] === 1) {
                this.grid[i] = EL.CLOUD
                this.meta[i] = 140
                break
              }
            }
            const drift = el === EL.STEAM ? (Math.random() < 0.55 ? 1 : Math.random() < 0.5 ? 0 : -1) : ((Math.random() * 3) | 0) - 1
            const rise = el === EL.POLLEN || el === EL.SPORE ? (Math.random() < 0.48 ? -1 : 1) : -1
            const ny = y + rise
            const nx = x + drift
            if (ny >= 0 && ny < H && nx >= 0 && nx < W) {
              const ti = ny * W + nx
              if (this.grid[ti] === EL.EMPTY || (el === EL.STEAM && isLiquid(this.grid[ti]))) this.swap(i, ti, tk)
            }
            break
          }

          case EL.CLOUD: {
            if (this.meta[i] < 240 && Math.random() < 0.14) this.meta[i]++
            if (below >= 0 && this.grid[below] === EL.EMPTY && this.meta[i] > 95 && Math.random() < 0.024) {
              this.grid[below] = EL.RAIN
              this.meta[below] = 0
              this.meta[i] = Math.max(50, this.meta[i] - 14)
              this.unlockDiscovery(EL.RAIN, EL.CLOUD, EL.WATER, x, y)
            }
            if (this.tick % 2 === 0 && Math.random() < 0.58) {
              const dir = Math.random() < 0.86 ? 1 : -1
              const nx = x + dir
              if (nx > 1 && nx < W - 2 && this.grid[row + nx] === EL.EMPTY) this.swap(i, row + nx, tk)
            }
            break
          }

          case EL.VINE: {
            if (Math.random() < 0.018 && above >= 0) {
              let wet = false
              if (
                (below >= 0 && (this.grid[below] === EL.WATER || this.grid[below] === EL.SOIL || this.grid[below] === EL.VINE)) ||
                (left >= 0 && (this.grid[left] === EL.WATER || this.grid[left] === EL.RAIN)) ||
                (right >= 0 && (this.grid[right] === EL.WATER || this.grid[right] === EL.RAIN))
              ) {
                wet = true
              }
              if (wet && y > Math.floor(H * 0.22)) {
                const dx = ((Math.random() * 3) | 0) - 1
                const tx = x + dx
                if (tx >= 0 && tx < W && this.grid[above - x + tx] === EL.EMPTY && Math.random() < 0.22) {
                  this.grid[above - x + tx] = EL.VINE
                  this.colorVar[above - x + tx] = (Math.random() * 255) | 0
                }
              }
            }
            break
          }

          case EL.FLOWER: {
            if (above >= 0 && this.grid[above] === EL.EMPTY && Math.random() < 0.0022) {
              this.grid[above] = EL.POLLEN
              this.meta[above] = 60
              this.unlockDiscovery(EL.POLLEN, EL.FLOWER, EL.STEAM, x, y)
            }
            break
          }

          case EL.FIREFLY: {
            this.meta[i] = (this.meta[i] + 3) & 255
            if (this.tick % 2 === 0) {
              let dx = Math.round(Math.cos(this.meta[i] * 0.05 + x * 0.1))
              let dy = Math.round(Math.sin(this.meta[i] * 0.07 + y * 0.1))
              let foundF = false
              for (let s = 0; s < 6; s++) {
                const sx = x + (((Math.random() * 33) | 0) - 16)
                const sy = y + (((Math.random() * 33) | 0) - 16)
                if (sx > 1 && sx < W - 2 && sy > 1 && sy < H - 2 && this.grid[sy * W + sx] === EL.FLOWER) {
                  dx = sx > x ? 1 : sx < x ? -1 : 0
                  dy = sy > y ? 1 : sy < y ? -1 : 0
                  foundF = true
                  break
                }
              }
              if (!foundF && Math.random() < 0.32) {
                dx = ((Math.random() * 3) | 0) - 1
                dy = ((Math.random() * 3) | 0) - 1
              }
              const nx = Math.max(1, Math.min(W - 2, x + dx))
              const ny = Math.max(1, Math.min(H - 2, y + dy))
              if (this.grid[ny * W + nx] === EL.EMPTY) this.swap(i, ny * W + nx, tk)
            }
            break
          }

          case EL.ANT: {
            if (this.tick % 2 !== 0) break
            let dir = this.meta[i] === 0 ? -1 : 1
            if (Math.random() < 0.04) {
              dir = -dir
              this.meta[i] = dir < 0 ? 0 : 1
            }
            const supported =
              (below >= 0 && this.grid[below] !== EL.EMPTY) ||
              (left >= 0 && this.grid[left] !== EL.EMPTY) ||
              (right >= 0 && this.grid[right] !== EL.EMPTY)
            if (!supported && below >= 0 && this.grid[below] === EL.EMPTY) {
              this.swap(i, below, tk)
              break
            }
            if (below >= 0 && (this.grid[below] === EL.SOIL || this.grid[below] === EL.SAND) && !this.lock[below] && Math.random() < 0.14) {
              this.grid[below] = EL.EMPTY
              this.swap(i, below, tk)
              break
            }
            const nx = x + dir
            if (nx > 1 && nx < W - 2) {
              const fwd = row + nx
              if (this.grid[fwd] === EL.EMPTY) this.swap(i, fwd, tk)
              else if ((this.grid[fwd] === EL.SOIL || this.grid[fwd] === EL.SAND) && !this.lock[fwd] && Math.random() < 0.55) {
                this.grid[fwd] = EL.EMPTY
                this.swap(i, fwd, tk)
              } else if (above >= 0 && this.grid[above] === EL.EMPTY) this.swap(i, above, tk)
              else this.meta[i] = dir < 0 ? 1 : 0
            } else {
              this.meta[i] = dir < 0 ? 1 : 0
            }
            break
          }

          case EL.METAL:
          case EL.WIRE:
          case EL.GOLD: {
            if (el === EL.METAL && above >= 0 && this.grid[above] === EL.WATER) {
              let hotBelow = false
              for (let d = 1; d <= 5 && y + d < H; d++) {
                const bEl = this.grid[i + W * d]
                if (bEl === EL.LAVA || bEl === EL.FIRE) {
                  hotBelow = true
                  break
                }
                if (bEl !== EL.METAL) break
              }
              if (hotBelow && Math.random() < 0.14) {
                this.grid[above] = EL.STEAM
                this.meta[above] = 220
              }
            }
            if (this.meta[i] > 0) this.meta[i]--
            break
          }

          case EL.LAMP: {
            if (this.meta[i] > 0) {
              if (this.meta[i] > 28) {
                const dirs = [above, below, left, right]
                for (let d = 0; d < 4; d++) {
                  const n = dirs[d]
                  if (n >= 0 && this.grid[n] === EL.LAMP && this.meta[n] < this.meta[i] - 2) {
                    this.meta[n] = this.meta[i] - 1
                  }
                }
              }
              this.meta[i]--
            }
            break
          }

          case EL.SPARK: {
            if (this.meta[i] === 0) this.meta[i] = 16
            this.meta[i]--
            const dirs = [above, below, left, right]
            for (let d = 0; d < 4; d++) {
              const n = dirs[d]
              if (n < 0) continue
              const nel = this.grid[n]
              if (isConductive(nel)) this.meta[n] = 14
              else if (nel === EL.LAMP) this.meta[n] = 52
              else if (nel === EL.FUSE && this.meta[n] === 0) this.meta[n] = 20
              else if (nel === EL.METHANE) {
                this.grid[n] = EL.PLASMA
                this.meta[n] = 68
                this.colorVar[n] = (Math.random() * 255) | 0
                this.unlockDiscovery(EL.PLASMA, EL.SPARK, EL.METHANE, n % W, (n / W) | 0)
              } else if (nel === EL.GUNPOWDER || nel === EL.NITRO) {
                this.explodeAt(n % W, (n / W) | 0, nel === EL.NITRO ? 14 : 9, 1.1)
              }
            }
            if (this.meta[i] <= 1) {
              this.grid[i] = EL.EMPTY
              break
            }
            const dx = ((Math.random() * 3) | 0) - 1
            const dy = ((Math.random() * 3) | 0) - 1
            const nx = Math.max(1, Math.min(W - 2, x + dx))
            const ny = Math.max(1, Math.min(H - 2, y + dy))
            if (this.grid[ny * W + nx] === EL.EMPTY) this.swap(i, ny * W + nx, tk)
            break
          }

          case EL.FUSE: {
            if (this.meta[i] > 0) {
              this.meta[i]--
              if (Math.random() < 0.45) {
                this.spawnParticle(x, y, (Math.random() - 0.5) * 2.6, -Math.random() * 2.4, 255, 210, 88, 16, 2.0, 'ember')
              }
              if (this.meta[i] === 5) {
                const dirs = [above, below, left, right]
                for (let d = 0; d < 4; d++) {
                  const n = dirs[d]
                  if (n < 0) continue
                  const nel = this.grid[n]
                  if (nel === EL.FUSE && this.meta[n] === 0) this.meta[n] = 7
                  else if (nel === EL.GUNPOWDER || nel === EL.NITRO || nel === EL.METHANE) {
                    this.explodeAt(n % W, (n / W) | 0, nel === EL.NITRO ? 14 : 9, 1.15)
                  } else if (nel === EL.THERMITE && this.meta[n] === 0) {
                    this.meta[n] = 52
                  }
                }
              }
              if (this.meta[i] === 0) {
                this.grid[i] = Math.random() < 0.4 ? EL.FIRE : EL.EMPTY
                this.meta[i] = 12
                this.audio.play('fire', 0.35)
              }
            }
            break
          }
        }
      }
    }

    this.updateElectricity()
    this.updateLasers()

    if (this.mode === 'daily' && this.puzzleState && !this.puzzleState.solved && !this.puzzleState.failed) {
      const ev = this.evaluatePuzzle(this.puzzleState)
      this.callbacks.onDailyHud?.(ev)
      if (this.puzzleState.solved) this.callbacks.onPuzzleResult?.(true)
      else if (this.puzzleState.failed) this.callbacks.onPuzzleResult?.(false, ev.failMsg)
    }
  }

  /* =========================================================================
     PAINTING & ANTI-CHEAT VAULT PROTECTION
     ========================================================================= */
  paintAt(gx: number, gy: number): boolean {
    if (this.mode === 'sandbox' && !this.hasPaintedInLab) {
      this.hasPaintedInLab = true
      this.callbacks.onStateChange?.()
    }
    const r = this.brushSize
    const el = this.erasing ? EL.EMPTY : this.brushEl
    const solidBrush =
      el === EL.STONE ||
      el === EL.GLASS ||
      el === EL.WOOD ||
      el === EL.OBSIDIAN ||
      el === EL.METAL ||
      el === EL.WIRE ||
      el === EL.BATTERY ||
      el === EL.LAMP ||
      el === EL.PRISM ||
      el === EL.LASER ||
      el === EL.GOLD ||
      el === EL.ICE ||
      el === EL.FUSE ||
      el === EL.EMPTY
    const vb = this.mode === 'daily' && this.puzzleIdx === 3 && this.puzzleState ? this.puzzleState.vaultBox : null
    let hitSealedVault = false

    const r2 = r * r
    for (let dy = -r; dy <= r; dy++) {
      const y = gy + dy
      if (y < 0 || y >= this.H) continue
      for (let dx = -r; dx <= r; dx++) {
        const x = gx + dx
        if (x < 0 || x >= this.W) continue
        if (dx * dx + dy * dy > r2) continue
        if (vb && x >= vb.x0 && x <= vb.x1 && y >= vb.y0 && y <= vb.y1) {
          hitSealedVault = true
          continue
        }
        const idx = y * this.W + x
        if (this.lock[idx]) continue
        if (this.mode === 'daily' && this.puzzleIdx === 0 && this.grid[idx] === EL.GLASS && el !== EL.EMPTY) continue
        if (!solidBrush && Math.random() > 0.62) continue
        if (el === EL.EMPTY || this.grid[idx] === EL.EMPTY || solidBrush) {
          this.grid[idx] = el
          this.meta[idx] =
            el === EL.FIRE
              ? 28
              : el === EL.CLOUD
                ? 130
                : el === EL.FLOWER
                  ? ((Math.random() * 5) | 0) * 50
                  : el === EL.ANT
                    ? Math.random() < 0.5
                      ? 0
                      : 1
                    : el === EL.LASER
                      ? this.laserDir
                      : 0
          this.colorVar[idx] = (Math.random() * 255) | 0
        }
      }
    }
    if (hitSealedVault) this.callbacks.onSealedVaultCue?.()
    const elDef = ELEMENTS[el]
    if (!this.erasing && elDef && !hitSealedVault) this.audio.play(elDef.voice, 0.7)
    return hitSealedVault
  }

  paintStroke(x0: number, y0: number, x1: number, y1: number): void {
    const dist = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(1, Math.ceil(dist / Math.max(1, this.brushSize * 0.5)))
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      this.paintAt(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t))
    }
  }

  /* =========================================================================
     SEED URL ENCODING / DECODING
     ========================================================================= */
  encodeSeed(): string {
    return encodeSeedPayload({
      mode: this.mode,
      dioramaIdx: this.dioramaIdx,
      puzzleIdx: this.puzzleIdx,
      brushEl: this.brushEl,
      discovered: this.discovered,
      grid: this.grid,
      W: this.W,
      H: this.H,
    })
  }

  applySeedHash(hashStr: string): boolean {
    const p = decodeSeedHash(hashStr)
    if (!p) {
      const legacyId = parseLegacySceneId(hashStr)
      if (!legacyId) return false
      const dIdx = legacySceneDioramaIndex(legacyId)
      this.viewingSharedSeed = true
      this.loadDiorama(dIdx, true)
      this.ensureValidActiveEco()
      this.callbacks.onLegacySeedFallback?.(legacyId, dIdx)
      this.callbacks.onStateChange?.()
      return true
    }
    this.viewingSharedSeed = true
    if (p.m === 'd') this.loadDiorama(Number(p.i) || 0, true)
    else if (p.m === 'p') this.loadDailyPuzzle(Number(p.i) || 0, true)
    else {
      this.enterSandbox(true, true)
      if (p.rle && p.gw && p.gh) {
        decodeGridRle(p.gw, p.gh, p.rle, this.W, this.H, (x, y, el) => {
          this.forceCell(x, y, el, el === EL.CLOUD ? 140 : el === EL.FLOWER ? ((Math.random() * 5) | 0) * 50 : 0, 0)
        })
      }
    }
    if (p.b >= 1 && p.b <= TOTAL_ELEMENTS) {
      if (this.mode === 'daily') {
        const allowed = PUZZLES[this.puzzleIdx]?.allowed ?? []
        if (allowed.includes(p.b)) {
          this.brushEl = p.b
          this.activeEco = ELEMENTS[p.b]?.eco ?? 'primal'
        }
      } else if (this.godMode || this.discovered.has(p.b)) {
        this.brushEl = p.b
        this.activeEco = ELEMENTS[p.b]?.eco ?? 'primal'
      }
    }
    this.ensureValidActiveEco()
    this.callbacks.onStateChange?.()
    return true
  }

  countElement(elId: number): number {
    let c = 0
    for (let i = 0; i < this.N; i++) if (this.grid[i] === elId) c++
    return c
  }

  countNonEmpty(): number {
    let c = 0
    for (let i = 0; i < this.N; i++) if (this.grid[i] !== EL.EMPTY) c++
    return c
  }

  /* =========================================================================
     ALCHEMICAL PIXEL RENDERER + BOUNCE LIGHT + ADDITIVE BLOOM + MICRO-PARTICLES
     ========================================================================= */
  private buildObservatoryBackdrop(cw: number, ch: number): void {
    if (!this.bgCanvas || !this.bgCtx) return
    this.bgCanvas.width = cw
    this.bgCanvas.height = ch
    const bgCtx = this.bgCtx

    const sky = bgCtx.createLinearGradient(0, 0, 0, ch)
    sky.addColorStop(0.0, '#0d1321')
    sky.addColorStop(0.45, '#192136')
    sky.addColorStop(0.78, '#2b2431')
    sky.addColorStop(1.0, '#3a2926')
    bgCtx.fillStyle = sky
    bgCtx.fillRect(0, 0, cw, ch)

    const warmGlow = bgCtx.createRadialGradient(cw * 0.18, ch * 0.88, 10, cw * 0.18, ch * 0.88, cw * 0.55)
    warmGlow.addColorStop(0, 'rgba(224, 146, 72, 0.14)')
    warmGlow.addColorStop(1, 'rgba(224, 146, 72, 0)')
    bgCtx.fillStyle = warmGlow
    bgCtx.fillRect(0, 0, cw, ch)

    const moonGlow = bgCtx.createRadialGradient(cw * 0.82, ch * 0.16, 8, cw * 0.82, ch * 0.16, cw * 0.36)
    moonGlow.addColorStop(0, 'rgba(182, 206, 245, 0.12)')
    moonGlow.addColorStop(1, 'rgba(182, 206, 245, 0)')
    bgCtx.fillStyle = moonGlow
    bgCtx.fillRect(0, 0, cw, ch)

    bgCtx.strokeStyle = 'rgba(222, 188, 122, 0.055)'
    bgCtx.lineWidth = 1.5
    bgCtx.beginPath()
    bgCtx.arc(cw * 0.5, ch * 0.55, Math.min(cw, ch) * 0.44, Math.PI, 0)
    bgCtx.stroke()
    bgCtx.beginPath()
    bgCtx.moveTo(cw * 0.5, ch * 0.11)
    bgCtx.lineTo(cw * 0.5, ch * 0.96)
    bgCtx.stroke()

    let seed = 9301
    const rand = () => {
      seed = (seed * 49297 + 233280) % 233280
      return seed / 233280
    }
    for (let s = 0; s < 85; s++) {
      const sx = rand() * cw
      const sy = rand() * ch * 0.62
      const sr = 0.6 + rand() * 1.4
      const alpha = 0.18 + rand() * 0.48
      bgCtx.fillStyle = s % 5 === 0 ? `rgba(255, 224, 162, ${alpha})` : `rgba(224, 236, 255, ${alpha})`
      bgCtx.beginPath()
      bgCtx.arc(sx, sy, sr, 0, Math.PI * 2)
      bgCtx.fill()
    }

    bgCtx.fillStyle = 'rgba(22, 18, 28, 0.38)'
    bgCtx.beginPath()
    bgCtx.moveTo(0, ch)
    for (let x = 0; x <= cw; x += 24) {
      const t = x / cw
      const mh = ch * (0.76 - Math.sin(t * 5.2) * 0.055 - Math.cos(t * 11.4) * 0.024)
      bgCtx.lineTo(x, mh)
    }
    bgCtx.lineTo(cw, ch)
    bgCtx.closePath()
    bgCtx.fill()
  }

  private computeBounceLightGrid(): void {
    this.lightR.fill(0)
    this.lightG.fill(0)
    this.lightB.fill(0)
    const W = this.W
    const H = this.H
    const LW = this.LW
    const LH = this.LH

    for (let y = 0; y < H; y++) {
      const row = y * W
      const lrow = (y >> 2) * LW
      for (let x = 0; x < W; x++) {
        const i = row + x
        const el = this.grid[i]
        if (el === EL.EMPTY) continue
        let lr = 0
        let lg = 0
        let lb = 0
        if (el === EL.FIRE) {
          lr = 165
          lg = 88
          lb = 24
        } else if (el === EL.LAVA) {
          lr = 190
          lg = 68
          lb = 18
        } else if (el === EL.LAMP && this.meta[i] > 5) {
          lr = 240
          lg = 186
          lb = 84
        } else if (el === EL.SPARK) {
          lr = 90
          lg = 210
          lb = 255
        } else if (el === EL.PLASMA) {
          lr = 195
          lg = 82
          lb = 255
        } else if (el === EL.STARFIRE) {
          lr = 245
          lg = 162
          lb = 240
        } else if (el === EL.FIREFLY) {
          lr = 175
          lg = 235
          lb = 75
        } else if (el === EL.ACID) {
          lr = 88
          lg = 190
          lb = 36
        } else if (el === EL.CRYO) {
          lr = 48
          lg = 195
          lb = 240
        } else if (el === EL.LASER) {
          lr = 235
          lg = 52
          lb = 112
        } else if (el === EL.THERMITE && this.meta[i] > 0) {
          lr = 255
          lg = 235
          lb = 195
        } else continue
        const li = lrow + (x >> 2)
        this.lightR[li] = Math.min(255, this.lightR[li] + lr * 0.28)
        this.lightG[li] = Math.min(255, this.lightG[li] + lg * 0.28)
        this.lightB[li] = Math.min(255, this.lightB[li] + lb * 0.28)
      }
    }

    for (let ly = 0; ly < LH; ly++) {
      const lrow = ly * LW
      for (let lx = 0; lx < LW; lx++) {
        const i = lrow + lx
        const l = lx > 0 ? i - 1 : i
        const r = lx < LW - 1 ? i + 1 : i
        this.lightTmpR[i] = (this.lightR[l] + this.lightR[i] * 2 + this.lightR[r]) * 0.25
        this.lightTmpG[i] = (this.lightG[l] + this.lightG[i] * 2 + this.lightG[r]) * 0.25
        this.lightTmpB[i] = (this.lightB[l] + this.lightB[i] * 2 + this.lightB[r]) * 0.25
      }
    }
    for (let ly = 0; ly < LH; ly++) {
      const lrow = ly * LW
      for (let lx = 0; lx < LW; lx++) {
        const i = lrow + lx
        const u = ly > 0 ? i - LW : i
        const d = ly < LH - 1 ? i + LW : i
        this.lightR[i] = (this.lightTmpR[u] + this.lightTmpR[i] * 2 + this.lightTmpR[d]) * 0.25
        this.lightG[i] = (this.lightTmpG[u] + this.lightTmpG[i] * 2 + this.lightTmpG[d]) * 0.25
        this.lightB[i] = (this.lightTmpB[u] + this.lightTmpB[i] * 2 + this.lightTmpB[d]) * 0.25
      }
    }
  }

  renderFrame(): void {
    if (
      !this.canvas ||
      !this.ctx ||
      !this.pixelCanvas ||
      !this.pixelCtx ||
      !this.imgData ||
      !this.img32 ||
      !this.bgCanvas ||
      !this.glowCanvas ||
      !this.glowCtx
    ) {
      return
    }
    const ctx = this.ctx
    const glowCtx = this.glowCtx
    const cw = this.canvas.width
    const ch = this.canvas.height
    const W = this.W
    const H = this.H
    const sx = cw / W
    const sy = ch / H
    const tk = this.tick

    this.computeBounceLightGrid()

    this.img32.fill(0)
    const gw = this.glowCanvas.width
    const gh = this.glowCanvas.height
    glowCtx.clearRect(0, 0, gw, gh)
    const gxScale = gw / W
    const gyScale = gh / H

    for (let y = 0; y < H; y++) {
      const row = y * W
      const lrow = (y >> 2) * this.LW
      for (let x = 0; x < W; x++) {
        const i = row + x
        const el = this.grid[i]
        if (el === EL.EMPTY) continue

        const cv = this.colorVar[i]
        const m = this.meta[i]
        const e = ELEMENTS[el]!
        let r = e.rgb[0]
        let g = e.rgb[1]
        let b = e.rgb[2]
        let a = 255

        const aboveEmpty = y > 0 && this.grid[i - W] === EL.EMPTY
        const belowEmpty = y < H - 1 && this.grid[i + W] === EL.EMPTY
        const leftEmpty = x > 0 && this.grid[i - 1] === EL.EMPTY
        const rightEmpty = x < W - 1 && this.grid[i + 1] === EL.EMPTY
        const isDeepInterior = !aboveEmpty && !belowEmpty && !leftEmpty && !rightEmpty
        const tex = ((x * 37 + y * 73 + cv) & 31) - 16

        switch (el) {
          case EL.STONE: {
            const nVal = this.texNoise[i] * 24
            const speck = (cv & 15) === 0 ? 10 : (cv & 15) === 1 ? -12 : 0
            const shade = nVal + speck + (aboveEmpty ? 22 : isDeepInterior ? -15 : 0)
            r = 118 + shade
            g = 115 + shade * 0.95
            b = 122 + shade * 0.92
            break
          }
          case EL.SOIL: {
            const pebble = (cv & 15) === 0 ? 16 : 0
            const shade = this.texNoise[i] * 18 + pebble + (aboveEmpty ? 18 : isDeepInterior ? -16 : 0)
            r = 114 + shade
            g = 75 + shade * 0.72
            b = 47 + shade * 0.52
            break
          }
          case EL.SAND: {
            const sparkle = (cv & 15) === 1 ? 24 : 0
            const nSand = this.texNoise[i] * 12
            r = 228 + nSand + sparkle
            g = 188 + nSand * 0.9 + sparkle
            b = 108 + nSand * 0.6 + sparkle * 0.7
            break
          }
          case EL.WOOD: {
            const grain = Math.sin(x * 0.95 + (cv & 7) * 0.35) * 10 + this.texNoise[i] * 9
            const shade = grain + (aboveEmpty ? 18 : isDeepInterior ? -12 : 0)
            r = 144 + shade
            g = 92 + shade * 0.7
            b = 52 + shade * 0.45
            break
          }
          case EL.WATER: {
            let depth = 0
            for (let d = 1; d <= 12 && y - d >= 0; d++) {
              if (this.grid[i - W * d] === EL.WATER) depth++
              else break
            }
            const shimmer = this.texNoise[y * W + ((x + (tk >> 3)) % W)] * 9
            if (aboveEmpty) {
              const crest = ((x + (tk >> 2)) & 7) === 0 ? 40 : 18
              r = 122 + crest
              g = 212 + crest
              b = 252
              a = 232
            } else {
              r = 46 - depth * 2.1 + shimmer * 0.4
              g = 154 - depth * 4.8 + shimmer * 0.85
              b = 238 - depth * 4.2 + shimmer * 0.55
              a = 222
            }
            break
          }
          case EL.LAVA: {
            const w1 = Math.sin(x * 0.13 + Math.sin(y * 0.17 + tk * 0.04) * 2.1 + tk * 0.05)
            const w2 = Math.cos(y * 0.21 - Math.sin(x * 0.11 - tk * 0.03) * 1.9 + tk * 0.06)
            const n = w1 * 0.55 + w2 * 0.45 + ((cv - 128) / 255) * 0.48 + (aboveEmpty ? -0.22 : 0)
            if (n > 0.42) {
              r = 255
              g = 222 + (n - 0.42) * 55
              b = 92 + (n - 0.42) * 90
            } else if (n > 0.02) {
              const t = (n - 0.02) / 0.4
              r = 248
              g = 88 + t * 124
              b = 18 + t * 48
            } else if (n > -0.35) {
              const t = (n + 0.35) / 0.37
              r = 148 + t * 92
              g = 38 + t * 44
              b = 16 + t * 8
            } else {
              r = 92
              g = 28
              b = 22
            }
            break
          }
          case EL.FIRE: {
            const heat = Math.min(1, m / 32)
            r = 255
            g = 72 + heat * 176
            b = heat > 0.65 ? (heat - 0.65) * 420 : 18
            a = 235
            break
          }
          case EL.GLASS: {
            const diag = ((x + y) & 15) < 2 ? 32 : 0
            const rim = aboveEmpty || leftEmpty || rightEmpty || belowEmpty ? 38 : 0
            r = 172 + diag + rim
            g = 218 + diag + rim
            b = 238 + rim
            a = rim > 0 ? 220 : 148
            break
          }
          case EL.PRISM: {
            const phase = x * 0.35 + y * 0.25 + tk * 0.08
            r = 175 + Math.sin(phase) * 65
            g = 210 + Math.sin(phase + 2.1) * 45
            b = 245 + Math.sin(phase + 4.2) * 20
            a = 232
            break
          }
          case EL.ICE: {
            const glint = ((x - y) & 15) === 0 ? 36 : 0
            const rim = aboveEmpty ? 28 : 0
            r = 132 + glint + rim
            g = 224 + glint + rim
            b = 255
            a = 230
            break
          }
          case EL.GOLD:
          case EL.METAL:
          case EL.WIRE: {
            const sheen = Math.sin(x * 0.24 - y * 0.24 + tk * 0.07) > 0.84 ? 46 : 0
            const rim = aboveEmpty ? 22 : isDeepInterior ? -16 : 0
            if (el === EL.WIRE && m > 5) {
              r = 128
              g = 238
              b = 255
            } else {
              r += tex * 0.45 + sheen + rim
              g += tex * 0.45 + sheen + rim
              b += tex * 0.45 + sheen * 0.7 + rim
            }
            break
          }
          case EL.LAMP: {
            if (m > 5) {
              const pulse = Math.sin(tk * 0.2) * 14
              r = 255
              g = 226 + pulse
              b = 128
            } else {
              r = 138 + tex * 0.5
              g = 102 + tex * 0.4
              b = 46
            }
            break
          }
          case EL.OBSIDIAN: {
            const facet = ((x * 3 + y * 5) & 15) === 0 ? 34 : 0
            const rim = aboveEmpty ? 26 : 0
            r = 56 + facet + rim
            g = 38 + facet * 0.8 + rim * 0.7
            b = 82 + facet * 1.2 + rim
            break
          }
          case EL.FLOWER: {
            const pal = FLOWER_PALETTES[((m / 50) | 0) % FLOWER_PALETTES.length]
            const isCenter = (cv & 7) === 0
            if (isCenter) {
              r = 255
              g = 228
              b = 96
            } else {
              r = pal[0] + tex * 0.6
              g = pal[1] + tex * 0.6
              b = pal[2] + tex * 0.6
            }
            break
          }
          case EL.VINE:
          case EL.MOSS: {
            const leaf = Math.sin(x * 0.6 + y * 0.5) * 14
            const rim = aboveEmpty ? 24 : 0
            r += leaf * 0.5 + rim * 0.6
            g += leaf + rim
            b += leaf * 0.4 + rim * 0.4
            break
          }
          case EL.CLOUD: {
            const lit = aboveEmpty ? 36 : belowEmpty ? -34 : 0
            r = 204 + lit + tex * 0.4
            g = 206 + lit + tex * 0.4
            b = 216 + lit * 0.7
            a = 210
            break
          }
          case EL.ACID: {
            const bub = ((x + y + (tk >> 1)) & 15) === 0 ? 45 : 0
            r = 138 + bub
            g = 255
            b = 52 + bub
            a = 232
            break
          }
          case EL.FIREFLY: {
            const pulse = 0.58 + 0.42 * Math.sin(m * 0.08 + tk * 0.14)
            r = 220 * pulse + 35
            g = 255 * pulse
            b = 92 * pulse
            break
          }
          case EL.STARFIRE: {
            const sh = Math.sin(tk * 0.18 + x * 0.3 + y * 0.2)
            r = 248
            g = 186 + sh * 48
            b = 242 - sh * 32
            break
          }
          case EL.PLASMA: {
            const sh = Math.sin(tk * 0.24 + cv)
            r = 214 + sh * 32
            g = 104 + sh * 44
            b = 255
            break
          }
          case EL.THERMITE: {
            if (m > 0) {
              r = 255
              g = 246
              b = 214
            } else {
              r += tex * 0.7
              g += tex * 0.5
              b += tex * 0.4
            }
            break
          }
          default: {
            r += tex * 0.6
            g += tex * 0.6
            b += tex * 0.6
            if (isGas(el)) a = 195
          }
        }

        if (e.glow === 0) {
          const li = lrow + (x >> 2)
          r += this.lightR[li] * 0.32
          g += this.lightG[li] * 0.32
          b += this.lightB[li] * 0.32
        }

        this.img32[i] = packABGR(r, g, b, a)

        const wantsGlow =
          e.glow >= 2 || (el === EL.LAMP && m > 5) || (el === EL.WIRE && m > 5) || (el === EL.THERMITE && m > 0)
        if (wantsGlow && (el === EL.FIREFLY || el === EL.SPARK || ((x & 1) === 0 && (y & 1) === 0))) {
          const gxPos = x * gxScale
          const gyPos = y * gyScale
          const gRad = el === EL.LAMP ? 2.1 : el === EL.FIREFLY ? 2.0 : el === EL.LAVA ? 1.6 : 1.85
          const cr = clamp255(r)
          const cg = clamp255(g)
          const cb = clamp255(b)
          glowCtx.fillStyle = `rgba(${cr},${cg},${cb},${el === EL.LAMP ? 0.09 : 0.055})`
          glowCtx.beginPath()
          glowCtx.arc(gxPos, gyPos, gRad * 1.35, 0, Math.PI * 2)
          glowCtx.fill()
          glowCtx.fillStyle = `rgba(${cr},${cg},${cb},${el === EL.LAMP ? 0.18 : 0.11})`
          glowCtx.beginPath()
          glowCtx.arc(gxPos, gyPos, gRad * 0.65, 0, Math.PI * 2)
          glowCtx.fill()
        }
      }
    }

    let shakeX = 0
    let shakeY = 0
    if (this.shakeMag > 0.15) {
      shakeX = (Math.random() - 0.5) * this.shakeMag * 2
      shakeY = (Math.random() - 0.5) * this.shakeMag * 2
      this.shakeMag *= 0.84
    } else {
      this.shakeMag = 0
    }

    ctx.save()
    ctx.drawImage(this.bgCanvas, 0, 0)
    ctx.translate(shakeX, shakeY)

    this.pixelCtx.putImageData(this.imgData, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(this.pixelCanvas, 0, 0, cw, ch)

    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.imageSmoothingEnabled = true
    ctx.globalAlpha = 0.36
    ctx.drawImage(this.glowCanvas, 0, 0, cw, ch)
    ctx.globalAlpha = 0.18
    ctx.drawImage(this.glowCanvas, -2, -2, cw + 4, ch + 4)
    ctx.restore()

    if (this.mode === 'daily' && this.puzzleState && !this.puzzleState.solved) {
      const ps = this.puzzleState
      const pulse = 0.55 + 0.45 * Math.sin(tk * 0.07)
      const drawHalo = (gx: number, gy: number, radPx: number, strokeCol: string, showArrow = true) => {
        const px = gx * sx
        const py = gy * sy
        ctx.save()
        ctx.strokeStyle = strokeCol
        ctx.globalAlpha = 0.38 + pulse * 0.36
        ctx.lineWidth = 1.8
        ctx.setLineDash([5, 4])
        ctx.beginPath()
        ctx.arc(px, py, radPx + pulse * 3, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
        if (showArrow) {
          const ay = py - radPx - 10 - pulse * 4
          ctx.fillStyle = strokeCol
          ctx.beginPath()
          ctx.moveTo(px, ay + 6)
          ctx.lineTo(px - 5, ay)
          ctx.lineTo(px + 5, ay)
          ctx.closePath()
          ctx.fill()
        }
        ctx.restore()
      }
      if (ps.type === 'glass_bridge' && ps.beaconCenter && !ps.beaconLit) {
        drawHalo(ps.beaconCenter.x, ps.beaconCenter.y, Math.max(18, sx * 6), '#f2c14e', true)
      } else if (ps.type === 'rainmaker' && ps.terraceBox) {
        const tb = ps.terraceBox
        drawHalo((tb.x0 + tb.x1) * 0.5, tb.y1 - 8, Math.max(22, sx * 8), '#60d394', true)
        if (ps.kettleCenter) drawHalo(ps.kettleCenter.x, ps.kettleCenter.y + 4, Math.max(18, sx * 7), '#f59e0b', false)
      } else if (ps.type === 'vault_circuit' && ps.lampCenters && ps.lampGroups) {
        ps.lampCenters.forEach((lc, idx) => {
          const grp = ps.lampGroups![idx]
          const lit = grp && grp.some((ci) => this.meta[ci] > 5)
          if (!lit) drawHalo(lc.x, lc.y, Math.max(14, sx * 4.8), '#f2c14e', true)
        })
      } else if (ps.type === 'prism_vault' && ps.vaultBox) {
        const vb = ps.vaultBox
        drawHalo((vb.x0 + vb.x1) * 0.5, vb.y0 + 1, Math.max(20, sx * 7), '#38bdf8', true)
      } else if (ps.type === 'magma_dam') {
        if (ps.breachPoint) drawHalo(ps.breachPoint.x, ps.breachPoint.y, Math.max(16, sx * 5.5), '#fb923c', true)
        if (ps.sanctuaryBox) {
          const sb = ps.sanctuaryBox
          drawHalo((sb.x0 + sb.x1) * 0.5, sb.y0 + 2, Math.max(22, sx * 8), '#4ade80', false)
        }
      }
    }

    if (this.laserBeams.length > 0) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      for (let k = 0; k < this.laserBeams.length; k++) {
        const b = this.laserBeams[k]
        const x0 = b.x0 * sx
        const y0 = b.y0 * sy
        const x1 = b.x1 * sx
        const y1 = b.y1 * sy
        ctx.strokeStyle = b.color
        ctx.globalAlpha = 0.28
        ctx.lineWidth = Math.max(7, sx * 2.4)
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
        ctx.globalAlpha = 0.85
        ctx.lineWidth = Math.max(2.6, sx * 0.85)
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
        ctx.strokeStyle = '#ffffff'
        ctx.globalAlpha = 0.92
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }
      ctx.restore()
    }

    if (this.electricArcs.length > 0) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.strokeStyle = '#92f4ff'
      ctx.lineWidth = 1.4
      for (let k = this.electricArcs.length - 1; k >= 0; k--) {
        const arc = this.electricArcs[k]
        arc.life--
        if (arc.life <= 0) {
          this.electricArcs.splice(k, 1)
          continue
        }
        ctx.globalAlpha = arc.life / 6
        const x0 = arc.x0 * sx
        const y0 = arc.y0 * sy
        const x1 = arc.x1 * sx
        const y1 = arc.y1 * sy
        const mx = (x0 + x1) * 0.5 + (Math.random() - 0.5) * 10
        const my = (y0 + y1) * 0.5 + (Math.random() - 0.5) * 10
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(mx, my)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }
      ctx.restore()
    }

    for (let k = this.shockwaves.length - 1; k >= 0; k--) {
      const sw = this.shockwaves[k]
      sw.r += (sw.maxR - sw.r) * 0.22 + 0.6
      sw.alpha -= 0.065
      if (sw.alpha <= 0) {
        this.shockwaves.splice(k, 1)
        continue
      }
      ctx.save()
      ctx.globalAlpha = Math.max(0, sw.alpha)
      ctx.strokeStyle = sw.color
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.arc(sw.gx * sx, sw.gy * sy, sw.r * sx, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }

    if (this.particles.length > 0) {
      ctx.save()
      for (let k = this.particles.length - 1; k >= 0; k--) {
        const p = this.particles[k]
        p.life--
        if (p.life <= 0) {
          this.particles.splice(k, 1)
          continue
        }
        p.gx += p.vx * 0.28
        p.gy += p.vy * 0.28
        if (p.kind === 'ember') {
          p.vx += Math.sin(tk * 0.15 + k) * 0.04
          p.vy -= 0.025
        } else if (p.kind === 'wisp') {
          p.vy -= 0.02
          p.size += 0.12
        } else if (p.kind === 'droplet' || p.kind === 'shard') {
          p.vy += 0.12
        } else if (p.kind === 'star') {
          p.vx *= 0.94
          p.vy *= 0.94
        }
        const alpha = p.life / p.maxLife
        ctx.globalCompositeOperation = p.kind === 'wisp' ? 'source-over' : 'lighter'
        ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${p.kind === 'wisp' ? alpha * 0.28 : alpha})`
        const px = p.gx * sx
        const py = p.gy * sy
        if (p.kind === 'star') {
          const rad = p.size * (0.6 + alpha * 0.7)
          ctx.beginPath()
          ctx.moveTo(px, py - rad * 1.5)
          ctx.lineTo(px + rad * 0.5, py - rad * 0.5)
          ctx.lineTo(px + rad * 1.5, py)
          ctx.lineTo(px + rad * 0.5, py + rad * 0.5)
          ctx.lineTo(px, py + rad * 1.5)
          ctx.lineTo(px - rad * 0.5, py + rad * 0.5)
          ctx.lineTo(px - rad * 1.5, py)
          ctx.lineTo(px - rad * 0.5, py - rad * 0.5)
          ctx.closePath()
          ctx.fill()
        } else if (p.kind === 'wisp') {
          ctx.beginPath()
          ctx.arc(px, py, p.size, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillRect(px - p.size * 0.5, py - p.size * 0.5, p.size, p.size)
        }
      }
      ctx.restore()
    }

    ctx.restore()
  }
}
