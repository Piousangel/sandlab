'use client'

/**
 * Sandlab 3.0 — The Alchemist's Glass Terrarium & Emergent Physics Workbench.
 * Native React + TypeScript port of the approved Sandlab 3.0 Studio (454d260d...04).
 */

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ALL_ELEMENTS,
  ECOSYSTEMS,
  EL,
  ELEMENTS,
  EMBLEM_PATHS,
  TOTAL_ELEMENTS,
  getCraftableUndiscovered,
  getElSvg,
  verifyReachability,
  type EcosystemId,
} from '@/lib/sandlab-v30/elements'
import { PUZZLES, SandlabEngine, type PuzzleEval } from '@/lib/sandlab-v30/engine'
import type { StudioMode } from '@/lib/sandlab-v30/seed'
import {
  formatEmojiTrophy,
  generateTrophyCardDataUrl,
  getUtcDateStr,
  recordWebmClip,
  type TrophyContext,
} from '@/lib/sandlab-v30/trophy'
import './sandlab-v30.css'

function EmblemSvg({ id, size = 22 }: { id: number; size?: number }) {
  const inner = EMBLEM_PATHS[id] || '<circle cx="12" cy="12" r="7" fill="#ccc"/>'
  return (
    <svg
      className="vial-svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  )
}

interface ToastState {
  open: boolean
  elId: number
  kicker: string
  title: string
  aId?: number
  bId?: number
  subText?: string
}

interface ResultModalState {
  open: boolean
  won: boolean
  stars: string
  heading: string
  summary: string
  emoji: string
}

export interface SandlabStudioProps {
  initialMode?: StudioMode
  pageTitle?: string
  includeDailyTelemetryNotes?: boolean
}

export default function SandlabStudio({
  initialMode = 'diorama',
  pageTitle = "Sandlab 3.0 — The Alchemist's Glass Terrarium",
  includeDailyTelemetryNotes = false,
}: SandlabStudioProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const devRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<SandlabEngine | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const vaultCueLastRef = useRef(0)
  const hintCycleIdxRef = useRef(0)
  const paintingRef = useRef(false)
  const lastGridPosRef = useRef<{ x: number; y: number }>({ x: -1, y: -1 })
  const lastClipUrlRef = useRef<string | null>(null)

  const [, setRenderTick] = useState(0)
  const bump = useCallback(() => setRenderTick((n) => n + 1), [])

  const [codexOpen, setCodexOpen] = useState(false)
  const [codexTab, setCodexTab] = useState<'all' | EcosystemId | 'notes'>('all')
  const [codexPulse, setCodexPulse] = useState(false)
  const [whisperHtml, setWhisperHtml] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareTab, setShareTab] = useState<'card' | 'clip'>('card')
  const [shareCardUrl, setShareCardUrl] = useState('')
  const [shareEmoji, setShareEmoji] = useState('')
  const [clipUrl, setClipUrl] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [muted, setMuted] = useState(false)
  const [showDev, setShowDev] = useState(false)
  const [mobPopover, setMobPopover] = useState<'none' | 'chapters' | 'tools'>('none')
  const [dailyEval, setDailyEval] = useState<PuzzleEval>({ m1: '100%', m1Class: 'ok', m2: '0%', m2Class: '' })
  const [toast, setToast] = useState<ToastState>({
    open: false,
    elId: EL.GLASS,
    kicker: 'New Discovery',
    title: 'Glass',
    aId: EL.SAND,
    bId: EL.FIRE,
  })
  const [resultModal, setResultModal] = useState<ResultModalState>({
    open: false,
    won: true,
    stars: '★★★',
    heading: 'Masterwork Complete!',
    summary: '',
    emoji: '',
  })

  const buildTrophyContext = useCallback((eng: SandlabEngine): TrophyContext => {
    const p = PUZZLES[eng.puzzleIdx]
    const elapsed = eng.puzzleState ? (performance.now() - eng.puzzleState.startedAt) / 1000 : 0
    return {
      mode: eng.mode,
      dioramaIdx: eng.dioramaIdx,
      puzzleIdx: eng.puzzleIdx,
      puzzleTitle: p.title,
      puzzleSolved: Boolean(eng.puzzleState?.solved),
      puzzleElapsedSec: elapsed,
      discoveredCount: eng.discovered.size,
    }
  }, [])

  const updateSeedHash = useCallback((eng: SandlabEngine) => {
    try {
      window.history.replaceState(null, '', `#sandlab=${eng.encodeSeed()}`)
    } catch {
      /* ignore history restriction */
    }
  }, [])

  const showToast = useCallback((next: Omit<ToastState, 'open'>, ms = 3600) => {
    setToast({ ...next, open: true })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, open: false }))
    }, ms)
  }, [])

  const triggerWhisperHint = useCallback(() => {
    const eng = engineRef.current
    if (!eng) return
    const craftable = getCraftableUndiscovered(eng.discovered)
    if (craftable.length === 0) {
      setWhisperHtml('<span>✦ Master Alchemist — All 44 Specimens Discovered!</span>')
      return
    }
    const idx = hintCycleIdxRef.current % craftable.length
    hintCycleIdxRef.current++
    const next = craftable[idx]
    const [a, b] = next.recipe!
    setWhisperHtml(
      `<span>✦ Whisper (${idx + 1}/${craftable.length}):</span> ${getElSvg(a, 20)} <span>${ELEMENTS[a]!.name}</span> <span>+</span> ${getElSvg(b, 20)} <span>${ELEMENTS[b]!.name}</span> <span>→ ?</span>`,
    )
  }, [])

  const openCodexModal = useCallback(
    (withHint = false) => {
      setMobPopover('none')
      if (withHint) triggerWhisperHint()
      else setWhisperHtml(null)
      setCodexOpen(true)
    },
    [triggerWhisperHint],
  )

  const openShareModal = useCallback(
    (tab: 'card' | 'clip' = 'card') => {
      const eng = engineRef.current
      const canvas = canvasRef.current
      if (!eng || !canvas) return
      setMobPopover('none')
      setResultModal((prev) => ({ ...prev, open: false }))
      const tctx = buildTrophyContext(eng)
      setShareCardUrl(generateTrophyCardDataUrl(canvas, tctx))
      setShareEmoji(formatEmojiTrophy(tctx))
      setShareTab(tab)
      setShareOpen(true)
    },
    [buildTrophyContext],
  )

  const startClipRecording = useCallback(async (durationMs = 3000): Promise<Blob | null> => {
    const canvas = canvasRef.current
    if (!canvas) return null
    setRecording(true)
    const blob = await recordWebmClip(canvas, durationMs)
    setRecording(false)
    if (blob) {
      if (lastClipUrlRef.current) URL.revokeObjectURL(lastClipUrlRef.current)
      const url = URL.createObjectURL(blob)
      lastClipUrlRef.current = url
      setClipUrl(url)
    }
    return blob
  }, [])

  // Mount engine, resize loop, RAF loop, keyboard shortcuts, and window.__SANDLAB__ API
  useEffect(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current
    if (!canvas || !stage) return

    const eng = new SandlabEngine({
      onDiscovery(elId, aId, bId) {
        const el = ELEMENTS[elId]
        if (!el) return
        showToast({
          elId,
          kicker: `New Discovery · ${eng.discovered.size}/${TOTAL_ELEMENTS}`,
          title: el.name,
          aId,
          bId,
        })
        setCodexPulse(false)
        requestAnimationFrame(() => setCodexPulse(true))
        bump()
      },
      onDailyHud(ev) {
        setDailyEval(ev)
      },
      onPuzzleResult(won, failMsg) {
        const p = PUZZLES[eng.puzzleIdx]
        const sec = eng.puzzleState ? ((performance.now() - eng.puzzleState.startedAt) / 1000).toFixed(1) : '0.0'
        if (won) {
          const stars = Number(sec) < 25 ? 3 : Number(sec) < 55 ? 2 : 1
          eng.dailyClears[`${getUtcDateStr()}_p${eng.puzzleIdx}`] = { time: Number(sec), stars }
          eng.saveState()
          eng.audio.play('victory', 1.0)
          setResultModal({
            open: true,
            won: true,
            stars: '★'.repeat(stars) + '☆'.repeat(3 - stars),
            heading: `${p.title} Cleared!`,
            summary: `Solved in ${sec}s · Earned ${stars}/3 Alchemist Stars`,
            emoji: formatEmojiTrophy(buildTrophyContext(eng)),
          })
        } else {
          setResultModal({
            open: true,
            won: false,
            stars: '⚗',
            heading: 'Experiment Collapsed',
            summary: failMsg || 'Adjust your contraption and try again.',
            emoji: '',
          })
        }
        bump()
      },
      onSealedVaultCue() {
        const now = performance.now()
        if (now - vaultCueLastRef.current < 1400) return
        vaultCueLastRef.current = now
        showToast(
          {
            elId: EL.PRISM,
            kicker: 'Sealed Skylight Vault',
            title: 'Refract the Laser',
            subText: 'Use Prism + Gold mirrors above the wall',
          },
          2200,
        )
      },
      onLegacySeedFallback(_sceneId, dioramaIdx) {
        const names = ['Volcano Weather Terrarium', 'Optics & Prism Vault', 'Firefly Glass Sanctuary']
        const icons = [EL.LAVA, EL.PRISM, EL.FIREFLY]
        showToast(
          {
            elId: icons[dioramaIdx] ?? EL.SAND,
            kicker: 'Legacy Scene Link',
            title: names[dioramaIdx] ?? 'Living Diorama',
            subText: 'Opened in Sandlab 3.0 visitor preview',
          },
          3000,
        )
      },
      onStateChange() {
        bump()
      },
    })

    engineRef.current = eng
    eng.attachCanvas(canvas)
    eng.loadSavedState()

    const rect = stage.getBoundingClientRect()
    eng.resizeGrid(false, rect.width, rect.height)

    if (!eng.applySeedHash(window.location.hash)) {
      if (initialMode === 'daily') {
        eng.loadDailyPuzzle(0)
        updateSeedHash(eng)
      } else if (initialMode === 'sandbox') {
        eng.enterSandbox(true)
        updateSeedHash(eng)
      } else {
        eng.loadDiorama(0)
        updateSeedHash(eng)
      }
    }

    const measureUnobstructedCanvasPct = () => {
      const vw = Math.max(1, window.innerWidth)
      const vh = Math.max(1, window.innerHeight)
      const vpArea = vw * vh
      const cr = canvas.getBoundingClientRect()
      const grossArea = Math.max(0, cr.width * cr.height)
      const hudIds = ['hudTopLeft', 'hudTopCenter', 'hudTopRight', 'workbenchDock']
      let hudArea = 0
      for (const id of hudIds) {
        const el = document.getElementById(id)
        if (!el) continue
        const st = getComputedStyle(el)
        if (st.display === 'none' || st.visibility === 'hidden') continue
        const r = el.getBoundingClientRect()
        if (r.width <= 0 || r.height <= 0) continue
        const ix0 = Math.max(cr.left, r.left)
        const iy0 = Math.max(cr.top, r.top)
        const ix1 = Math.min(cr.right, r.right)
        const iy1 = Math.min(cr.bottom, r.bottom)
        if (ix1 > ix0 && iy1 > iy0) hudArea += (ix1 - ix0) * (iy1 - iy0)
      }
      return {
        grossAreaPct: Number(((grossArea / vpArea) * 100).toFixed(2)),
        areaPct: Number(((Math.max(0, grossArea - hudArea) / vpArea) * 100).toFixed(2)),
      }
    }

    const getMetrics = () => {
      const cr = canvas.getBoundingClientRect()
      const pxW = cr.width / Math.max(1, eng.W)
      const pxH = cr.height / Math.max(1, eng.H)
      const area = measureUnobstructedCanvasPct()
      const devEl = devRef.current
      return {
        gridW: eng.W,
        gridH: eng.H,
        grossAreaPct: area.grossAreaPct,
        areaPct: area.areaPct,
        pixelAspect: Number((pxW / Math.max(0.001, pxH)).toFixed(3)),
        mode: eng.mode,
        dioramaIdx: eng.dioramaIdx,
        puzzleIdx: eng.puzzleIdx,
        discoveredCount: eng.discovered.size,
        godMode: eng.godMode,
        devReadoutVisible: devEl ? getComputedStyle(devEl).display !== 'none' : false,
        laserBeamCount: eng.laserBeams.length,
        particleCount: eng.particles.length,
        puzzleState: eng.puzzleState ? { ...eng.puzzleState } : null,
      }
    }

    const api = {
      EL,
      ELEMENTS,
      ECOSYSTEMS,
      PUZZLES,
      getElementCount: () => TOTAL_ELEMENTS,
      verifyReachability,
      getMetrics,
      loadDiorama: (idx: number, skipHash = false) => {
        setToast((prev) => ({ ...prev, open: false }))
        setResultModal((prev) => ({ ...prev, open: false }))
        eng.loadDiorama(idx, skipHash)
        if (!skipHash) updateSeedHash(eng)
      },
      loadDailyPuzzle: (idx: number, skipHash = false) => {
        setToast((prev) => ({ ...prev, open: false }))
        setResultModal((prev) => ({ ...prev, open: false }))
        eng.loadDailyPuzzle(idx, skipHash)
        if (!skipHash) updateSeedHash(eng)
      },
      enterSandbox: (clear = true, skipHash = false) => {
        setToast((prev) => ({ ...prev, open: false }))
        setResultModal((prev) => ({ ...prev, open: false }))
        eng.enterSandbox(clear, skipHash)
        if (!skipHash) updateSeedHash(eng)
      },
      stepTicks: (n: number) => {
        for (let k = 0; k < n; k++) eng.stepSimulation()
        eng.renderFrame()
      },
      setBrush: (elId: number) => {
        eng.erasing = false
        eng.brushEl = elId
        if (ELEMENTS[elId]) eng.activeEco = ELEMENTS[elId]!.eco
        bump()
      },
      setErasing: (f: boolean) => {
        eng.erasing = Boolean(f)
        bump()
      },
      setLaserDir: (d: number) => {
        eng.laserDir = d & 3
        bump()
      },
      setGodMode: (f: boolean) => {
        if (eng.mode === 'daily') return
        eng.godMode = Boolean(f)
        if (!eng.godMode) eng.ensureValidActiveEco()
        bump()
      },
      paintAt: (gx: number, gy: number) => eng.paintAt(gx, gy),
      forceCell: (x: number, y: number, el: number, m = 0, locked = 0) => eng.forceCell(x, y, el, m, locked),
      drawLineGrid: (x0: number, y0: number, x1: number, y1: number, r: number, el: number, m = 0, locked = 0) =>
        eng.drawLineGrid(x0, y0, x1, y1, r, el, m, locked),
      countElement: (elId: number) => eng.countElement(elId),
      countNonEmpty: () => eng.countNonEmpty(),
      openCodex: openCodexModal,
      closeCodex: () => setCodexOpen(false),
      openShareModal,
      closeShareModal: () => setShareOpen(false),
      startWebmRecording: startClipRecording,
      generateShareCardDataUrl: () => generateTrophyCardDataUrl(canvas, buildTrophyContext(eng)),
      getShareUrl: () => `${window.location.href.split('#')[0]}#sandlab=${eng.encodeSeed()}`,
      getEmojiTrophy: () => formatEmojiTrophy(buildTrophyContext(eng)),
    }

    ;(window as unknown as { __SANDLAB__?: typeof api }).__SANDLAB__ = api

    const onHashChange = () => {
      eng.applySeedHash(window.location.hash)
      bump()
    }
    window.addEventListener('hashchange', onHashChange)

    let resizeTimer: ReturnType<typeof setTimeout> | null = null
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        const r = stage.getBoundingClientRect()
        const keep = eng.mode === 'sandbox'
        eng.resizeGrid(keep, r.width, r.height)
        if (eng.mode === 'diorama') eng.loadDiorama(eng.dioramaIdx, true)
        else if (eng.mode === 'daily') eng.loadDailyPuzzle(eng.puzzleIdx, true)
        bump()
      }, 150)
    }
    window.addEventListener('resize', onResize)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault()
        eng.paused = !eng.paused
        bump()
      } else if (e.key === 'e' || e.key === 'E') {
        eng.erasing = !eng.erasing
        bump()
      } else if (e.key === 'z' || e.key === 'Z') {
        eng.popUndo()
      } else if (e.key === 'r' || e.key === 'R') {
        eng.laserDir = (eng.laserDir + 1) & 3
        bump()
      } else if (e.key === 'Escape') {
        setCodexOpen(false)
        setShareOpen(false)
        setResultModal((prev) => ({ ...prev, open: false }))
        setMobPopover('none')
      } else if (e.key === 'F9') {
        setShowDev((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)

    let rafId = 0
    const mainLoop = () => {
      if (!eng.paused) eng.stepSimulation()
      eng.renderFrame()
      if (devRef.current && devRef.current.classList.contains('visible')) {
        devRef.current.textContent = `Grid ${eng.W}×${eng.H} · Tick ${eng.tick} · Beams ${eng.laserBeams.length} · Particles ${eng.particles.length}`
      }
      rafId = requestAnimationFrame(mainLoop)
    }
    rafId = requestAnimationFrame(mainLoop)

    return () => {
      cancelAnimationFrame(rafId)
      if (resizeTimer) clearTimeout(resizeTimer)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKeyDown)
      if (lastClipUrlRef.current) URL.revokeObjectURL(lastClipUrlRef.current)
    }
  }, [buildTrophyContext, bump, initialMode, openCodexModal, openShareModal, showToast, startClipRecording, updateSeedHash])

  // Pointer handlers on canvas
  const pointerToGrid = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = canvasRef.current
    const eng = engineRef.current
    if (!canvas || !eng) return [0, 0]
    const rect = canvas.getBoundingClientRect()
    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * eng.W)
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * eng.H)
    return [Math.max(0, Math.min(eng.W - 1, gx)), Math.max(0, Math.min(eng.H - 1, gy))]
  }

  const onCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const eng = engineRef.current
    if (!eng) return
    eng.audio.unlock()
    setMobPopover('none')
    e.currentTarget.setPointerCapture?.(e.pointerId)
    eng.pushUndo()
    paintingRef.current = true
    const [gx, gy] = pointerToGrid(e)
    lastGridPosRef.current = { x: gx, y: gy }
    eng.paintAt(gx, gy)
  }

  const onCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const eng = engineRef.current
    if (!paintingRef.current || !eng) return
    const [gx, gy] = pointerToGrid(e)
    eng.paintStroke(lastGridPosRef.current.x, lastGridPosRef.current.y, gx, gy)
    lastGridPosRef.current = { x: gx, y: gy }
  }

  const stopPaint = () => {
    paintingRef.current = false
    lastGridPosRef.current = { x: -1, y: -1 }
  }

  const eng = engineRef.current
  const mode: StudioMode = eng?.mode ?? initialMode
  const dioramaIdx = eng?.dioramaIdx ?? 0
  const puzzleIdx = eng?.puzzleIdx ?? 0
  const activeEco: EcosystemId = eng?.activeEco ?? 'primal'
  const brushEl = eng?.brushEl ?? EL.FIRE
  const brushSize = eng?.brushSize ?? 4
  const laserDir = eng?.laserDir ?? 0
  const erasing = eng?.erasing ?? false
  const paused = eng?.paused ?? false
  const godMode = eng?.godMode ?? false
  const discovered = eng?.discovered ?? new Set<number>([1, 2, 3, 4, 5, 6])
  const dailyClears = eng?.dailyClears ?? {}
  const activePuzzle = PUZZLES[puzzleIdx]
  const arrows = ['→', '↓', '←', '↑']
  const arrowChar = arrows[laserDir & 3]

  // Active chapters (strictly hide 0-count chapters until unlocked or All 44 key active)
  const activeChapters =
    mode === 'daily'
      ? []
      : ECOSYSTEMS.map((eco) => {
          const inEco = ALL_ELEMENTS.filter((e) => e.eco === eco.id)
          const unlockedCount = inEco.filter((e) => godMode || discovered.has(e.id)).length
          return { eco, unlockedCount }
        }).filter((c) => c.unlockedCount > 0)

  const visibleVials =
    mode === 'daily'
      ? activePuzzle.allowed.map((id) => ELEMENTS[id]).filter((e): e is NonNullable<typeof e> => Boolean(e))
      : ALL_ELEMENTS.filter((e) => e.eco === activeEco && (godMode || discovered.has(e.id)))

  const showOnboardingCue = Boolean(eng && mode === 'sandbox' && !eng.hasPaintedInLab && eng.countNonEmpty() === 0)

  const codexElements = ALL_ELEMENTS.filter((e) => codexTab === 'all' || e.eco === codexTab).sort(
    (a, b) => Number(discovered.has(b.id)) - Number(discovered.has(a.id)) || a.id - b.id,
  )

  const switchMode = (target: StudioMode) => {
    if (!eng) return
    eng.audio.unlock()
    eng.viewingSharedSeed = false
    setToast((prev) => ({ ...prev, open: false }))
    setResultModal((prev) => ({ ...prev, open: false }))
    if (target === 'diorama') eng.loadDiorama(eng.dioramaIdx)
    else if (target === 'sandbox') eng.enterSandbox(true)
    else eng.loadDailyPuzzle(eng.puzzleIdx)
    updateSeedHash(eng)
    bump()
  }

  const toggleSound = () => {
    if (!eng) return
    eng.audio.unlock()
    eng.audio.muted = !eng.audio.muted
    setMuted(eng.audio.muted)
  }

  const toggleGod = () => {
    if (!eng || eng.mode === 'daily') return
    eng.godMode = !eng.godMode
    if (!eng.godMode) {
      eng.ensureValidActiveEco()
    }
    bump()
  }

  const doClear = () => {
    if (!eng) return
    eng.pushUndo()
    if (eng.mode === 'daily') {
      eng.loadDailyPuzzle(eng.puzzleIdx)
      setResultModal((prev) => ({ ...prev, open: false }))
    } else {
      eng.clearGrid()
    }
    bump()
  }

  const selectChapter = (ecoId: EcosystemId) => {
    if (!eng) return
    eng.activeEco = ecoId
    const nextList = ALL_ELEMENTS.filter((e) => e.eco === ecoId && (eng.godMode || eng.discovered.has(e.id)))
    if (nextList.length > 0 && !nextList.some((e) => e.id === eng.brushEl)) {
      eng.brushEl = nextList[0].id
    }
    setMobPopover('none')
    bump()
  }

  const utcDateStr = getUtcDateStr()

  return (
    <main className="v30-page">
      <div className="v30-root" id="studioTop">
      <h1 className="v30-sr-only">{pageTitle}</h1>

      {/* FULL-BLEED ANTIQUE BRASS GLASS TERRARIUM */}
      <div className="terrarium-shell">
        <div className="terrarium-stage" id="terrariumStage" ref={stageRef}>
          <canvas
            id="sandCanvas"
            ref={canvasRef}
            aria-label="Sandlab 3.0 Alchemist Terrarium Canvas"
            onPointerDown={onCanvasDown}
            onPointerMove={onCanvasMove}
            onPointerUp={stopPaint}
            onPointerCancel={stopPaint}
            onContextMenu={(e) => e.preventDefault()}
          />
          <div className="glass-sheen" aria-hidden="true" />
          <svg className="corner-clasp tl" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 22V4a2 2 0 0 1 2-2h18v3H7a2 2 0 0 0-2 2v15H2z" fill="#c9a255" />
            <circle cx="7.5" cy="7.5" r="1.8" fill="#eed08a" stroke="#533a16" strokeWidth="0.9" />
          </svg>
          <svg className="corner-clasp tr" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 22V4a2 2 0 0 1 2-2h18v3H7a2 2 0 0 0-2 2v15H2z" fill="#c9a255" />
            <circle cx="7.5" cy="7.5" r="1.8" fill="#eed08a" stroke="#533a16" strokeWidth="0.9" />
          </svg>
          <svg className="corner-clasp bl" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 22V4a2 2 0 0 1 2-2h18v3H7a2 2 0 0 0-2 2v15H2z" fill="#c9a255" />
            <circle cx="7.5" cy="7.5" r="1.8" fill="#eed08a" stroke="#533a16" strokeWidth="0.9" />
          </svg>
          <svg className="corner-clasp br" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 22V4a2 2 0 0 1 2-2h18v3H7a2 2 0 0 0-2 2v15H2z" fill="#c9a255" />
            <circle cx="7.5" cy="7.5" r="1.8" fill="#eed08a" stroke="#533a16" strokeWidth="0.9" />
          </svg>
        </div>
      </div>

      {/* EXTERNAL DOM REC BADGE DURING 3S WEBM CLIP RECORDING */}
      {recording && (
        <div className="rec-badge" id="recBadge" role="status" aria-live="polite">
          <span className="rec-dot" />
          <span>REC 3.0s</span>
        </div>
      )}

      {/* TOP-LEFT FLOATING BRASS SEAL & MODE SWITCHER */}
      <div className="hud-float" id="hudTopLeft">
        <div className="brass-plate">
          <div className="brand-seal" title="Sandlab 3.0 — Alchemist's Terrarium">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 3h6m-4 0v5.2L5.6 18.4A2 2 0 0 0 7.3 21h9.4a2 2 0 0 0 1.7-2.6L13 8.2V3"
                stroke="#eed08a"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M7.5 16h9" stroke="#f2c14e" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <span>Sandlab</span>
          </div>
          <button
            className={`brass-btn ${mode === 'diorama' ? 'active' : ''}`}
            id="btnModeDiorama"
            type="button"
            title="Living Dioramas"
            onClick={() => switchMode('diorama')}
          >
            Dioramas
          </button>
          <button
            className={`brass-btn ${mode === 'sandbox' ? 'active' : ''}`}
            id="btnModeSandbox"
            type="button"
            title="Discovery Lab (6 -> 44)"
            onClick={() => switchMode('sandbox')}
          >
            Lab
          </button>
          <button
            className={`brass-btn ${mode === 'daily' ? 'active' : ''}`}
            id="btnModeDaily"
            type="button"
            title="5 Daily Alchemy Stories"
            onClick={() => switchMode('daily')}
          >
            Daily
          </button>
          <button
            className="brass-btn brass-icon-btn mobile-only"
            id="btnMobileCycle"
            type="button"
            title="Next Scene"
            aria-label="Next Scene"
            onClick={() => {
              if (!eng) return
              eng.audio.unlock()
              eng.viewingSharedSeed = false
              if (eng.mode === 'diorama') eng.loadDiorama((eng.dioramaIdx + 1) % 3)
              else if (eng.mode === 'daily') eng.loadDailyPuzzle((eng.puzzleIdx + 1) % PUZZLES.length)
              else eng.enterSandbox(true)
              updateSeedHash(eng)
              bump()
            }}
          >
            ↻
          </button>
        </div>
      </div>

      {/* TOP-CENTER COMPACT DIORAMA / DAILY STORY STRIP */}
      <div className="hud-float" id="hudTopCenter">
        <div className={`diorama-strip ${mode !== 'diorama' ? 'hidden' : ''}`} id="dioramaStrip">
          {(['Volcano', 'Optics', 'Terrarium'] as const).map((label, idx) => (
            <button
              key={label}
              className={`scene-chip ${dioramaIdx === idx ? 'active' : ''}`}
              data-diorama={idx}
              type="button"
              onClick={() => {
                if (!eng) return
                eng.audio.unlock()
                eng.viewingSharedSeed = false
                eng.loadDiorama(idx)
                updateSeedHash(eng)
                bump()
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={`daily-strip ${mode !== 'daily' ? 'hidden' : ''}`} id="dailyStrip">
          <div className="daily-roman-group" id="dailyRomanGroup">
            {PUZZLES.map((p) => (
              <button
                key={p.id}
                className={`roman-btn ${puzzleIdx === p.id ? 'active' : ''} ${dailyClears[`${utcDateStr}_p${p.id}`] ? 'cleared' : ''}`}
                data-puzzle={p.id}
                type="button"
                onClick={() => {
                  if (!eng) return
                  eng.audio.unlock()
                  eng.viewingSharedSeed = false
                  setResultModal((prev) => ({ ...prev, open: false }))
                  eng.loadDailyPuzzle(p.id)
                  updateSeedHash(eng)
                  bump()
                }}
              >
                {p.roman}
              </button>
            ))}
          </div>
          <span className="daily-title" id="dailyTitle">
            {activePuzzle.title}
          </span>
          <div className="daily-gauges">
            <span className={`gauge-chip ${dailyEval.m1Class}`} id="gauge1">
              <EmblemSvg id={activePuzzle.icon1} size={14} />
              <span>{dailyEval.m1}</span>
            </span>
            <span className={`gauge-chip ${dailyEval.m2Class}`} id="gauge2">
              <EmblemSvg id={activePuzzle.icon2} size={14} />
              <span>{dailyEval.m2}</span>
            </span>
          </div>
          <button
            className="daily-reset-btn"
            id="btnDailyReset"
            type="button"
            title="Reset Challenge"
            aria-label="Reset Challenge"
            onClick={() => {
              if (!eng) return
              eng.audio.unlock()
              setResultModal((prev) => ({ ...prev, open: false }))
              eng.loadDailyPuzzle(eng.puzzleIdx)
              updateSeedHash(eng)
              bump()
            }}
          >
            ↺
          </button>
        </div>
      </div>

      {/* TOP-RIGHT FLOATING BRASS MEDALLIONS */}
      <div className="hud-float" id="hudTopRight">
        <button
          className={`brass-btn codex-btn ${codexPulse ? 'pulse-gold' : ''}`}
          id="btnCodex"
          type="button"
          title="Alchemy Codex Book"
          onClick={() => {
            eng?.audio.unlock()
            openCodexModal(false)
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12z" fill="#e8d3ab" stroke="#2b1e14" strokeWidth="1.8" />
            <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20" stroke="#2b1e14" strokeWidth="1.6" />
            <circle cx="12.5" cy="9" r="2.2" fill="#9b2c2c" />
          </svg>
          <span className="codex-count" id="codexCountLabel">
            {discovered.size}/{TOTAL_ELEMENTS}
          </span>
        </button>
        <div className="brass-plate">
          <button
            className="brass-btn brass-icon-btn desktop-only"
            id="btnQuickClip"
            type="button"
            title="Record 3s Moving Clip"
            aria-label="Record 3s Clip"
            onClick={async () => {
              eng?.audio.unlock()
              openShareModal('clip')
              await startClipRecording(3000)
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="6" width="13" height="12" rx="2" stroke="currentColor" strokeWidth="2" />
              <path d="M16 10l5-3v10l-5-3v-4z" fill="currentColor" />
            </svg>
          </button>
          <button
            className="brass-btn brass-icon-btn"
            id="btnShareTrophy"
            type="button"
            title="Share Trophy Card & Seed"
            aria-label="Share Trophy"
            onClick={() => {
              eng?.audio.unlock()
              openShareModal('card')
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path d="M8 21h8m-4-4v4M6 4h12v5a6 6 0 1 1-12 0V4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M6 6H3v2a3 3 0 0 0 3 3m12-5h3v2a3 3 0 0 1-3 3" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </button>
          <button
            className="brass-btn brass-icon-btn"
            id="btnSound"
            type="button"
            title="Foley Sound On/Off"
            aria-label="Toggle Sound"
            onClick={toggleSound}
          >
            {!muted ? (
              <svg id="soundIconOn" width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg id="soundIconOff" width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path d="M11 5L6 9H3v6h3l5 4V5z" fill="currentColor" opacity="0.5" />
                <path d="M16 9l5 6m0-6l-5 6" stroke="#f87171" strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </button>
          <Link
            href="/guide"
            className="brass-btn brass-icon-btn desktop-only"
            id="btnFieldGuide"
            title="Field Guide & Info"
            aria-label="Field Guide and Info"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v18H6.5A2.5 2.5 0 0 1 4 18.5v-13z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v18h5.5a2.5 2.5 0 0 0 2.5-2.5v-13z" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </Link>
        </div>
      </div>

      {/* ZERO-TEXT VISUAL ONBOARDING CUE */}
      <div id="onboardingCue" className={showOnboardingCue ? 'show' : ''} aria-hidden="true">
        <div className="cue-card" id="onboardingCueCard">
          <EmblemSvg id={EL.SAND} size={26} />
          <span className="cue-op">+</span>
          <EmblemSvg id={EL.FIRE} size={26} />
          <span className="cue-op">→</span>
          <span className="cue-mystery">?</span>
        </div>
      </div>

      {/* PARCHMENT & BRASS "NEW DISCOVERY!" TOAST */}
      <div id="discoveryToast" className={toast.open ? 'show' : ''} role="status" aria-live="polite">
        <div className="toast-emblem" id="toastEmblem">
          <EmblemSvg id={toast.elId} size={26} />
        </div>
        <div>
          <div className="toast-kicker" id="toastKicker">
            {toast.kicker}
          </div>
          <div className="toast-title" id="toastMain">
            {toast.title}
          </div>
          <div className="toast-eq" id="toastSub">
            {toast.aId && toast.bId && ELEMENTS[toast.aId] && ELEMENTS[toast.bId] ? (
              <>
                <EmblemSvg id={toast.aId} size={14} />
                <span>{ELEMENTS[toast.aId]!.name}</span>
                <span>+</span>
                <EmblemSvg id={toast.bId} size={14} />
                <span>{ELEMENTS[toast.bId]!.name}</span>
              </>
            ) : (
              toast.subText || 'Alchemical Emergence'
            )}
          </div>
        </div>
      </div>

      {/* HIDDEN DEV TELEMETRY (OFF BY DEFAULT, F9 TO TOGGLE) */}
      <div id="devReadout" ref={devRef} className={showDev ? 'visible' : ''} />

      {/* BOTTOM COMPACT FLOATING WALNUT SPECIMEN SHELF */}
      <div id="workbenchDock" role="toolbar" aria-label="Alchemist Specimen Workbench">
        <button
          className={`tool-btn mobile-only ${activeChapters.length <= 1 ? 'hidden' : ''}`}
          id="btnMobileChapters"
          data-icon="chapters-grid"
          type="button"
          title="Element Chapters"
          aria-label="Element Chapters"
          onClick={() => setMobPopover((prev) => (prev === 'chapters' ? 'none' : 'chapters'))}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" fill="#c89e4c" stroke="#eed08a" strokeWidth="1.4" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" fill="#5e422b" stroke="#eed08a" strokeWidth="1.4" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" fill="#5e422b" stroke="#eed08a" strokeWidth="1.4" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" fill="#c89e4c" stroke="#eed08a" strokeWidth="1.4" />
          </svg>
        </button>

        <div className={`chapter-tabs ${activeChapters.length <= 1 ? 'hidden' : ''}`} id="chapterTabs">
          {activeChapters.map(({ eco, unlockedCount }) => (
            <button
              key={eco.id}
              className={`chap-tab ${activeEco === eco.id ? 'active' : ''}`}
              data-eco={eco.id}
              type="button"
              onClick={() => selectChapter(eco.id)}
            >
              {eco.short} <span className="chap-badge">{unlockedCount}</span>
            </button>
          ))}
        </div>

        <div className="vials-scroll" id="dockElements">
          {visibleVials.length === 0 ? (
            <button
              className="vial-btn"
              id="btnHintFromEmpty"
              type="button"
              style={{ minWidth: 94 }}
              onClick={() => openCodexModal(true)}
            >
              <span className="vial-name">✦ Discover in Lab</span>
            </button>
          ) : (
            visibleVials.map((e) => {
              const isAct = !erasing && brushEl === e.id
              const pop = eng?.lastPoppedEl === e.id
              return (
                <button
                  key={e.id}
                  className={`vial-btn ${isAct ? 'active' : ''} ${pop ? 'pop-in' : ''}`}
                  data-el={e.id}
                  type="button"
                  title={e.name}
                  onClick={() => {
                    if (!eng) return
                    eng.audio.unlock()
                    eng.erasing = false
                    eng.brushEl = e.id
                    eng.lastPoppedEl = 0
                    bump()
                  }}
                >
                  <EmblemSvg id={e.id} size={22} />
                  <span className="vial-name">{e.name}</span>
                </button>
              )
            })
          )}
        </div>

        <button
          className="tool-btn mobile-only"
          id="btnMobileTools"
          data-icon="tools-sliders"
          type="button"
          title="Workbench Tools"
          aria-label="Workbench Tools"
          onClick={() => setMobPopover((prev) => (prev === 'tools' ? 'none' : 'tools'))}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="9" cy="7" r="2.2" fill="#eed08a" />
            <circle cx="15" cy="12" r="2.2" fill="#eed08a" />
            <circle cx="10" cy="17" r="2.2" fill="#eed08a" />
          </svg>
        </button>

        <div className="tools-cluster" id="toolsCluster">
          <div className="size-dial" role="group" aria-label="Brush Size">
            {([
              [2, 'S', 'Fine Brush'],
              [4, 'M', 'Medium Brush'],
              [8, 'L', 'Broad Brush'],
            ] as const).map(([sz, lbl, title]) => (
              <button
                key={sz}
                className={`size-btn ${brushSize === sz ? 'active' : ''}`}
                data-size={sz}
                type="button"
                title={title}
                onClick={() => {
                  if (!eng) return
                  eng.brushSize = sz
                  bump()
                }}
              >
                {lbl}
              </button>
            ))}
          </div>
          <button
            className={`tool-btn ${brushEl !== EL.LASER || erasing ? 'hidden' : ''}`}
            id="btnLaserRot"
            type="button"
            title="Rotate Laser Emitter (R)"
            aria-label="Rotate Laser"
            onClick={() => {
              if (!eng) return
              eng.laserDir = (eng.laserDir + 1) & 3
              bump()
            }}
          >
            {arrowChar}
          </button>
          <button
            className={`tool-btn ${erasing ? 'active' : ''}`}
            id="btnEraser"
            type="button"
            title="Eraser (E)"
            aria-label="Eraser"
            onClick={() => {
              if (!eng) return
              eng.erasing = !eng.erasing
              bump()
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path d="M16 3l5 5-11 11H5l-2-2 13-14z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <path d="M12 19h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <button
            className="tool-btn"
            id="btnUndo"
            type="button"
            title="Undo (Z)"
            aria-label="Undo"
            onClick={() => eng?.popUndo()}
          >
            ↶
          </button>
          <button
            className="tool-btn"
            id="btnPause"
            type="button"
            title="Pause / Resume (Space)"
            aria-label="Pause"
            onClick={() => {
              if (!eng) return
              eng.paused = !eng.paused
              bump()
            }}
          >
            {paused ? '▶' : '❚❚'}
          </button>
          <button className="tool-btn" id="btnClear" type="button" title="Clear Terrarium" aria-label="Clear" onClick={doClear}>
            ✕
          </button>
          <button
            className={`tool-btn key-btn ${godMode && mode !== 'daily' ? 'active' : ''}`}
            id="btnGod"
            type="button"
            disabled={mode === 'daily'}
            title="Sandbox Skeleton Key — Unlock All 44 (Non-Mutating)"
            onClick={toggleGod}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
              <circle cx="8" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
              <path d="M12 12h9m-3 0v3m3-3v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>44</span>
          </button>
        </div>
      </div>

      {/* MOBILE POPOVERS FOR CHAPTERS / TOOLS */}
      <div className={`mobile-popover ${mobPopover === 'chapters' ? 'open' : ''}`} id="mobileChaptersPopover">
        {activeChapters.map(({ eco, unlockedCount }) => (
          <button
            key={eco.id}
            className={`chap-tab ${activeEco === eco.id ? 'active' : ''}`}
            data-eco={eco.id}
            type="button"
            onClick={() => selectChapter(eco.id)}
          >
            {eco.short} <span className="chap-badge">{unlockedCount}</span>
          </button>
        ))}
      </div>

      <div className={`mobile-popover ${mobPopover === 'tools' ? 'open' : ''}`} id="mobileToolsPopover">
        {([
          [2, 'S'],
          [4, 'M'],
          [8, 'L'],
        ] as const).map(([sz, lbl]) => (
          <button
            key={sz}
            className={`size-btn ${brushSize === sz ? 'active' : ''}`}
            data-size={sz}
            type="button"
            onClick={() => {
              if (!eng) return
              eng.brushSize = sz
              bump()
            }}
          >
            {lbl}
          </button>
        ))}
        <button
          className="tool-btn"
          id="mobBtnLaserRot"
          type="button"
          title="Rotate Laser Emitter"
          aria-label="Rotate Laser"
          onClick={() => {
            if (!eng) return
            eng.laserDir = (eng.laserDir + 1) & 3
            bump()
          }}
        >
          {arrowChar}
        </button>
        <button
          className={`tool-btn ${erasing ? 'active' : ''}`}
          id="mobBtnEraser"
          type="button"
          aria-label="Eraser"
          onClick={() => {
            if (!eng) return
            eng.erasing = !eng.erasing
            setMobPopover('none')
            bump()
          }}
        >
          ⌫
        </button>
        <button
          className="tool-btn"
          id="mobBtnUndo"
          type="button"
          aria-label="Undo"
          onClick={() => {
            eng?.popUndo()
            setMobPopover('none')
          }}
        >
          ↶
        </button>
        <button
          className="tool-btn"
          id="mobBtnPause"
          type="button"
          aria-label="Pause"
          onClick={() => {
            if (!eng) return
            eng.paused = !eng.paused
            setMobPopover('none')
            bump()
          }}
        >
          {paused ? '▶' : '❚❚'}
        </button>
        <button
          className="tool-btn"
          id="mobBtnClear"
          type="button"
          aria-label="Clear"
          onClick={() => {
            doClear()
            setMobPopover('none')
          }}
        >
          ✕
        </button>
        <button
          className={`tool-btn ${!muted ? 'active' : ''}`}
          id="mobBtnSound"
          type="button"
          aria-label="Toggle Sound"
          onClick={() => {
            toggleSound()
            setMobPopover('none')
          }}
        >
          ♪
        </button>
        <button
          className={`tool-btn key-btn ${godMode && mode !== 'daily' ? 'active' : ''}`}
          id="mobBtnGod"
          type="button"
          disabled={mode === 'daily'}
          onClick={() => {
            toggleGod()
            setMobPopover('none')
          }}
        >
          44
        </button>
      </div>

      {/* ILLUSTRATED PARCHMENT ALCHEMY CODEX BOOK MODAL + FIELD NOTES */}
      <div className={`modal-scrim ${codexOpen ? 'open' : ''}`} id="codexModal" role="dialog" aria-modal="true" aria-label="Alchemy Codex Journal">
        <div className="parchment-book">
          <div className="book-header">
            <div className="book-title-wrap">
              <h2 className="book-title">Alchemist&apos;s Codex</h2>
              <span className="book-ribbon" id="codexRibbon">
                {discovered.size} / {TOTAL_ELEMENTS}
              </span>
            </div>
            <div className="book-actions">
              <button className="parchment-btn primary" id="btnWhisperHint" type="button" onClick={triggerWhisperHint}>
                ✦ Whisper Hint
              </button>
              <button
                className="parchment-btn"
                id="btnCloseCodex"
                type="button"
                aria-label="Close Codex"
                onClick={() => setCodexOpen(false)}
              >
                Close
              </button>
            </div>
          </div>

          <div className="book-chapters" id="bookChapters">
            <button
              className={`book-chap-btn ${codexTab === 'all' ? 'active' : ''}`}
              data-ceco="all"
              type="button"
              onClick={() => setCodexTab('all')}
            >
              All ({discovered.size}/44)
            </button>
            {ECOSYSTEMS.map((eco) => (
              <button
                key={eco.id}
                className={`book-chap-btn ${codexTab === eco.id ? 'active' : ''}`}
                data-ceco={eco.id}
                type="button"
                onClick={() => setCodexTab(eco.id)}
              >
                {eco.label}
              </button>
            ))}
            <button
              className={`book-chap-btn ${codexTab === 'notes' ? 'active' : ''}`}
              data-ceco="notes"
              type="button"
              onClick={() => setCodexTab('notes')}
            >
              Field Notes
            </button>
          </div>

          <div
            id="whisperHintBar"
            className={whisperHtml ? 'show' : ''}
            dangerouslySetInnerHTML={{ __html: whisperHtml ?? '' }}
          />

          <div className="codex-grid" id="codexGrid" style={{ display: codexTab === 'notes' ? 'none' : 'grid' }}>
            {codexElements.map((e) => {
              const unlocked = discovered.has(e.id)
              const ecoLabel = ECOSYSTEMS.find((ec) => ec.id === e.eco)?.label.toUpperCase() ?? e.eco.toUpperCase()
              if (!unlocked) {
                return (
                  <div key={e.id} className="specimen-card locked">
                    <div className="spec-top">
                      <div className="spec-icon-box">?</div>
                      <div>
                        <div className="spec-name">Undiscovered</div>
                        <div className="spec-recipe">{ecoLabel}</div>
                      </div>
                    </div>
                  </div>
                )
              }
              return (
                <button
                  key={e.id}
                  type="button"
                  className="specimen-card"
                  data-equip={e.id}
                  onClick={() => {
                    if (eng && eng.mode !== 'daily') {
                      eng.brushEl = e.id
                      eng.activeEco = e.eco
                      eng.erasing = false
                      bump()
                    }
                    setCodexOpen(false)
                  }}
                >
                  <div className="spec-top">
                    <div className="spec-icon-box">
                      <EmblemSvg id={e.id} size={24} />
                    </div>
                    <div>
                      <div className="spec-name">{e.name}</div>
                      <div className="spec-recipe">
                        {e.recipe && ELEMENTS[e.recipe[0]] && ELEMENTS[e.recipe[1]] ? (
                          <>
                            <EmblemSvg id={e.recipe[0]} size={14} />
                            <span>{ELEMENTS[e.recipe[0]]!.name}</span>
                            <span>+</span>
                            <EmblemSvg id={e.recipe[1]} size={14} />
                            <span>{ELEMENTS[e.recipe[1]]!.name}</span>
                          </>
                        ) : (
                          <span>Primal Essence</span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Original Editorial Field Notes (visible on Field Notes tab & crawlable in SSR HTML) */}
          <section className="codex-notes" style={{ display: codexTab === 'notes' ? 'block' : 'none' }} aria-label="Sandlab 3.0 Field Notes">
            <h3>Inside the Alchemist&apos;s Glass Terrarium</h3>
            <p>
              Sandlab 3.0 is a browser-based cellular automata physics studio crafted around an antique brass terrarium
              and warm walnut workbench. Every cell on the square-pixel grid obeys emergent physical rules across five
              interconnected ecosystems: Primal minerals, Sky weather cycles, Living botanical sanctuaries, Volt
              electrical and optical circuits, and high-energy Alchemy reactions. Everything runs locally on a standard
              2D canvas with zero installs, zero sign-ups, and zero external graphics plugins required, working smoothly
              across both desktop and mobile browsers.
            </p>
            <h3>Three Living Dioramas &amp; Discovery Lab (6 to 44)</h3>
            <p>
              Switch between three self-sustaining interactive dioramas at any moment: the Volcano Weather Terrarium
              where rising lava boils water into clouds and rain; the Optics and Fuse Lab featuring a prism beam
              splitter and a forty-five-degree gold mirror aimed at a lantern basin; and the Firefly Glass Sanctuary
              inhabited by tunneling ants, growing vines, and glowing insects. Enter the Discovery Lab to start from the
              six Primal vials—Sand, Water, Fire, Stone, Soil, and Oil—and combine reactions to unlock all 44 specimens
              in your personal Alchemist&apos;s Codex, or toggle the non-mutating 44 skeleton key for open sandbox play.
            </p>
            <h3>Five Sculpted Daily Story Challenges</h3>
            <p>
              Test your mastery of emergent physics across five handcrafted contraption stories: protect a fragile glass
              bridge from volcanic convection in The Glass Crossing, boil kettle water into rain clouds in The Dry
              Sanctuary, shield copper circuits from corrosive acid in The Acid Vault, refract a coherent laser beam
              through a skylight in The Sun Mirror, and freeze a magma spillway before it reaches the flower meadow in
              The Magma Dam. Capture any creation as a 1200 by 675 parchment trophy card, record a three-second WebM
              clip, or share a reload-safe RLE contraption seed link without overwriting a visitor&apos;s saved Codex.
            </p>
            <h3>Explore the Field Guide &amp; Studio Documentation</h3>
            <p>
              Read the complete <Link href="/guide">44-Element Alchemy Field Guide</Link> for reaction charts and daily
              story strategies, browse the <Link href="/materials">Materials Reference</Link> and{' '}
              <Link href="/learn">Physics Simulation Articles</Link>, or review our{' '}
              <Link href="/about">About</Link>, <Link href="/privacy">Privacy</Link>, <Link href="/terms">Terms</Link>,
              and <Link href="/contact">Contact</Link> pages.
            </p>
            {includeDailyTelemetryNotes && (
              <>
                <h3>Daily Progress &amp; Privacy Disclosure</h3>
                <p>
                  Sandlab 3.0 stores your Alchemy Codex discoveries and daily story stars directly in your browser&apos;s
                  localStorage so your progress stays private on your device. On legacy Spill puzzle routes, clearing a
                  level sends the level and its version, your moves, how long the run took, and a random player id
                  alongside a shortened hash of your IP address for rate limiting, while usage counters carry a random
                  device id and every page sends one empty request a day for the visitor count.
                </p>
              </>
            )}
          </section>

          <div className="book-footer">
            <span>Click any discovered specimen to equip its vial.</span>
            <nav className="book-nav-links" aria-label="Field Guide and Studio Pages">
              <Link href="/guide">Field Guide</Link>
              <Link href="/recipes">Recipes</Link>
              <Link href="/puzzles">Daily Puzzles</Link>
              <Link href="/materials">Materials</Link>
              <Link href="/learn">Learn</Link>
              <Link href="/changelog">Changelog</Link>
              <Link href="/about">About</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/contact">Contact</Link>
            </nav>
          </div>
        </div>
      </div>

      {/* WORDLE-GRADE TROPHY CARD & 3S WEBM CLIP MODAL */}
      <div className={`modal-scrim ${shareOpen ? 'open' : ''}`} id="shareModal" role="dialog" aria-modal="true" aria-label="Alchemy Trophy & Clip Studio">
        <div className="share-sheet">
          <div className="book-header" style={{ padding: '0 0 10px 0' }}>
            <div className="book-title-wrap">
              <h2 className="book-title" style={{ fontSize: 18 }}>
                Alchemy Trophy &amp; Studio Share
              </h2>
            </div>
            <button className="parchment-btn" id="btnCloseShare" type="button" onClick={() => setShareOpen(false)}>
              Close
            </button>
          </div>
          <div className="share-tabs">
            <button
              className={`book-chap-btn ${shareTab === 'card' ? 'active' : ''}`}
              id="tabShareCard"
              type="button"
              onClick={() => setShareTab('card')}
            >
              Trophy Card (1200×675)
            </button>
            <button
              className={`book-chap-btn ${shareTab === 'clip' ? 'active' : ''}`}
              id="tabShareClip"
              type="button"
              onClick={() => setShareTab('clip')}
            >
              3s Moving Clip (WebM)
            </button>
          </div>
          <div id="shareCardPane" style={{ display: shareTab === 'card' ? 'block' : 'none' }}>
            {shareCardUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img id="shareCardImg" className="share-preview-img" src={shareCardUrl} alt="Sandlab 3.0 Parchment Trophy Card" />
            )}
            <div className="emoji-box" id="emojiTrophyBox" style={{ marginTop: 8 }}>
              {shareEmoji}
            </div>
          </div>
          <div id="shareClipPane" style={{ display: shareTab === 'clip' ? 'block' : 'none' }}>
            <video id="shareClipVideo" className="share-preview-video" src={clipUrl ?? undefined} controls loop muted playsInline />
          </div>
          <div className="share-actions">
            <button
              className="parchment-btn primary"
              id="btnDownloadCard"
              type="button"
              onClick={() => {
                if (!eng || !canvasRef.current) return
                const a = document.createElement('a')
                a.download = `sandlab-v30-trophy-${getUtcDateStr()}.png`
                a.href = generateTrophyCardDataUrl(canvasRef.current, buildTrophyContext(eng))
                a.click()
              }}
            >
              Download Trophy PNG
            </button>
            <button
              className="parchment-btn"
              id="btnCopyEmoji"
              type="button"
              onClick={() => {
                if (eng && navigator.clipboard) {
                  navigator.clipboard.writeText(formatEmojiTrophy(buildTrophyContext(eng))).catch(() => {})
                }
              }}
            >
              Copy Emoji Trophy
            </button>
            <button
              className="parchment-btn"
              id="btnRecordClip"
              type="button"
              onClick={async () => {
                setShareTab('clip')
                await startClipRecording(3000)
              }}
            >
              Record 3s Clip
            </button>
            {clipUrl && (
              <button
                className="parchment-btn"
                id="btnDownloadClip"
                type="button"
                onClick={() => {
                  const a = document.createElement('a')
                  a.download = `sandlab-v30-clip-${getUtcDateStr()}.webm`
                  a.href = clipUrl
                  a.click()
                }}
              >
                Download WebM
              </button>
            )}
            <button
              className="parchment-btn"
              id="btnCopySeed"
              type="button"
              onClick={() => {
                if (eng && navigator.clipboard) {
                  const url = `${window.location.href.split('#')[0]}#sandlab=${eng.encodeSeed()}`
                  navigator.clipboard.writeText(url).catch(() => {})
                }
              }}
            >
              Copy Seed URL
            </button>
          </div>
          <div className="compat-note" id="shareCompatNote">
            WebM moving clips play natively in Chrome, Firefox &amp; Edge. On Safari/iOS, download the 1200×675
            Parchment Trophy PNG or share the Restorable Contraption Seed URL (visitor Codex saves are never
            overwritten).
          </div>
        </div>
      </div>

      {/* DAILY STORY CHALLENGE VICTORY / RETRY PARCHMENT OVERLAY */}
      <div id="puzzleResultOverlay" className={resultModal.open ? 'open' : ''} role="dialog" aria-modal="true">
        <div className="share-sheet" style={{ maxWidth: 440, textAlign: 'center' }}>
          <div className="trophy-stars" id="resultStars">
            {resultModal.stars}
          </div>
          <h2 className="book-title" id="resultHeading" style={{ fontSize: 21 }}>
            {resultModal.heading}
          </h2>
          <div id="resultSummary" style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>
            {resultModal.summary}
          </div>
          {resultModal.won && (
            <div className="emoji-box" id="resultEmoji" style={{ textAlign: 'left' }}>
              {resultModal.emoji}
            </div>
          )}
          <div className="share-actions" style={{ justifyContent: 'center' }}>
            {resultModal.won && (
              <button className="parchment-btn primary" id="btnResultShare" type="button" onClick={() => openShareModal('card')}>
                Trophy &amp; 3s Clip
              </button>
            )}
            {resultModal.won && (
              <button
                className="parchment-btn"
                id="btnResultNext"
                type="button"
                onClick={() => {
                  if (!eng) return
                  setResultModal((prev) => ({ ...prev, open: false }))
                  eng.loadDailyPuzzle((eng.puzzleIdx + 1) % PUZZLES.length)
                  updateSeedHash(eng)
                  bump()
                }}
              >
                Next Story →
              </button>
            )}
            <button
              className="parchment-btn"
              id="btnResultRetry"
              type="button"
              onClick={() => {
                if (!eng) return
                setResultModal((prev) => ({ ...prev, open: false }))
                eng.loadDailyPuzzle(eng.puzzleIdx)
                updateSeedHash(eng)
                bump()
              }}
            >
              Retry
            </button>
            <button
              className="parchment-btn"
              id="btnResultClose"
              type="button"
              onClick={() => setResultModal((prev) => ({ ...prev, open: false }))}
            >
              Inspect
            </button>
          </div>
        </div>
      </div>
      </div>

      {/* BELOW-THE-FOLD WARM-PARCHMENT STUDIO FIELD NOTES & DIRECTORY COMPANION (ZERO-JS STATIC HTML!) */}
      <section
        className="v30-companion"
        id="studioCompanion"
        aria-label={includeDailyTelemetryNotes ? 'Daily Alchemy Stories Companion' : 'Sandlab 3.0 Studio Field Notes and Directory'}
      >
        <div className="v30-companion-inner">
          <div className="v30-companion-head">
            <div>
              <p className="v30-companion-kicker">
                {includeDailyTelemetryNotes ? 'Sandlab 3.0 · Daily Alchemy Stories' : 'Sandlab 3.0 · Studio Field Notes & Library'}
              </p>
              <h2 className="v30-companion-title">
                {includeDailyTelemetryNotes
                  ? 'Five Handcrafted Physics Contraption Stories'
                  : "Inside the Alchemist's Glass Terrarium"}
              </h2>
            </div>
            <div className="v30-companion-actions">
              <a href="#studioTop" className="v30-comp-btn v30-comp-btn--primary">
                Back to Canvas
              </a>
              {includeDailyTelemetryNotes ? (
                <Link href="/puzzles" className="v30-comp-btn">
                  Hints &amp; Engineering Notes
                </Link>
              ) : (
                <Link href="/daily" className="v30-comp-btn">
                  Play 5 Daily Stories
                </Link>
              )}
            </div>
          </div>

          {!includeDailyTelemetryNotes ? (
            <>
              <div className="v30-companion-prose">
                <p>
                  <strong>Sandlab 3.0</strong> is an independent browser-based falling-sand and emergent alchemy studio
                  framed inside an antique brass glass terrarium. Every square pixel on the grid follows local
                  cellular-automata physics across <strong>44 interactive specimens</strong> and five interconnected
                  ecosystems: Primal minerals and fluids, Sky atmospheric and cryogenic weather, Living botanical
                  sanctuaries, Volt source-rooted electrical and optical circuits, and high-energy Alchemy reactions.
                  Everything runs locally on a standard HTML5 2D canvas with zero downloads, zero user accounts, and no
                  WebGPU driver requirement on desktop or mobile browsers.
                </p>
                <p>
                  Above the fold, the full-bleed workbench lets you explore <strong>three self-sustaining living dioramas</strong>{' '}
                  — the <em>Volcano Weather Terrarium</em> (where molten magma boils lake water into steam, clouds, and
                  nourishing rain), the <em>Optics &amp; Fuse Lab</em> (combining chromatic prism splitting and
                  forty-five-degree gold mirrors), and the <em>Firefly Glass Sanctuary</em> (inhabited by tunneling ants,
                  climbing vines, blooming flowers, and glowing fireflies). Switch to the <strong>Discovery Lab</strong>{' '}
                  to begin with just six Primal starter vials — Sand, Water, Fire, Stone, Soil, and Oil — and chain real
                  physical reactions until all 44 specimens are logged in your illustrated Alchemist&apos;s Codex.
                </p>
                <p>
                  Under the hood, Sandlab 3.0 pairs cellular rules with a coarse bounce-light grid, restrained emissive
                  bloom, and physical micro-particles. Electrical current is solved through a{' '}
                  <strong>source-rooted breadth-first search</strong> anchored strictly at active Batteries and Sparks so
                  circuits never suffer from phantom feedback loops when a copper wire is severed by Acid or explosions.
                  Optical Laser rays trace cleanly through transparent Glass, split into three chromatic beams inside a
                  Prism, and bounce cleanly off angled Metal and Gold mirrors. Every creation can be exported as a
                  1200×675 parchment Trophy PNG, captured as a 3-second WebM clip, or shared via a reload-safe RLE
                  Contraption Seed URL that protects every visitor&apos;s local Codex discoveries.
                </p>
              </div>

              <h3 className="v30-companion-sub">Explore the Sandlab Editorial Compendium</h3>
              <div className="v30-companion-grid">
                <Link href="/guide" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Player Handbook</span>
                  <strong>Field Guide &amp; 44-Specimen Ledger</strong>
                  <span>Complete chapter-by-chapter reference, controls, hotkeys, and starter discovery paths.</span>
                </Link>
                <Link href="/recipes" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Alchemy Matrix</span>
                  <strong>44-Element Reaction Compendium</strong>
                  <span>Every physical mechanism, multi-step emergence chain, and reaction formula across all 5 chapters.</span>
                </Link>
                <Link href="/puzzles" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Daily Engineering</span>
                  <strong>5 Daily Story Puzzles &amp; Hints</strong>
                  <span>Designer commentary, failure-mode physics, and progressive spoiler-free hints for Stories I–V.</span>
                </Link>
                <Link href="/daily" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Live Challenge</span>
                  <strong>Play Today&apos;s 5 Daily Stories</strong>
                  <span>Build heat shields, cloud kettles, acid canopies, laser mirrors, and magma dams for 3 stars.</span>
                </Link>
                <Link href="/materials" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Physics Data</span>
                  <strong>Materials Reference &amp; Tables</strong>
                  <span>Density tiers, contact-reaction odds, and hands-on laboratory experiments for classic elements.</span>
                </Link>
                <Link href="/learn" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Deep Dives</span>
                  <strong>Physics Simulation Articles</strong>
                  <span>Long-form essays on Margolus block rules, angle of repose, fluid pressure, and solver verification.</span>
                </Link>
                <Link href="/changelog" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Studio Log</span>
                  <strong>Changelog &amp; Stewardship Notes</strong>
                  <span>Dated engineering release history from July 2026 through Sandlab 3.0 and ongoing curation.</span>
                </Link>
                <Link href="/about" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Studio &amp; Policies</span>
                  <strong>About Sandlab &amp; Craftsmanship</strong>
                  <span>Meet independent creator Piousangel, editorial verification standards, and browser support notes.</span>
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="v30-companion-prose">
                <p>
                  <strong>Sandlab 3.0 Daily Alchemy Stories</strong> challenge you to engineer reliable physical
                  contraptions using a curated set of specimen vials. Each of the five handcrafted scenarios isolates a
                  real emergent mechanism in the cellular-automata engine and enforces strict anti-cheat integrity: the
                  All 44 sandbox key is locked, restricted vaults reject direct painting, and live diegetic gauges verify
                  sustained survival rather than momentary lucky frames.
                </p>
                <p>
                  Tackle all five chapters directly in the terrarium above: quench volcanic convection beneath a fragile
                  span in <strong>I · The Glass Crossing</strong>; boil water inside a conductive metal kettle to grow a
                  terrace meadow in <strong>II · The Dry Sanctuary</strong>; shield bare copper circuits from corrosive
                  acid drops in <strong>III · The Acid Vault</strong>; refract and reflect a coherent laser through a
                  sealed skylight in <strong>IV · The Sun Mirror</strong>; and flash-cool an active magma chute before it
                  reaches eighteen meadow blossoms in <strong>V · The Magma Dam</strong>.
                </p>
                <p>
                  Need a subtle nudge without spoiling the full build? Open our{' '}
                  <Link href="/puzzles">Daily Story Puzzles Engineering Commentary &amp; Spoiler-Free Hints</Link> or
                  review the underlying material interactions in the{' '}
                  <Link href="/recipes">44-Element Reaction Compendium</Link> and{' '}
                  <Link href="/guide">Sandlab 3.0 Field Guide</Link>.
                </p>
                <p>
                  <strong>Daily Progress &amp; Privacy Disclosure:</strong> Sandlab 3.0 stores your Alchemy Codex
                  discoveries and daily story stars directly in your browser&apos;s localStorage so your progress stays
                  private on your device. On legacy Spill puzzle routes, clearing a level sends the level and its
                  version, your moves, how long the run took, and a random player id alongside a shortened hash of your
                  IP address for rate limiting, while usage counters carry a random device id and every page sends one
                  empty request a day for the visitor count.
                </p>
              </div>

              <h3 className="v30-companion-sub">Continue Exploring Sandlab</h3>
              <div className="v30-companion-grid">
                <Link href="/" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Live Terrarium</span>
                  <strong>Open Sandlab 3.0 Workbench</strong>
                  <span>Return to the 3 living dioramas and the 6-to-44 Discovery Lab sandbox.</span>
                </Link>
                <Link href="/puzzles" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Spoiler-Free Guide</span>
                  <strong>Daily Puzzle Commentary &amp; Hints</strong>
                  <span>Expandable hints and failure-mode breakdowns for all 5 Daily Alchemy Stories.</span>
                </Link>
                <Link href="/recipes" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Alchemy Matrix</span>
                  <strong>44-Element Reaction Compendium</strong>
                  <span>Inspect exact physical rules for heat, acid, electrical circuits, prisms, and cryo cooling.</span>
                </Link>
                <Link href="/guide" className="v30-comp-card">
                  <span className="v30-comp-card-kicker">Player Handbook</span>
                  <strong>Field Guide &amp; Controls</strong>
                  <span>Full specimen ledger, keyboard shortcuts, and trophy sharing reference.</span>
                </Link>
              </div>
            </>
          )}

          <nav className="v30-companion-links" aria-label="Full Studio Directory">
            <Link href="/">Terrarium</Link>
            <Link href="/daily">Daily Stories</Link>
            <Link href="/guide">Field Guide</Link>
            <Link href="/recipes">Recipes</Link>
            <Link href="/puzzles">Puzzles</Link>
            <Link href="/materials">Materials</Link>
            <Link href="/learn">Learn</Link>
            <Link href="/changelog">Changelog</Link>
            <Link href="/about">About</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </nav>
        </div>
      </section>
    </main>
  )
}
