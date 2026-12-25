/**
 * Sandlab Blitz v2 — Commercial Full-Bleed 2D Renderer (Noita × Sandtrix+ × Teardown 2D).
 *
 * Rendering pipeline:
 *  1. Cached full-viewport atmospheric biome backdrop + drifting ambient motes (zero black void!)
 *  2. 2.5D structure drop-shadow pass for crisp separation from the sky
 *  3. Procedural 3D pixel-art material shaders (wood fibers, plank joints, diagonal crate braces,
 *     ashlar stone bricks, forged iron-brass border walls, riveted steel, sparkling charcoal-amber
 *     gunpowder, braided fuses, glossy oil, bubbling translucent acid, blackbody fire/lava/sparks)
 *  4. Mid-layer volumetric smoke plumes & tumbling wood/stone/metal debris fragments
 *  5. Dual-scale real-time 2D additive bloom pass (80×45 wide halo + 160×90 hot core, 'lighter')
 *  6. Top-layer dynamic flash pools, multi-ring shockwaves, 250+ glowing spark trails & spring popups
 *  7. Plan-phase pulsing golden sweet-spot guide, live aiming blast ring & glowing drop beacons
 */
import {
  getBiomePalette,
  paintBiomeAmbience,
  paintBiomeBackdrop,
  type BiomeId,
  type StageRect,
} from './biomes'
import { BLITZ_H, BLITZ_W, type BlitzEngine, type PlacedDrop } from './engine'
import { BM, BURN_TICKS, TOOL_BY_ID } from './materials'
import { BlitzVfx } from './vfx'

const GLOW_W = 80
const GLOW_H = 45
const CORE_W = 160
const CORE_H = 90

/** Non-repeating spatial hash table (zero periodic checkerboard artifacts!). */
const NOISE_A = new Uint8Array(BLITZ_W * BLITZ_H)
const NOISE_B = new Uint8Array(BLITZ_W * BLITZ_H)
for (let y = 0; y < BLITZ_H; y++) {
  for (let x = 0; x < BLITZ_W; x++) {
    let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519)
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    h ^= h >>> 16
    const idx = y * BLITZ_W + x
    NOISE_A[idx] = h & 255
    NOISE_B[idx] = (h >>> 8) & 255
  }
}

/** Pack RGBA into little-endian uint32 (ABGR memory order on LE). */
function rgba32(r: number, g: number, b: number, a = 255): number {
  const cr = r < 0 ? 0 : r > 255 ? 255 : r | 0
  const cg = g < 0 ? 0 : g > 255 ? 255 : g | 0
  const cb = b < 0 ? 0 : b > 255 ? 255 : b | 0
  const ca = a < 0 ? 0 : a > 255 ? 255 : a | 0
  return ((ca << 24) | (cb << 16) | (cg << 8) | cr) >>> 0
}

/**
 * Single source of truth for playable arena rectangle inside a full-bleed viewport.
 * - Desktop 16:9 (1280×720): fills ~95% width & ~89% height with sleek sky/bedrock margins for HUD
 * - Mobile 9:16 (390×844): edge-to-edge width with generous vertical scale so structures feel huge
 */
export function computeStageRect(cw: number, ch: number): StageRect {
  const isPortrait = ch > cw * 1.1
  if (isPortrait) {
    const padX = Math.max(2, Math.round(cw * 0.008))
    const topSafe = Math.max(100, Math.round(ch * 0.135))
    const botSafe = Math.max(134, Math.round(ch * 0.17))
    const availH = Math.max(240, ch - topSafe - botSafe)
    const w = Math.max(200, cw - padX * 2)
    // Generous mobile portrait framing so fortress towers look monumental above the floor plinth
    const h = Math.min(Math.round(availH * 0.86), Math.round(w * 0.96))
    const y = Math.round(topSafe + (availH - h) * 0.56)
    return { x: padX, y, w, h }
  }

  // Landscape / desktop: maximize full-bleed immersion while clearing floating top HUD & bottom dock
  const topSafe = Math.max(22, Math.min(40, Math.round(ch * 0.042)))
  const botSafe = Math.max(58, Math.min(76, Math.round(ch * 0.098)))
  const availH = Math.max(240, ch - topSafe - botSafe)
  const availW = Math.max(320, cw - Math.round(cw * 0.02))

  let w = availW
  let h = Math.round((w * BLITZ_H) / BLITZ_W)
  if (h > availH) {
    h = availH
    w = Math.round((h * BLITZ_W) / BLITZ_H)
  }
  const x = Math.round((cw - w) * 0.5)
  const y = Math.round(topSafe + (availH - h) * 0.44)
  return { x, y, w, h }
}

