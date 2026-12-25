/**
 * Sandlab Blitz — Atmospheric Biome Backdrops & Architectural Silhouettes.
 * Replaces pitch-black debug voids with richly layered Noita/Teardown-inspired
 * full-bleed environments pre-baked to an offscreen canvas (0ms per-frame cost)
 * plus lightweight animated ambient motes & torchlight flicker.
 */

export type BiomeId =
  | 'sunset-keep'
  | 'volcano-forge'
  | 'acid-dome'
  | 'frost-citadel'
  | 'canyon-dusk'
  | 'daily-alchemy'

export interface StageRect {
  x: number
  y: number
  w: number
  h: number
}

export interface BiomePalette {
  id: BiomeId
  label: string
  accent: string
  skyTop: string
  skyMid: string
  skyLow: string
  horizonGlow: string
  horizonCore: string
  farSilhouette: string
  midSilhouette: string
  nearSilhouette: string
  windowGlow: string
  undercroftTop: string
  undercroftBot: string
  undercroftGlow: string
  moteColor: string
  moteGlow: string
  frameMetal: string
  frameHighlight: string
  frameRivet: string
  cloudColor: string
  cloudRim: string
  torchCore: string
  torchGlow: string
  bannerPrimary: string
  bannerTrim: string
  archHighlight: string
}

