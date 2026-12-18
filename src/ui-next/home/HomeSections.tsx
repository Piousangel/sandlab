'use client'

/**
 * 홈 아래쪽 구역 — 오늘 카드(S5: 시작 보드 썸네일·제목·목표 + 피할 목표 한 줄 + Solve today), 지층 띠(P2 readStrata, 띠 + "N days"만),
 * 벽 미리보기(갤러리 2점), 무GPU 홈의 시작 카드(#414: 1-1 썸네일 + Start the puzzles), Continue · 다음 방(#464: 레벨 기록 있는 기기만, 마운트 뒤).
 * 판 그림은 /play 전시실과 같은 정적 썸네일(#311) — 홈 JS에 Spill 시뮬·렌더러를 싣지 않는다.
 * 오늘 카드·벽은 높이를 CSS로 예약해 마운트 뒤 내용이 바뀌어도 아래가 밀리지 않는다(CLS).
 * #414 빈 상태 0: 지층은 기록이 1일 이상일 때만 그린다(SSR에는 없음 — 첫 화면 아래라 첫 화면 CLS 0),
 * 벽 목록이 실패하거나 비면 큐레이션 4점(정적 썸네일)을 건다.
 */
import { useEffect, useMemo, useState } from 'react'
import { PRESETS } from '@/lib/sand/materials'
import { dayNumber, dailyIdFor } from '@/lib/spill/client/daily'
import { levelById } from '@/lib/spill/client/catalog'
import { defaultStorage } from '@/lib/spill/play/progress'
import { describeLevel } from '@/lib/spill/client/describe'
import { LEVELS } from '@/lib/spill/levels'
import { listScenes, type SceneMeta } from '@/lib/sand/gallery'
import { readStrata, type Stratum } from '@/lib/strata'
import { VISITORS_RESET_NOTE, useTodayVisitors } from '@/lib/useTodayVisitors'
import { visitorsLine } from '@/lib/visitors'
import { Icon } from '../icons/Icon'
import { avoidLine, goalLine } from '../spill/goalLine'
import { thumbSrc } from '../play/thumbSrc'
import { PICKS, pickSrcSet, pickThumb } from '../gallery/picks'
import { FIRST_LEVEL_ID, continueFrom, daysLabel, strataBand, wallFallback, type ContinueTarget } from './model'

const COLOR: Record<string, string> = Object.fromEntries(PRESETS.map((m) => [m.slug, m.color]))

function useToday() {
  const [n, setN] = useState<number | null>(null)
  useEffect(() => setN(dayNumber(Date.now())), [])
  // 같은 날이면 같은 객체 — 아래 effect가 렌더마다 판을 다시 그리지 않게
  return useMemo(() => {
    if (n === null) return null
    const level = levelById(LEVELS, dailyIdFor(n))
    return level ? { n, level } : null
  }, [n])
}

/** quiet = 보조 모양 CTA(무GPU 홈에서 시작 카드의 주 CTA와 경쟁하지 않게). 링크·글자는 같다. */
export function TodayCard({ quiet = false }: { quiet?: boolean }) {
  const today = useToday()
  const desc = today ? describeLevel(today.level) : null
  const goal = desc?.goals ?? []
  const avoid = desc ? avoidLine(desc.warnings) : ''
  const visitors = visitorsLine(useTodayVisitors())
  return (
    <section className="sl-home-sec" aria-labelledby="sl-today-h">
      <h2 className="sl-home-label" id="sl-today-h">
        Today
      </h2>
      <div className="sl-today">
        <div className="sl-today-sil">
          {/* #311: 플레이 보드와 같은 색 — /play 전시실 썸네일(보드 렌더로 구운 PNG) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {today && <img src={thumbSrc(today.level.id)} width={160} height={240} className="sl-today-canvas" alt="" decoding="async" draggable={false} />}
        </div>
        {/* 피할 목표는 데일리 시작 화면처럼 따로 한 줄 — 말줄임은 목표 줄만 받고, 피할 줄은 늘 전부 보인다(#311 리뷰) */}
        <div className="sl-today-txt">
          <p className="sl-today-kicker">{today ? `Daily No.${today.n}` : 'Daily puzzle'}</p>
          <p className="sl-today-title">{today ? today.level.name : 'Today’s puzzle'}</p>
          <p className="sl-today-goal">{goal.length ? goalLine(goal) : 'A daily puzzle, the same for everyone.'}</p>
          {avoid && <p className="sl-today-avoid">{avoid}</p>}
        </div>
      </div>
      <a href="/daily" className={quiet ? 'sl-cta sl-cta-quiet' : 'sl-cta'}>
        <span>Solve today</span>
        <Icon name="next" />
      </a>
      {/* 오늘 방문자(오너 11-20) — 줄 높이 예약, 실패하면 빈 줄 */}
      <p className="sl-visitors" data-testid="today-visitors" aria-hidden={visitors ? undefined : true}>
        {visitors && `${visitors} · ${VISITORS_RESET_NOTE}`}
      </p>
    </section>
  )
}

