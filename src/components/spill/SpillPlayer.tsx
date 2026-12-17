'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { LevelDef, Verb } from '@/lib/spill/level/define'
import { BOOST_SPEED, SpillController, type PlayState, type Speed } from '@/lib/spill/play/controller'
import { startAutoplay, startWatch } from '@/lib/spill/play/autoplay'
import { gateWindowState } from '@/lib/spill/play/gatewin'
import { checkAction, hitGate, pointerAction, pointerToTile, showLoupe, type ActionInput, type CssRect } from '@/lib/spill/play/input'
import { starCount, starMask, stars as starsOf, type Stars } from '@/lib/spill/play/score'
import { loadRecord, recordResult } from '@/lib/spill/play/progress'
import type { RunResult } from '@/lib/spill/play/attempt'
import { Sim } from '@/lib/spill/sim/sim'
import { SpillRenderer, boardStyle } from '@/lib/spill/render/canvas'
import { OverlayRenderer, completeLook, type OverlayView } from '@/lib/spill/render/overlay'
import { Fx, type FxOpts } from '@/lib/spill/render/fx'
import { SpillAudio, loadSoundPref, saveSoundPref } from '@/lib/spill/render/audio'
import { haptic } from '@/lib/spill/render/haptics'
import { GOO_SIGMA } from '@/lib/spill/render/goo'
import { chromeBoxes, computeLayout, type Layout } from '@/lib/spill/render/layout'
import { TILE } from '@/lib/spill/sim/grid'
import {
  autoplayMark, clearKind, failMessage, hudKey, hudParts, rejectMessage, runButton, showMovesFor, trayVerbs, usageOf, type RunAction,
} from '@/lib/spill/client/view'
import { postClear } from '@/lib/spill/client/api'
import { getPid } from '@/lib/spill/client/pid'
import { describeLevel, goalBrief, verbBrief } from '@/lib/spill/client/describe'
import { hintOnScreen, plateView } from '@/lib/spill/client/plate'
import { trackEvent } from '@/lib/sand/gallery'
import { failEvent, firstCluster, stuckEventFor } from '@/lib/spill/client/stuck'
import { clearEvent, hintShownEvent, watchStartEvent } from '@/lib/spill/client/exposure'
import { CAUSE_CODES, observeFail, type CauseLine } from '@/lib/spill/client/cause'
import { coachView, hintStages } from '@/lib/spill/client/coach'
import { resultNext, type LevelRef } from '@/lib/spill/client/catalog'
import { CoachGateContext } from '@/lib/spill/client/coachGate'
import { currentUaClass } from '@/lib/sand/ua'
import Hud from './Hud'
import Tray, { RUN_CENTER_Y, TRAY_ROW } from './Tray'
import GoalDock from './GoalDock'
import { dockMode, dockRows } from '@/lib/spill/client/dock'
import FloatButtons from './FloatButtons'
import Onboarding from './Onboarding'
import { C, K, starRow } from './ui'
import { SpillHud, SpillResult } from '@ui-shell'
import type { DailyClear } from '@/ui-next/shell/spillTypes'

interface Props {
  level: LevelDef
  nextId: string | null
  /** 다음 레벨 이름 — 결과 시트 주 행동 'Next room · 1-2 Detour'(카드 #164). */
  nextName?: string | null
  /**
   * 직접 플레이로 클리어했을 때(자동재생·해답 보기 제외) 한 번 호출 — 데일리가 기록·공유에 쓴다(ticks·mask는 리디자인 P4부터).
   * 데일리는 DailyClear(공식 기록·공유 텍스트 shareTextV2)를 돌려준다 → 결과 카드의 Share가 그 텍스트를 쓴다(레벨 id 없음, P5).
   */
  onCleared?: (info: { stars: number; moves: number; ticks: number; mask: number }) => DailyClear | void
  children?: ReactNode
  /** 설명 패널 맨 위 안내(/play/[id]의 잠긴 판 띠, #413). 보드·트레이 밖이라 판 크기·메시지 줄을 밀지 않는다. 데일리는 넘기지 않는다. */
  notice?: ReactNode
  /** 새 HUD(프리뷰) 전용: 제목 옆 표식(기본 레벨 id — 데일리는 No.N)과 뒤로 가기 링크. */
  badge?: string
  back?: { href: string; label: string }
  /**
   * 잠김 판정용 판 목록(/play/[id]의 LOCK_REFS, D-1217-01). 있으면 결과 판 '다음 방'만 이 기기 기록으로 고른다 —
   * 다음 판이 잠겼으면 목록 순서로 그 뒤 첫 열림·미클리어 판(W2 잠긴 기기에서 2-6 → 2-8), 없으면 /play. 서버 'Next:'·설명 패널은 그대로.
   */
  lockRefs?: readonly (LevelRef & { name: string })[]
}

interface Card {
  result: RunResult
  stars: Stars
  starGapMs: number
  key: number
  solution: boolean
  /** 데일리 직접 플레이 클리어면 onCleared가 돌려준 정보(공유 텍스트), 아니면 null. */
  daily: DailyClear | null
}

interface Toast {
  text: string
  until: number
}

// 새 HUD(프리뷰 빌드의 @ui-shell)가 있으면 보드 위·아래 예약 높이를 그쪽 값으로(classic = null → 지금 값 그대로)
const SSR_LAYOUT = computeLayout({ vw: 390, vh: 844, dpr: 1, chrome: SpillHud?.chrome(390, 844, 1) })
const TOAST_MS = 1600
const AFTERGLOW_TICKS = 600