export const BIOMES: Record<BiomeId, BiomePalette> = {
  'sunset-keep': {
    id: 'sunset-keep',
    label: 'Sunset Alchemy Keep',
    accent: '#ff9f43',
    skyTop: '#161129',
    skyMid: '#371e32',
    skyLow: '#7d3926',
    horizonGlow: 'rgba(255, 146, 56, 0.44)',
    horizonCore: 'rgba(255, 224, 130, 0.38)',
    farSilhouette: '#241428',
    midSilhouette: '#1b1020',
    nearSilhouette: '#140c18',
    windowGlow: '#ffbe55',
    undercroftTop: '#1a1118',
    undercroftBot: '#0d080d',
    undercroftGlow: 'rgba(255, 118, 42, 0.26)',
    moteColor: '#ffd27d',
    moteGlow: 'rgba(255, 174, 66, 0.58)',
    frameMetal: '#3a2b28',
    frameHighlight: '#9a7144',
    frameRivet: '#e0ad63',
    cloudColor: 'rgba(84, 42, 54, 0.34)',
    cloudRim: 'rgba(255, 168, 88, 0.22)',
    torchCore: '#fff3b8',
    torchGlow: 'rgba(255, 132, 34, 0.56)',
    bannerPrimary: '#9e1f28',
    bannerTrim: '#f2be54',
    archHighlight: 'rgba(255, 196, 122, 0.34)',
  },
  'volcano-forge': {
    id: 'volcano-forge',
    label: 'Molten Caldera Forge',
    accent: '#ff5a1f',
    skyTop: '#170a10',
    skyMid: '#3d1316',
    skyLow: '#8f2912',
    horizonGlow: 'rgba(255, 88, 22, 0.50)',
    horizonCore: 'rgba(255, 198, 86, 0.36)',
    farSilhouette: '#260d12',
    midSilhouette: '#1c0a0e',
    nearSilhouette: '#120709',
    windowGlow: '#ff7a24',
    undercroftTop: '#1c0c0b',
    undercroftBot: '#0c0506',
    undercroftGlow: 'rgba(255, 78, 16, 0.36)',
    moteColor: '#ff9642',
    moteGlow: 'rgba(255, 90, 24, 0.68)',
    frameMetal: '#38221e',
    frameHighlight: '#a85a32',
    frameRivet: '#ff9848',
    cloudColor: 'rgba(66, 22, 20, 0.42)',
    cloudRim: 'rgba(255, 108, 36, 0.28)',
    torchCore: '#fff0a8',
    torchGlow: 'rgba(255, 92, 20, 0.62)',
    bannerPrimary: '#7d1414',
    bannerTrim: '#ff9e3b',
    archHighlight: 'rgba(255, 136, 68, 0.36)',
  },
  'acid-dome': {
    id: 'acid-dome',
    label: 'Emerald Bio-Dome',
    accent: '#7cff4f',
    skyTop: '#08181f',
    skyMid: '#0e3036',
    skyLow: '#1d5c46',
    horizonGlow: 'rgba(116, 255, 78, 0.32)',
    horizonCore: 'rgba(176, 255, 134, 0.24)',
    farSilhouette: '#0c2429',
    midSilhouette: '#0a1c21',
    nearSilhouette: '#071418',
    windowGlow: '#8cff4a',
    undercroftTop: '#0b1b1e',
    undercroftBot: '#050d10',
    undercroftGlow: 'rgba(110, 255, 68, 0.26)',
    moteColor: '#a8ff6b',
    moteGlow: 'rgba(124, 255, 79, 0.58)',
    frameMetal: '#223638',
    frameHighlight: '#5f8f7e',
    frameRivet: '#9ee6a8',
    cloudColor: 'rgba(26, 86, 68, 0.32)',
    cloudRim: 'rgba(138, 255, 112, 0.22)',
    torchCore: '#e2ffad',
    torchGlow: 'rgba(112, 255, 68, 0.52)',
    bannerPrimary: '#1a5c44',
    bannerTrim: '#9eff6e',
    archHighlight: 'rgba(148, 255, 166, 0.28)',
  },
  'frost-citadel': {
    id: 'frost-citadel',
    label: 'Aurora Frost Bastion',
    accent: '#63d8ff',
    skyTop: '#0a1329',
    skyMid: '#152d52',
    skyLow: '#235a7a',
    horizonGlow: 'rgba(84, 214, 255, 0.36)',
    horizonCore: 'rgba(196, 244, 255, 0.32)',
    farSilhouette: '#122442',
    midSilhouette: '#0e1b33',
    nearSilhouette: '#0a1426',
    windowGlow: '#7ee6ff',
    undercroftTop: '#101d33',
    undercroftBot: '#070e1c',
    undercroftGlow: 'rgba(92, 206, 255, 0.26)',
    moteColor: '#d9f6ff',
    moteGlow: 'rgba(124, 224, 255, 0.58)',
    frameMetal: '#253852',
    frameHighlight: '#7ba7cc',
    frameRivet: '#bce3ff',
    cloudColor: 'rgba(42, 88, 134, 0.30)',
    cloudRim: 'rgba(170, 236, 255, 0.24)',
    torchCore: '#e6fcff',
    torchGlow: 'rgba(94, 216, 255, 0.54)',
    bannerPrimary: '#1b4a7a',
    bannerTrim: '#b8ecff',
    archHighlight: 'rgba(178, 234, 255, 0.34)',
  },
  'canyon-dusk': {
    id: 'canyon-dusk',
    label: 'Golden Canyon Gorge',
    accent: '#f5a642',
    skyTop: '#16162e',
    skyMid: '#482633',
    skyLow: '#a8532a',
    horizonGlow: 'rgba(255, 162, 66, 0.46)',
    horizonCore: 'rgba(255, 232, 150, 0.36)',
    farSilhouette: '#2d1824',
    midSilhouette: '#21121b',
    nearSilhouette: '#160c13',
    windowGlow: '#ffc966',
    undercroftTop: '#1d1216',
    undercroftBot: '#0e080b',
    undercroftGlow: 'rgba(245, 134, 48, 0.24)',
    moteColor: '#ffe094',
    moteGlow: 'rgba(255, 180, 74, 0.52)',
    frameMetal: '#3b2824',
    frameHighlight: '#a8764a',
    frameRivet: '#f0bc75',
    cloudColor: 'rgba(108, 48, 46, 0.34)',
    cloudRim: 'rgba(255, 194, 108, 0.24)',
    torchCore: '#fff6c4',
    torchGlow: 'rgba(255, 156, 48, 0.56)',
    bannerPrimary: '#a6341c',
    bannerTrim: '#ffd166',
    archHighlight: 'rgba(255, 212, 138, 0.34)',
  },
  'daily-alchemy': {
    id: 'daily-alchemy',
    label: 'Astral Alchemy Vault',
    accent: '#ffd166',
    skyTop: '#140f2b',
    skyMid: '#331b4a',
    skyLow: '#7d3a46',
    horizonGlow: 'rgba(255, 152, 92, 0.40)',
    horizonCore: 'rgba(255, 224, 132, 0.32)',
    farSilhouette: '#221436',
    midSilhouette: '#180f28',
    nearSilhouette: '#110a1c',
    windowGlow: '#ffd46b',
    undercroftTop: '#171024',
    undercroftBot: '#0b0712',
    undercroftGlow: 'rgba(232, 148, 72, 0.26)',
    moteColor: '#ffe28c',
    moteGlow: 'rgba(255, 198, 92, 0.58)',
    frameMetal: '#352947',
    frameHighlight: '#9e7fb3',
    frameRivet: '#f5cc78',
    cloudColor: 'rgba(78, 42, 102, 0.32)',
    cloudRim: 'rgba(255, 206, 118, 0.22)',
    torchCore: '#fff6c2',
    torchGlow: 'rgba(255, 182, 68, 0.56)',
    bannerPrimary: '#5b2278',
    bannerTrim: '#ffd866',
    archHighlight: 'rgba(255, 216, 152, 0.32)',
  },
}

