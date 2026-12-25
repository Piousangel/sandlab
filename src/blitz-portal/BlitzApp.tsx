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
  shouldBypassTitle,
} from '../lib/blitz/url'

type Phase = 'plan' | 'running' | 'finished'

export interface BlitzAppProps {
  /** Portal mode disables external URLs and uses portal-safe challenge codes. */
  portalMode?: boolean
}

function BrandEmblem({ size = 22 }: { size?: number }) {
  return (
    <svg className="brand-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="blitzBoltGrad" x1="5" y1="2" x2="18" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff8c4" />
          <stop offset="52%" stopColor="#ffc233" />
          <stop offset="100%" stopColor="#ff5514" />
        </linearGradient>
      </defs>
      <path
        d="M13.8 1.8L5.2 13.1h5.3L9.3 22.2l9.5-11.8h-5.4L13.8 1.8z"
        fill="url(#blitzBoltGrad)"
        stroke="#240d02"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function TitleCrestSvg() {
  return (
    <svg className="title-crest-bg" viewBox="0 0 420 210" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="crestGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff2a6" />
          <stop offset="45%" stopColor="#e5a232" />
          <stop offset="100%" stopColor="#7a4414" />
        </linearGradient>
        <linearGradient id="crestIron" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#463128" />
          <stop offset="52%" stopColor="#261816" />
          <stop offset="100%" stopColor="#140c0c" />
        </linearGradient>
        <linearGradient id="crestBolt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff7bf" />
          <stop offset="55%" stopColor="#ffb627" />
          <stop offset="100%" stopColor="#e84912" />
        </linearGradient>
      </defs>
      {/* Crossed decorative lightning blades behind shield */}
      <path
        d="M78 36L146 72L134 90L62 56L78 36ZM342 36L274 72L286 90L358 56L342 36Z"
        fill="url(#crestGold)"
        stroke="#1c0d06"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M60 144L132 114L142 132L76 164L60 144ZM360 144L288 114L278 132L344 164L360 144Z"
        fill="url(#crestGold)"
        stroke="#1c0d06"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Forged heraldic shield core */}
      <path
        d="M210 14L318 42V116C318 158 270 185 210 198C150 185 102 158 102 116V42L210 14Z"
        fill="url(#crestIron)"
        stroke="url(#crestGold)"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path
        d="M210 24L308 49V114C308 150 264 174 210 186C156 174 112 150 112 114V49L210 24Z"
        stroke="#140905"
        strokeWidth="3"
        fill="none"
      />
      {/* Crown emblem lightning gem at top of shield */}
      <path
        d="M213 28L194 55h12l-3 19 22-28h-12l0-18z"
        fill="url(#crestBolt)"
        stroke="#220c02"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Corner brass rivets */}
      <circle cx="122" cy="58" r="4.5" fill="url(#crestGold)" stroke="#1b0c05" strokeWidth="1.8" />
      <circle cx="298" cy="58" r="4.5" fill="url(#crestGold)" stroke="#1b0c05" strokeWidth="1.8" />
      <circle cx="122" cy="116" r="4" fill="url(#crestGold)" stroke="#1b0c05" strokeWidth="1.8" />
      <circle cx="298" cy="116" r="4" fill="url(#crestGold)" stroke="#1b0c05" strokeWidth="1.8" />
    </svg>
  )
}

