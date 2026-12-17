'use client'

/**
 * 결과 시트 v3(카드 #164, 시안 A2「모래 길」). 플레이 화면 위에 얹는다 — 보드(차오른 항아리)를 가리지 않는다.
 *
 * 390: 아래 사암 석판 시트(≤ 화면 48%), 보드 액자는 남은 위쪽 칸으로 transform만으로 옮겨 줄인다(캔버스 해상도·레이아웃 그대로, CLS 0).
 * 1440: 오른쪽 옆 패널(Field notes 자리) — 보드는 그대로.
 * 별 판 = 사암 판의 오목 홈 3개(Clear·Gem·Par, HUD 별 조건 칩과 같은 순서·같은 별 모양 StarMark, 가운데 큼). 빛살·리본·광택 메달 없음.
 * 기록 3칸(수·시간·보석, par 대비 표식). 주 행동 = 'Next room · <id> <이름>'(Ember 하나, 마지막 방이면 데일리). 보조 = Share·Copy·Retry(깎은 사암 블록, 이름은 별 수·화면 폭과 상관없이 Retry 하나 — 카드 #173).
 * 레벨 모드는 그 아래 오늘 데일리 줄 하나(#463): 안 풀었으면 /daily 보조 pill, 풀었으면 'Next daily in HH:MM'. 마지막 방은 주 행동이 데일리라 없음.
 * 공유 이미지·텍스트는 그대로(종료 보드를 처음 그려질 때 한 번 숨은 캔버스에 복사 → shareImage). reduced-motion이면 처음부터 최종.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PRESETS } from '@/lib/sand/materials'
import { strataMaterial } from '@/lib/strata'
import { levelShareText } from '@/lib/spill/client/share'
import { dayNumber, loadDaily, type DailyRec } from '@/lib/spill/client/daily'
import { formatMoves, formatSecs } from '@/lib/spill/play/score'
import { trackEvent } from '@/lib/sand/gallery'
import { Icon } from '../icons/Icon'
import { GemRuby } from '../icons/GemRuby'
import { StarMark, TallyMark } from '../spill/HudArt'
import { msUntilUtcMidnight } from '../shell/dailyPill'
import type { SpillResultProps } from '../shell/spillTypes'
import {
  SHARE_FORMATS, caption, dailySide, keepRects, nextAction, officialNote, veilBoard, practiceLabel, revealPlan, shareFileName, sheetStars, shareRoute, standingLine, statCells, type ShareFormat,
  missedGemLine, savedStatus, shareSurface,
} from './model'
import { loadShareFonts, renderSharePng, type ShareCard } from './shareImage'

type Status = { text: string; manual?: boolean } | null

/** 통계 타일 아이콘(PR4 #316) — 보석 칸은 GemRuby(보드 루비와 같은 물건) */
const CELL_ICON = { moves: 'hand', time: 'speed' } as const