const CSS = `
.spill-root{background:${K.bg};color:${K.ink}}
.spill-main{position:relative;height:100dvh;overflow:hidden;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none}
.spill-panel{box-sizing:border-box;padding:24px 16px 48px;max-width:720px;margin:0 auto;line-height:1.6;font-size:15px}
.spill-panel h2{font-size:17px;margin:20px 0 8px}
.spill-panel ul{padding-left:20px;margin:0}
@media (min-width:900px){
  .spill-root{display:grid;grid-template-columns:minmax(0,1fr) 320px;height:100dvh;overflow:hidden}
  .spill-panel{height:100dvh;overflow-y:auto;border-left:1px solid ${K.line};max-width:none;margin:0;padding:20px 20px 40px}
}
[aria-label=Goals]::-webkit-scrollbar{display:none}
@keyframes spill-pop{0%{transform:scale(1)}50%{transform:scale(1.18)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.spill-pop{animation:none!important}}
@keyframes spill-up{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
@keyframes spill-msg{from{opacity:0}to{opacity:1}}
@keyframes spill-hand-drag{0%{transform:translate(var(--fx),var(--fy));opacity:0}12%{transform:translate(var(--fx),var(--fy));opacity:1}70%{transform:translate(var(--tx),var(--ty));opacity:1}86%,100%{transform:translate(var(--tx),var(--ty));opacity:0}}
@keyframes spill-hand-tap{0%,100%{transform:translate(var(--fx),var(--fy)) scale(1)}50%{transform:translate(var(--fx),calc(var(--fy) + 7px)) scale(.92)}}
`

function useHud(ctl: SpillController): PlayState {
  const cache = useRef<{ key: string; s: PlayState } | null>(null)
  const subscribe = useCallback(
    (cb: () => void) =>
      ctl.subscribe((s) => {
        const key = hudKey(s)
        if (cache.current?.key === key) return
        cache.current = { key, s }
        cb()
      }),
    [ctl],
  )
  const get = useCallback(() => {
    if (!cache.current) {
      const s = ctl.getState()
      cache.current = { key: hudKey(s), s }
    }
    return cache.current.s
  }, [ctl])
  return useSyncExternalStore(subscribe, get, get)
}

/** 새 HUD 설명 패널(Field notes): 같은 목표 문장은 한 줄로(1-3 'Fill the pot …' 두 번 → 'Fill each of the 2 pots …', 카드 #163 리뷰). */
function sameGoalsOnce(goals: string[]): string[] {
  const n = new Map<string, number>()
  for (const g of goals) n.set(g, (n.get(g) ?? 0) + 1)
  return [...n].map(([g, k]) => (k === 1 ? g : g.startsWith('Fill the pot ') ? g.replace('Fill the pot ', `Fill each of the ${k} pots `) : `${g} (${k} times)`))
}

function measure(probe: HTMLElement | null): Layout {
  const vw = document.documentElement.clientWidth || window.innerWidth
  const vh = window.innerHeight
  const safeBottom = probe ? parseFloat(getComputedStyle(probe).paddingBottom) || 0 : 0
  return computeLayout({ vw, vh, dpr: window.devicePixelRatio || 1, safeBottom, chrome: SpillHud?.chrome(vw, vh, window.devicePixelRatio || 1, safeBottom) })
}

const cellCenter = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