export interface BlitzRenderOpts {
  phase: 'plan' | 'running' | 'finished'
  biome: BiomeId
  sweetSpot?: { x: number; y: number }
  showSweetSpot?: boolean
  drops: readonly PlacedDrop[]
  hover?: { x: number; y: number; tool: PlacedDrop['tool'] } | null
  reducedMotion: boolean
  nowMs: number
  dtScale?: number
}

export class BlitzRenderer {
  private gridCanvas: HTMLCanvasElement
  private gridCtx: CanvasRenderingContext2D
  private gridImg: ImageData
  private gridBuf: Uint32Array

  private glowCanvas: HTMLCanvasElement
  private glowCtx: CanvasRenderingContext2D
  private glowImg: ImageData
  private glowBuf: Uint32Array

  private coreCanvas: HTMLCanvasElement
  private coreCtx: CanvasRenderingContext2D
  private coreImg: ImageData
  private coreBuf: Uint32Array

  private backdropCanvas: HTMLCanvasElement
  private backdropCtx: CanvasRenderingContext2D
  private cachedBackdropKey = ''

  readonly vfx = new BlitzVfx()

  constructor() {
    this.gridCanvas = document.createElement('canvas')
    this.gridCanvas.width = BLITZ_W
    this.gridCanvas.height = BLITZ_H
    const gCtx = this.gridCanvas.getContext('2d', { alpha: true })
    if (!gCtx) throw new Error('Could not initialize 2D grid canvas')
    this.gridCtx = gCtx
    this.gridImg = gCtx.createImageData(BLITZ_W, BLITZ_H)
    this.gridBuf = new Uint32Array(this.gridImg.data.buffer)

    this.glowCanvas = document.createElement('canvas')
    this.glowCanvas.width = GLOW_W
    this.glowCanvas.height = GLOW_H
    const glCtx = this.glowCanvas.getContext('2d', { alpha: true })
    if (!glCtx) throw new Error('Could not initialize 2D bloom canvas')
    this.glowCtx = glCtx
    this.glowImg = glCtx.createImageData(GLOW_W, GLOW_H)
    this.glowBuf = new Uint32Array(this.glowImg.data.buffer)

    this.coreCanvas = document.createElement('canvas')
    this.coreCanvas.width = CORE_W
    this.coreCanvas.height = CORE_H
    const cCtx = this.coreCanvas.getContext('2d', { alpha: true })
    if (!cCtx) throw new Error('Could not initialize 2D core bloom canvas')
    this.coreCtx = cCtx
    this.coreImg = cCtx.createImageData(CORE_W, CORE_H)
    this.coreBuf = new Uint32Array(this.coreImg.data.buffer)

    this.backdropCanvas = document.createElement('canvas')
    const bCtx = this.backdropCanvas.getContext('2d', { alpha: false })
    if (!bCtx) throw new Error('Could not initialize 2D backdrop canvas')
    this.backdropCtx = bCtx
  }

  resetVfx(): void {
    this.vfx.reset()
  }

  triggerStarUnlock(starNum: 1 | 2 | 3, reducedMotion: boolean): void {
    this.vfx.spawnStarUnlock(starNum, reducedMotion)
  }

  private ensureBackdrop(cw: number, ch: number, stage: StageRect, biomeId: BiomeId): void {
    const key = `${cw}x${ch}:${stage.x},${stage.y},${stage.w},${stage.h}:${biomeId}`
    if (this.cachedBackdropKey === key) return
    this.cachedBackdropKey = key
    this.backdropCanvas.width = cw
    this.backdropCanvas.height = ch
    paintBiomeBackdrop(this.backdropCtx, cw, ch, stage, getBiomePalette(biomeId))
  }