function StarSvg({ filled, size = 18 }: { filled: boolean; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={`star-svg ${filled ? 'filled' : 'empty'}`}
    >
      <defs>
        <linearGradient id="starGoldTop" x1="14" y1="2" x2="14" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff8bd" />
          <stop offset="48%" stopColor="#ffd238" />
          <stop offset="100%" stopColor="#e87e0c" />
        </linearGradient>
        <linearGradient id="starEmptyGrad" x1="14" y1="2" x2="14" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#46352e" />
          <stop offset="100%" stopColor="#211614" />
        </linearGradient>
      </defs>
      {/* Outer beveled star body */}
      <path
        d="M14 2.4L17.4 9.3L25 10.4L19.5 15.8L20.8 23.4L14 19.8L7.2 23.4L8.5 15.8L3 10.4L10.6 9.3L14 2.4Z"
        fill={filled ? 'url(#starGoldTop)' : 'url(#starEmptyGrad)'}
        stroke={filled ? '#4d2204' : '#6e5240'}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Sculpted upper specular facet */}
      {filled && (
        <path
          d="M14 4.6L16.4 9.7L21.9 10.5L14 14.3L6.1 10.5L11.6 9.7L14 4.6Z"
          fill="rgba(255, 253, 224, 0.56)"
        />
      )}
    </svg>
  )
}

function PlayArrowIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6.5 4.2L20 12L6.5 19.8V4.2Z"
        fill="currentColor"
        stroke="#2a0f02"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function DailyCrownIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3.5 18L5.2 7.5L9.8 11.4L12 5.2L14.2 11.4L18.8 7.5L20.5 18H3.5Z"
        fill="#ffd859"
        stroke="#2c1204"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <rect x="4" y="18.2" width="16" height="2.8" rx="1" fill="#e89b24" stroke="#2c1204" strokeWidth="1.4" />
    </svg>
  )
}

function FlameTriggerIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12.6 2.2c.4 3.4-2.1 5.3-2.1 8.1 0 1.4.9 2.4 2.1 2.4 1.5 0 2.5-1.5 2.5-3.4 2.4 1.8 3.9 4.4 3.9 7.1a7 7 0 1 1-14 0c0-4.5 3.1-7.8 7.6-14.2z"
        fill="#fff6bf"
        stroke="#4a1602"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M12 13.6c1.5 1.2 2.4 2.4 2.4 3.9a2.4 2.4 0 1 1-4.8 0c0-1.5.9-2.7 2.4-3.9z"
        fill="#ff7a14"
      />
    </svg>
  )
}

