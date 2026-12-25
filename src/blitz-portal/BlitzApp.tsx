import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildArenaGrid,
  createDailyArena,
  getArenaById,
  HANDCRAFTED_ARENAS,
  type BlitzArenaMeta,
} from '../lib/blitz/arenas'
import { BlitzAudio } from '../lib/blitz/audio'
import { getBiomePalette } from '../lib/blitz/biomes'
import {
  BLITZ_H,
  BLITZ_W,
  BlitzEngine,
  computeStars,
  type BlitzStats,
  type PlacedDrop,
} from '../lib/blitz/engine'
import { TOOL_BY_ID, type TriggerToolId } from '../lib/blitz/materials'
import { BlitzRenderer, computeStageRect } from '../lib/blitz/renderer'
import { loadProgress, recordArenaRun, saveProgress, type BlitzProgress } from '../lib/blitz/storage'
import {
  decodeChallengeCode,
  decodeShareQuery,
  encodeChallengeCode,
  encodeShareQuery,
} from '../lib/blitz/url'

type Phase = 'plan' | 'running' | 'finished'

export interface BlitzAppProps {
  /** Portal mode disables external URLs and uses portal-safe challenge codes. */
  portalMode?: boolean
}

function BrandEmblem() {
  return (
    <svg className="brand-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M13.5 2L5.5 13h5.2L9.5 22l9-11.5h-5.3L13.5 2z"
        fill="url(#blitzBoltGrad)"
        stroke="#2a1204"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="blitzBoltGrad" x1="5" y1="2" x2="18" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff3a8" />
          <stop offset="55%" stopColor="#ffb82e" />
          <stop offset="100%" stopColor="#ff5e1a" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function StarSvg({ filled, size = 18 }: { filled: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`star-svg ${filled ? 'filled' : 'empty'}`}
    >
      <path
        d="M12 2.4l2.82 5.72 6.31.92-4.57 4.45 1.08 6.29L12 16.81 6.36 19.78l1.08-6.29L2.87 9.04l6.31-.92L12 2.4z"
        fill={filled ? '#ffd84d' : 'rgba(255, 255, 255, 0.14)'}
        stroke={filled ? '#fff6bd' : 'rgba(255, 255, 255, 0.36)'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ToolIcon({ tool }: { tool: TriggerToolId }) {
  switch (tool) {
    case 'fire':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12.4 2.5c.4 3.4-2 5.4-2 8.1 0 1.4.9 2.4 2.1 2.4 1.5 0 2.5-1.5 2.5-3.4 2.3 1.7 3.8 4.2 3.8 6.9a6.8 6.8 0 1 1-13.6 0c0-4.4 3-7.6 7.2-14z"
            fill="#ff8a24"
            stroke="#ffe88a"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M12 13.5c1.5 1.2 2.4 2.4 2.4 3.9a2.4 2.4 0 1 1-4.8 0c0-1.5.9-2.7 2.4-3.9z"
            fill="#fff5b8"
          />
        </svg>
      )
    case 'bomb':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="11" cy="14" r="6.8" fill="#2a2433" stroke="#ff6b78" strokeWidth="1.7" />
          <path d="M14.8 8.2l1.8-1.8M15.6 5.6c1.5-1.4 3.6-1.4 4.4-.2" stroke="#ffd866" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="20" cy="5.4" r="1.9" fill="#ffe680" />
          <path d="M8.2 12.2a3.3 3.3 0 0 1 3-2.1" stroke="#ff9aa4" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'acid':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M9.5 3.5h5M10.5 3.5v4.8L5.8 16.5A3 3 0 0 0 8.4 21h7.2a3 3 0 0 0 2.6-4.5l-4.7-8.2V3.5"
            stroke="#cfff8c"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 15.2h9l1.2 2.1a1.7 1.7 0 0 1-1.5 2.5H7.8a1.7 1.7 0 0 1-1.5-2.5l1.2-2.1z"
            fill="#8cff2e"
          />
          <circle cx="11" cy="17.5" r="1" fill="#ecffcf" />
          <circle cx="14.2" cy="16.8" r="0.8" fill="#ecffcf" />
        </svg>
      )
    case 'lava':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.2C8.6 8 5.5 11.4 5.5 15a6.5 6.5 0 1 0 13 0c0-3.6-3.1-7-6.5-11.8z"
            fill="#ff5a14"
            stroke="#ffd280"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M9.2 15.6c.4 1.6 1.8 2.6 3.5 2.3"
            stroke="#fff3b0"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      )
    case 'water':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.2C8.8 7.8 6 11.2 6 14.8a6 6 0 1 0 12 0c0-3.6-2.8-7-6-11.6z"
            fill="#3284f0"
            stroke="#a8dcff"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M9.2 15.4a2.8 2.8 0 0 0 2.8 2.4" stroke="#e0f4ff" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
  }
}

function RestartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"
        stroke="#f5f7fb"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 4.5V9H9"
        stroke="#ffe066"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function SoundIcon({ muted }: { muted: boolean }) {
  return muted ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 5L6 9H3v6h3l5 4V5z"
        stroke="#f5f7fb"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21 9l-6 6M15 9l6 6" stroke="#ff6b6b" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 5L6 9H3v6h3l5 4V5z"
        stroke="#f5f7fb"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.5a9.5 9.5 0 0 1 0 13"
        stroke="#ffe066"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ChevronDownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="#f5f7fb" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export default function BlitzApp({ portalMode = true }: BlitzAppProps) {
  const dailyArena = useMemo(() => createDailyArena(), [])
  const allArenas = useMemo<readonly BlitzArenaMeta[]>(
    () => [dailyArena, ...HANDCRAFTED_ARENAS],
    [dailyArena],
  )

  const [progress, setProgress] = useState<BlitzProgress>(() => loadProgress())
  const [arena, setArena] = useState<BlitzArenaMeta>(() => HANDCRAFTED_ARENAS[0])
  const [phase, setPhase] = useState<Phase>('plan')
  const [selectedTool, setSelectedTool] = useState<TriggerToolId>(() => HANDCRAFTED_ARENAS[0].tools[0])
  const [drops, setDrops] = useState<PlacedDrop[]>([])
  const [stats, setStats] = useState<BlitzStats | null>(null)
  const [displayScore, setDisplayScore] = useState(0)
  const [liveStars, setLiveStars] = useState<0 | 1 | 2 | 3>(0)
  const [poppedStar, setPoppedStar] = useState<number>(0)
  const [isNewBest, setIsNewBest] = useState(false)
  const [replayTargetScore, setReplayTargetScore] = useState<number | null>(null)
  const [isReplayRun, setIsReplayRun] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [shareMsg, setShareMsg] = useState<string | null>(null)
  const [codeInput, setCodeInput] = useState('')
  const [codeError, setCodeError] = useState<string | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<BlitzEngine | null>(null)
  const rendererRef = useRef<BlitzRenderer | null>(null)
  const audioRef = useRef<BlitzAudio | null>(null)
  const hoverRef = useRef<{ x: number; y: number; tool: TriggerToolId } | null>(null)
  const phaseRef = useRef<Phase>('plan')
  const dropsRef = useRef<PlacedDrop[]>([])
  const arenaRef = useRef<BlitzArenaMeta>(arena)
  const progressRef = useRef<BlitzProgress>(progress)
  const reducedMotionRef = useRef(false)
  const recordedRunRef = useRef(false)
  const liveStarsRef = useRef<0 | 1 | 2 | 3>(0)

  phaseRef.current = phase
  dropsRef.current = drops
  arenaRef.current = arena
  progressRef.current = progress

  // Sync audio mute state
  useEffect(() => {
    if (!audioRef.current) audioRef.current = new BlitzAudio()
    audioRef.current.muted = progress.muted
  }, [progress.muted])

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionRef.current = mq.matches
    const onChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches
    }
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  // Keep full-bleed canvas crisp at native DPR across desktop & mobile resize
  useEffect(() => {
    const syncSize = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(320, Math.round(window.innerWidth * dpr))
      const h = Math.max(240, Math.round(window.innerHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
    }
    syncSize()
    window.addEventListener('resize', syncSize)
    window.addEventListener('orientationchange', syncSize)
    return () => {
      window.removeEventListener('resize', syncSize)
      window.removeEventListener('orientationchange', syncSize)
    }
  }, [])

  const loadArena = useCallback(
    (
      nextArena: BlitzArenaMeta,
      opts?: { autoReplayDrops?: PlacedDrop[]; targetScore?: number | null; keepDrops?: boolean },
    ) => {
      if (!engineRef.current) engineRef.current = new BlitzEngine()
      const grid = buildArenaGrid(nextArena)
      engineRef.current.resetFromGrid(grid, nextArena.seed)
      rendererRef.current?.resetVfx()

      setArena(nextArena)
      setSelectedTool(nextArena.tools[0])
      setShareMsg(null)
      setIsNewBest(false)
      setLiveStars(0)
      setPoppedStar(0)
      liveStarsRef.current = 0
      recordedRunRef.current = false

      const allowedTools = new Set<TriggerToolId>(nextArena.tools)
      const validReplayDrops = opts?.autoReplayDrops
        ?.filter((d) => allowedTools.has(d.tool))
        .slice(0, nextArena.dropBudget)

      if (validReplayDrops && validReplayDrops.length > 0) {
        setDrops(validReplayDrops)
        setIsReplayRun(true)
        setReplayTargetScore(opts?.targetScore ?? null)
        engineRef.current.applyDrops(validReplayDrops)
        setPhase('running')
      } else {
        setDrops((prev) => (opts?.keepDrops ? prev : []))
        setIsReplayRun(false)
        setReplayTargetScore(opts?.targetScore ?? null)
        setPhase('plan')
      }
      setStats(engineRef.current.getStats())
      setDisplayScore(0)
    },
    [],
  )

  // Initial mount + URL ?blitz=<seed>&drops=<encoded> auto-replay support
  useEffect(() => {
    engineRef.current = new BlitzEngine()
    rendererRef.current = new BlitzRenderer()
    audioRef.current = new BlitzAudio()
    audioRef.current.muted = progressRef.current.muted

    const shared = typeof window !== 'undefined' ? decodeShareQuery(window.location.search) : null
    if (shared) {
      const targetArena = getArenaById(shared.arenaId)
      loadArena(targetArena, {
        autoReplayDrops: shared.drops,
        targetScore: shared.targetScore ?? null,
      })
    } else {
      loadArena(HANDCRAFTED_ARENAS[0])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startIgnite = useCallback((customDrops?: PlacedDrop[]) => {
    const engine = engineRef.current
    const activeDrops = customDrops ?? dropsRef.current
    if (!engine || activeDrops.length === 0 || phaseRef.current !== 'plan') return
    recordedRunRef.current = false
    liveStarsRef.current = 0
    setLiveStars(0)
    setPoppedStar(0)
    engine.applyDrops(activeDrops)
    audioRef.current?.playBoom(1.15)
    setPhase('running')
    setStats(engine.getStats())
  }, [])

  const instantRetry = useCallback(() => {
    loadArena(arenaRef.current, { targetScore: replayTargetScore })
  }, [loadArena, replayTargetScore])

  const remixReplay = useCallback(() => {
    loadArena(arenaRef.current, { targetScore: replayTargetScore })
  }, [loadArena, replayTargetScore])

  const goNextArena = useCallback(() => {
    const idx = HANDCRAFTED_ARENAS.findIndex((a) => a.id === arenaRef.current.id)
    const next = idx >= 0 ? HANDCRAFTED_ARENAS[(idx + 1) % HANDCRAFTED_ARENAS.length] : HANDCRAFTED_ARENAS[0]
    loadArena(next)
  }, [loadArena])

  // Keyboard shortcuts: R = 0.2s instant restart, Space/Enter = IGNITE, 1-4 = tool select
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const key = e.key.toLowerCase()
      if (key === 'r') {
        e.preventDefault()
        instantRetry()
      } else if ((key === ' ' || key === 'enter') && phaseRef.current === 'plan' && dropsRef.current.length > 0) {
        e.preventDefault()
        startIgnite()
      } else if (key >= '1' && key <= '4') {
        const idx = Number(key) - 1
        const tool = arenaRef.current.tools[idx]
        if (tool) setSelectedTool(tool)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [instantRetry, startIgnite])

  // Main 60Hz simulation & full-bleed render loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let accumulator = 0
    const STEP_MS = 1000 / 60

    const loop = (now: number) => {
      const dt = Math.min(50, now - lastTime)
      lastTime = now

      const engine = engineRef.current
      const renderer = rendererRef.current
      const canvas = canvasRef.current

      if (engine && phaseRef.current === 'running') {
        accumulator += dt
        let stepped = false
        while (accumulator >= STEP_MS && !engine.finished) {
          engine.step()
          accumulator -= STEP_MS
          stepped = true

          const ev = engine.stepEvents
          if (ev.explosions > 0) audioRef.current?.playBoom(1 + Math.min(0.45, ev.explosions * 0.1))
          if (ev.ignitions > 0) audioRef.current?.playIgnite()
          if (ev.acidHiss > 0) audioRef.current?.playAcidHiss()
          if (ev.comboUp > 1) audioRef.current?.playCombo(ev.comboUp)
        }

        if (stepped) {
          const nextStats = engine.getStats()
          setStats(nextStats)
          setDisplayScore((prev) =>
            prev < nextStats.score
              ? Math.min(nextStats.score, prev + Math.max(180, Math.ceil((nextStats.score - prev) * 0.38)))
              : nextStats.score,
          )

          // Live 1★ / 2★ / 3★ star-threshold pop & golden spark celebration
          const curStars = computeStars(nextStats.score, arenaRef.current.stars)
          if (curStars > liveStarsRef.current) {
            for (let s = (liveStarsRef.current + 1) as 1 | 2 | 3; s <= curStars; s = (s + 1) as 1 | 2 | 3) {
              audioRef.current?.playStar(s)
              renderer?.triggerStarUnlock(s, reducedMotionRef.current)
            }
            liveStarsRef.current = curStars
            setLiveStars(curStars)
            setPoppedStar(curStars)
          }

          if (nextStats.finished && !recordedRunRef.current) {
            recordedRunRef.current = true
            setDisplayScore(nextStats.score)
            setPhase('finished')
            const earnedStars = computeStars(nextStats.score, arenaRef.current.stars)
            audioRef.current?.playFinish(earnedStars)
            if (!isReplayRun) {
              const { next, isNewBest: nb } = recordArenaRun(
                progressRef.current,
                arenaRef.current.id,
                nextStats.score,
                earnedStars,
                nextStats.destructionPct,
              )
              progressRef.current = next
              setProgress(next)
              setIsNewBest(nb)
              saveProgress(next)
            }
          }
        }
      }

      if (engine && renderer && canvas) {
        renderer.render(canvas, engine, {
          phase: phaseRef.current,
          biome: arenaRef.current.biome,
          sweetSpot: arenaRef.current.sweetSpot,
          showSweetSpot:
            phaseRef.current === 'plan' &&
            dropsRef.current.length < arenaRef.current.dropBudget &&
            !dropsRef.current.some(
              (d) =>
                Math.hypot(d.x - arenaRef.current.sweetSpot.x, d.y - arenaRef.current.sweetSpot.y) < 28,
            ),
          drops: dropsRef.current,
          hover: phaseRef.current === 'plan' ? hoverRef.current : null,
          reducedMotion: reducedMotionRef.current,
          nowMs: now,
          dtScale: dt / STEP_MS,
        })
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [isReplayRun])

  const toGridCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget
    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / Math.max(1, rect.width)
    const scaleY = canvas.height / Math.max(1, rect.height)
    const px = (e.clientX - rect.left) * scaleX
    const py = (e.clientY - rect.top) * scaleY
    const stage = computeStageRect(canvas.width, canvas.height)
    const gx = ((px - stage.x) / Math.max(1, stage.w)) * BLITZ_W
    const gy = ((py - stage.y) / Math.max(1, stage.h)) * BLITZ_H
    return {
      x: Math.round(Math.max(4, Math.min(BLITZ_W - 5, gx))),
      y: Math.round(Math.max(4, Math.min(BLITZ_H - 5, gy))),
    }
  }

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'plan') return
    const { x, y } = toGridCoords(e)
    // Right-click or tapping directly on an existing drop removes it
    const existingIdx = drops.findIndex((d) => Math.hypot(d.x - x, d.y - y) <= 13)
    if (e.button === 2 || existingIdx >= 0) {
      if (existingIdx >= 0) {
        setDrops((prev) => prev.filter((_, i) => i !== existingIdx))
      }
      return
    }
    if (drops.length >= arena.dropBudget) return
    const nextDrops = [...drops, { tool: selectedTool, x, y }]
    setDrops(nextDrops)
    audioRef.current?.playPlace()

    if (progress.instantDrop && nextDrops.length >= arena.dropBudget) {
      dropsRef.current = nextDrops
      startIgnite(nextDrops)
    }
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'plan') {
      hoverRef.current = null
      return
    }
    const { x, y } = toGridCoords(e)
    hoverRef.current = { x, y, tool: selectedTool }
  }

  const handleCopyShare = async () => {
    const score = stats?.score ?? 0
    const payload = { arenaId: arena.id, drops, targetScore: score }
    const text = portalMode
      ? encodeChallengeCode(payload)
      : `${window.location.pathname}${encodeShareQuery(payload)}`
    try {
      await navigator.clipboard?.writeText(text)
      setShareMsg(portalMode ? `Challenge Code copied: ${text}` : `Replay link copied: ${text}`)
    } catch {
      setShareMsg(portalMode ? `Code: ${text}` : `Query: ${text}`)
    }
  }

  const handleLoadCode = () => {
    const parsed = decodeChallengeCode(codeInput)
    if (!parsed) {
      setCodeError('Invalid code. Example: BLITZ:powder-keep:0.4a.2f')
      return
    }
    setCodeError(null)
    setPickerOpen(false)
    setCodeInput('')
    const targetArena = getArenaById(parsed.arenaId)
    loadArena(targetArena, {
      autoReplayDrops: parsed.drops,
      targetScore: parsed.targetScore ?? null,
    })
  }

  const toggleMute = () => {
    const next = { ...progressRef.current, muted: !progressRef.current.muted }
    progressRef.current = next
    setProgress(next)
    saveProgress(next)
  }

  const toggleInstantDrop = () => {
    const next = { ...progressRef.current, instantDrop: !progressRef.current.instantDrop }
    progressRef.current = next
    setProgress(next)
    saveProgress(next)
  }

  const timeLeft = stats?.timeLeftSec ?? 15
  const combo = stats?.combo ?? 1
  const destructionPct = stats?.destructionPct ?? 0
  const liveScore = stats?.score ?? 0
  const starsEarned = computeStars(liveScore, arena.stars)
  const maxStarScore = arena.stars[2]
  const starProgressPct = Math.min(100, (liveScore / Math.max(1, maxStarScore)) * 100)
  const star1Pct = Math.round((arena.stars[0] / maxStarScore) * 100)
  const star2Pct = Math.round((arena.stars[1] / maxStarScore) * 100)
  const record = progress.records[arena.id]
  const biomePalette = getBiomePalette(arena.biome)
  const comboTier = combo >= 8 ? 'inferno' : combo >= 4 ? 'hot' : combo >= 2 ? 'warm' : 'idle'

  return (
    <div
      className="blitz-shell"
      data-phase={phase}
      data-arena={arena.id}
      data-biome={arena.biome}
      style={{ '--biome-accent': biomePalette.accent } as React.CSSProperties}
    >
      {/* ── 100% Full-Bleed Atmospheric Gameplay Canvas ── */}
      <canvas
        ref={canvasRef}
        className={`blitz-canvas ${phase === 'running' ? 'running' : ''}`}
        data-testid="blitz-canvas"
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerLeave={() => {
          hoverRef.current = null
        }}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* ── Floating Translucent Glass Arcade Top HUD ── */}
      <header className="arcade-hud-top">
        <div className="hud-cluster hud-left">
          <div className="brand-emblem">
            <BrandEmblem />
            <span className="brand-wordmark">
              <span className="brand-sand">SANDLAB</span>
              <span className="brand-blitz">BLITZ</span>
            </span>
          </div>

          <button
            type="button"
            className="arena-pill"
            onClick={() => setPickerOpen(true)}
            aria-label="Choose Arena"
            data-testid="arena-picker-btn"
          >
            <span className="arena-biome-dot" />
            <span className="arena-num">{arena.isDaily ? 'DAILY' : `#${arena.index}`}</span>
            <span className="arena-name">{arena.title}</span>
            <ChevronDownIcon />
          </button>
        </div>

        <div className="hud-cluster hud-center">
          {/* Neon Gold Score + Live 3★ Star Gauge */}
          <div className="score-gauge-pill" data-testid="star-progress">
            <div className="score-row">
              <span className="score-val" data-testid="hud-score">
                {displayScore.toLocaleString()}
              </span>
              <span className="clear-chip" data-testid="hud-pct">
                {destructionPct}%
              </span>
            </div>
            <div className="star-bar-wrap">
              <div className="star-bar-track">
                <div className="star-bar-fill" style={{ width: `${starProgressPct.toFixed(1)}%` }} />
              </div>
              <span
                className={`star-marker ${liveStars >= 1 ? 'earned' : ''} ${poppedStar === 1 ? 'pop' : ''}`}
                style={{ left: `${star1Pct}%` }}
                data-testid="star-marker-1"
              >
                <StarSvg filled={liveStars >= 1} size={15} />
              </span>
              <span
                className={`star-marker ${liveStars >= 2 ? 'earned' : ''} ${poppedStar === 2 ? 'pop' : ''}`}
                style={{ left: `${star2Pct}%` }}
                data-testid="star-marker-2"
              >
                <StarSvg filled={liveStars >= 2} size={15} />
              </span>
              <span
                className={`star-marker star-marker-end ${liveStars >= 3 ? 'earned' : ''} ${poppedStar === 3 ? 'pop' : ''}`}
                style={{ left: '100%' }}
                data-testid="star-marker-3"
              >
                <StarSvg filled={liveStars >= 3} size={16} />
              </span>
            </div>
          </div>

          {/* 15.0s Countdown Pill */}
          <div className={`timer-pill ${phase === 'running' && timeLeft <= 3 ? 'urgent' : ''}`}>
            <span className="timer-val" data-testid="hud-timer">
              {timeLeft.toFixed(1)}s
            </span>
          </div>

          {/* Blazing Combo Pill */}
          <div className={`combo-pill tier-${comboTier}`}>
            <span className="combo-val" data-testid="hud-combo">
              ×{combo}
            </span>
            <div className="combo-meter">
              <div
                className="combo-meter-fill"
                style={{ width: `${Math.round((stats?.comboEnergy ?? 0) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="hud-cluster hud-right">
          <button
            type="button"
            className="circle-btn"
            onClick={instantRetry}
            title="Instant Restart (R)"
            aria-label="Restart Arena"
            data-testid="restart-btn"
          >
            <RestartIcon />
            <span className="key-cap">R</span>
          </button>
          <button
            type="button"
            className="circle-btn"
            onClick={toggleMute}
            aria-label={progress.muted ? 'Unmute Sound' : 'Mute Sound'}
            data-testid="mute-btn"
          >
            <SoundIcon muted={progress.muted} />
          </button>
        </div>
      </header>

      {/* ── Sleek Challenge / Replay Floating Banner (only shown for replay/target runs, zero text wall!) ── */}
      {isReplayRun ? (
        <div className="floating-banner" data-testid="replay-banner">
          <span>
            Replay{replayTargetScore ? ` · Target ${replayTargetScore.toLocaleString()}` : ''}
          </span>
          <button
            type="button"
            className="banner-cta"
            onClick={remixReplay}
            data-testid="remix-btn"
          >
            Beat This Score
          </button>
        </div>
      ) : phase === 'plan' && replayTargetScore ? (
        <div className="floating-banner" data-testid="target-banner">
          <span>Target: {replayTargetScore.toLocaleString()}</span>
        </div>
      ) : null}

      {/* ── Bottom Floating Elemental Trigger Dock ── */}
      <footer className="arcade-dock-wrap">
        <div className="arcade-dock">
          <div className="dock-tools" role="toolbar" aria-label="Trigger tools">
            {arena.tools.map((toolId, idx) => {
              const t = TOOL_BY_ID[toolId]
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`trigger-card ${selectedTool === t.id ? 'active' : ''}`}
                  style={
                    {
                      '--tool-color': t.color,
                      '--tool-accent': t.accent,
                    } as React.CSSProperties
                  }
                  onClick={() => setSelectedTool(t.id)}
                  disabled={phase !== 'plan'}
                  data-testid={`tool-${t.id}`}
                >
                  <span className="trigger-key">{idx + 1}</span>
                  <span className="trigger-icon">
                    <ToolIcon tool={t.id} />
                  </span>
                  <span className="trigger-label">{t.shortLabel}</span>
                </button>
              )
            })}
          </div>

          <div className="dock-divider" aria-hidden="true" />

          <div className="dock-controls">
            <div className="drops-pips" data-testid="drops-counter" aria-label={`Drops ${drops.length} of ${arena.dropBudget}`}>
              <div className="pip-row">
                {Array.from({ length: arena.dropBudget }, (_, i) => {
                  const placed = i < drops.length
                  return <span key={i} className={`drop-pip ${placed ? 'used' : 'ready'}`} />
                })}
              </div>
              <span className="pip-text">
                {drops.length}/{arena.dropBudget}
              </span>
            </div>

            <button
              type="button"
              className={`instant-chip ${progress.instantDrop ? 'on' : ''}`}
              onClick={toggleInstantDrop}
              title="Auto-ignite as soon as final drop is placed"
            >
              Auto: {progress.instantDrop ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              className={`ignite-cta ${phase === 'plan' && drops.length > 0 ? 'armed' : ''}`}
              disabled={phase !== 'plan' || drops.length === 0}
              onClick={() => startIgnite()}
              data-testid="ignite-btn"
            >
              IGNITE!
            </button>
          </div>
        </div>
      </footer>

      {/* ── Viewport-Level Arcade Victory / Result Modal ── */}
      {phase === 'finished' && stats && (
        <div className="overlay-backdrop" data-testid="result-overlay">
          <div className={`result-card stars-${starsEarned}`} data-testid="result-card">
            <div className="result-ribbon">
              {starsEarned === 3
                ? '3-STAR DOMINION!'
                : isReplayRun
                  ? 'REPLAY COMPLETE'
                  : replayTargetScore && stats.score > replayTargetScore
                    ? 'TARGET SMASHED!'
                    : isNewBest
                      ? 'NEW PERSONAL BEST!'
                      : '15S CHAIN COMPLETE'}
            </div>

            <div className="result-stars-hero" aria-label={`${starsEarned} of 3 stars`}>
              {[1, 2, 3].map((idx) => (
                <span key={idx} className={`hero-star ${starsEarned >= idx ? 'lit' : 'dim'} delay-${idx}`}>
                  <StarSvg filled={starsEarned >= idx} size={42} />
                </span>
              ))}
            </div>

            <h2 className="result-title">{arena.title}</h2>
            <p className="result-sub">
              {record && !isNewBest
                ? `Best Record: ${record.bestScore.toLocaleString()}`
                : `${stats.explosions} Chain Detonations`}
            </p>

            <div className="result-grid">
              <div className="result-metric highlight">
                <div className="result-metric-label">Score</div>
                <div className="result-metric-val gold" data-testid="result-score">
                  {stats.score.toLocaleString()}
                </div>
              </div>
              <div className="result-metric">
                <div className="result-metric-label">Cleared</div>
                <div className="result-metric-val">{stats.destructionPct}%</div>
              </div>
              <div className="result-metric">
                <div className="result-metric-label">Max Chain</div>
                <div className="result-metric-val ember">×{stats.maxCombo}</div>
              </div>
            </div>

            <div className="result-actions">
              <button
                type="button"
                className="btn-arcade-primary"
                onClick={isReplayRun ? remixReplay : goNextArena}
                data-testid={isReplayRun ? 'result-retry-btn' : 'result-next-btn'}
              >
                {isReplayRun ? 'Beat This Score' : 'Next Arena'}
              </button>
              <button
                type="button"
                className="btn-arcade-secondary"
                onClick={instantRetry}
                data-testid={isReplayRun ? 'result-next-btn' : 'result-retry-btn'}
              >
                Retry (R)
              </button>
              <button
                type="button"
                className="btn-arcade-secondary"
                onClick={() =>
                  loadArena(arena, {
                    autoReplayDrops: drops,
                    targetScore: stats.score,
                  })
                }
                data-testid="result-replay-btn"
              >
                Watch Replay
              </button>
              <button
                type="button"
                className="btn-arcade-secondary"
                onClick={handleCopyShare}
                data-testid="result-share-btn"
              >
                {portalMode ? 'Challenge Code' : 'Copy Link'}
              </button>
            </div>

            {shareMsg && (
              <div className="share-toast" data-testid="share-toast">
                {shareMsg}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Viewport-Level Arena Selector & Challenge Code Loader ── */}
      {pickerOpen && (
        <div className="overlay-backdrop" onClick={() => setPickerOpen(false)}>
          <div className="picker-card" onClick={(e) => e.stopPropagation()} data-testid="arena-picker">
            <div className="picker-header">
              <h2 className="picker-title">Select Arena</h2>
              <button
                type="button"
                className="circle-btn"
                onClick={() => setPickerOpen(false)}
                aria-label="Close Arena Picker"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="code-row">
              <input
                type="text"
                className="code-input"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Paste Challenge Code (BLITZ:...)"
                aria-label="Challenge Code"
              />
              <button type="button" className="btn-arcade-primary compact" onClick={handleLoadCode}>
                Load
              </button>
            </div>
            {codeError && <div className="code-error">{codeError}</div>}

            <div className="picker-list">
              {allArenas.map((a) => {
                const rec = progress.records[a.id]
                const pal = getBiomePalette(a.biome)
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={`picker-item ${a.id === arena.id ? 'current' : ''}`}
                    style={{ '--item-accent': pal.accent } as React.CSSProperties}
                    onClick={() => {
                      setPickerOpen(false)
                      loadArena(a)
                    }}
                  >
                    <div className="picker-item-left">
                      <span className="picker-biome-bar" />
                      <div>
                        <div className="picker-item-title">
                          {a.isDaily ? 'DAILY · ' : `#${a.index} `}
                          {a.title}
                        </div>
                        <div className="picker-item-sub">{a.tagline}</div>
                      </div>
                    </div>
                    <div className="picker-item-right">
                      <div className="picker-stars">
                        {[1, 2, 3].map((s) => (
                          <StarSvg key={s} filled={(rec?.stars ?? 0) >= s} size={14} />
                        ))}
                      </div>
                      <div className="picker-score">
                        {rec ? rec.bestScore.toLocaleString() : `${a.dropBudget} drops`}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