  /**
   * Procedural 3D pixel-art shading for all 20 materials + dual-scale emissive bloom extraction.
   * Empty cells stay 100% transparent so the layered biome sky shines seamlessly through!
   */
  private shadeGridAndBloom(engine: BlitzEngine): void {
    const mat = engine.mat
    const life = engine.life
    const buf = this.gridBuf
    const glowBuf = this.glowBuf
    const coreBuf = this.coreBuf
    const tick = engine.tick
    const W = BLITZ_W
    const H = BLITZ_H

    glowBuf.fill(0)
    coreBuf.fill(0)

    for (let y = 0; y < H; y++) {
      const row = y * W
      const hasUp = y > 0
      const hasDn = y < H - 1
      const glowRow = (y >> 2) * GLOW_W
      const coreRow = (y >> 1) * CORE_W

      for (let x = 0; x < W; x++) {
        const i = row + x
        const m = mat[i]

        if (m === BM.empty) {
          // Crisp 2.5D pixel-art drop shadow cast onto the atmospheric sky behind structures
          // (ignore invisible outer boundary walls at x < 3 so no vertical shadow line appears)
          if (y >= 2 && x >= 5 && x < W - 3) {
            const sh1 = mat[i - W - 1]
            const sh2 = mat[i - W * 2 - 2]
            if (
              (sh1 !== BM.empty && sh1 !== BM.smoke && sh1 !== BM.steam && sh1 !== BM.fire && sh1 !== BM.spark) ||
              (sh2 !== BM.empty && sh2 !== BM.smoke && sh2 !== BM.steam && sh2 !== BM.fire && sh2 !== BM.spark)
            ) {
              buf[i] = rgba32(8, 5, 14, 92)
              continue
            }
          }
          buf[i] = 0
          continue
        }

        const nA = NOISE_A[i]
        const nB = NOISE_B[i]
        const up = hasUp ? mat[i - W] : BM.wall
        const dn = hasDn ? mat[i + W] : BM.wall
        const lf = x > 0 ? mat[i - 1] : BM.wall
        const rt = x < W - 1 ? mat[i + 1] : BM.wall

        // Burning solids (charred dark crust + flickering incandescent ember veins)
        if (BURN_TICKS[m] > 0 && life[i] > 0) {
          const hot = ((tick * 5 + nA) & 31)
          const r = 245 + (hot > 22 ? 10 : 0)
          const g = 78 + hot * 4
          const b = hot > 24 ? 72 : 16
          buf[i] = rgba32(r, g, b, 255)
          coreBuf[coreRow + (x >> 1)] = rgba32(255, 132, 34, 150)
          glowBuf[glowRow + (x >> 2)] = rgba32(255, 118, 28, 128)
          continue
        }

        const exposedTop = up === BM.empty || up === BM.smoke || up === BM.steam || up === BM.fire
        const exposedBot = dn === BM.empty || dn === BM.smoke || dn === BM.steam
        const exposedLeft = lf === BM.empty
        const exposedRight = rt === BM.empty

        switch (m) {
          case BM.wood: {
            // Powder-keg forged iron reinforcing bands when bordering gunpowder!
            const nearPowder =
              up === BM.gunpowder ||
              dn === BM.gunpowder ||
              lf === BM.gunpowder ||
              rt === BM.gunpowder ||
              (x > 1 && mat[i - 2] === BM.gunpowder) ||
              (x < W - 2 && mat[i + 2] === BM.gunpowder) ||
              (y > 1 && mat[i - W * 2] === BM.gunpowder) ||
              (y < H - 2 && mat[i + W * 2] === BM.gunpowder)
            if (nearPowder && ((y % 10 === 2 || y % 10 === 3) || (up === BM.gunpowder || dn === BM.gunpowder))) {
              const rivet = ((x & 7) === 3 && (y % 10 === 2 || up === BM.gunpowder || dn === BM.gunpowder)) ? 46 : 0
              const sheen = (exposedTop || exposedLeft ? 22 : 0) - (exposedBot ? 18 : 0)
              const d = rivet + sheen + ((nA & 7) - 3)
              buf[i] = rgba32(94 + d, 88 + d * 0.9, 92 + d * 0.85, 255)
              break
            }
            // Rich mahogany timber with organic wood-grain waves, knots & sunlit top bevel
            const grain = ((NOISE_A[(y * W + ((x >> 2) << 2)) % (W * H)] >> 4) - 8) * 2.4
            const waveFiber = (((y + ((x >> 3) & 3)) & 3) === 0 ? -10 : 4)
            const knot = nB > 246 ? -24 : 0
            const fine = ((nA & 7) - 3) * 2
            const bevel = (exposedTop ? 40 : 0) + (exposedLeft ? 16 : 0) - (exposedBot ? 30 : 0) - (exposedRight ? 14 : 0)
            const seam = (y & 7) === 0 ? -18 : 0
            const d = grain + waveFiber + knot + fine + bevel + seam
            buf[i] = rgba32(132 + d, 78 + d * 0.72, 41 + d * 0.48, 255)
            break
          }
          case BM.plank: {
            // Golden structural timber beam with crisp plank joints, warm sheen & iron nail studs
            const seamH = (y & 3) === 0 ? -24 : (y & 3) === 1 ? 10 : 0
            const jointV = ((x + ((y >> 2) & 1) * 14) % 28) === 0 ? -20 : 0
            const nail = ((y & 3) === 2 && ((x + ((y >> 2) & 1) * 14) % 28) === 2) ? -42 : 0
            const grain = ((nA & 15) - 7) * 1.6
            const bevel = (exposedTop ? 44 : 0) + (exposedLeft ? 12 : 0) - (exposedBot ? 32 : 0)
            const d = seamH + jointV + nail + grain + bevel
            buf[i] = rgba32(188 + d, 129 + d * 0.82, 67 + d * 0.56, 255)
            break
          }
          case BM.crate: {
            // Forged-corner supply crate: iron corner brackets + honey-ochre timber + diagonal brace
            const border = up !== BM.crate || dn !== BM.crate || lf !== BM.crate || rt !== BM.crate
            const corner = (up !== BM.crate || dn !== BM.crate) && (lf !== BM.crate || rt !== BM.crate)
            const innerBorder =
              (hasUp && y > 1 && mat[i - W * 2] !== BM.crate) ||
              (hasDn && y < H - 2 && mat[i + W * 2] !== BM.crate) ||
              (x > 1 && mat[i - 2] !== BM.crate) ||
              (x < W - 2 && mat[i + 2] !== BM.crate)
            const diag = ((x + y) % 11 === 0 || (x - y + 512) % 11 === 0)
            const fine = (nA & 7) - 3
            if (corner) {
              // Cast-iron corner bracket with brass glint
              buf[i] = rgba32(138 + fine, 118 + fine, 96 + fine, 255)
            } else if (border) {
              const bMod = exposedTop ? 32 : exposedBot ? -26 : 0
              buf[i] = rgba32(146 + bMod, 92 + bMod * 0.7, 34 + bMod * 0.4, 255)
            } else if (innerBorder) {
              buf[i] = rgba32(182 + fine, 124 + fine, 48 + fine, 255)
            } else if (diag) {
              buf[i] = rgba32(198 + fine, 138 + fine, 52 + fine, 255)
            } else {
              buf[i] = rgba32(234 + fine * 2, 176 + fine * 1.6, 74 + fine, 255)
            }
            break
          }
          case BM.stone: {
            // Deep 3D sculpted staggered ashlar masonry bricks with beveled top/bottom edges & dark mortar
            const bRow = y >> 2
            const yIn = y & 3
            const xOff = (x + (bRow & 1) * 5) % 10
            const mortarH = yIn === 0
            const mortarV = xOff === 0
            const brickShade = (((bRow * 37 + (((x + (bRow & 1) * 5) / 10) | 0) * 17) & 7) - 3) * 5
            const grit = ((nA & 7) - 3) * 2.2
            const brickBevel = (yIn === 1 || xOff === 1 ? 16 : 0) - (yIn === 3 || xOff === 9 ? 16 : 0)
            const bevel = (exposedTop ? 38 : 0) + (exposedLeft ? 18 : 0) - (exposedBot ? 30 : 0) - (exposedRight ? 16 : 0)
            if (mortarH || mortarV) {
              buf[i] = rgba32(58 + grit, 62 + grit, 74 + grit, 255)
            } else {
              const d = brickShade + grit + brickBevel + bevel
              buf[i] = rgba32(136 + d, 140 + d, 156 + d, 255)
            }
            break
          }
          case BM.wall: {
            // Keep side boundary air-walls invisible so the fortress opens seamlessly into the sky!
            // Floor bedrock (y >= H - 4) and interior vat tanks render as forged iron-brass masonry.
            if (y < H - 4 && (x < 3 || x >= W - 3)) {
              buf[i] = 0
              break
            }
            const innerEdge = up !== BM.wall || dn !== BM.wall || lf !== BM.wall || rt !== BM.wall
            if (innerEdge) {
              const rivet = ((x + y) & 15) === 0 ? 34 : 0
              buf[i] = rgba32(146 + rivet, 114 + rivet * 0.8, 76 + rivet * 0.5, 255)
            } else {
              const grit = (nA & 7) - 3
              const stripe = ((x + y) & 7) === 0 ? 6 : 0
              buf[i] = rgba32(46 + grit + stripe, 44 + grit + stripe, 54 + grit + stripe, 255)
            }
            break
          }
          case BM.metal: {
            // Riveted brushed steel girder with diagonal metallic sheen
            const sheen = Math.abs(((x * 2 + y) & 31) - 16) < 3 ? 28 : 0
            const rivet = (y & 3) === 2 && (x & 7) === 3 ? -32 : 0
            const bevel = (exposedTop ? 44 : 0) - (exposedBot ? 34 : 0)
            const fine = (nA & 7) - 3
            const d = sheen + rivet + bevel + fine
            buf[i] = rgba32(158 + d, 174 + d, 192 + d, 255)
            break
          }
          case BM.gunpowder: {
            // Volatile charcoal grains + sparkling amber/brass powder flecks (never dull grey!)
            const glint = nB > 224
            const emberSpeck = nB < 18
            const fine = ((nA & 15) - 7) * 1.8
            if (glint) {
              buf[i] = rgba32(178, 126, 62, 255)
            } else if (emberSpeck) {
              buf[i] = rgba32(124, 62, 42, 255)
            } else {
              const topRim = exposedTop ? 16 : 0
              buf[i] = rgba32(48 + fine + topRim, 46 + fine + topRim, 56 + fine + topRim, 255)
            }
            break
          }
          case BM.fuse: {
            // Braided pyrotechnic crimson-gold cord with subtle animated sheen
            const braid = ((x + y + (tick >> 3)) & 3)
            if (braid === 0) {
              buf[i] = rgba32(255, 192, 74, 255)
            } else if (braid === 1) {
              buf[i] = rgba32(238, 66, 52, 255)
            } else {
              buf[i] = rgba32(198, 42, 38, 255)
            }
            if ((braid === 0) && ((x + y) & 7) === 0) {
              coreBuf[coreRow + (x >> 1)] = rgba32(255, 120, 48, 70)
            }
            break
          }
          case BM.oil: {
            // Glossy dark amber-obsidian petroleum with iridescent surface meniscus
            if (exposedTop) {
              const wave = ((x + (tick >> 2)) & 7) < 3 ? 38 : 16
              buf[i] = rgba32(142 + wave, 96 + wave * 0.7, 56 + wave * 0.6, 245)
            } else {
              const swirl = ((nA + (tick >> 3)) & 15) - 7
              buf[i] = rgba32(72 + swirl, 45 + swirl * 0.6, 26 + swirl * 0.4, 242)
            }
            break
          }
          case BM.acid: {
            // Translucent glowing emerald-lime acid with animated rising bubbles & bright meniscus
            const bubble = (((y + (tick >> 1)) ^ nA) & 31) === 0
            if (exposedTop) {
              buf[i] = rgba32(204, 255, 120, 240)
            } else if (bubble) {
              buf[i] = rgba32(218, 255, 152, 245)
            } else {
              const pulse = (((tick * 3 + nA) & 15) - 7) * 2
              buf[i] = rgba32(94 + pulse, 240 + pulse, 44, 212)
            }
            coreBuf[coreRow + (x >> 1)] = rgba32(118, 255, 58, 122)
            glowBuf[glowRow + (x >> 2)] = rgba32(88, 245, 52, 118)
            break
          }
          case BM.lava: {
            // Incandescent molten convection ramp (white-gold -> bright orange -> crimson crust)
            const wave = ((x * 3 + y * 5 + tick * 2 + nA) & 63)
            let r = 255
            let g = 104
            let b = 14
            if (exposedTop || wave > 48) {
              r = 255
              g = 236
              b = 128
            } else if (wave > 28) {
              r = 255
              g = 152
              b = 26
            } else if (wave < 10) {
              r = 186
              g = 38
              b = 14
            }
            buf[i] = rgba32(r, g, b, 255)
            coreBuf[coreRow + (x >> 1)] = rgba32(255, 138, 28, 168)
            glowBuf[glowRow + (x >> 2)] = rgba32(255, 96, 18, 165)
            break
          }
          case BM.fire: {
            // Blackbody temperature ramp driven by cell remaining lifetime
            const lv = life[i]
            let r = 255
            let g = 120
            let b = 18
            let a = 248
            if (lv > 18) {
              // Blinding incandescent white-gold core
              r = 255
              g = 248
              b = 198
            } else if (lv > 11) {
              // Blazing solar gold-orange
              r = 255
              g = 176 + ((lv - 11) * 9)
              b = 46
            } else if (lv > 5) {
              // Deep fiery orange-red
              r = 245
              g = 72 + (lv - 5) * 14
              b = 16
              a = 232
            } else {
              // Cooling crimson wisp
              r = 196
              g = 36
              b = 16
              a = 178
            }
            buf[i] = rgba32(r, g, b, a)
            coreBuf[coreRow + (x >> 1)] = rgba32(255, 172, 48, 185)
            glowBuf[glowRow + (x >> 2)] = rgba32(255, 118, 24, 175)
            break
          }
          case BM.spark: {
            // Brilliant white-gold pyrotechnic star spark
            buf[i] = rgba32(255, 252, 210, 255)
            coreBuf[coreRow + (x >> 1)] = rgba32(255, 232, 112, 220)
            glowBuf[glowRow + (x >> 2)] = rgba32(255, 176, 56, 190)
            break
          }
          case BM.ice: {
            // Translucent glacial crystal with diagonal frost facets & crisp rim
            const facet = ((x - y + 512) & 7) === 0 ? 36 : 0
            const rim = exposedTop || exposedLeft ? 40 : exposedBot ? -18 : 0
            const fine = (nA & 7) - 3
            buf[i] = rgba32(146 + facet + rim + fine, 224 + facet + rim * 0.5, 246 + facet, 218)
            if (exposedTop) {
              coreBuf[coreRow + (x >> 1)] = rgba32(128, 224, 255, 58)
            }
            break
          }
          case BM.plant: {
            // Lush layered foliage with sunlit top tips
            const leaf = ((nA & 31) - 15) * 1.5
            const sun = exposedTop ? 36 : exposedBot ? -24 : 0
            buf[i] = rgba32(52 + leaf * 0.7 + sun * 0.6, 168 + leaf + sun, 66 + leaf * 0.5, 255)
            break
          }
          case BM.sand: {
            // Sunlit golden sand grains with fine mineral sparkle
            const spark = nB > 238 ? 32 : 0
            const grain = ((nA & 15) - 7) * 2.2
            const sun = exposedTop ? 22 : 0
            buf[i] = rgba32(236 + grain + spark + sun, 198 + grain * 0.9 + spark, 116 + grain * 0.7, 255)
            break
          }
          case BM.water: {
            // Translucent cobalt-cerulean water with animated surface shimmer
            if (exposedTop) {
              const shimmer = ((x + (tick >> 1)) & 7) < 2 ? 68 : 26
              buf[i] = rgba32(118 + shimmer, 196 + shimmer * 0.8, 255, 228)
            } else {
              const ripple = (((x + y + (tick >> 2)) & 7) - 3) * 4
              buf[i] = rgba32(44 + ripple, 126 + ripple, 228 + ripple, 206)
            }
            break
          }
          case BM.steam: {
            const a = Math.min(148, 42 + life[i] * 2)
            buf[i] = rgba32(226, 236, 248, a)
            break
          }
          case BM.smoke: {
            // Soft translucent smoke so the warm sunset sky & explosions glow through it
            const a = Math.min(138, 30 + life[i] * 2)
            const warm = (nA & 7) * 2
            buf[i] = rgba32(72 + warm, 68 + warm, 78 + warm, a)
            break
          }
          default: {
            buf[i] = rgba32(200, 200, 200, 255)
          }
        }
      }
    }

    this.gridCtx.putImageData(this.gridImg, 0, 0)
    this.glowCtx.putImageData(this.glowImg, 0, 0)
    this.coreCtx.putImageData(this.coreImg, 0, 0)
  }