function ToolIcon({ tool }: { tool: TriggerToolId }) {
  switch (tool) {
    case 'fire':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="iconFireG" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff4a8" />
              <stop offset="48%" stopColor="#ff941a" />
              <stop offset="100%" stopColor="#d9320c" />
            </linearGradient>
          </defs>
          <path
            d="M12.5 2.2c.4 3.4-2 5.4-2 8.1 0 1.4.9 2.4 2.1 2.4 1.5 0 2.6-1.5 2.6-3.4 2.3 1.7 3.9 4.3 3.9 7a7.1 7.1 0 1 1-14.2 0c0-4.5 3.1-7.8 7.6-14.1z"
            fill="url(#iconFireG)"
            stroke="#2a0a02"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M12 13.4c1.6 1.2 2.6 2.5 2.6 4.1a2.6 2.6 0 1 1-5.2 0c0-1.6 1-2.9 2.6-4.1z"
            fill="#fff8cc"
          />
        </svg>
      )
    case 'bomb':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="iconBombG" cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#6a5e78" />
              <stop offset="55%" stopColor="#2c2436" />
              <stop offset="100%" stopColor="#120d17" />
            </radialGradient>
          </defs>
          <rect x="9.3" y="6.2" width="4.4" height="3" rx="1" fill="#7a5e44" stroke="#180d08" strokeWidth="1.4" />
          <circle cx="11.2" cy="14.4" r="6.9" fill="url(#iconBombG)" stroke="#ff6b78" strokeWidth="1.7" />
          <path d="M13.2 6.8c1.5-2.1 3.9-2.8 5.8-1.6" stroke="#e6b25c" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M19.2 3.2l.8 1.9 2 .4-1.5 1.3.3 2-1.7-1-1.7 1 .3-2-1.5-1.3 2-.4.8-1.9z" fill="#fff080" />
          <path d="M7.6 12.6a3.6 3.6 0 0 1 3.4-2.3" stroke="#d8cce8" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    case 'acid':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M9 3.2h6M10.4 3.2v4.9L5.5 16.5A3.1 3.1 0 0 0 8.2 21h7.6a3.1 3.1 0 0 0 2.7-4.5l-4.9-8.4V3.2"
            fill="#142b1c"
            stroke="#cfff8c"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.3 14.8h9.4l1.2 2.2a1.8 1.8 0 0 1-1.6 2.7H7.7a1.8 1.8 0 0 1-1.6-2.7l1.2-2.2z"
            fill="#84ff24"
          />
          <circle cx="10.8" cy="17.3" r="1.2" fill="#f1ffd6" />
          <circle cx="14.4" cy="16.5" r="0.9" fill="#f1ffd6" />
        </svg>
      )
    case 'lava':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="iconLavaG" x1="12" y1="3" x2="12" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fff094" />
              <stop offset="48%" stopColor="#ff6814" />
              <stop offset="100%" stopColor="#b81e0a" />
            </linearGradient>
          </defs>
          <path
            d="M12 2.8C8.4 7.8 5.2 11.4 5.2 15.1a6.8 6.8 0 1 0 13.6 0c0-3.7-3.2-7.3-6.8-12.3z"
            fill="url(#iconLavaG)"
            stroke="#2a0a02"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M9.1 15.8c.5 1.7 2 2.7 3.8 2.3" stroke="#fff6b8" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      )
    case 'water':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="iconWaterG" x1="12" y1="3" x2="12" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c4ecff" />
              <stop offset="50%" stopColor="#3290f5" />
              <stop offset="100%" stopColor="#144aa8" />
            </linearGradient>
          </defs>
          <path
            d="M12 2.8C8.6 7.6 5.6 11.2 5.6 14.9a6.4 6.4 0 1 0 12.8 0c0-3.7-3-7.3-6.4-12.1z"
            fill="url(#iconWaterG)"
            stroke="#0b1f42"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M9 15.4a3 3 0 0 0 3 2.5" stroke="#eef8ff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
  }
}

function RestartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"
        stroke="#fff3d6"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 4.2V9.2H9.5"
        stroke="#ffd54d"
        strokeWidth="2.4"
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
        fill="#b8a898"
        stroke="#fff3d6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21 9l-6 6M15 9l6 6" stroke="#ff6666" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 5L6 9H3v6h3l5 4V5z"
        fill="#e2c99d"
        stroke="#fff3d6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.5a9.5 9.5 0 0 1 0 13"
        stroke="#ffd84d"
        strokeWidth="2.2"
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
        stroke="#ffd56b"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="#fff3d6" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