const FIRST_LEVEL = levelById(LEVELS, FIRST_LEVEL_ID) ?? null

/**
 * 무GPU 홈의 시작 카드(#414): 첫 레벨(1-1) 썸네일·이름·목표 + 주 CTA 'Start the puzzles'. Spill은 2D 캔버스라 WebGPU 없이 돈다.
 * 오늘 데일리가 캠페인 중간 레벨이어도(12-12: No.65 = 1-4) 처음부터 하는 길이 첫 화면에 있다. 모양은 /play의 첫 방 카드와 같은 말(First room · 1-1).
 */
export function StartCard() {
  const goal = FIRST_LEVEL ? describeLevel(FIRST_LEVEL).goals : []
  return (
    <section className="sl-home-sec" aria-labelledby="sl-start-h">
      <h2 className="sl-home-label" id="sl-start-h">
        Start here
      </h2>
      <div className="sl-today">
        <div className="sl-today-sil">
          {/* #311: /play 첫 방 카드와 같은 썸네일 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbSrc(FIRST_LEVEL_ID)} width={160} height={240} className="sl-today-canvas sl-start-canvas" alt="" decoding="async" draggable={false} />
        </div>
        <div className="sl-today-txt">
          <p className="sl-today-kicker">First room · {FIRST_LEVEL_ID}</p>
          <p className="sl-today-title">{FIRST_LEVEL?.name ?? 'First room'}</p>
          <p className="sl-today-goal">{goal.length ? goalLine(goal) : 'Dig, then pour.'}</p>
        </div>
      </div>
      <a href={`/play/${FIRST_LEVEL_ID}`} className="sl-cta">
        <span>Start the puzzles</span>
        <Icon name="next" />
      </a>
    </section>
  )
}

export function StrataBand() {
  const [band, setBand] = useState<Stratum[] | null>(null)
  useEffect(() => {
    try {
      setBand(strataBand(readStrata(localStorage, dayNumber(Date.now()))))
    } catch {
      setBand([])
    }
  }, [])
  // #414 빈 상태 0: 기록이 없으면(새 방문자·저장소 막힘) 구역째 없다. 데일리를 한 번 풀면 다음 방문부터 띠가 생긴다
  if (!band || band.length === 0) return null
  return (
    <section className="sl-home-sec sl-strata-sec" aria-labelledby="sl-strata-h">
      <div className="sl-home-row">
        <h2 className="sl-home-label" id="sl-strata-h">
          Your strata
        </h2>
        <span className="sl-home-label sl-home-meta">{daysLabel(band)}</span>
      </div>
      <div className="sl-strata" role="img" aria-label={`${daysLabel(band)} of daily puzzles`}>
        {band.map((s) => (
          <span
            key={s.dayNumber}
            className="sl-stratum"
            data-missed={s.missed || undefined}
            style={s.missed ? undefined : { background: COLOR[s.material] }}
          />
        ))}
      </div>
    </section>
  )
}

/**
 * #464(D-1217-01) Continue · 다음 방 — 다시 온 사람(레벨 기록 있는 기기)이 홈에서 바로 이어 할 방 하나. 지층 띠와 같은 패턴:
 * SSR·첫 렌더에는 없고(서버 `<main>` 변화 0 — sitemap lastmod·AdSense 심사 화면 그대로), 마운트 뒤 기록을 읽기만 해서(쓰기 0) 깬 판이 있으면 그린다.
 * 오늘 카드 아래라 첫 화면 밖이고, 데스크톱에서는 오늘 카드 열의 둘째 줄에 놓인다(home.css) — 위·옆 구역 위치 변화 0.
 * 판을 깨고 뒤로가기로 돌아오면 bfcache 페이지가 그대로 보인다 — 그때 다시 읽는다(PlayWorlds·useStars와 같음).
 */
export function ContinueRoom() {
  const [target, setTarget] = useState<ContinueTarget | null>(null)
  useEffect(() => {
    const read = () => setTarget(continueFrom(LEVELS, defaultStorage()))
    read()
    const onShow = (e: PageTransitionEvent) => e.persisted && read()
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])
  return target ? <ContinueCard target={target} /> : null
}

/** 그리기만(테스트용으로 따로) — 보조 모양 CTA(주 CTA ember는 오늘 카드의 Solve today 하나), 글자 'Continue · <id> <name>' 한 줄. */
export function ContinueCard({ target }: { target: ContinueTarget }) {
  return (
    <section className="sl-home-sec sl-cont-sec" aria-label="Continue">
      <a href={target.href} className="sl-cta sl-cta-quiet sl-cont">
        <span className="sl-cont-t">{target.label}</span>
        <Icon name="next" />
      </a>
    </section>
  )
}

const WALL_FALLBACK = wallFallback(PICKS)
/** 홈 벽 카드 폭(home.css — 폰 2열 calc(50vw - 22px), 데스크톱 아래 구역 열 안 2열 ≈ 270px). */
const WALL_SIZES = '(min-width: 900px) 270px, calc(50vw - 22px)'

export function WallPreview() {
  const [scenes, setScenes] = useState<SceneMeta[] | null>(null)
  useEffect(() => {
    let off = false
    ;(async () => {
      try {
        let r = (await listScenes('hot')).scenes
        if (r.length < 2) {
          const seen = new Set(r.map((s) => s.id))
          r = r.concat((await listScenes('new')).scenes.filter((s) => !seen.has(s.id)))
        }
        if (!off) setScenes(r.slice(0, 2))
      } catch {
        if (!off) setScenes([])
      }
    })()
    return () => {
      off = true
    }
  }, [])
  return (
    <section className="sl-home-sec" aria-labelledby="sl-wall-h">
      <div className="sl-home-row">
        <h2 className="sl-home-label" id="sl-wall-h">
          On the wall
        </h2>
        <a href="/gallery" className="sl-home-label sl-home-more">
          Browse
          <Icon name="next" size={16} />
        </a>
      </div>
      <ul className="sl-wall">
        {/* #414: 목록이 실패하거나 비면 '벽이 조용하다' 대신 큐레이션 4점 — 썸네일은 정적 파일이라 API와 무관 */}
        {scenes &&
          scenes.length === 0 &&
          WALL_FALLBACK.map((p) => (
            <li key={p.id}>
              <a href={`/#s=${p.id}`} className="sl-wall-card" data-sl-wall-pick="">
                <span className="sl-wall-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pickThumb(p.id)} srcSet={pickSrcSet(p.id)} sizes={WALL_SIZES} alt="" loading="lazy" width={320} height={160} />
                </span>
                <span className="sl-wall-title">{p.title}</span>
                <span className="sl-wall-meta">Sandlab pick</span>
              </a>
            </li>
          ))}
        {(scenes ?? [null, null]).map((s, i) =>
          s ? (
            <li key={s.id}>
              <a href={`/#s=${s.id}`} className="sl-wall-card">
                <span className="sl-wall-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/scenes/${s.id}/thumb`} alt="" loading="lazy" width={320} height={160} />
                </span>
                <span className="sl-wall-title">{s.title || 'Untitled'}</span>
                <span className="sl-wall-meta">
                  <Icon name="remix" size={16} />
                  {s.remixCount === 1 ? '1 remix' : `${s.remixCount ?? 0} remixes`}
                </span>
              </a>
            </li>
          ) : (
            <li key={i} aria-hidden="true">
              <span className="sl-wall-card">
                <span className="sl-wall-frame" />
              </span>
            </li>
          ),
        )}
      </ul>
    </section>
  )
}