export function getBiomePalette(id: BiomeId): BiomePalette {
  return BIOMES[id] ?? BIOMES['sunset-keep']
}

/** Deterministic fast hash for architectural silhouettes & stars. */
function bhash(n: number): number {
  let x = (n * 0x45d9f3b) | 0
  x = ((x >>> 16) ^ x) * 0x45d9f3b
  x = (x >>> 16) ^ x
  return (x >>> 0) / 0xffffffff
}

/**
 * Pre-bake the entire full-bleed atmospheric biome background (sky, sun/aurora,
 * multi-depth fortress/foundry/dome/ice silhouettes, subterranean undercroft,
 * and integrated metallic arena bezel) onto a cached canvas.
 */
export function paintBiomeBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stage: StageRect,
  biome: BiomePalette,
): void {
  ctx.save()

  // 1. Rich multi-stop sky gradient spanning full viewport
  const horizonY = stage.y + stage.h * 0.84
  const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(horizonY, h * 0.72))
  skyGrad.addColorStop(0, biome.skyTop)
  skyGrad.addColorStop(0.52, biome.skyMid)
  skyGrad.addColorStop(1, biome.skyLow)
  ctx.fillStyle = skyGrad
  ctx.fillRect(0, 0, w, h)

  // 2. Subtle starfield / high atmosphere dust in upper sky
  const starCount = Math.min(70, Math.max(28, Math.round((w * h) / 14000)))
  for (let i = 0; i < starCount; i++) {
    const sx = bhash(i * 17 + 3) * w
    const sy = bhash(i * 31 + 11) * (horizonY * 0.62)
    const sr = 0.6 + bhash(i * 43 + 7) * 1.3
    ctx.fillStyle = `rgba(255, 245, 230, ${(0.14 + bhash(i * 59) * 0.34).toFixed(2)})`
    ctx.beginPath()
    ctx.arc(sx, sy, sr, 0, Math.PI * 2)
    ctx.fill()
  }

  // 3. Central horizon sun / furnace / moon / aurora focal glow
  const cx = stage.x + stage.w * 0.5
  const glowY = stage.y + stage.h * 0.62
  const glowR = Math.max(stage.w * 0.62, h * 0.55)
  const rad = ctx.createRadialGradient(cx, glowY, glowR * 0.04, cx, glowY, glowR)
  rad.addColorStop(0, biome.horizonCore)
  rad.addColorStop(0.42, biome.horizonGlow)
  rad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = rad
  ctx.fillRect(0, 0, w, h)

  // Biome-specific sky phenomena
  if (biome.id === 'frost-citadel') {
    // Shimmering aurora ribbons
    for (let r = 0; r < 3; r++) {
      const ay = stage.y * 0.4 + r * h * 0.07 + h * 0.08
      const aGrad = ctx.createLinearGradient(0, ay - 24, w, ay + 32)
      aGrad.addColorStop(0, 'rgba(72, 232, 210, 0)')
      aGrad.addColorStop(0.32, r === 1 ? 'rgba(98, 255, 198, 0.14)' : 'rgba(96, 196, 255, 0.16)')
      aGrad.addColorStop(0.68, 'rgba(130, 152, 255, 0.13)')
      aGrad.addColorStop(1, 'rgba(72, 232, 210, 0)')
      ctx.fillStyle = aGrad
      ctx.beginPath()
      ctx.moveTo(0, ay)
      for (let x = 0; x <= w; x += Math.max(24, w / 24)) {
        const wave = Math.sin(x * 0.008 + r * 1.9) * 18 + Math.cos(x * 0.015 - r) * 8
        ctx.lineTo(x, ay + wave)
      }
      ctx.lineTo(w, ay + 48)
      ctx.lineTo(0, ay + 48)
      ctx.closePath()
      ctx.fill()
    }
    // Crisp moon halo
    const mx = w * 0.78
    const my = Math.max(stage.y * 0.55, h * 0.14)
    const moonR = Math.min(w, h) * 0.045
    const mHalo = ctx.createRadialGradient(mx, my, moonR * 0.6, mx, my, moonR * 3.8)
    mHalo.addColorStop(0, 'rgba(218, 246, 255, 0.42)')
    mHalo.addColorStop(0.45, 'rgba(116, 212, 255, 0.16)')
    mHalo.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = mHalo
    ctx.beginPath()
    ctx.arc(mx, my, moonR * 3.8, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(232, 250, 255, 0.85)'
    ctx.beginPath()
    ctx.arc(mx, my, moonR, 0, Math.PI * 2)
    ctx.fill()
  } else if (biome.id === 'daily-alchemy') {
    // Celestial brass astrolabe rings behind the stage
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 214, 128, 0.12)'
    ctx.lineWidth = 1.5
    const ar = Math.min(w, h) * 0.34
    ctx.beginPath()
    ctx.arc(cx, stage.y + stage.h * 0.36, ar, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([6, 8])
    ctx.beginPath()
    ctx.arc(cx, stage.y + stage.h * 0.36, ar * 0.72, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()
  } else if (biome.id === 'acid-dome') {
    // Huge vaulted industrial geodesic dome ribs overhead
    ctx.save()
    ctx.strokeStyle = 'rgba(128, 255, 168, 0.09)'
    ctx.lineWidth = 2
    const domeR = Math.max(w * 0.65, h * 0.65)
    for (let k = 0; k < 4; k++) {
      ctx.beginPath()
      ctx.arc(cx, stage.y + stage.h * 0.95, domeR * (0.55 + k * 0.16), Math.PI * 1.05, Math.PI * 1.95)
      ctx.stroke()
    }
    for (let k = -4; k <= 4; k++) {
      ctx.beginPath()
      ctx.moveTo(cx + k * (w * 0.14), 0)
      ctx.lineTo(cx + k * (w * 0.24), horizonY)
      ctx.stroke()
    }
    ctx.restore()
  } else {
    // Diagonal atmospheric sunbeams / foundry shafts
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let b = 0; b < 4; b++) {
      const bx = w * (0.14 + b * 0.24)
      const beamW = w * (0.06 + (b % 2) * 0.04)
      const bGrad = ctx.createLinearGradient(bx, 0, bx + beamW * 1.5, horizonY)
      bGrad.addColorStop(0, 'rgba(255, 212, 138, 0.055)')
      bGrad.addColorStop(0.65, 'rgba(255, 160, 74, 0.03)')
      bGrad.addColorStop(1, 'rgba(255, 160, 74, 0)')
      ctx.fillStyle = bGrad
      ctx.beginPath()
      ctx.moveTo(bx, 0)
      ctx.lineTo(bx + beamW, 0)
      ctx.lineTo(bx + beamW * 2.4, horizonY)
      ctx.lineTo(bx + beamW * 0.8, horizonY)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  // 4. Far mountain / spire silhouette layer
  const baseLine = stage.y + stage.h * 0.92
  ctx.fillStyle = biome.farSilhouette
  ctx.beginPath()
  ctx.moveTo(0, h)
  const farSteps = 18
  for (let i = 0; i <= farSteps; i++) {
    const px = (i / farSteps) * w
    const ridgeH =
      biome.id === 'frost-citadel'
        ? (0.18 + Math.abs(Math.sin(i * 1.35)) * 0.24) * stage.h
        : biome.id === 'canyon-dusk'
          ? (0.16 + (i % 3 === 1 ? 0.18 : 0.06)) * stage.h
          : (0.14 + bhash(i * 19 + 5) * 0.22) * stage.h
    ctx.lineTo(px, baseLine - ridgeH)
  }
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()

  // 5. Mid-ground architectural silhouettes (castles, arches, chimneys, tanks, spires)
  ctx.fillStyle = biome.midSilhouette
  const archBaseY = stage.y + stage.h * 0.96
  const archSpan = Math.max(46, Math.round(w / 11))
  const archTopY = stage.y + stage.h * 0.68
  ctx.fillRect(0, archTopY, w, h - archTopY)

  // Carve warm glowing gothic/industrial archway cutouts + 3D stone arch rim highlights & keystones
  ctx.save()
  // Top aqueduct stone cornice bevel
  ctx.fillStyle = biome.archHighlight
  ctx.fillRect(0, archTopY, w, 2.5)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)'
  ctx.fillRect(0, archTopY + 2.5, w, 2)

  for (let ax = archSpan * 0.5; ax < w; ax += archSpan) {
    const archW = archSpan * 0.54
    const archH = stage.h * 0.22
    const archCy = archTopY + archW * 0.55 + 8
    const archR = archW * 0.45
    const ag = ctx.createLinearGradient(0, archTopY + 8, 0, archTopY + archH)
    ag.addColorStop(0, biome.skyMid)
    ag.addColorStop(1, biome.skyLow)
    ctx.fillStyle = ag
    ctx.globalAlpha = 0.55
    ctx.beginPath()
    ctx.arc(ax, archCy, archR, Math.PI, 0)
    ctx.lineTo(ax + archR, archBaseY)
    ctx.lineTo(ax - archR, archBaseY)
    ctx.closePath()
    ctx.fill()

    // Crisp 3D rim-lit stone arch extrados highlight & keystone
    ctx.globalAlpha = 0.72
    ctx.strokeStyle = biome.archHighlight
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(ax, archCy, archR + 1.5, Math.PI * 1.08, Math.PI * 1.92)
    ctx.stroke()

    ctx.fillStyle = biome.frameHighlight
    ctx.globalAlpha = 0.45
    ctx.beginPath()
    ctx.moveTo(ax - 3.5, archCy - archR - 5)
    ctx.lineTo(ax + 3.5, archCy - archR - 5)
    ctx.lineTo(ax + 2.2, archCy - archR + 2)
    ctx.lineTo(ax - 2.2, archCy - archR + 2)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Silhouetted flanking fortress towers / foundry smokestacks
  const towers = [
    { rx: 0.04, rw: 0.075, rh: 0.54, flag: true },
    { rx: 0.13, rw: 0.05, rh: 0.38, flag: false },
    { rx: 0.82, rw: 0.055, rh: 0.42, flag: false },
    { rx: 0.89, rw: 0.08, rh: 0.58, flag: true },
  ]
  for (let ti = 0; ti < towers.length; ti++) {
    const tw = towers[ti]
    const tx = tw.rx * w
    const tWidth = Math.max(26, tw.rw * w)
    const tHeight = tw.rh * stage.h
    const ty = archBaseY - tHeight
    ctx.fillStyle = biome.midSilhouette
    ctx.fillRect(tx, ty, tWidth, tHeight + h * 0.2)

    // Subtle sunlit vertical edge rim on the inner side facing the central glow
    const innerEdgeX = ti < 2 ? tx + tWidth - 2 : tx
    ctx.fillStyle = biome.archHighlight
    ctx.globalAlpha = 0.38
    ctx.fillRect(innerEdgeX, ty, 2, tHeight)
    ctx.globalAlpha = 1

    // Crenellations / peaked spire / industrial vent cap
    ctx.fillStyle = biome.midSilhouette
    if (biome.id === 'frost-citadel') {
      ctx.beginPath()
      ctx.moveTo(tx - 3, ty)
      ctx.lineTo(tx + tWidth * 0.5, ty - tWidth * 0.75)
      ctx.lineTo(tx + tWidth + 3, ty)
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = biome.archHighlight
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(tx + tWidth * 0.5, ty - tWidth * 0.75)
      ctx.lineTo(ti < 2 ? tx + tWidth + 3 : tx - 3, ty)
      ctx.stroke()
    } else if (biome.id === 'volcano-forge' || biome.id === 'acid-dome') {
      ctx.fillRect(tx - 3, ty - 6, tWidth + 6, 8)
      ctx.fillRect(tx + tWidth * 0.25, ty - 20, tWidth * 0.5, 16)
      ctx.fillStyle = biome.archHighlight
      ctx.globalAlpha = 0.42
      ctx.fillRect(tx - 3, ty - 6, tWidth + 6, 2)
      ctx.globalAlpha = 1
    } else {
      const merlons = 4
      const mw = tWidth / (merlons * 2 - 1)
      for (let m = 0; m < merlons; m++) {
        const mx = tx + m * mw * 2
        ctx.fillStyle = biome.midSilhouette
        ctx.fillRect(mx, ty - 8, mw, 9)
        ctx.fillStyle = biome.archHighlight
        ctx.globalAlpha = 0.42
        ctx.fillRect(mx, ty - 8, mw, 1.8)
        ctx.globalAlpha = 1
      }
    }

    // Iron banner mast on outer fortress towers (animated cloth drawn in paintBiomeAmbience)
    if (tw.flag) {
      const mastX = tx + tWidth * 0.5
      const mastTop = biome.id === 'frost-citadel' ? ty - tWidth * 0.75 - 22 : ty - 34
      ctx.strokeStyle = biome.frameHighlight
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(mastX, ty - 6)
      ctx.lineTo(mastX, mastTop)
      ctx.stroke()
      ctx.fillStyle = biome.frameRivet
      ctx.beginPath()
      ctx.arc(mastX, mastTop, 2.4, 0, Math.PI * 2)
      ctx.fill()
    }

    // Iron torch brazier sconce mounted on inner tower parapet
    const sconceX = ti < 2 ? tx + tWidth - 4 : tx + 4
    const sconceY = ty + 8
    ctx.fillStyle = biome.frameMetal
    ctx.fillRect(sconceX - 3, sconceY, 6, 7)
    ctx.fillStyle = biome.frameHighlight
    ctx.fillRect(sconceX - 4.5, sconceY - 2, 9, 2.5)

    // Warm lit tower windows with arch crown
    ctx.fillStyle = biome.windowGlow
    const winW = Math.max(3, tWidth * 0.14)
    const winH = Math.max(6, winW * 1.9)
    for (let wy = ty + 22; wy < archTopY - 12; wy += winH * 2.6) {
      ctx.globalAlpha = 0.46
      ctx.fillRect(tx + tWidth * 0.34, wy, winW, winH)
      if (tWidth > 42) {
        ctx.fillRect(tx + tWidth * 0.62, wy + winH * 0.5, winW, winH)
      }
    }
    ctx.globalAlpha = 1
  }

  // 6. Subterranean foundation / undercroft below the stage (fills bottom HUD & portrait space!)
  const floorY = stage.y + stage.h - 2
  const underH = Math.max(0, h - floorY)
  if (underH > 0) {
    const uGrad = ctx.createLinearGradient(0, floorY, 0, h)
    uGrad.addColorStop(0, biome.undercroftTop)
    uGrad.addColorStop(1, biome.undercroftBot)
    ctx.fillStyle = uGrad
    ctx.fillRect(0, floorY, w, underH)

    // Subtle carved masonry brick pattern in the subterranean foundation
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)'
    ctx.lineWidth = 1
    const brickH = 18
    const brickW = 42
    for (let row = 0; row * brickH < underH; row++) {
      const y = floorY + row * brickH
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
      const offset = (row & 1) * (brickW * 0.5)
      for (let bx = offset; bx < w; bx += brickW) {
        ctx.beginPath()
        ctx.moveTo(bx, y)
        ctx.lineTo(bx, Math.min(h, y + brickH))
        ctx.stroke()
      }
    }

    // Glowing furnace grates / subterranean arches when undercroft has height (especially portrait 9:16!)
    if (underH > 44) {
      const grateCount = Math.max(3, Math.floor(w / 110))
      const step = w / grateCount
      for (let g = 0; g < grateCount; g++) {
        const gx = step * (g + 0.5)
        const gy = floorY + Math.min(underH * 0.42, 62)
        const gr = Math.min(34, step * 0.24)
        const ug = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr * 1.9)
        ug.addColorStop(0, biome.undercroftGlow)
        ug.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = ug
        ctx.beginPath()
        ctx.arc(gx, gy, gr * 1.9, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
        ctx.beginPath()
        ctx.arc(gx, gy, gr * 0.65, Math.PI, 0)
        ctx.lineTo(gx + gr * 0.65, gy + gr * 0.6)
        ctx.lineTo(gx - gr * 0.65, gy + gr * 0.6)
        ctx.closePath()
        ctx.fill()
      }
    }
  }

  // 7. Soft feathered vertical backlight (zero boxy horizontal seam on mobile portrait!)
  const stageGlow = ctx.createLinearGradient(0, Math.max(0, stage.y - 40), 0, stage.y + stage.h)
  stageGlow.addColorStop(0, 'rgba(6, 8, 16, 0)')
  stageGlow.addColorStop(0.28, 'rgba(6, 8, 16, 0.08)')
  stageGlow.addColorStop(0.82, 'rgba(0, 0, 0, 0.02)')
  stageGlow.addColorStop(1, 'rgba(255, 168, 86, 0.09)')
  ctx.fillStyle = stageGlow
  ctx.fillRect(0, Math.max(0, stage.y - 40), w, stage.h + 40)

  // 8. Sculpted forged-brass & stone floor plinth cornice beneath the arena floor (no boxy sky frame!)
  ctx.save()
  const plinthY = stage.y + stage.h - 2
  const plinthGrad = ctx.createLinearGradient(0, plinthY - 2, 0, plinthY + 8)
  plinthGrad.addColorStop(0, biome.frameHighlight)
  plinthGrad.addColorStop(0.45, biome.frameMetal)
  plinthGrad.addColorStop(1, 'rgba(0, 0, 0, 0.72)')
  ctx.fillStyle = plinthGrad
  ctx.fillRect(0, plinthY, w, 7)

  // Subtle brass rivets along the floor cornice
  ctx.globalAlpha = 0.65
  ctx.fillStyle = biome.frameRivet
  for (let rx = 24; rx < w - 16; rx += 56) {
    ctx.beginPath()
    ctx.arc(rx, plinthY + 3, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // 9. Soft cinematic edge vignette (keeps center bright and vivid, frames HUD cleanly)
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.48,
    Math.min(w, h) * 0.36,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.78,
  )
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, 'rgba(4, 4, 10, 0.46)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, w, h)

  ctx.restore()
}

/**
 * Lightweight 60fps animated biome ambience:
 *  - Slowly drifting volumetric clouds / volcanic ash haze / bio-mist
 *  - Wind-fluttering fortress banners on outer towers
 *  - Flickering brazier torches with warm radial glow halos on tower parapets
 *  - Gently rising golden ember motes / snow / bio-spores
 */
export function paintBiomeAmbience(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  biome: BiomePalette,
  nowMs: number,
  reducedMotion: boolean,
  stage?: StageRect,
): void {
  const t = reducedMotion ? 0 : nowMs * 0.001
  const st = stage ?? { x: 0, y: 0, w, h }
  const archBaseY = st.y + st.h * 0.96

  ctx.save()

  // 1. Drifting painterly atmospheric clouds / volcanic ash haze wisps (soft feathered gradients, zero hard ovals!)
  const cloudCount = 5
  const skyBandH = Math.max(120, st.y + st.h * 0.46)
  for (let c = 0; c < cloudCount; c++) {
    const baseSpeed = 4.2 + (c % 3) * 2.4
    const cw = w * (0.34 + bhash(c * 17 + 5) * 0.22)
    const ch = Math.max(24, skyBandH * (0.14 + bhash(c * 29 + 3) * 0.08))
    const rawX = (bhash(c * 41 + 9) * (w + cw) + t * baseSpeed) % (w + cw * 1.4)
    const cx = rawX - cw * 0.5
    const cy = skyBandH * (0.14 + c * 0.14)

    // Soft feathered multi-puff cloud bank via scaled radial gradient
    const puffs = [
      { ox: 0, oy: 0, rx: cw * 0.52, ry: ch * 0.52 },
      { ox: -cw * 0.22, oy: ch * 0.1, rx: cw * 0.36, ry: ch * 0.4 },
      { ox: cw * 0.24, oy: ch * 0.08, rx: cw * 0.38, ry: ch * 0.42 },
    ]
    for (const p of puffs) {
      ctx.save()
      ctx.translate(cx + p.ox, cy + p.oy)
      ctx.scale(1, p.ry / Math.max(1, p.rx))
      const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, p.rx)
      cg.addColorStop(0, biome.cloudRim)
      cg.addColorStop(0.55, biome.cloudColor)
      cg.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.globalAlpha = 0.52
      ctx.fillStyle = cg
      ctx.beginPath()
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  // 2. Wind-waving heraldic banners on outer flanking towers
  const flagTowers = [
    { rx: 0.04, rw: 0.075, rh: 0.54, dir: 1 },
    { rx: 0.89, rw: 0.08, rh: 0.58, dir: -1 },
  ]
  for (let fi = 0; fi < flagTowers.length; fi++) {
    const ft = flagTowers[fi]
    const tx = ft.rx * w
    const tWidth = Math.max(26, ft.rw * w)
    const ty = archBaseY - ft.rh * st.h
    const mastX = tx + tWidth * 0.5
    const mastTop = biome.id === 'frost-citadel' ? ty - tWidth * 0.75 - 20 : ty - 32
    const flagLen = Math.max(22, Math.min(44, w * 0.032))
    const flagH = Math.max(10, flagLen * 0.42)
    const dir = ft.dir
    const segs = 5

    ctx.beginPath()
    ctx.moveTo(mastX, mastTop + 2)
    for (let s = 1; s <= segs; s++) {
      const f = s / segs
      const wave = Math.sin(t * 3.8 - f * 3.4 + fi * 1.9) * (3.2 * f)
      ctx.lineTo(mastX + dir * flagLen * f, mastTop + 2 + wave + f * 1.5)
    }
    // Swallowtail pennant notch
    const tailWave = Math.sin(t * 3.8 - 3.1 + fi * 1.9) * 3.2
    ctx.lineTo(mastX + dir * flagLen * 0.78, mastTop + 2 + flagH * 0.5 + tailWave)
    for (let s = segs; s >= 0; s--) {
      const f = s / segs
      const wave = Math.sin(t * 3.8 - f * 3.4 + fi * 1.9) * (3.2 * f)
      ctx.lineTo(mastX + dir * flagLen * f, mastTop + 2 + flagH * (1 - f * 0.14) + wave)
    }
    ctx.closePath()
    ctx.fillStyle = biome.bannerPrimary
    ctx.fill()
    ctx.strokeStyle = biome.bannerTrim
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  // 3. Flickering fortress torches / braziers on all 4 flanking towers
  const torchTowers = [
    { rx: 0.04, rw: 0.075, rh: 0.54, side: 1 },
    { rx: 0.13, rw: 0.05, rh: 0.38, side: 1 },
    { rx: 0.82, rw: 0.055, rh: 0.42, side: 0 },
    { rx: 0.89, rw: 0.08, rh: 0.58, side: 0 },
  ]
  ctx.globalCompositeOperation = 'lighter'
  for (let ti = 0; ti < torchTowers.length; ti++) {
    const tt = torchTowers[ti]
    const tx = tt.rx * w
    const tWidth = Math.max(26, tt.rw * w)
    const ty = archBaseY - tt.rh * st.h
    const fx = tt.side === 1 ? tx + tWidth - 4 : tx + 4
    const fy = ty + 4

    const flick = reducedMotion
      ? 1
      : 0.86 + Math.sin(t * 11.5 + ti * 2.1) * 0.12 + Math.cos(t * 19.3 + ti * 4.7) * 0.08
    const sway = reducedMotion ? 0 : Math.sin(t * 8.4 + ti * 1.7) * 2.1
    const glowR = Math.max(20, Math.min(40, w * 0.03)) * flick

    // Warm torchlight radial halo illuminating nearby tower stonework
    const tg = ctx.createRadialGradient(fx, fy - 3, 1.5, fx, fy - 3, glowR)
    tg.addColorStop(0, biome.torchGlow)
    tg.addColorStop(0.45, biome.moteGlow)
    tg.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalAlpha = 0.72
    ctx.fillStyle = tg
    ctx.beginPath()
    ctx.arc(fx, fy - 3, glowR, 0, Math.PI * 2)
    ctx.fill()

    // Dancing outer flame tongue
    ctx.globalAlpha = 0.92
    ctx.fillStyle = biome.accent
    ctx.beginPath()
    ctx.moveTo(fx - 4.2, fy + 1)
    ctx.quadraticCurveTo(fx - 4.8, fy - 7 * flick, fx + sway, fy - 13 * flick)
    ctx.quadraticCurveTo(fx + 4.8, fy - 7 * flick, fx + 4.2, fy + 1)
    ctx.closePath()
    ctx.fill()

    // Hot incandescent flame core
    ctx.globalAlpha = 0.96
    ctx.fillStyle = biome.torchCore
    ctx.beginPath()
    ctx.moveTo(fx - 2.2, fy + 0.5)
    ctx.quadraticCurveTo(fx - 2, fy - 4.5 * flick, fx + sway * 0.5, fy - 8 * flick)
    ctx.quadraticCurveTo(fx + 2, fy - 4.5 * flick, fx + 2.2, fy + 0.5)
    ctx.closePath()
    ctx.fill()
  }

  // 4. Gently rising golden ember motes / snow / spores
  const count = reducedMotion ? 10 : 30
  const falling = biome.id === 'frost-citadel'
  for (let i = 0; i < count; i++) {
    const seedX = bhash(i * 29 + 7)
    const seedY = bhash(i * 47 + 13)
    const speed = 0.022 + bhash(i * 61 + 19) * 0.04
    const phase = bhash(i * 83 + 23) * Math.PI * 2
    const drift = Math.sin(t * (0.8 + (i % 4) * 0.25) + phase) * 26

    const rawY = falling ? (seedY + t * speed) % 1 : (seedY - t * speed + 100) % 1
    const mx = ((seedX * w + drift) % w + w) % w
    const my = rawY * h
    const r = 1.1 + bhash(i * 97) * 1.9
    const alpha = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.2 + phase))

    ctx.fillStyle = biome.moteGlow
    ctx.globalAlpha = alpha * 0.45
    ctx.beginPath()
    ctx.arc(mx, my, r * 2.8, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = biome.moteColor
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(mx, my, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