  render(canvas: HTMLCanvasElement, engine: BlitzEngine, opts: BlitzRenderOpts): void {
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const cw = canvas.width
    const ch = canvas.height
    if (cw === 0 || ch === 0) return

    const stage = computeStageRect(cw, ch)
    const biome = getBiomePalette(opts.biome)

    // Ingest any new physics visual events & advance decoupled VFX particles
    const events = engine.drainVfxEvents()
    if (events.length > 0) {
      this.vfx.ingest(events, engine.tick, opts.reducedMotion)
    }
    this.vfx.update(opts.dtScale ?? 1)

    // 1. Pre-baked full-viewport atmospheric biome background (ZERO pitch-black void!)
    this.ensureBackdrop(cw, ch, stage, opts.biome)
    this.shadeGridAndBloom(engine)

    ctx.save()
    ctx.drawImage(this.backdropCanvas, 0, 0)

    // 2. Drifting clouds/ash, waving fortress banners, flickering torches & ambient motes
    paintBiomeAmbience(ctx, cw, ch, biome, opts.nowMs, opts.reducedMotion, stage)

    // 3. Damped directional + subtle rotational camera shake on detonations
    if (!opts.reducedMotion && engine.shake > 0.015) {
      const mag = engine.shake * Math.min(cw, ch) * 0.018
      const sx = Math.sin(opts.nowMs * 0.085) * mag + Math.cos(opts.nowMs * 0.14) * mag * 0.35
      const sy = Math.cos(opts.nowMs * 0.105) * mag
      const rot = Math.sin(opts.nowMs * 0.07) * engine.shake * 0.0085
      ctx.translate(cw * 0.5 + sx, ch * 0.5 + sy)
      ctx.rotate(rot)
      ctx.translate(-cw * 0.5, -ch * 0.5)
    }

    // 4. Crisp 3D pixel-art cellular grid (with baked 2.5D structure drop shadow)
    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(this.gridCanvas, stage.x, stage.y, stage.w, stage.h)
    ctx.restore()

    // 6. Mid-layer volumetric smoke clouds & tumbling debris fragments
    this.vfx.renderMidLayer(ctx, stage)

    // 7. Dual-scale real-time 2D additive bloom/lighting pass (smooth hardware bilinear halo!)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.imageSmoothingEnabled = true
    // Wide warm ambient glow lighting up nearby walls & smoke
    ctx.globalAlpha = 0.78
    ctx.drawImage(this.glowCanvas, stage.x, stage.y, stage.w, stage.h)
    // Tighter incandescent inner core bloom
    ctx.globalAlpha = 0.62
    ctx.drawImage(this.coreCanvas, stage.x, stage.y, stage.w, stage.h)
    ctx.restore()

    // 8. Top-layer dynamic explosion light pools, shockwaves, 250+ glowing spark trails & spring popups
    this.vfx.renderTopLayer(ctx, stage, cw, ch, opts.reducedMotion)

    // 9. Plan-phase interactive overlays: sweet-spot guide, placed drop beacons & live aiming preview
    if (opts.phase === 'plan') {
      this.renderPlanOverlays(ctx, stage, opts)
    }

    ctx.restore()
  }