export default function SpillPlayer({ level, nextId, nextName, onCleared, children, notice, badge, back, lockRefs }: Props) {
  const [ctl] = useState(() => new SpillController(level))
  const [audio] = useState(() => new SpillAudio())
  const fx = useRef(new Fx(level.salt || 1))
  const state = useHud(ctl)
  const [layout, setLayout] = useState<Layout>(SSR_LAYOUT)
  const [sound, setSound] = useState(true)
  const [selected, setSelected] = useState<Verb | null>(() => {
    const v = level.verbs ?? {}
    return v.dig ? 'dig' : v.line ? 'line' : v.drop ? 'drop' : null
  })
  const [toast, setToast] = useState<Toast | null>(null)
  const [card, setCard] = useState<Card | null>(null)
  const [onboard, setOnboard] = useState(false)
  const [mode, setMode] = useState<'play' | 'autoplay' | 'watch'>('play')
  // #199: 이번 실패의 원인 한 줄(관찰자 판정)과 플레이어가 연 힌트 단계 수(mid·hard pull 판). 저장하지 않는다(새 키 없음)
  const [cause, setCause] = useState<CauseLine | null>(null)
  const [opened, setOpened] = useState(0)
  // #216: 실패 화면에서 방금 연 힌트 문장 — 판 L2의 관찰 지시 자리에 보인다(coach.hintText는 준비 화면 전용 그대로). 다음 단계로 바뀌면 지운다
  const [failHint, setFailHint] = useState<string | null>(null)
  // #299(D-1204-03 O4): Retry가 남긴 수 — 그 시도에서 첫 손대기(수 놓기·Undo·전부 지우기·Hint 열기 #458) 전까지만 판에 '3 moves kept'
  const [kept, setKept] = useState<{ attempt: number; moves: number } | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const staticRef = useRef<HTMLCanvasElement>(null)
  const liquidRef = useRef<HTMLCanvasElement>(null)
  const rendererRef = useRef<SpillRenderer | null>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<HTMLDivElement>(null)
  const modeRef = useRef(mode)
  const selectedRef = useRef(selected)
  const layoutRef = useRef(layout)
  const ghostRef = useRef<OverlayView['ghost']>(null)
  const dragRef = useRef<{ id: number; fx: number; fy: number } | null>(null)
  const loupeRef = useRef<{ x: number; y: number } | null>(null)
  const lastVerbRef = useRef<Verb>('dig')
  const afterRef = useRef<{ sim: Sim; acc: number; steps: number } | null>(null)
  const reducedRef = useRef(false)
  const legalRef = useRef<{ key: string; mask: Uint8Array | null }>({ key: '', mask: null })
  const cardTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastLatchRef = useRef<{ x: number; y: number } | null>(null)
  const [best, setBest] = useState(0)
  // 새 HUD 전용: 온보딩 손이 가리킬 RUN 버튼 중심(트레이 배치가 지금 HUD와 달라 실제 위치를 잰다)
  const [runPt, setRunPt] = useState<{ x: number; y: number } | null>(null)
  // 관찰 이벤트 play_first_move(#215): 착지(puzzle_land) 시각 → 이 페이지의 첫 수까지 ms. 페이지당 1회(관문 아님, 경보 분모 = puzzle_land)
  const landAtRef = useRef<number | null>(null)
  const firstMoveRef = useRef(false)
  // #301: intro 자동 힌트 노출(hint_shown) 페이지당 1회
  const hintShownRef = useRef(false)
  modeRef.current = mode
  selectedRef.current = selected
  layoutRef.current = layout

  const desc = useMemo(() => describeLevel(level), [level])
  // 메시지 판 첫 수 전 두 줄(#215): 목표 한 문장 + 동사 사용법 — 출처는 describe.ts 하나(판마다 손으로 쓰지 않는다)
  const brief = useMemo(() => ({ goal: goalBrief(level), verbs: verbBrief(level) }), [level])
  const lastTarget = useMemo(() => {
    const t = ctl.level.targets.filter((x) => x.kind !== 'bad')
    return t.length ? cellCenter(t[t.length - 1]) : { x: 80, y: 120 }
  }, [ctl])

  const fxOpts = useCallback((): FxOpts => ({ reduced: reducedRef.current, muted: audio.muted }), [audio])
  const say = useCallback((text: string) => setToast({ text, until: performance.now() + TOAST_MS }), [])

  useLayoutEffect(() => {
    const update = () => setLayout(measure(probeRef.current))
    update()
    window.addEventListener('resize', update)
    window.visualViewport?.addEventListener('resize', update)
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    reducedRef.current = !!mq?.matches
    const onMq = () => { reducedRef.current = !!mq?.matches }
    mq?.addEventListener?.('change', onMq)
    return () => {
      window.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('resize', update)
      mq?.removeEventListener?.('change', onMq)
    }
  }, [])

  useLayoutEffect(() => {
    if (!SpillHud || !onboard) return
    const btn = document.querySelector('[data-spill-run]')
    const main = btn?.closest('.sl-sp-main')
    if (!btn || !main) return
    const r = btn.getBoundingClientRect()
    const m = main.getBoundingClientRect()
    setRunPt({ x: r.left - m.left + r.width / 2, y: r.top - m.top + r.height / 2 })
  }, [layout, onboard])

  useEffect(() => {
    const on = loadSoundPref()
    setSound(on)
    audio.enabled = on
    const auto = new URLSearchParams(location.search).get('autoplay') === '1'
    if (auto) {
      setMode('autoplay')
      modeRef.current = 'autoplay'
      return
    }
    trackEvent('puzzle_land', currentUaClass())
    landAtRef.current = performance.now()
    const rec = loadRecord(level.id)
    setBest(rec ? starCount(rec.stars) : 0)
    if (level.id === '1-1' && !rec?.clears) setOnboard(true)
  }, [audio, level.id])

  // 막힘 계측(#185): 패널(서버 컴포넌트)의 힌트 <details>·공략 링크는 data-sl-track만 달고 여기서 위임으로 받는다.
  // toggle은 버블링하지 않아 캡처 단계로 듣는다. 자동 재생(autoplay)은 세지 않는다.
  useEffect(() => {
    const on = (ev: Event) => {
      if (modeRef.current === 'autoplay') return
      const t = stuckEventFor(ev.type, ev.target instanceof Element ? ev.target : null, level.id)
      if (t) trackEvent(t.event, t.ref, t.value)
    }
    document.addEventListener('toggle', on, true)
    document.addEventListener('click', on, true)
    return () => {
      document.removeEventListener('toggle', on, true)
      document.removeEventListener('click', on, true)
    }
  }, [level.id])

  useEffect(() => {
    const off = ctl.onEvent((e) => {
      const live = modeRef.current === 'play'
      switch (e.type) {
        case 'latch': {
          const t = ctl.level.targets.find((x) => x.id === e.id)
          const p = t ? cellCenter(t) : lastTarget
          lastLatchRef.current = p
          const step = ctl.level.targets.filter((x) => x.kind !== 'bad').length - e.left - 1
          if (e.left > 0) {
            fx.current.latch(p.x, p.y, completeLook(t?.mat ?? 0).halo, fxOpts())
            audio.latch(step)
            haptic('latch')
          }
          break
        }
        case 'gem': {
          const g = ctl.level.gems[e.index]
          if (g) fx.current.gem(g.x + g.w / 2, g.y + g.h / 2, fxOpts())
          audio.gem()
          haptic('gem')
          break
        }
        case 'clear': {
          // 클리어한 런 뒤에는 'Last run:'(직전 실패 원인)을 보이지 않는다
          setCause(null)
          const r = e.result
          const st = starsOf(r, level)
          let outcome = { firstClear: true, newBest: true }
          let daily: DailyClear | null = null
          if (live) {
            const o = recordResult(level.id, r, starMask(st))
            outcome = o
            setBest(starCount(o.record.stars))
            void postClear(level.id, { pid: getPid(), moves: r.moves, ticks: r.ticks, lh: ctl.lh })
            // #301: x = [moves, par 수] — Par 달성(수)의 분모. value(ticks)는 그대로
            const ce = clearEvent(level, r)
            trackEvent(ce.event, ce.ref, ce.value, ce.x)
            if (modeRef.current === 'play') daily = onCleared?.({ stars: starCount(starMask(st)), moves: r.moves, ticks: r.ticks, mask: starMask(st) }) ?? null
          }
          if (modeRef.current === 'autoplay') document.body.dataset.autoplay = autoplayMark(r, level)
          const kind = clearKind(outcome)
          const at = lastLatchRef.current ?? lastTarget
          const fills = ctl.level.targets.filter((x) => x.kind !== 'bad')
          const lastFill = fills[fills.length - 1]
          const plan = fx.current.clear(kind, at.x, at.y, fxOpts(), completeLook(lastFill?.mat ?? 0).halo)
          audio.clear()
          haptic('clear')
          if (!reducedRef.current) {
            const sim = new Sim()
            sim.load(ctl.level)
            sim.restore(ctl.sim.snapshot())
            afterRef.current = { sim, acc: 0, steps: 0 }
          }
          if (cardTimer.current) clearTimeout(cardTimer.current)
          cardTimer.current = setTimeout(() => {
            setCard({ result: r, stars: st, starGapMs: plan.starGapMs, key: Date.now(), solution: modeRef.current === 'watch', daily })
          }, plan.cardDelayMs)
          break
        }
        case 'fail': {
          // 원인은 실패가 확정된 격자를 읽기만 한다(시뮬 밖 관찰자, client/cause.ts). 컨트롤러가 틱마다 상태 캐시를 비우므로
          // 여기서 읽는 getState()는 이번(실패) 틱 상태다(#216 — 예전엔 이전 틱 캐시라 failReason null → 게이트 판이 dry로 나왔다)
          const c = observeFail(ctl, level)
          setCause(c)
          if (live) {
            const st = ctl.getState()
            const f = failEvent(level.id, e.reason, st.attempt, firstCluster(level, [...st.setup, ...st.run]), CAUSE_CODES[c.cause])
            trackEvent(f.event, f.ref, f.value, f.x)
          }
          fx.current.fail(fxOpts())
          audio.fail()
          haptic('fail')
          if (modeRef.current === 'autoplay') document.body.dataset.autoplay = autoplayMark(e.result, level)
          break
        }
        case 'reject': {
          audio.reject()
          haptic('reject')
          say(rejectMessage(e.reason, lastVerbRef.current))
          break
        }
        case 'action': {
          setKept(null)
          audio.tap()
          if (live && !firstMoveRef.current && landAtRef.current !== null) {
            firstMoveRef.current = true
            trackEvent('play_first_move', level.id, Math.min(1e7, Math.max(0, Math.round(performance.now() - landAtRef.current))))
          }
          break
        }
        case 'phase': {
          setFailHint(null)
          if (e.phase === 'setup') {
            afterRef.current = null
            lastLatchRef.current = null
            fx.current.reset()
            if (cardTimer.current) clearTimeout(cardTimer.current)
            setCard(null)
            if (modeRef.current === 'watch') setMode('play')
          }
          if (e.phase === 'run' && e.prev === 'setup') {
            setOnboard(false)
            if (live) trackEvent('challenge_start', level.id)
          }
          break
        }
      }
    })
    return () => {
      off()
      if (cardTimer.current) clearTimeout(cardTimer.current)
    }
  }, [ctl, audio, level, fxOpts, say, lastTarget])

  useEffect(() => {
    const canvas = canvasRef.current
    const overlayCanvas = overlayRef.current
    if (!canvas || !overlayCanvas) return
    // v2(카드 #184): 지형 층 캔버스(기기 해상도) 위에 셀 층(투명 구멍)을 겹친다. v1·classic이면 지형 캔버스는 쓰지 않는다
    const renderer = new SpillRenderer(canvas, staticRef.current, liquidRef.current)
    rendererRef.current = renderer
    renderer.setTargets(ctl.level.targets, ctl.level.targets.map(() => false))
    const overlay = new OverlayRenderer(overlayCanvas)
    let raf = 0
    let last = performance.now()
    let sized = ''
    // 채움이 끝난 목표는 셀 영역(틴트·윤곽)을 걷는다 — latched 조합이 바뀔 때만 다시 굽는다(카드 #155 수면 위 가로선)
    let baked = ''

    const legalFor = (s: PlayState): Uint8Array | null => {
      const v = selectedRef.current
      if (s.phase !== 'setup' || !v || v === 'trigger') return null
      const key = `${v}|${s.attempt}|${s.moves}`
      if (legalRef.current.key !== key) legalRef.current = { key, mask: ctl.legalMask(v) }
      return legalRef.current.mask
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(100, Math.max(0, now - last))
      last = now
      if (modeRef.current !== 'autoplay') ctl.frame(dt)
      const f = fx.current
      const after = afterRef.current
      if (after && after.steps < AFTERGLOW_TICKS) {
        after.acc += dt * 0.06 * f.timeScale()
        while (after.acc >= 1 && after.steps < AFTERGLOW_TICKS) {
          after.sim.step()
          after.acc -= 1
          after.steps++
        }
      }
      f.step(dt)
      const l = layoutRef.current
      const dpr = window.devicePixelRatio || 1
      const sizeKey = `${l.cssW}|${l.cssH}|${dpr}`
      if (sizeKey !== sized) {
        overlay.resize(l.cssW, l.cssH, dpr)
        renderer.resizeStatic(l.devicePerCell)
        sized = sizeKey
      }
      const sim = after ? after.sim : ctl.sim
      const s = ctl.getState()
      const latchKey = s.targets.map((t) => (t.latched ? '1' : '0')).join('')
      if (latchKey !== baked) {
        renderer.setTargets(ctl.level.targets, s.targets.map((t) => t.latched))
        baked = latchKey
      }
      renderer.draw(sim.grid, sim.tick)
      const used = usageOf(s)
      const trig = ctl.level.def.verbs?.trigger ?? []
      // 누르지 않은 고스트 = 마우스 호버 미리보기 — 실행 시작·도구 변경·재생으로 조건이 끝나면 커서가 안 움직여도 지운다
      if (!dragRef.current && ghostRef.current && (s.phase !== 'setup' || selectedRef.current !== 'drop' || modeRef.current !== 'play')) ghostRef.current = null
      overlay.draw(
        {
          timeMs: now,
          cssW: l.cssW,
          cssH: l.cssH,
          cssPerCell: l.cssPerCell,
          phase: s.phase,
          targets: s.targets.map((t, k) => ({ ...t, mat: ctl.level.targets[k].mat })),
          gems: ctl.level.gems.map((g, k) => ({ rect: g, mat: g.mat, got: s.gems[k] })),
          gates: ctl.gates.map((b) => ({ box: b, open: used.triggered.includes(b.name), tappable: trig.includes(b.name), win: gateWindowState(level, b.name, s.tick, s.run) })),
          ghost: ghostRef.current,
          oldGhosts: s.phase === 'setup' ? s.ghosts : [],
          legal: legalFor(s),
          backdrop: renderer.hasBackdrop,
          reduced: reducedRef.current,
          loupe: loupeRef.current && ghostRef.current ? { ...loupeRef.current, src: renderer.layers } : null,
        },
        f,
      )
      const wrap = wrapRef.current
      if (wrap) {
        const sh = f.shake()
        const z = f.zoom()
        wrap.style.transformOrigin = `${z.cx * l.cssPerCell}px ${z.cy * l.cssPerCell}px`
        wrap.style.transform = sh.x || sh.y || z.k !== 1 ? `translate(${sh.x}px,${sh.y}px) scale(${z.k})` : ''
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      if (rendererRef.current === renderer) rendererRef.current = null
    }
  }, [ctl])

  useEffect(() => {
    if (mode !== 'autoplay') return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | null = null
    startAutoplay(ctl)
    const tick = () => {
      if (!alive) return
      ctl.advance(document.hidden ? 600 : 2)
      if (ctl.phase === 'run') timer = setTimeout(tick, document.hidden ? 0 : 16)
    }
    timer = setTimeout(tick, 60)
    return () => {
      alive = false
      if (timer) clearTimeout(timer)
    }
  }, [ctl, mode])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), Math.max(0, toast.until - performance.now()))
    return () => clearTimeout(t)
  }, [toast])

  const rect = (): CssRect => {
    const r = overlayRef.current!.getBoundingClientRect()
    return { left: r.left, top: r.top, width: r.width, height: r.height }
  }

  const ghostFor = (verb: Verb, px: number, py: number, start: { fx: number; fy: number } | null): ActionInput | null =>
    pointerAction(level.verbs, verb, px, py, rect(), start)

  const okFor = (a: ActionInput): boolean => {
    const s = ctl.getState()
    return checkAction(ctl.level, ctl.sim.grid, a, usageOf(s)).ok
  }

  const blocked = () => modeRef.current !== 'play' || ctl.phase === 'failed' || ctl.phase === 'cleared'

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    audio.unlock()
    if (blocked() || dragRef.current) return
    const r = rect()
    const phase = ctl.phase
    if (phase === 'run' || phase === 'paused') {
      const gate = hitGate(e.clientX, e.clientY, r, ctl.gates, usageOf(ctl.getState()).triggered)
      const trig = ctl.level.def.verbs?.trigger ?? []
      if (gate && trig.includes(gate)) {
        lastVerbRef.current = 'trigger'
        ctl.act({ verb: 'trigger', tx: 0, ty: 0, tx2: 0, ty2: 0, arg: gate })
        return
      }
    }
    const verb = selectedRef.current
    if (!verb || verb === 'trigger') return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const p = pointerToTile(e.clientX, e.clientY, r)
    dragRef.current = { id: e.pointerId, fx: p.fx, fy: p.fy }
    // 손가락이 가리는 터치·펜: 누른 타일(놓일 타일)을 손가락 위 돋보기로 보여 준다 — 위치는 옮기지 않는다(오너 12-03)
    loupeRef.current = showLoupe(e.pointerType, verb) ? { x: e.clientX - r.left, y: e.clientY - r.top } : null
    const a = ghostFor(verb, e.clientX, e.clientY, dragRef.current)
    ghostRef.current = a ? { action: a, ok: okFor(a) } : null
  }

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current
    if (!d) {
      // 마우스 호버: 커서 아래 놓일 타일을 미리 보여 준다(준비 단계 Drop만 — 누르기 전엔 dig·line 시작점이 없다)
      const verb = selectedRef.current
      if (e.pointerType === 'mouse') hover(e.clientX, e.clientY)
      return
    }
    if (d.id !== e.pointerId) return
    const verb = selectedRef.current
    if (!verb) return
    if (loupeRef.current) {
      const r = rect()
      loupeRef.current = { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const a = ghostFor(verb, e.clientX, e.clientY, d)
    ghostRef.current = a ? { action: a, ok: okFor(a) } : null
  }

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    dragRef.current = null
    loupeRef.current = null
    const g = ghostRef.current
    ghostRef.current = null
    if (!g || blocked()) return
    lastVerbRef.current = g.action.verb
    ctl.act(g.action)
    // 마우스는 커서가 보드 위에 그대로 있다 — 놓은 뒤의 상태(남은 개수·합법)로 미리보기를 바로 다시 그린다
    if (e.pointerType === 'mouse') hover(e.clientX, e.clientY)
  }

  /** 마우스 호버 미리보기 — 준비 단계 Drop만. 조건이 아니면 지운다(호버 고스트가 실행·도구 변경 뒤 남지 않게) */
  const hover = (px: number, py: number) => {
    const verb = selectedRef.current
    const a = verb === 'drop' && !blocked() && ctl.phase === 'setup' ? ghostFor(verb, px, py, null) : null
    ghostRef.current = a ? { action: a, ok: okFor(a) } : null
  }

  const onLeave = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current && e.pointerType === 'mouse') ghostRef.current = null
  }

  const onCancel = () => {
    dragRef.current = null
    loupeRef.current = null
    ghostRef.current = null
  }

  const onVerb = (v: Verb) => {
    audio.unlock()
    if (v === 'trigger') {
      say(ctl.phase === 'setup' ? 'Run first, then tap the gate' : 'Tap the gate')
      return
    }
    setSelected(v)
  }

  // 클리어 뒤 '다음 방'(D-1217-01): 결과 판 CTA와 HUD Next가 같은 곳으로 간다. 이 기기 기록을 그때 읽는다(방금 깬 판은 recordResult가 이미 저장).
  // 다음 판이 잠겼으면 목록 순서로 그 뒤 첫 열림·미클리어 판(W2 잠긴 기기에서 2-6 → 2-8), 없으면 /play. lockRefs가 없으면(데일리) 서버 nextId 그대로
  const pickNext = useCallback((): { href: string; name: string | null } | null => {
    const plain = nextId ? { href: `/play/${nextId}`, name: nextName ?? null } : null
    if (!lockRefs || !nextId) return plain
    const n = resultNext(lockRefs, level.id, (id) => {
      const r = loadRecord(id)
      return r ? starCount(r.stars) : 0
    })
    return n === 'hub' ? { href: '/play', name: null } : n ? { href: `/play/${n.id}`, name: n.name } : plain
  }, [lockRefs, nextId, nextName, level.id])

  const onRun = (a: RunAction) => {
    audio.unlock()
    if (modeRef.current === 'autoplay') return
    if (a === 'run') ctl.run()
    else if (a === 'pause') ctl.pause()
    else if (a === 'resume') ctl.resume()
    else if (a === 'retry') retry()
    else if (a === 'next' && nextId) location.href = pickNext()?.href ?? `/play/${nextId}`
  }

  const retry = () => {
    if (modeRef.current === 'autoplay') return
    if (ctl.phase === 'setup') {
      // 새 HUD는 기호 글리프 0(R8) — 지금 HUD(prod) 문구는 그대로
      say(SpillHud ? 'Hold Reset to clear everything' : 'Hold ↺ to clear everything')
      return
    }
    if (modeRef.current === 'play') trackEvent('challenge_reset', level.id)
    ctl.retry()
    const st = ctl.getState()
    setKept(st.moves > 0 ? { attempt: st.attempt, moves: st.moves } : null)
  }

  const clearAll = () => {
    if (modeRef.current === 'autoplay') return
    setKept(null)
    ctl.clearAll()
    say('Cleared')
  }

  const speedUp = () => {
    const s = ctl.getState()
    const next = s.speed === 1 ? 2 : s.speed === 2 ? 4 : 1
    ctl.setSpeed(next > s.speedCap ? 1 : next)
  }

  const toggleSound = () => {
    const on = !sound
    setSound(on)
    audio.setEnabled(on)
    saveSoundPref(on)
  }

  const openHint = (stage: number) => {
    setKept(null) // #458: Hint를 직접 여는 것도 첫 손대기 — 연 힌트가 유지 n개에 가리지 않고 L2에 바로 뜬다
    setOpened((o) => Math.max(o, stage))
    if (ctl.phase === 'failed') setFailHint(hintStages(level)[stage - 1] ?? null)
    trackEvent('hint_open', level.id, stage)
  }

  const watch = () => {
    if (modeRef.current === 'play') {
      const w = watchStartEvent(level, ctl.getState().fails)
      trackEvent(w.event, w.ref, w.value)
    }
    setMode('watch')
    modeRef.current = 'watch'
    startWatch(ctl)
  }

  const s = state
  const parts = hudParts(s, layout.compactHud)
  const used = usageOf(s)
  const verbs = trayVerbs(level, used)
  const run = runButton(s.phase, !!nextId, s.watching)
  const l = layout
  const now = typeof performance === 'undefined' ? 0 : performance.now()
  const toastText = toast && toast.until > now ? toast.text : null
  const failText = s.phase === 'failed' ? cause?.text ?? failMessage(s.failReason, s.targetsLeft, s.gatesClosed, level.verbs?.drop?.kind === 'spark') : null
  // 힌트·Watch 문(#199): intro는 지금 동작(자동 힌트·실패 3회 Watch), mid·hard는 버튼으로 당겨 열고 Watch는 힌트를 다 쓴 뒤 실패 5회부터
  const coach = coachView({ level, fails: s.fails, opened, phase: s.phase, mode })
  const hintText = coach.hintText
  // #458: Retry 직후 첫 손대기 전엔 유지 n개가 판 L2를 차지해 힌트가 아직 안 보인다 — 새 HUD는 화면 읽기 알림·hint_shown도 보일 때로(classic 말풍선은 그대로)
  const keptNow = kept && kept.attempt === s.attempt && kept.moves === s.moves ? kept.moves : 0
  const hintSeen = SpillHud ? hintOnScreen({ phase: s.phase, fails: s.fails, kept: keptNow, hintText }) : hintText
  const message = toastText ?? failText ?? hintSeen ?? (mode === 'autoplay' || mode === 'watch' ? 'Solution replay' : null)
  const canWatch = coach.canWatch
  // #301: intro 판 자동 힌트가 처음 보일 때 hint_shown 1회(관찰만 — 화면·문구 그대로). pull 판은 hint_open이 센다
  useEffect(() => {
    if (mode !== 'play') return
    const h = hintShownEvent(level, { pull: coach.pull, hintText: hintSeen }, s.fails, hintShownRef)
    if (h) trackEvent(h.event, h.ref, h.value)
  }, [mode, level, coach.pull, hintSeen, s.fails])
  // Hint 버튼(#216): 준비 화면·실패 화면 모두(coach.ts setup || failed) — 토스트가 잠깐 뜰 때만 숨긴다
  const hintBtn = coach.hintButton && !toastText && mode === 'play' ? coach.hintButton : null
  // 보드 아래 종이 판 두 줄(#215·#216, D-1203-03 상태 표): 실패 = 원인 사실 + 관찰 지시, Retry 뒤 = 'Last run:' + 힌트/동사
  const plate = plateView({
    phase: s.phase, moves: s.moves, fails: s.fails, mode, goal: brief.goal, verbs: brief.verbs,
    fail: cause && mode !== 'autoplay' ? { cause: cause.cause, text: cause.text, watch: cause.watch } : null,
    toastText, hintText: s.phase === 'failed' ? failHint : hintText,
    // Undo는 수가 줄어 여기서 걸러진다(같은 시도·같은 수일 때만). 다시 놓으면 action 이벤트가 kept를 지운다
    kept: keptNow,
  })
  // 설명 패널(LevelAside·DailyAside·본문)의 힌트·stuck 문(#187 ②) — 진행 줄과 같은 실패 수·연 단계를 쓴다
  const gate = { pull: coach.pull, fails: s.fails, opened, openHint }
  const gated = <CoachGateContext.Provider value={gate}>{children}</CoachGateContext.Provider>
  const dryRows = s.phase === 'failed' && cause ? cause.dry : []
  const gemTotal = s.gems.length
  const gemGot = s.gems.filter(Boolean).length
  const firstDig = level.dev?.find((a) => a[1] === 'dig' || a[1] === 'line')
  const tilePx = TILE * l.cssPerCell
  const showHand = onboard && mode === 'play' && s.phase === 'setup' && !!firstDig
  const chrome = chromeBoxes(l)

  // 보드 캔버스 2장(엔진·오버레이) — 지금 HUD와 새 HUD가 같은 것을 쓴다. v2는 그 아래 지형 층 1장 더(카드 #184)
  const layered = boardStyle() === 'v2'
  const stack = (
    <div ref={wrapRef} style={{ position: 'absolute', inset: 0 }}>
      {layered && <canvas ref={staticRef} aria-hidden="true" data-spill-terrain="" style={{ position: 'absolute', inset: 0, width: l.cssW, height: l.cssH, background: C.bg }} />}
      {layered && (
        // 액체 층(카드 #184): 떨어지는 물을 픽셀 그대로 확대 + 작은 끈적 필터(흐림 → 알파 문턱) — 셀 계단 윤곽은 고인 물과 같게, 모서리만 잇는다(카드 #234).
        // GPU 합성 — 프레임당 JS 비용은 160×240 putImageData 1회. 필터 정의는 아래 svg(크기 0), JS판은 render/goo.ts
        <canvas ref={liquidRef} aria-hidden="true" data-spill-liquid="" style={{ position: 'absolute', inset: 0, width: l.cssW, height: l.cssH, imageRendering: 'pixelated', filter: 'url(#sl-goo)' }} />
      )}
      {layered && (
        <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
          <filter id="sl-goo" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation={Math.max(0.5, l.cssPerCell * GOO_SIGMA)} result="b" />
            <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 14 -5.5" />
          </filter>
        </svg>
      )}
      <canvas
        ref={canvasRef}
        width={160}
        height={240}
        aria-label={`${level.id} ${level.name} puzzle canvas`}
        style={{ position: 'absolute', inset: 0, width: l.cssW, height: l.cssH, imageRendering: 'pixelated', background: layered ? 'transparent' : C.bg }}
      />
      <canvas
        ref={overlayRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        onPointerLeave={onLeave}
        style={{ position: 'absolute', inset: 0, width: l.cssW, height: l.cssH, touchAction: 'none', cursor: 'crosshair' }}
      />
    </div>
  )
  // 결과 판 '다음 방' — 결과 판이 뜰 때 한 번 고른다(HUD Next와 같은 pickNext)
  const resultGo = useMemo(() => (card ? pickNext() : null), [card, pickNext])
  const resultCard = card && s.phase === 'cleared' && SpillResult && (
    // 결과 화면(리디자인 P5). 옛 결과 카드(ResultCard)는 #108에서 지웠다 — classic 빌드는 next.config.ts가 막는다
    <SpillResult
      key={card.key}
      layout={l}
      level={level}
      moves={card.result.moves}
      ticks={card.result.ticks}
      stars={card.stars}
      board={() => rendererRef.current?.flatten() ?? canvasRef.current}
      starGapMs={card.starGapMs}
      onStar={(i) => audio.star(i)}
      onSkip={() => fx.current.skip()}
      solution={card.solution}
      daily={card.daily}
      nextHref={resultGo?.href ?? null}
      nextName={resultGo?.name ?? null}
      gems={{ got: card.result.gems, total: card.result.gemTotal }}
      onPractice={retry}
    />
  )

  if (SpillHud) {
    // 새 HUD(리디자인 P4, 프리뷰 빌드만): 보드 위에 아무것도 얹지 않는다 — 메시지·보석·도구는 보드 밖으로
    const Frame = SpillHud.Frame
    const runAt = runPt ?? { x: l.stageW - 64, y: l.vh - 40 }
    return (
      <>
        <style>{CSS}</style>
        <Frame
          layout={l}
          title={{ badge: badge ?? level.id, name: level.name, backHref: back?.href ?? '/play', backLabel: back?.label ?? 'All levels' }}
          board={stack}
          goals={dockRows(s, level).map((r, k) => (dryRows.includes(k) ? { ...r, dry: true } : r))}
          gems={{ got: gemGot, total: gemTotal }}
          stars={{ phase: s.phase, gemsGot: gemGot, gemTotal, moves: s.moves, ticks: s.tick, par: s.par ?? null }}
          // Par 숫자는 진행 줄 한 곳(#227 PR2 — HUD Par 칩 삭제). 수를 숨기는 판(1-1·1-2)도 Par는 보인다(moves만 null)
          progress={{ moves: showMovesFor(level.id) ? s.moves : null, par: s.par, over: parts.movesOver || parts.timeOver }}
          message={message ? { text: message, tone: failText && message === failText ? 'fail' : 'info' } : null}
          plate={plate}
          // 헤더 Solution(#187 ①): 문 수치는 그대로(coach.ts) — 토스트가 잠깐 뜰 때 헤더 버튼이 깜박이지 않게 hintText 기준
          onWatch={canWatch && hintText !== null ? watch : null}
          onHint={hintBtn ? { stage: hintBtn.stage, onOpen: () => openHint(hintBtn.stage) } : null}
          verbs={verbs}
          selected={selected}
          onVerb={onVerb}
          run={{ action: run.action, watching: s.watching }}
          runHighlight={showHand && s.moves > 0}
          onRun={onRun}
          canUndo={s.canUndo && mode === 'play'}
          onUndo={() => ctl.undo()}
          onRetry={retry}
          onClearAll={clearAll}
          // #190: 진전 없음 부스트 중에는 실제로 도는 배속(4배, cap 이내)을 보인다 — 사용자 배속 s.speed는 그대로
          speed={s.boost ? (Math.min(BOOST_SPEED, s.speedCap) as Speed) : s.speed}
          speedOn={(s.phase === 'run' || s.phase === 'paused') && s.speedCap > 1}
          onSpeed={speedUp}
          sound={sound}
          onSound={toggleSound}
          onPointer={() => audio.unlock()}
          toolsHidden={!!card && s.phase === 'cleared'}
          overlay={
            <>
              <div ref={probeRef} aria-hidden style={{ position: 'absolute', visibility: 'hidden', paddingBottom: 'env(safe-area-inset-bottom)' }} />
              {resultCard}
              {showHand && firstDig && (
                <Onboarding
                  step={s.moves === 0 ? 'drag' : 'run'}
                  from={{ x: l.canvasLeft + (firstDig[2] + 0.5) * tilePx, y: l.headerH + (firstDig[3] + 0.5) * tilePx }}
                  to={{ x: l.canvasLeft + (firstDig[4] + 0.5) * tilePx, y: l.headerH + (firstDig[5] + 0.5) * tilePx }}
                  run={runAt}
                />
              )}
            </>
          }
          aside={
            <>
              {notice}
              <h2 style={{ marginTop: 0 }}>How to win</h2>
              <ul>
                {sameGoalsOnce(desc.goals).map((g, k) => (
                  <li key={k}>{g}</li>
                ))}
                {desc.warnings.map((w, k) => (
                  <li key={`w${k}`}>{w}</li>
                ))}
              </ul>
              <h2>Stars</h2>
              <ul>
                <li>Clear the level</li>
                <li>{gemTotal ? `Collect ${gemTotal === 1 ? 'the gem' : `all ${gemTotal} gems`}` : 'Gems (none in this level)'}</li>
                {/* Par 숫자는 진행 줄·레벨 카드 한 곳(#227 PR3, D-1203-07 '사이드바 Stars의 Par 숫자는 지운다') */}
                <li>{desc.par ? `Beat par on ${level.name} for the third star` : 'No par for this level'}</li>
              </ul>
              {/* 자리 예약(#224 ui-e2e 단언 7): 첫 클리어 때 이 줄이 생기며 아래 노트 전체가 33px 밀렸다(1366·1440 layout-shift 0.003) */}
              <p style={{ margin: '10px 0 0', minHeight: '1.6em' }} aria-hidden={best > 0 ? undefined : true}>
                {best > 0 ? `Your best: ${best} of 3 stars` : ''}
              </p>
              {gated}
            </>
          }
        />
      </>
    )
  }

  return (
    <div className="spill-root">
      <style>{CSS}</style>
      <div className="spill-main" onPointerDownCapture={() => audio.unlock()} onPointerUpCapture={() => audio.unlock()}>
        <div ref={probeRef} aria-hidden style={{ position: 'absolute', visibility: 'hidden', paddingBottom: 'env(safe-area-inset-bottom)' }} />
        <Hud
          id={level.id}
          name={level.name}
          parts={parts}
          showMoves={showMovesFor(level.id)}
          phase={s.phase}
          sound={sound}
          navCollapsed={l.navCollapsed}
          onSound={toggleSound}
          onPause={() => ctl.togglePause()}
        />
        <div style={{ position: 'relative', height: l.cssH, width: '100%', flexShrink: 0 }}>
          <div style={{ position: 'absolute', left: l.canvasLeft, top: 0, width: l.cssW, height: l.cssH, overflow: 'hidden' }}>
            {stack}
            {message && (
              <div
                role="status"
                aria-live="polite"
                style={{
                  position: 'absolute', top: chrome.messageTop, left: '50%', transform: 'translateX(-50%)', maxWidth: 'calc(100% - 16px)', zIndex: 3, pointerEvents: 'none',
                  background: 'rgba(7,9,13,0.78)', border: `1px solid ${C.line}`, borderRadius: 999, padding: '6px 14px', fontSize: 14,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', animation: 'spill-msg 160ms ease-out', display: 'flex', gap: 8, alignItems: 'center',
                  color: failText && message === failText ? '#ffb3ad' : C.text,
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{message}</span>
                {canWatch && message === hintText && (
                  <button type="button" onClick={watch} style={{ border: 0, background: C.accent, color: C.bg, borderRadius: 999, minHeight: 44, minWidth: 64, padding: '0 14px', fontWeight: 700, cursor: 'pointer', pointerEvents: 'auto' }}>
                    Watch
                  </button>
                )}
              </div>
            )}
            {gemTotal > 0 && (
              <div aria-label={`Gems ${gemGot} of ${gemTotal}`} style={{ position: 'absolute', left: chrome.gems.x, top: chrome.gems.y, height: chrome.gems.h, boxSizing: 'border-box', display: 'flex', alignItems: 'center', zIndex: 3, fontSize: 13, color: C.gem, background: 'rgba(7,9,13,0.6)', borderRadius: 999, padding: '0 10px', pointerEvents: 'none' }}>
                ◆ {gemGot}/{gemTotal}
              </div>
            )}
            {!card && (
              <FloatButtons
                phase={s.phase}
                canUndo={s.canUndo && mode === 'play'}
                speed={s.speed}
                speedCap={s.speedCap}
                onUndo={() => ctl.undo()}
                onRetry={retry}
                onClearAll={clearAll}
                onSpeed={speedUp}
                box={chrome.buttons}
              />
            )}
          </div>
        </div>
        <Tray
          height={l.trayH}
          safeBottom={l.safeBottom}
          verbs={verbs}
          selected={selected}
          run={run}
          runHighlight={showHand && s.moves > 0}
          onVerb={onVerb}
          onRun={onRun}
          dock={!(card && s.phase === 'cleared') && dockMode(l.trayH - l.safeBottom - TRAY_ROW, level.targets.length) ? (
            <GoalDock
              compact={dockMode(l.trayH - l.safeBottom - TRAY_ROW, level.targets.length) === 'compact'}
              rows={dockRows(s, level)}
              gems={{ got: gemGot, total: gemTotal }}
              par={s.par ? `Par ${s.par.moves} ${s.par.moves === 1 ? 'move' : 'moves'} in ${s.par.secs.toFixed(1)}s` : null}
              over={parts.movesOver || parts.timeOver}
            />
          ) : null}
        />
        {resultCard}
        {showHand && firstDig && (
          <Onboarding
            step={s.moves === 0 ? 'drag' : 'run'}
            from={{ x: l.canvasLeft + (firstDig[2] + 0.5) * tilePx, y: l.headerH + (firstDig[3] + 0.5) * tilePx }}
            to={{ x: l.canvasLeft + (firstDig[4] + 0.5) * tilePx, y: l.headerH + (firstDig[5] + 0.5) * tilePx }}
            run={{ x: l.stageW - 64, y: l.headerH + l.cssH + RUN_CENTER_Y }}
          />
        )}
      </div>
      <aside className="spill-panel">
        {notice}
        <h2 style={{ marginTop: 0 }}>Goal</h2>
        <ul>
          {desc.goals.map((g, k) => {
            const t = s.targets.filter((x) => x.kind !== 'bad')[k]
            return (
              <li key={k} style={{ color: t?.latched ? K.greenText : undefined }}>
                {g}
                {t?.latched ? ' ✓' : ''}
              </li>
            )
          })}
          {desc.warnings.map((w) => (
            <li key={w} style={{ color: K.coralText }}>{w}</li>
          ))}
        </ul>
        <h2>Stars</h2>
        <ul>
          <li>★ Clear the level</li>
          <li>★ {gemTotal ? `Collect ${gemTotal === 1 ? 'the gem' : `all ${gemTotal} gems`}` : 'Gems (none in this level)'}</li>
          <li>★ {desc.par ?? 'No par for this level'}</li>
        </ul>
        {best > 0 && (
          <p style={{ margin: '10px 0 0', color: K.accentText }}>Your best: {starRow(best)}</p>
        )}
        {gated}
      </aside>
    </div>
  )
}