export default function BlitzApp({ portalMode = true }: BlitzAppProps) {
  const dailyArena = useMemo(() => createDailyArena(), [])
  const allArenas = useMemo<readonly BlitzArenaMeta[]>(
    () => [dailyArena, ...HANDCRAFTED_ARENAS],
    [dailyArena],
  )

  const [titleMode, setTitleMode] = useState<boolean>(() =>
    typeof window !== 'undefined' ? !shouldBypassTitle(window.location.search) : true,
  )
  const [titleExiting, setTitleExiting] = useState(false)
  const [progress, setProgress] = useState<BlitzProgress>(() => loadProgress())
  const [arena, setArena] = useState<BlitzArenaMeta>(() => HANDCRAFTED_ARENAS[0])
  const [phase, setPhase] = useState<Phase>('plan')
  const [selectedTool, setSelectedTool] = useState<TriggerToolId>(() => HANDCRAFTED_ARENAS[0].tools[0])
  const [drops, setDrops] = useState<PlacedDrop[]>([])
  const [stats, setStats] = useState<BlitzStats | null>(null)
  const [displayScore, setDisplayScore] = useState(0)
  const [resultAnimatedScore, setResultAnimatedScore] = useState(0)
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
  const titleModeRef = useRef<boolean>(titleMode)
  const phaseRef = useRef<Phase>('plan')
  const dropsRef = useRef<PlacedDrop[]>([])
  const arenaRef = useRef<BlitzArenaMeta>(arena)
  const progressRef = useRef<BlitzProgress>(progress)
  const reducedMotionRef = useRef(false)
  const recordedRunRef = useRef(false)
  const liveStarsRef = useRef<0 | 1 | 2 | 3>(0)

  titleModeRef.current = titleMode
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

  const dismissTitle = useCallback(
    (targetArena?: BlitzArenaMeta) => {
      if (!titleModeRef.current) return
      audioRef.current?.playPlace()
      if (targetArena) {
        loadArena(targetArena)
      }
      if (reducedMotionRef.current) {
        titleModeRef.current = false
        setTitleMode(false)
        setTitleExiting(false)
        return
      }
      setTitleExiting(true)
      window.setTimeout(() => {
        titleModeRef.current = false
        setTitleMode(false)
        setTitleExiting(false)
      }, 190)
    },
    [loadArena],
  )

  // Initial mount + URL ?blitz=<seed>&drops=<encoded> or ?r=... auto-replay support
  useEffect(() => {
    engineRef.current = new BlitzEngine()
    rendererRef.current = new BlitzRenderer()
    audioRef.current = new BlitzAudio()
    audioRef.current.muted = progressRef.current.muted

    const search = typeof window !== 'undefined' ? window.location.search : ''
    const shared = search ? decodeShareQuery(search) : null
    if (shared) {
      titleModeRef.current = false
      setTitleMode(false)
      const targetArena = getArenaById(shared.arenaId)
      loadArena(targetArena, {
        autoReplayDrops: shared.drops,
        targetScore: shared.targetScore ?? null,
      })
    } else {
      if (shouldBypassTitle(search)) {
        titleModeRef.current = false
        setTitleMode(false)
      }
      loadArena(HANDCRAFTED_ARENAS[0])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Smooth arcade count-up animation for the Result score stone plaque
  useEffect(() => {
    if (phase !== 'finished' || !stats) {
      setResultAnimatedScore(0)
      return
    }
    const target = stats.score
    if (reducedMotionRef.current || target <= 0) {
      setResultAnimatedScore(target)
      return
    }
    let raf = 0
    const start = performance.now()
    const duration = 520
    const tickScore = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setResultAnimatedScore(Math.round(target * eased))
      if (p < 1) raf = requestAnimationFrame(tickScore)
    }
    raf = requestAnimationFrame(tickScore)
    return () => cancelAnimationFrame(raf)
  }, [phase, stats])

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

  // Keyboard shortcuts: Space/Enter exits title or IGNITEs, R = 0.2s instant restart, 1-4 = tool select
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const key = e.key.toLowerCase()
      if (titleModeRef.current) {
        if (key === ' ' || key === 'enter') {
          e.preventDefault()
          dismissTitle()
        }
        return
      }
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
  }, [dismissTitle, instantRetry, startIgnite])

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
            !titleModeRef.current &&
            phaseRef.current === 'plan' &&
            dropsRef.current.length < arenaRef.current.dropBudget &&
            !dropsRef.current.some(
              (d) =>
                Math.hypot(d.x - arenaRef.current.sweetSpot.x, d.y - arenaRef.current.sweetSpot.y) < 28,
            ),
          drops: titleModeRef.current ? [] : dropsRef.current,
          hover: !titleModeRef.current && phaseRef.current === 'plan' ? hoverRef.current : null,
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
    if (titleMode) {
      dismissTitle()
      return
    }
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
    if (titleMode || phase !== 'plan') {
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

  const resultBannerText =
    starsEarned === 3
      ? '3-STAR DOMINION!'
      : isReplayRun
        ? 'REPLAY COMPLETE'
        : replayTargetScore && stats && stats.score > replayTargetScore
          ? 'TARGET SMASHED!'
          : isNewBest
            ? 'NEW HIGH SCORE!'
            : starsEarned >= 1
              ? 'ARENA CLEARED!'
              : 'CHAIN COMPLETE'

  return (
    <div
      className={`blitz-shell ${titleMode ? 'is-title' : ''}`}
      data-phase={phase}
      data-arena={arena.id}
      data-biome={arena.biome}
      data-title-mode={titleMode ? 'true' : 'false'}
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

      {/* ── Live Instant-Entry Forged Arcade Title Overlay ── */}
      {titleMode && (
        <div
          className={`title-overlay ${titleExiting ? 'exiting' : ''}`}
          data-testid="title-overlay"
          onClick={() => dismissTitle()}
        >
          <div className="title-stage">
            <div className="title-emblem-wrap">
              <TitleCrestSvg />
              <div className="title-wordmark-stack">
                <span className="title-sandlab">SANDLAB</span>
                <span className="title-blitz">BLITZ</span>
              </div>
              <div className="title-ribbon">
                <span className="ribbon-tail left" aria-hidden="true" />
                <span className="title-ribbon-body">15-SECOND CHAIN REACTION</span>
                <span className="ribbon-tail right" aria-hidden="true" />
              </div>
            </div>

            <div className="title-actions" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="btn-title-play"
                onClick={() => dismissTitle()}
                data-testid="title-play-btn"
              >
                <PlayArrowIcon size={24} />
                <span>PLAY</span>
              </button>

              <button
                type="button"
                className="btn-title-daily"
                onClick={() => dismissTitle(dailyArena)}
                data-testid="title-daily-btn"
              >
                <DailyCrownIcon size={18} />
                <span>DAILY BLITZ</span>
              </button>
            </div>

            <div className="title-prompt-plate">TAP ANYWHERE OR PRESS SPACE TO START</div>
          </div>
        </div>
      )}

      {/* ── Forged Metallic / Bronze Top Arcade HUD ── */}
      {!titleMode && (
        <header className="arcade-hud-top">
          <div className="hud-cluster hud-left">
            <div className="brand-emblem forge-plate">
              <BrandEmblem size={20} />
              <span className="brand-wordmark">
                <span className="brand-sand">SANDLAB</span>
                <span className="brand-blitz">BLITZ</span>
              </span>
            </div>

            <button
              type="button"
              className="arena-pill forge-plate forge-btn"
              onClick={() => setPickerOpen(true)}
              aria-label="Choose Arena"
              data-testid="arena-picker-btn"
            >
              <span className="arena-biome-gem" />
              <span className="arena-num">{arena.isDaily ? 'DAILY' : `#${arena.index}`}</span>
              <span className="arena-name">{arena.title}</span>
              <ChevronDownIcon />
            </button>
          </div>

          <div className="hud-cluster hud-center">
            {/* Sculpted Forge Scoreboard + Flowing Lava-Gold 3★ Gauge */}
            <div className="score-gauge-pill forge-plate riveted" data-testid="star-progress">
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
                  <StarSvg filled={liveStars >= 1} size={19} />
                </span>
                <span
                  className={`star-marker ${liveStars >= 2 ? 'earned' : ''} ${poppedStar === 2 ? 'pop' : ''}`}
                  style={{ left: `${star2Pct}%` }}
                  data-testid="star-marker-2"
                >
                  <StarSvg filled={liveStars >= 2} size={19} />
                </span>
                <span
                  className={`star-marker star-marker-end ${liveStars >= 3 ? 'earned' : ''} ${poppedStar === 3 ? 'pop' : ''}`}
                  style={{ left: '100%' }}
                  data-testid="star-marker-3"
                >
                  <StarSvg filled={liveStars >= 3} size={21} />
                </span>
              </div>
            </div>

            {/* Cast-Bronze Countdown Plate */}
            <div className={`timer-pill forge-plate ${phase === 'running' && timeLeft <= 3 ? 'urgent' : ''}`}>
              <span className="timer-val" data-testid="hud-timer">
                {timeLeft.toFixed(1)}s
              </span>
            </div>

            {/* Blazing Metal Combo Emblem */}
            <div className={`combo-pill forge-plate tier-${comboTier}`}>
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
              className="circle-btn forge-plate forge-btn"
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
              className="circle-btn forge-plate forge-btn"
              onClick={toggleMute}
              aria-label={progress.muted ? 'Unmute Sound' : 'Mute Sound'}
              data-testid="mute-btn"
            >
              <SoundIcon muted={progress.muted} />
            </button>
          </div>
        </header>
      )}

      {/* ── Forged Replay / Target Floating Ribbon ── */}
      {!titleMode && isReplayRun ? (
        <div className="floating-banner forge-plate" data-testid="replay-banner">
          <span>
            REPLAY{replayTargetScore ? ` · TARGET ${replayTargetScore.toLocaleString()}` : ''}
          </span>
          <button
            type="button"
            className="banner-cta"
            onClick={remixReplay}
            data-testid="remix-btn"
          >
            BEAT THIS SCORE
          </button>
        </div>
      ) : !titleMode && phase === 'plan' && replayTargetScore ? (
        <div className="floating-banner forge-plate" data-testid="target-banner">
          <span>TARGET: {replayTargetScore.toLocaleString()}</span>
        </div>
      ) : null}

      {/* ── Physical 3D Forged Arcade Bottom Control Deck ── */}
      {!titleMode && (
        <footer className="arcade-dock-wrap">
          <div className="arcade-dock forge-plate riveted">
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
              <div
                className="drops-pips"
                data-testid="drops-counter"
                aria-label={`Drops ${drops.length} of ${arena.dropBudget}`}
              >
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
                data-testid="auto-ignite-btn"
              >
                <span className="led-gem" aria-hidden="true" />
                <span>AUTO: {progress.instantDrop ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                className={`ignite-cta ${phase === 'plan' && drops.length > 0 ? 'armed' : ''}`}
                disabled={phase !== 'plan' || drops.length === 0}
                onClick={() => startIgnite()}
                data-testid="ignite-btn"
              >
                <FlameTriggerIcon size={18} />
                <span>IGNITE!</span>
              </button>
            </div>
          </div>
        </footer>
      )}

      {/* ── Commercial Game Heraldic Victory / Result Crest Overlay ── */}
      {phase === 'finished' && stats && (
        <div className="overlay-backdrop result-backdrop" data-testid="result-overlay">
          <div className={`result-stage stars-${starsEarned}`}>
            {starsEarned >= 1 && <div className="sunburst-rays" aria-hidden="true" />}

            {/* Arched Hero 3D Gold Stars Crown perched above the ribbon */}
            <div className="result-stars-hero" aria-label={`${starsEarned} of 3 stars`}>
              {[1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`hero-star pos-${idx} ${starsEarned >= idx ? 'lit' : 'dim'} delay-${idx}`}
                >
                  <StarSvg filled={starsEarned >= idx} size={idx === 2 ? 72 : 56} />
                </span>
              ))}
            </div>

            {/* Sweeping 3D Heraldic Ribbon Banner */}
            <div className={`result-ribbon-banner stars-${starsEarned}`}>
              <span className="ribbon-wing left" aria-hidden="true" />
              <span className="result-ribbon-text">{resultBannerText}</span>
              <span className="ribbon-wing right" aria-hidden="true" />
            </div>

            {/* Forged Stone-and-Iron Heraldic Tablet */}
            <div className={`result-card forge-plate riveted stars-${starsEarned}`} data-testid="result-card">
              <h2 className="result-title">{arena.title.toUpperCase()}</h2>
              <p className="result-sub">
                {record && !isNewBest
                  ? `BEST RECORD: ${record.bestScore.toLocaleString()}`
                  : `${stats.explosions} CHAIN DETONATIONS`}
              </p>

              {/* Engraved Centerpiece Score Plaque */}
              <div className="result-score-plaque">
                <div className="result-metric-label">FINAL SCORE</div>
                <div className="result-score-huge" data-testid="result-score">
                  {resultAnimatedScore.toLocaleString()}
                </div>
              </div>

              {/* Dual Recessed Forged Iron Stat Medallions */}
              <div className="result-medallions">
                <div className="result-medal">
                  <div className="result-metric-label">CLEARED</div>
                  <div className="result-metric-val">{stats.destructionPct}%</div>
                </div>
                <div className="result-medal">
                  <div className="result-metric-label">MAX CHAIN</div>
                  <div className="result-metric-val ember">×{stats.maxCombo}</div>
                </div>
              </div>

              {/* Tactile 3D Arcade Action Buttons */}
              <div className="result-actions-stack">
                <button
                  type="button"
                  className="btn-arcade-primary hero-next"
                  onClick={isReplayRun ? remixReplay : goNextArena}
                  data-testid={isReplayRun ? 'result-retry-btn' : 'result-next-btn'}
                >
                  <span>{isReplayRun ? 'BEAT THIS SCORE' : 'NEXT ARENA'}</span>
                  <PlayArrowIcon size={18} />
                </button>

                <div className="result-actions-row">
                  <button
                    type="button"
                    className="btn-arcade-secondary"
                    onClick={instantRetry}
                    data-testid={isReplayRun ? 'result-next-btn' : 'result-retry-btn'}
                  >
                    RETRY (R)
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
                    WATCH REPLAY
                  </button>
                  <button
                    type="button"
                    className="btn-arcade-secondary"
                    onClick={handleCopyShare}
                    data-testid="result-share-btn"
                  >
                    {portalMode ? 'CHALLENGE CODE' : 'COPY LINK'}
                  </button>
                </div>
              </div>

              {shareMsg && (
                <div className="share-toast" data-testid="share-toast">
                  {shareMsg}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Forged Campaign War-Table Arena Selector Modal ── */}
      {pickerOpen && (
        <div className="overlay-backdrop" onClick={() => setPickerOpen(false)}>
          <div className="picker-card forge-plate riveted" onClick={(e) => e.stopPropagation()} data-testid="arena-picker">
            <div className="picker-header">
              <div className="picker-title-wrap">
                <BrandEmblem size={20} />
                <h2 className="picker-title">ARENA MAP</h2>
              </div>
              <button
                type="button"
                className="circle-btn forge-plate forge-btn"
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
                LOAD
              </button>
            </div>
            {codeError && <div className="code-error">{codeError}</div>}

            <div className="picker-grid">
              {allArenas.map((a) => {
                const rec = progress.records[a.id]
                const pal = getBiomePalette(a.biome)
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={`picker-tile ${a.isDaily ? 'daily-tile' : ''} ${a.id === arena.id ? 'current' : ''}`}
                    style={
                      {
                        '--item-accent': pal.accent,
                        '--item-sky': pal.skyLow,
                      } as React.CSSProperties
                    }
                    onClick={() => {
                      setPickerOpen(false)
                      loadArena(a)
                    }}
                  >
                    <div className="picker-tile-top">
                      <span className="picker-badge">
                        {a.isDaily ? 'DAILY BLITZ' : `#${a.index}`}
                      </span>
                      <div className="picker-stars">
                        {[1, 2, 3].map((s) => (
                          <StarSvg key={s} filled={(rec?.stars ?? 0) >= s} size={15} />
                        ))}
                      </div>
                    </div>
                    <div className="picker-tile-title">{a.title}</div>
                    <div className="picker-tile-foot">
                      <span className="picker-biome-label">{pal.label.split(' ')[0]}</span>
                      <span className="picker-score">
                        {rec
                          ? rec.bestScore.toLocaleString()
                          : `${a.dropBudget} ${a.dropBudget === 1 ? 'DROP' : 'DROPS'}`}
                      </span>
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