  private renderPlanOverlays(
    ctx: CanvasRenderingContext2D,
    stage: StageRect,
    opts: BlitzRenderOpts,
  ): void {
    const sx = stage.w / BLITZ_W
    const sy = stage.h / BLITZ_H
    const tSec = opts.nowMs * 0.001

    // A. First-1-second intuitive onboarding: pulsing golden sweet-spot bullseye when no drops placed yet
    if (opts.showSweetSpot && opts.sweetSpot && opts.drops.length === 0) {
      const gx = stage.x + opts.sweetSpot.x * sx
      const gy = stage.y + opts.sweetSpot.y * sy
      const baseR = 13 * sx
      const phase = opts.reducedMotion ? 0.35 : (tSec * 1.15) % 1

      ctx.save()
      // Expanding golden ripple wave
      ctx.globalCompositeOperation = 'lighter'
      const waveR = baseR * (0.7 + phase * 1.45)
      ctx.globalAlpha = (1 - phase) * 0.68
      ctx.strokeStyle = '#ffd559'
      ctx.lineWidth = Math.max(2, sx * 0.65)
      ctx.beginPath()
      ctx.arc(gx, gy, waveR, 0, Math.PI * 2)
      ctx.stroke()

      // Warm radial target glow
      const rad = ctx.createRadialGradient(gx, gy, 2, gx, gy, baseR * 1.4)
      rad.addColorStop(0, 'rgba(255, 224, 102, 0.42)')
      rad.addColorStop(0.55, 'rgba(255, 146, 36, 0.16)')
      rad.addColorStop(1, 'rgba(255, 146, 36, 0)')
      ctx.globalAlpha = 1
      ctx.fillStyle = rad
      ctx.beginPath()
      ctx.arc(gx, gy, baseR * 1.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // Crisp animated golden aiming brackets
      ctx.save()
      const pulse = opts.reducedMotion ? 1 : 0.92 + Math.sin(tSec * 5.2) * 0.09
      const r = baseR * 0.85 * pulse
      ctx.translate(gx, gy)
      ctx.rotate(opts.reducedMotion ? 0 : tSec * 0.65)
      ctx.strokeStyle = '#ffe580'
      ctx.lineWidth = Math.max(2, sx * 0.6)
      ctx.setLineDash([Math.max(6, sx * 2.2), Math.max(5, sx * 1.8)])
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      // Center golden spark diamond
      const d = Math.max(4, sx * 1.5)
      ctx.fillStyle = '#fff6c2'
      ctx.beginPath()
      ctx.moveTo(0, -d)
      ctx.lineTo(d, 0)
      ctx.lineTo(0, d)
      ctx.lineTo(-d, 0)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }

    // B. Placed elemental drop beacons
    const pulse = opts.reducedMotion ? 1 : 0.94 + Math.sin(tSec * 6.5) * 0.08
    opts.drops.forEach((d, idx) => {
      const tool = TOOL_BY_ID[d.tool]
      const px = stage.x + d.x * sx
      const py = stage.y + d.y * sy
      const r = tool.radius * sx * pulse

      ctx.save()
      // Additive blast zone halo
      ctx.globalCompositeOperation = 'lighter'
      const glow = ctx.createRadialGradient(px, py, r * 0.1, px, py, r * 1.25)
      glow.addColorStop(0, `${tool.color}66`)
      glow.addColorStop(0.65, `${tool.color}28`)
      glow.addColorStop(1, `${tool.color}00`)
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(px, py, r * 1.25, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // Rotating dashed outer perimeter + crisp inner ring
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(opts.reducedMotion ? 0 : tSec * (idx % 2 === 0 ? 0.9 : -0.9))
      ctx.strokeStyle = tool.accent
      ctx.lineWidth = Math.max(2, sx * 0.65)
      ctx.setLineDash([Math.max(5, sx * 2), Math.max(4, sx * 1.5)])
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      ctx.save()
      ctx.strokeStyle = tool.color
      ctx.globalAlpha = 0.85
      ctx.lineWidth = Math.max(1.5, sx * 0.45)
      ctx.beginPath()
      ctx.arc(px, py, r * 0.78, 0, Math.PI * 2)
      ctx.stroke()

      // Sculpted forged bronze-and-gold numbered medallion core
      const badgeR = Math.max(11, Math.min(18, sx * 3.8))
      ctx.fillStyle = '#0e0705'
      ctx.beginPath()
      ctx.arc(px, py + 2, badgeR + 1, 0, Math.PI * 2)
      ctx.fill()

      const medGrad = ctx.createLinearGradient(px, py - badgeR, px, py + badgeR)
      medGrad.addColorStop(0, '#4c3424')
      medGrad.addColorStop(0.5, '#261812')
      medGrad.addColorStop(1, '#140b09')
      ctx.fillStyle = medGrad
      ctx.beginPath()
      ctx.arc(px, py, badgeR, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = tool.accent
      ctx.lineWidth = 2.6
      ctx.stroke()

      ctx.font = `900 ${Math.max(12, Math.round(badgeR * 1.12))}px 'Impact', 'Arial Black', 'Trebuchet MS', sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 3
      ctx.strokeStyle = '#180a03'
      ctx.strokeText(String(idx + 1), px, py + 1)
      ctx.fillStyle = '#fff5cc'
      ctx.fillText(String(idx + 1), px, py + 1)
      ctx.restore()
    })

    // C. Real-time aiming cursor preview: translucent blast radius + glowing crosshair
    if (opts.hover) {
      const tool = TOOL_BY_ID[opts.hover.tool]
      const px = stage.x + opts.hover.x * sx
      const py = stage.y + opts.hover.y * sy
      const r = tool.radius * sx

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const hGlow = ctx.createRadialGradient(px, py, 2, px, py, r * 1.15)
      hGlow.addColorStop(0, `${tool.accent}52`)
      hGlow.addColorStop(0.7, `${tool.color}22`)
      hGlow.addColorStop(1, `${tool.color}00`)
      ctx.fillStyle = hGlow
      ctx.beginPath()
      ctx.arc(px, py, r * 1.15, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      ctx.save()
      ctx.strokeStyle = tool.accent
      ctx.globalAlpha = 0.86
      ctx.setLineDash([6, 4])
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(px, py, r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])

      // Precision crosshair ticks
      const tickLen = Math.max(6, sx * 2.2)
      ctx.strokeStyle = '#ffffff'
      ctx.globalAlpha = 0.85
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(px - tickLen, py)
      ctx.lineTo(px + tickLen, py)
      ctx.moveTo(px, py - tickLen)
      ctx.lineTo(px, py + tickLen)
      ctx.stroke()
      ctx.restore()
    }
  }
}
