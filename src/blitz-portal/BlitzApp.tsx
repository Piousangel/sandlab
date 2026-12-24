import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildArenaGrid,
  createDailyArena,
  getArenaById,
  HANDCRAFTED_ARENAS,
  type BlitzArenaMeta,
} from '../lib/blitz/arenas'
import { BlitzAudio } from '../lib/blitz/audio'
import {
  BLITZ_H,
  BLITZ_W,
  BlitzEngine,
  computeStars,
  type BlitzStats,
  type PlacedDrop,
} from '../lib/blitz/engine'
import { TOOL_BY_ID, type TriggerToolId } from '../lib/blitz/materials'
import { BlitzRenderer } from '../lib/blitz/renderer'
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

function renderStars(count: number): string {
  return '★'.repeat(count) + '☆'.repeat(3 - count)
}

function SoundIcon({ muted }: { muted: boolean }) {
  return muted ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 5L6 9H3v6h3l5 4V5z"
        stroke="#f3f5f8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 9l-6 6M15 9l6 6"
        stroke="#ff6b6b"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 5L6 9H3v6h3l5 4V5z"
        stroke="#f3f5f8"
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

  const loadArena = useCallback(
    (
      nextArena: BlitzArenaMeta,
      opts?: { autoReplayDrops?: PlacedDrop[]; targetScore?: number | null; keepDrops?: boolean },
    ) => {
      if (!engineRef.current) engineRef.current = new BlitzEngine()
      const grid = buildArenaGrid(nextArena)
      engineRef.current.resetFromGrid(grid, nextArena.seed)

      setArena(nextArena)
      setSelectedTool(nextArena.tools[0])
      setShareMsg(null)
      setIsNewBest(false)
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
    engine.applyDrops(activeDrops)
    audioRef.current?.playBoom(1.1)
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

  // Main 60Hz simulation & render loop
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
          if (ev.explosions > 0) audioRef.current?.playBoom(1 + Math.min(0.4, ev.explosions * 0.1))
          if (ev.ignitions > 0) audioRef.current?.playIgnite()
          if (ev.acidHiss > 0) audioRef.current?.playAcidHiss()
          if (ev.comboUp > 1) audioRef.current?.playCombo(ev.comboUp)
        }

        if (stepped) {
          const nextStats = engine.getStats()
          setStats(nextStats)
          setDisplayScore((prev) =>
            prev < nextStats.score
              ? Math.min(nextStats.score, prev + Math.max(120, Math.ceil((nextStats.score - prev) * 0.35)))
              : nextStats.score,
          )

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
          drops: dropsRef.current,
          hover: phaseRef.current === 'plan' ? hoverRef.current : null,
          reducedMotion: reducedMotionRef.current,
          nowMs: now,
        })
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [isReplayRun])

  const toGridCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.max(4, Math.min(BLITZ_W - 5, ((e.clientX - rect.left) / rect.width) * BLITZ_W))
    const y = Math.max(4, Math.min(BLITZ_H - 5, ((e.clientY - rect.top) / rect.height) * BLITZ_H))
    return { x: Math.round(x), y: Math.round(y) }
  }

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'plan') return
    const { x, y } = toGridCoords(e)
    // Right-click or tapping directly on an existing drop removes it
    const existingIdx = drops.findIndex((d) => Math.hypot(d.x - x, d.y - y) <= 12)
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
  const starsEarned = computeStars(stats?.score ?? 0, arena.stars)
  const record = progress.records[arena.id]

  return (
    <div className="blitz-shell" data-phase={phase} data-arena={arena.id}>
      {/* ── Top HUD ── */}
      <header className="blitz-hud">
        <div className="hud-left">
          <div className="hud-brand">
            <span className="hud-badge">BLITZ</span>
            <span className="hud-brand-text">15S CHAIN LAB</span>
          </div>
          <button
            type="button"
            className="arena-btn"
            onClick={() => setPickerOpen(true)}
            aria-label="Choose Arena"
            data-testid="arena-picker-btn"
          >
            <span>{arena.isDaily ? '★ Daily' : `#${arena.index}`}</span>
            <span>{arena.title}</span>
            <span aria-hidden="true">▾</span>
          </button>
        </div>

        <div className="hud-center">
          <div className="hud-stats">
            <div className={`stat-pill stat-timer ${phase === 'running' && timeLeft <= 3 ? 'urgent' : ''}`}>
              <span className="stat-label">Time</span>
              <span className="stat-value" data-testid="hud-timer">
                {timeLeft.toFixed(1)}s
              </span>
            </div>
            <div className="stat-pill">
              <span className="stat-label">Score</span>
              <span className="stat-value" data-testid="hud-score">
                {displayScore.toLocaleString()}
              </span>
            </div>
            <div className="stat-pill stat-combo">
              <span className="stat-label">Combo</span>
              <span className="stat-value" data-testid="hud-combo">
                ×{combo}
              </span>
              <div className="combo-bar">
                <div
                  className="combo-bar-fill"
                  style={{ width: `${Math.round((stats?.comboEnergy ?? 0) * 100)}%` }}
                />
              </div>
            </div>
            <div className="stat-pill">
              <span className="stat-label">Clear</span>
              <span className="stat-value" data-testid="hud-pct">
                {destructionPct}%
              </span>
            </div>
          </div>
        </div>

        <div className="hud-right">
          <button
            type="button"
            className="icon-btn"
            onClick={instantRetry}
            title="Instant Restart (R)"
            aria-label="Restart Arena"
            data-testid="restart-btn"
          >
            ↻ R
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleMute}
            aria-label={progress.muted ? 'Unmute Sound' : 'Mute Sound'}
            data-testid="mute-btn"
          >
            <SoundIcon muted={progress.muted} />
          </button>
        </div>
      </header>

      {/* ── Main 16:9 Canvas Stage ── */}
      <main className="blitz-stage">
        <div className="stage-frame">
          <canvas
            ref={canvasRef}
            width={BLITZ_W * 2}
            height={BLITZ_H * 2}
            className={`blitz-canvas ${phase === 'running' ? 'running' : ''}`}
            data-testid="blitz-canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerLeave={() => {
              hoverRef.current = null
            }}
            onContextMenu={(e) => e.preventDefault()}
          />

          {/* Top floating guidance or Replay Beat-This-Score bar */}
          {isReplayRun ? (
            <div className="stage-banner" data-testid="replay-banner">
              <span>
                Replay{replayTargetScore ? ` · Target ${replayTargetScore.toLocaleString()}` : ''}
              </span>
              <button
                type="button"
                className="stage-banner-btn"
                onClick={remixReplay}
                data-testid="remix-btn"
              >
                Beat This Score (Remix)
              </button>
            </div>
          ) : phase === 'plan' && replayTargetScore ? (
            <div className="stage-banner" data-testid="target-banner">
              <span>Beat Target: {replayTargetScore.toLocaleString()}</span>
            </div>
          ) : phase === 'plan' && drops.length === 0 ? (
            <div className="stage-banner" data-testid="hint-banner">
              <span>{arena.hint}</span>
            </div>
          ) : null}
        </div>
      </main>

      {/* ── Bottom Trigger Tool Dock ── */}
      <footer className="blitz-dock">
        <div className="dock-tools" role="toolbar" aria-label="Trigger tools">
          {arena.tools.map((toolId, idx) => {
            const t = TOOL_BY_ID[toolId]
            return (
              <button
                key={t.id}
                type="button"
                className={`tool-btn ${selectedTool === t.id ? 'active' : ''}`}
                style={{ '--tool-color': t.color } as React.CSSProperties}
                onClick={() => setSelectedTool(t.id)}
                disabled={phase !== 'plan'}
                data-testid={`tool-${t.id}`}
              >
                <span className="tool-dot" />
                <span>
                  {idx + 1}. {t.shortLabel}
                </span>
              </button>
            )
          })}
        </div>

        <div className="dock-actions">
          <span className="drops-counter" data-testid="drops-counter">
            Drops: {drops.length}/{arena.dropBudget}
          </span>
          <button
            type="button"
            className={`toggle-chip ${progress.instantDrop ? 'on' : ''}`}
            onClick={toggleInstantDrop}
            title="Auto-ignite as soon as final drop is placed"
          >
            Instant: {progress.instantDrop ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className="ignite-btn"
            disabled={phase !== 'plan' || drops.length === 0}
            onClick={() => startIgnite()}
            data-testid="ignite-btn"
          >
            IGNITE!
          </button>
        </div>
      </footer>

      {/* ── Viewport-Level Result Overlay (outside .stage-frame so mobile portrait never clips) ── */}
      {phase === 'finished' && stats && (
        <div className="overlay-backdrop" data-testid="result-overlay">
          <div className="result-card" data-testid="result-card">
            <div className="result-header">
              <div>
                <h2 className="result-title">{arena.title}</h2>
                <div style={{ fontSize: 12, color: '#98a4b8', marginTop: 2 }}>
                  {isReplayRun
                    ? 'Challenge Replay Finished'
                    : replayTargetScore && stats.score > replayTargetScore
                      ? `TARGET BEATEN! (${replayTargetScore.toLocaleString()})`
                      : isNewBest
                        ? 'NEW PERSONAL BEST!'
                        : record
                          ? `Best: ${record.bestScore.toLocaleString()}`
                          : '15s Chain Complete'}
                </div>
              </div>
              <div className="result-stars" aria-label={`${starsEarned} of 3 stars`}>
                {renderStars(starsEarned)}
              </div>
            </div>

            <div className="result-grid">
              <div className="result-metric">
                <div className="result-metric-label">Score</div>
                <div className="result-metric-val" data-testid="result-score">
                  {stats.score.toLocaleString()}
                </div>
              </div>
              <div className="result-metric">
                <div className="result-metric-label">Destroyed</div>
                <div className="result-metric-val">{stats.destructionPct}%</div>
              </div>
              <div className="result-metric">
                <div className="result-metric-label">Max Combo</div>
                <div className="result-metric-val" style={{ color: '#ffe066' }}>
                  ×{stats.maxCombo}
                </div>
              </div>
            </div>

            <div className="result-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={isReplayRun ? remixReplay : instantRetry}
                data-testid="result-retry-btn"
              >
                {isReplayRun ? 'Beat This Score (Remix)' : 'Retry (R)'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={goNextArena}
                data-testid="result-next-btn"
              >
                Next Arena →
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  loadArena(arena, {
                    autoReplayDrops: drops,
                    targetScore: stats.score,
                  })
                }
                data-testid="result-replay-btn"
              >
                ▶ Replay
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleCopyShare}
                data-testid="result-share-btn"
              >
                {portalMode ? 'Copy Challenge Code' : 'Copy Replay Link'}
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

      {/* ── Viewport-Level Arena Picker & Challenge Code Loader ── */}
      {pickerOpen && (
        <div className="overlay-backdrop" onClick={() => setPickerOpen(false)}>
          <div className="picker-card" onClick={(e) => e.stopPropagation()} data-testid="arena-picker">
            <div className="result-header">
              <h2 className="result-title">Select Blitz Arena</h2>
              <button type="button" className="icon-btn" onClick={() => setPickerOpen(false)} aria-label="Close Arena Picker">
                ✕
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
              <button type="button" className="btn-primary" onClick={handleLoadCode}>
                Load
              </button>
            </div>
            {codeError && (
              <div style={{ color: '#ff6b6b', fontSize: 12, marginTop: 6 }}>{codeError}</div>
            )}

            <div className="picker-list">
              {allArenas.map((a) => {
                const rec = progress.records[a.id]
                return (
                  <button
                    key={a.id}
                    type="button"
                    className={`picker-item ${a.id === arena.id ? 'current' : ''}`}
                    onClick={() => {
                      setPickerOpen(false)
                      loadArena(a)
                    }}
                  >
                    <div>
                      <div className="picker-item-title">
                        {a.isDaily ? '★ ' : `${a.index}. `}
                        {a.title}
                      </div>
                      <div className="picker-item-sub">{a.tagline}</div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ color: '#ffe066', fontSize: 13 }}>
                        {renderStars(rec?.stars ?? 0)}
                      </div>
                      <div style={{ fontSize: 11, color: '#98a4b8' }}>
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