const pad = (x: number) => String(x).padStart(2, '0')
function untilText(nowMs: number): string {
  const mins = Math.ceil(msUntilUtcMidnight(nowMs) / 60_000)
  return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`
}

function prefersReduced(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

const STAR_KEYS = ['clear', 'gem', 'par'] as const
const STAR_LABEL = ['Clear', 'Gem', 'Par'] as const

/**
 * 390: 보드 액자(.sl-sp-glass)를 목표 띠 아래 ~ 시트 위 칸에 맞춰 transform으로만 옮겨 줄인다(카드 #164 — 캔버스 해상도·레이아웃 불변, CLS 0).
 * 돌려주는 함수가 원래 자리로 되돌린다(Retry·Practice로 시트가 닫힐 때).
 */
function fitBoard(root: HTMLElement, vw: number, animate: boolean, ms: number): (() => void) | null {
  const main = root.closest('.sl-sp-main') as HTMLElement | null
  const glass = main?.querySelector<HTMLElement>('.sl-sp-glass')
  if (!main || !glass) return null
  glass.style.transition = 'none'
  glass.style.transform = ''
  const g = glass.getBoundingClientRect()
  const m = main.getBoundingClientRect()
  const above = main.querySelector('.sl-sp-strip') ?? main.querySelector('.sl-sp-hdr')
  const top = (above?.getBoundingClientRect().bottom ?? m.top) + 8
  const bottom = m.top + root.offsetTop - 10
  const avail = bottom - top
  if (g.height <= 0 || avail <= 0) return null
  const k = Math.min(1, avail / g.height, (vw - 16) / g.width)
  const ty = top + Math.max(0, (avail - g.height * k) / 2) - g.top
  glass.style.transformOrigin = '50% 0'
  const to = `translateY(${ty.toFixed(1)}px) scale(${k.toFixed(4)})`
  if (animate) {
    void glass.offsetWidth
    glass.style.transition = `transform ${ms}ms cubic-bezier(0.2, 0.8, 0.2, 1)`
  }
  glass.style.transform = to
  glass.dataset.fit = k.toFixed(3)
  return () => {
    glass.style.transition = animate ? 'transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none'
    glass.style.transform = ''
    delete glass.dataset.fit
  }
}

export function SpillResult(p: SpillResultProps) {
  const { layout: l, level, daily } = p
  const desk = l.desktop
  const [reduced] = useState(prefersReduced)
  const got = [p.stars.clear, p.stars.gems, p.stars.par]
  const instant = reduced || p.starGapMs <= 0 || p.solution
  const [shown, setShown] = useState(instant ? 3 : 0)
  // '3 of 3 stars' 글자는 세 번째 별이 박힌 뒤에(카드 #155)
  const [labelOn, setLabelOn] = useState(instant)
  const plan = revealPlan(p.starGapMs)
  const [fmt, setFmt] = useState<ShareFormat>('square')
  const [status, setStatus] = useState<Status>(null)
  const [until, setUntil] = useState('')
  // #463 레벨 결과 판 보조 줄 — 오늘 데일리 기록은 읽기만(loadDaily, 쓰기 0). 결과 판은 클리어 뒤 클라이언트에서만 그려진다(SpillPlayer)
  const [side] = useState(() => {
    if (daily || p.solution) return null
    const n = dayNumber(Date.now())
    return dailySide(p.nextHref, { n, solved: !!loadDaily(n) })
  })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rootRef = useRef<HTMLElement>(null)
  const primaryRef = useRef<HTMLButtonElement & HTMLAnchorElement>(null)
  const firstFit = useRef(true)
  const pngs = useRef<Partial<Record<ShareFormat, Promise<Blob>>>>({})
  const ready = useRef<Partial<Record<ShareFormat, Blob>>>({})

  const cap = caption({ name: level.name, world: level.world, moves: p.moves, ticks: p.ticks, stars: p.stars, daily, solution: p.solution })
  const text = daily ? daily.text : levelShareText(level, p.stars.count, p.moves, p.ticks)
  const standing = daily ? standingLine(daily.standing) : null
  const note = p.solution ? null : officialNote(daily)
  // 데일리 연습 판: 보드는 이번(연습) 판인데 공유는 공식 기록이라 이미지가 두 판을 섞게 된다(독립 리뷰 차단 1)
  // → 이미지 공유를 빼고 주 행동을 공식 기록 텍스트 복사로(Ember 하나 유지)
  const practice = !!daily && !daily.official
  const mat = daily ? strataMaterial(daily.n) : null
  const matColor = mat ? (PRESETS.find((m) => m.slug === mat)?.color ?? '#E8C87A') : null
  const states = sheetStars(p.stars)
  const cells = statCells({ moves: p.moves, ticks: p.ticks, par: level.par, gems: p.gems })
  const go = nextAction(p.nextHref, p.nextName)
  // 레벨 id는 데일리 화면에 넣지 않는다(풀 9개라 주기가 드러난다 — P2). 레벨 모드는 헤더에도 이미 있다
  // 놓친 별 이유 한 줄(D-1203-07 결과 판 구성) — 'par' 낱말 없이(별 이름 Par 한 곳)
  const missed = [
    missedGemLine(p.gems),
    !p.stars.par && level.par ? 'Fewer moves and a faster run earn the third star.' : '',
  ].filter(Boolean)
  const kicker = p.solution ? 'Solution replay' : daily ? `Daily No.${daily.n} cleared` : `Room cleared · ${level.id}`

  // 실제 종료 프레임 복사(공유 이미지 재료) — 화면이 그려지기 전에 한 번. 이후 엔진 캔버스는 계속 돌아도 복사본은 멈춘 그림.
  // 엔진 캔버스(재료 + 발광)만 — 오버레이 캔버스(목표 테두리·연출 입자)는 넣지 않는다
  useLayoutEffect(() => {
    // 겹침 렌더는 480×720 합성 + 물 끈적 필터(JS, 카드 #198) — 걸린 시간은 data 속성으로 남긴다(QA 실측, 기준 CPU 4배 ≤ 50ms)
    const t0 = performance.now()
    const src = p.board()
    const dst = canvasRef.current
    const ctx = dst?.getContext('2d', { alpha: false })
    if (src && ctx) {
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(src, 0, 0, dst!.width, dst!.height)
    }
    rootRef.current?.setAttribute('data-board-ms', (performance.now() - t0).toFixed(1))
    primaryRef.current?.focus({ preventScroll: true })
    // 닫힐 때(Practice·Retry → 준비 단계) 포커스를 RUN으로 돌려준다 — 결과 시트와 함께 포커스가 body로 사라지지 않게.
    // 실제로 문서에서 빠졌을 때만(StrictMode 재마운트에서 주 행동 포커스를 빼앗지 않게)
    const node = rootRef.current
    return () => {
      requestAnimationFrame(() => {
        if (node && !node.isConnected) document.querySelector<HTMLElement>('[data-spill-run]')?.focus({ preventScroll: true })
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 보드는 사라지지 않는다 — 클리어 연출이 끝난 그 보드가 그대로 위 칸으로 줄어들고, 시트가 같은 시간·같은 곡선으로 올라온다(#158 한 흐름).
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || desk) return
    const undo = fitBoard(root, l.vw, firstFit.current && !reduced, plan.boardMs)
    firstFit.current = false
    return () => undo?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [l.vw, l.vh, desk])

  // 별 순차 공개 — 홈에 하나씩 박힌다(효과음 훅 그대로). reduced-motion·간격 0이면 즉시 최종.
  useEffect(() => {
    if (p.solution) return
    if (instant) {
      got.forEach((g, i) => g && p.onStar(i))
      return
    }
    const ts = [0, 1, 2].map((i) =>
      setTimeout(() => {
        setShown(i + 1)
        if (got[i]) p.onStar(i)
      }, plan.starAt[i]),
    )
    ts.push(setTimeout(() => setLabelOn(true), plan.labelAt))
    return () => ts.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!daily && side?.kind !== 'until') return
    const tick = () => setUntil(untilText(Date.now()))
    tick()
    const id = window.setInterval(tick, 15_000)
    return () => window.clearInterval(id)
  }, [daily, side])

  // 공유 PNG는 미리 만들어 둔다 — 누른 순간 바로 navigator.share를 불러야 사용자 활성화(iOS)가 살아 있다. 크기는 data 속성으로 남긴다(QA 실측).
  // P7 스포일러 가림: 데일리는 그 퍼즐의 UTC 날짜 안이면 보드 모자이크(목표 칸만 선명), 다음 날부터 원본. 레벨 모드는 늘 원본
  const veil = veilBoard(daily, Date.now()) ? { keep: keepRects(level.targets) } : null
  const card: ShareCard = daily
    ? { kicker: 'Sandlab Daily', title: `No.${daily.n}`, beads: daily.record.stars, stat: recordStat(daily.record), veil }
    : { kicker: `Sandlab Spill · World ${level.world}`, title: level.name, beads: p.stars.count, stat: cap.stat }
  const png = (f: ShareFormat): Promise<Blob> | null => {
    const c = canvasRef.current
    if (!c) return null
    if (!pngs.current[f]) {
      pngs.current[f] = loadShareFonts().then(() => renderSharePng(c, card, f))
      void pngs.current[f]!.then((b) => {
        ready.current[f] = b
        rootRef.current?.setAttribute(`data-png-${f}`, String(b.size))
        rootRef.current?.setAttribute('data-png-veil', card.veil ? '1' : '0')
      }).catch(() => {})
    }
    return pngs.current[f]!
  }
  useEffect(() => {
    if (p.solution || practice) return
    const id = window.setTimeout(() => {
      png('square')
      png('wide')
    }, 300)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const copyText = async (why?: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setStatus({ text: why ? `${why} Copied the result text instead.` : 'Copied the result text.' })
    } catch {
      setStatus({ text: why ?? 'Copy the result text below.', manual: true })
    }
  }

  const shareImage = async () => {
    trackEvent('share_click', shareSurface(daily))
    const finePointer = !!window.matchMedia?.('(pointer: fine)').matches
    const route = shareRoute({
      canShareFiles:
        typeof navigator.canShare === 'function' && typeof File === 'function' && navigator.canShare({ files: [new File([new Uint8Array(1)], 'probe.png', { type: 'image/png' })], title: 'Sandlab' }),
      finePointer,
    })
    const pending = png(fmt)
    if (route === 'copy-text' || !pending) return copyText('Image sharing is not supported on this device.')
    // 미리 만든 PNG가 있으면 기다리지 않고 바로 share(사용자 활성화가 살아 있을 때). 아직이면 기다린다 — iOS가 거절하면 아래 폴백
    let blob: Blob | undefined = ready.current[fmt]
    if (!blob) {
      try {
        blob = await pending
      } catch {
        return copyText('The image could not be made.')
      }
    }
    const name = shareFileName(daily, level.name, fmt)
    if (route === 'share-file') {
      try {
        // files + title만 — files와 text를 같이 주면 일부 앱(WhatsApp)이 이미지를 버린다(06시 리서치 2). 텍스트는 Copy text로 따로
        await navigator.share({ files: [new File([blob], name, { type: 'image/png' })], title: card.kicker + ' ' + card.title })
        setStatus({ text: 'Shared.' })
        return
      } catch (e) {
        if ((e as DOMException)?.name === 'AbortError') return setStatus(null)
        // 활성화 만료·대상 거절 → 터치 기기는 텍스트 복사, 데스크톱은 다운로드
        if (!finePointer) return copyText('The share sheet could not open.')
      }
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    // #305 L2: 데스크톱은 이미지를 받은 뒤 결과 글자도 클립보드에 — 붙여 넣을 글이 같이 있게. 거절되면 저장만 알린다
    let copied = false
    try {
      await navigator.clipboard.writeText(text)
      copied = true
    } catch {
      /* 활성화 만료·권한 거절 — 저장만 */
    }
    setStatus({ text: savedStatus(name, copied) })
  }

  const skip = () => {
    if (shown < 3) {
      setShown(3)
      p.onSkip()
    }
    setLabelOn(true)
  }


  const share = practice ? null : (
    <button type="button" className="sl-rs-btn" onClick={() => void shareImage()} aria-label={daily ? undefined : 'Share image'}>
      <Icon name="frame" size={18} />
      <span>Share</span>
    </button>
  )
  const copy = (
    <button type="button" className="sl-rs-btn" onClick={() => void copyText()} aria-label="Copy result text">
      <Icon name="copy" size={18} />
      <span>Copy</span>
    </button>
  )
  const replay = (
    <button type="button" className="sl-rs-btn" onClick={p.onPractice} aria-label={practiceLabel(!!daily, p.stars.count)}>
      <Icon name="retry" size={18} />
      <span>{daily ? 'Practice' : 'Retry'}</span>
    </button>
  )

  return (
    <section
      ref={rootRef}
      className="sl-rs"
      data-desk={desk ? '1' : undefined}
      data-reduced={reduced ? '1' : undefined}
      data-daily={daily ? '1' : undefined}
      // 모달이 아니라 화면 조각(region): 헤더(뒤로·소리·메뉴)·목표 띠·보드가 그대로 보인다. 가둘 것도 닫을 것도 없다(UX-CHECKLIST 2항)
      aria-label={p.solution ? 'Solution replay' : 'Level cleared'}
      onClick={skip}
    >
      {/* 공유 이미지 재료(종료 보드 복사본) — 화면에는 보드 자체가 보이므로 숨긴다 */}
      <canvas ref={canvasRef} width={480} height={720} className="sl-rs-board" hidden aria-hidden />
      <div className="sl-rs-head">
        <div className="sl-rs-titles">
          <p className="sl-rs-kicker">
            {!p.solution && <TallyMark ok size={13} />}
            <span>{kicker}</span>
          </p>
          <h2 className="sl-rs-title">{cap.title}</h2>
          {/* 'N of 3 stars' 줄은 지웠다(#227 PR3, D-1203-07) — 별 판이 말한다. 놓친 별은 아래 이유 한 줄 */}
        </div>
        {!p.solution && (
          // 사암 별 판: 오목 홈 3개(가운데 큼) — 조건 순서·별 모양 = HUD 별 조건 칩
          <ul className="sl-rs-plate" data-full={p.stars.count >= 3 && labelOn ? '1' : undefined} data-done={labelOn ? '1' : undefined} aria-label={`Stars: ${cap.parts.map((x) => `${x.label} ${x.got ? 'earned' : 'missed'}`).join(', ')}`}>
            {states.map((st, i) => {
              const open = i >= shown
              // 가운데 큰 홈은 얻은 별일 때만 — 놓친 Gem이 화면에서 제일 큰 것이 되지 않게(카드 #173)
              const big = i === 1 && st === 'got'
              return (
                <li key={STAR_KEYS[i]} className="sl-rs-hole" data-rs-star={STAR_KEYS[i]} data-state={st} data-big={big ? '1' : undefined} data-open={open ? '1' : undefined}>
                  <span className="sl-rs-socket">{!open && <StarMark key={`${i}-${st}`} state={st} size={desk ? (big ? 62 : 46) : big ? 40 : 30} />}</span>
                  <span className="sl-rs-hole-l">{STAR_LABEL[i]}</span>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <ul className="sl-rs-stats" aria-label="Record">
        {cells.map((c) => (
          <li key={c.key} className="sl-rs-cell" data-k={c.key} data-ok={c.ok === null ? undefined : c.ok ? '1' : '0'}>
            {/* 통계 타일 아이콘(PR4 #316): 수 = 손, 시간 = 계기 바늘, 보석 = 보드와 같은 루비. 재질 6종 글리프(돌·벽·얼음·산·문·해골)와 닮은 모양 0 */}
            <span className="sl-rs-cell-k">
              {c.key === 'gem' ? <GemRuby size={16} dim={p.gems.total === 0 || p.gems.got < p.gems.total} className="sl-rs-cell-i" /> : <Icon name={CELL_ICON[c.key]} size={16} className="sl-rs-cell-i" />}
              {c.label}
            </span>
            <span className="sl-rs-cell-v">{c.value}</span>
            {c.note && (
              <span className="sl-rs-cell-n">
                {c.ok !== null && <TallyMark ok={c.ok} />}
                {c.note}
              </span>
            )}
          </li>
        ))}
      </ul>

      {!p.solution && !daily && missed.length > 0 && (
        <p className="sl-rs-why" data-on={labelOn ? '1' : undefined}>
          {missed.join(' ')}
        </p>
      )}

      {daily?.official && !p.solution && (
        <p className="sl-rs-stratum">
          <span className="sl-rs-swatch" style={{ background: matColor ?? undefined }} aria-hidden />
          <span>+1 stratum</span>
          {standing && <span className="sl-rs-standing">{standing}</span>}
        </p>
      )}

      <div className="sl-rs-actions" onClick={(e) => e.stopPropagation()}>
        {p.solution ? (
          <button ref={primaryRef} type="button" className="sl-rs-go" onClick={p.onPractice}>
            <Icon name="retry" />
            <span>Try it yourself</span>
          </button>
        ) : daily ? (
          <>
            {practice ? (
              <button ref={primaryRef} type="button" className="sl-rs-go" onClick={() => void copyText()}>
                <Icon name="copy" />
                <span>Copy today&apos;s result</span>
              </button>
            ) : (
              <div className="sl-rs-primary">
                <button ref={primaryRef} type="button" className="sl-rs-go" onClick={() => void shareImage()}>
                  <Icon name="frame" />
                  <span>Share image</span>
                </button>
                <div className="sl-rs-fmt" role="group" aria-label="Image shape">
                  {(Object.keys(SHARE_FORMATS) as ShareFormat[]).map((f) => (
                    <button key={f} type="button" aria-pressed={fmt === f} onClick={() => setFmt(f)}>
                      {SHARE_FORMATS[f].label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="sl-rs-sec">
              {!practice && copy}
              {replay}
            </div>
          </>
        ) : (
          <>
            <a ref={primaryRef} className="sl-rs-go" data-rs-next="1" href={go.href}>
              <span>{go.label}</span>
              <Icon name="next" />
            </a>
            {/* Copy는 Share에 합쳤다(#227 PR3, D-1203-07) — 파일 공유가 되면 이미지 공유, 데스크톱은 이미지 저장 + 결과 글자 복사, 파일 공유 없는 폰은 결과 글자 복사(#305 L2) */}
            <div className="sl-rs-sec">
              {replay}
              {share}
            </div>
            {side?.kind === 'link' && (
              <div className="sl-rs-sec">
                <a className="sl-rs-btn" data-rs-daily="1" href={side.href} aria-label={side.name}>
                  <Icon name="daily" size={18} />
                  <span>{side.label}</span>
                </a>
              </div>
            )}
            {side?.kind === 'until' && <p className="sl-rs-until" data-rs-daily="1">{`Next daily in ${until || untilText(Date.now())}`}</p>}
          </>
        )}
        {note && <p className="sl-rs-note">{note}</p>}
        <p className="sl-rs-status" role="status" aria-live="polite">
          {status?.text}
        </p>
        {status?.manual && <textarea className="sl-rs-copy" readOnly value={text} rows={2} aria-label="Result text" onFocus={(e) => e.currentTarget.select()} />}
        {daily && !p.solution && <p className="sl-rs-until">{until ? `Next puzzle in ${until}` : 'Next puzzle at midnight UTC'}</p>}
      </div>
    </section>
  )
}

/** 공유 이미지의 수·시간 = 공식 기록(공유 텍스트와 같은 기록 — 연습 판에서도 이미지·텍스트가 같은 것을 말한다). */
export function recordStat(r: DailyRec): string {
  return r.ticks !== undefined ? `${formatMoves(r.moves)} \u00b7 ${formatSecs(r.ticks)}` : formatMoves(r.moves)
}
