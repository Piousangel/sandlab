'use client'

/**
 * /play 레벨 선택 — v3「모래 길」(#161, 시안 docs/design/play-ui-v3/mock/a2-dune-trail.html).
 * 진행(별)은 이 브라우저 localStorage에만 있으므로 클라이언트에서 읽는다. 정적 HTML은 "기록 없음" 상태로 그려지고,
 * 마운트 뒤 별·상태·다음 방 카드 문구만 바뀐다 — 칸·카드 크기는 상태와 무관하게 고정(CLS 0). 길(SVG)은 장식이라 절대 위치.
 *
 * 상태 4단은 색이 아니라 형태로 가른다(카드 수락 기준):
 *  clear  = 채운 모래 별 + 구운 사암 액자(3별이면 금빛) + 밟힌 실선 길
 *  next   = 하나뿐. 들린 액자 + 꽂힌 천 깃발 + 아래 빛, aria-current="step"
 *  open   = 음각 빈 별 + 납작한 모래 받침
 *  locked = 링크 없는 버튼 + 놋쇠 걸쇠판 + 흐린 실루엣 + 점선 길(잠긴 월드는 작은 액자 한 줄로 접는다)
 * Think path(#212, D-1217-01): 잠긴 W2 간판 바로 아래 한 줄 3칸(상수) — 같은 칸·길 문법, 선반에서는 그 칸을 뺀다.
 * tier mid 이상 칸은 명판 아래 'Think' 글줄, 목록 마지막 1판은 'New'(걸쇠 칸·작은 칸 0).
 * 썸네일은 scripts/gen-level-thumbs.mts가 구운 정적 PNG(라이브 캔버스 없음), 액자는 CSS.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { KEY_PREFIX, loadRecord } from '@/lib/spill/play/progress'
import { starCount } from '@/lib/spill/play/score'
import { Icon } from '../icons/Icon'
import type { PlayGalleryLevel } from '../shell/playTypes'
import { galleryWorlds, nextRoom, sealText, type GalleryCell, type GalleryWorld } from './galleryModel'
import { BrassLatch, ClearStamp, Pennant, SandStar, Strata } from './SelectArt'
import { trailKind, trailSegments, type TrailBox, type TrailKind, type TrailSeg } from './trail'
import { thumbSrc } from './thumbSrc'

/** 첫 화면(390에서 첫 두 줄 4칸)만 즉시 로드, 나머지는 lazy. */
const EAGER = 4

export { thumbSrc }

export function PlayWorlds({ levels }: { levels: PlayGalleryLevel[] }) {
  const [stars, setStars] = useState<Record<string, number>>({})
  const [msg, setMsg] = useState<{ world: number; text: string } | null>(null)
  // 다 깬 월드 펼침 — 이 화면 안에서만(저장 키 추가 없음, 새로 오면 다시 접힘)
  const [expanded, setExpanded] = useState<Record<number, boolean>>({})

  useEffect(() => {
    const read = () => {
      const out: Record<string, number> = {}
      for (const l of levels) {
        const r = loadRecord(l.id)
        if (r) out[l.id] = starCount(r.stars)
      }
      setStars(out)
    }
    read()
    // 레벨을 깨고 뒤로가기로 돌아오면 bfcache 페이지가 그대로 보인다 — 그때 다시 읽는다(리뷰)
    const onShow = (e: PageTransitionEvent) => e.persisted && read()
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [levels])

  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 2600)
    return () => clearTimeout(t)
  }, [msg])

  const worlds = useMemo(() => galleryWorlds(levels, (id) => stars[id] ?? 0), [levels, stars])

  return (
    <>
      <NextCard worlds={worlds} />
      <WorldsView
        worlds={worlds}
        msg={msg}
        onLocked={(world, text) => setMsg({ world, text })}
        expanded={expanded}
        onToggle={(world) => setExpanded((e) => ({ ...e, [world]: !e[world] }))}
      />
    </>
  )
}

/** 맨 위 '다음 방' 카드 — 화면의 주 행동 하나(Ember 버튼은 여기 하나). 높이 고정(문구·썸네일만 바뀐다). */
function NextCard({ worlds }: { worlds: GalleryWorld[] }) {
  const cells = worlds.flatMap((w) => w.cells)
  const fresh = !cells.some((c) => c.stars > 0)
  const nx = fresh ? (cells[0] ?? null) : nextRoom(worlds)
  const href = nx ? `/play/${nx.id}` : '/daily'
  const kicker = !nx ? 'Every room solved' : `${fresh ? 'First room' : 'Next room'} · ${nx.id}`
  const name = nx ? nx.name : "Today's daily"
  const go = !nx ? 'Play' : fresh ? 'Start' : 'Continue'
  const label = !nx ? "Every room solved. Play today's daily" : `${fresh ? 'Start with' : 'Continue with'} ${nx.id} ${nx.name}`
  return (
    <a className="sl-pg-next" href={href} data-sl-pg-cta="" aria-label={label}>
      <span className="sl-pg-frame is-sm" aria-hidden>
        <span className="sl-pg-well">
          {nx ? (
            <img src={thumbSrc(nx.id)} width={160} height={240} alt="" decoding="async" draggable={false} />
          ) : (
            <span className="sl-pg-well-icon">
              <Icon name="daily" size={24} />
            </span>
          )}
        </span>
      </span>
      <span className="sl-pg-next-txt">
        <span className="sl-pg-lbl sl-pg-next-k">{kicker}</span>
        <span className="sl-pg-next-name">{name}</span>
        <span className="sl-pg-go">
          {go}
          <Icon name="next" size={20} />
        </span>
      </span>
    </a>
  )
}

/**
 * 다 깬 월드 첫 칠 접기(#162): 정적 HTML은 '기록 없음'이라 펼친 채로 그려진다. 마운트 뒤에 접으면 아래 월드가
 * 화면 안에서 튀어 오른다(CLS) → 섹션 바로 안의 작은 인라인 스크립트가 HTML 파싱 중에 기록을 읽어 is-folded를 먼저 붙인다.
 * 저장 키(spill.v1.lvl.*)는 읽기만, 값 판정은 progress.validRecord와 같다(stars===7 정수·clears·best 형식까지) — loadRecord가 null로
 * 버리는 값으로 접으면 hydration 뒤에도 is-folded가 남아 지도가 갇힌다(#174 리뷰 ②).
 */
export function foldScript(ids: readonly string[]): string {
  return `(function(){function c(n){return typeof n==='number'&&n>=0&&n%1===0}try{var k=${JSON.stringify(ids)};for(var i=0;i<k.length;i++){var r=JSON.parse(localStorage.getItem(${JSON.stringify(KEY_PREFIX)}+k[i])||'null');if(!r||typeof r!=='object'||Array.isArray(r)||r.v!==1||r.stars!==7||!c(r.clears)||!(r.best===null||(r.best&&typeof r.best==='object'&&c(r.best.moves)&&c(r.best.ticks)&&c(r.best.dug))))return}document.currentScript.parentElement.classList.add('is-folded','is-done')}catch(e){}})()`
}

/** 월드들(정적 렌더·테스트용으로 상태를 받아 그리기만). expanded = 다 깬 월드 중 사용자가 펼친 것(저장하지 않음). */
export function WorldsView({
  worlds,
  msg,
  onLocked,
  expanded = {},
  onToggle,
}: {
  worlds: GalleryWorld[]
  msg: { world: number; text: string } | null
  onLocked(world: number, text: string): void
  expanded?: Record<number, boolean>
  onToggle?(world: number): void
}) {
  let order = 0
  return (
    <>
      {worlds.map((w) => {
        const path = w.path ?? []
        const cell = (c: GalleryCell, road?: TrailKind) => (
          <Cell key={c.id} c={c} mini={!!w.sealed} road={road} eager={order++ < EAGER} onLocked={() => onLocked(w.world, c.lock)} />
        )
        // Think path 칸은 간판 아래 한 줄에만 — 선반·지도에 두 번 그리지 않는다(data-id 하나)
        const lane = path.map((id) => w.cells.find((c) => c.id === id)!).map((c, i) => cell(c, i > 0 ? trailKind(c.state) : undefined))
        const rest = w.cells.filter((c) => !path.includes(c.id))
        const cells = rest.map((c) => cell(c))
        const soon = Array.from({ length: w.soon }, (_, i) => (
          <li key={`soon-${i}`} className="sl-pg-soon">
            {/* 잠긴 칸과 다른 형태 — '별을 모으면 열린다'가 아니라 '아직 파는 중'(모래에 반쯤 묻힌 액자) */}
            <span className="sl-pg-buried is-mini" aria-hidden>
              <span className="sl-pg-frame">
                <span className="sl-pg-well">
                  <span className="sl-pg-dig">
                    <Icon name="dig" size={18} />
                  </span>
                </span>
              </span>
              <span className="sl-pg-plate">
                <span className="sl-pg-n">Soon</span>
              </span>
            </span>
            <span className="sl-pg-vh">More World {w.world} rooms are coming soon</span>
          </li>
        ))
        const folded = w.done && !expanded[w.world]
        const cls = ['sl-pg-world', folded && 'is-folded', w.done && 'is-done', w.sealed && 'is-sealed'].filter(Boolean).join(' ')
        const mapId = `sl-pg-map-${w.world}`
        return (
          // 첫 칠 스크립트가 붙인 is-folded가 hydration 때 그대로 남도록(속성 불일치 경고 억제) — 마운트 뒤 같은 값을 React가 다시 정한다
          <section key={w.world} className={cls} aria-labelledby={`sl-pg-w${w.world}`} suppressHydrationWarning>
            {!w.sealed && <script dangerouslySetInnerHTML={{ __html: foldScript(w.cells.map((c) => c.id)) }} />}
            <WorldSign w={w} folded={folded} mapId={mapId} onToggle={() => onToggle?.(w.world)} />
            {w.sealed ? (
              <>
                {lane.length > 0 && (
                  <div className="sl-pg-path">
                    <h3 className="sl-pg-lbl sl-pg-path-h">Think path</h3>
                    <ol className="sl-pg-path-row">{lane}</ol>
                  </div>
                )}
                <div className="sl-pg-seal">
                  {/* 열린 맛보기 방 → 잠긴 방 → 파는 중. 390은 가로로 넘기는 선반(높이 예산) */}
                  <ol className="sl-pg-seal-row">
                    {cells.filter((_, i) => rest[i].state !== 'locked')}
                    {cells.filter((_, i) => rest[i].state === 'locked')}
                    {soon}
                  </ol>
                </div>
              </>
            ) : (
              <>
                <div className="sl-pg-map" id={mapId}>
                  <Trail world={w}>{cells}</Trail>
                  {/* 열린 월드의 '곧 공개'는 길 밖 작은 줄 — 고아 행·빈 큰 칸을 만들지 않는다 */}
                  {w.soon > 0 && (
                    <div className="sl-pg-seal is-soon">
                      <ol className="sl-pg-seal-row">{soon}</ol>
                    </div>
                  )}
                </div>
              </>
            )}
            {/* 잠긴 칸 안내는 그 월드 바로 아래(높이 예약) */}
            <p className="sl-pg-msg" role="status" aria-live="polite">
              {msg?.world === w.world ? msg.text : null}
            </p>
          </section>
        )
      })}
    </>
  )
}

/**
 * 월드 간판(#162, 시안 A2): 사암 판 + 지층 띠(SVG 4층, 월드 재료 모티프) + 부조 번호 + 이름·한 줄 소개 + 진행 관 하나.
 * 열린 월드 = 별 '모래 관'(유리관에 모래, 별 합계). 잠긴 월드 = 걸쇠 + 해금 '열쇠 관'(놋쇠 눈금 홈, 앞 월드 클리어 수/필요 수, #413) + 어느 방을 깨면 되는지.
 * 숫자만 마운트 뒤 바뀐다 — 줄 수·높이는 상태와 무관(관 폭은 transform이라 레이아웃 불변, CLS 0).
 */
function WorldSign({ w, folded, mapId, onToggle }: { w: GalleryWorld; folded: boolean; mapId: string; onToggle(): void }) {
  const s = w.sealed
  const have = s ? s.have : w.got
  const of = s ? s.need : w.total
  const pct = of > 0 ? Math.min(1, have / of) : 0
  return (
    <header className={`sl-pg-sign${s ? ' is-sealed' : ''}`} id={`sl-pg-sign-${w.world}`}>
      <Strata world={w.world} />
      <span className="sl-pg-sign-num" aria-hidden>
        {w.world}
      </span>
      <h2 id={`sl-pg-w${w.world}`} className="sl-pg-sign-h">
        <span className="sl-pg-lbl">
          World {w.world}
          {s ? (w.cells[0] && w.cells[0].state !== 'locked' ? ` · sealed past ${w.cells[0].id}` : ' · sealed') : ''}
        </span>
        <span className="sl-pg-vh"> · </span>
        <span className="sl-pg-sign-name">{w.name}</span>
      </h2>
      {w.blurb && <p className="sl-pg-sign-blurb">{w.blurb}</p>}
      <div className="sl-pg-sign-prog">
        {s ? <BrassLatch size={20} /> : <SandStar full size={20} />}
        <span className={`sl-pg-tube${s ? ' is-key' : ''}`} aria-hidden>
          <i style={{ transform: `scaleX(${pct.toFixed(3)})` }} />
        </span>
        <b className="sl-pg-sign-count">
          {have} / {of}
          <span className="sl-pg-vh">{s ? ` rooms cleared in World ${w.world - 1}` : ' stars'}</span>
        </b>
      </div>
      {s && (
        <p className="sl-pg-sign-note">
          {sealText(w)}
        </p>
      )}
      {/* 다 깬 월드: 간판 안 요약 한 줄 + 펼치기(접힘은 CSS — 방 링크는 DOM에 그대로). 다 깨지 않은 월드는 CSS로 숨김 */}
      {!s && (
        <div className="sl-pg-fold">
          <span className="sl-pg-fold-txt">Every room: three stars.</span>
          <button type="button" className="sl-pg-fold-btn" aria-expanded={!folded} aria-controls={mapId} onClick={onToggle}>
            {folded ? 'Show rooms' : 'Hide rooms'}
            <Icon name="next" size={18} />
          </button>
        </div>
      )}
    </header>
  )
}

/** 길: 칸 격자 + 그 뒤 SVG. 격자는 CSS(2·3·5열), 길은 칸 실측 좌표로 다시 그린다(폭이 바뀌면 ResizeObserver). */
function Trail({ world, children }: { world: GalleryWorld; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [road, setRoad] = useState<{ w: number; h: number; segs: TrailSeg[] } | null>(null)
  const key = world.cells.map((c) => c.state).join()

  useEffect(() => {
    const el = box.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const draw = () => {
      const o = el.getBoundingClientRect()
      const boxes: TrailBox[] = []
      // 행 = 레이아웃 위치(offsetTop, 엇갈림 translate 무시)
      const tops: number[] = []
      for (const li of el.querySelectorAll<HTMLElement>('li[data-id]')) {
        if (!tops.includes(li.offsetTop)) tops.push(li.offsetTop)
        const f = li.querySelector('.sl-pg-frame')
        if (!f) continue
        const fr = f.getBoundingClientRect()
        const lr = li.getBoundingClientRect()
        boxes.push({
          w: fr.width,
          cx: fr.left + fr.width / 2 - o.left,
          cy: fr.top + fr.height / 2 - o.top,
          top: lr.top - o.top,
          bottom: lr.bottom - o.top,
          state: (li.dataset.state as TrailBox['state']) ?? 'open',
          row: tops.indexOf(li.offsetTop),
        })
      }
      setRoad({ w: Math.round(o.width), h: Math.round(o.height), segs: trailSegments(boxes) })
    }
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    return () => ro.disconnect()
  }, [key])

  return (
    <div className="sl-pg-trail" ref={box}>
      {road && (
        <svg className="sl-pg-road" width={road.w} height={road.h} viewBox={`0 0 ${road.w} ${road.h}`} aria-hidden>
          {/* 모래 길: 가장자리를 노이즈로 흩뜨리고(직선 관처럼 안 보이게) 알갱이 점을 흩뿌린다 */}
          <filter id={`sl-pg-sand-${world.world}`} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed={world.world * 7} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="5" />
          </filter>
          <g filter={`url(#sl-pg-sand-${world.world})`}>
            {road.segs.map((s, i) => (
              <path key={`e${i}`} d={s.d} className="sl-pg-road-edge" />
            ))}
            {road.segs.map((s, i) => (
              <path key={`b${i}`} d={s.d} className="sl-pg-road-bed" />
            ))}
            {road.segs
              .filter((s) => s.kind === 'worn')
              .map((s, i) => (
                <path key={`k${i}`} d={s.d} className="sl-pg-road-worn" />
              ))}
            {road.segs.map((s, i) => (
              <path key={`g${i}`} d={s.d} className="sl-pg-road-grain" />
            ))}
          </g>
          {/* 아직 안 간 길·잠긴 길의 점선은 흩뜨림 필터 밖에서 — 둥근 점이 일그러져 얼룩처럼 보이지 않게 */}
          {road.segs
            .filter((s) => s.kind !== 'worn')
            .map((s, i) => (
              <path key={`d${i}`} d={s.d} className={`sl-pg-road-${s.kind}`} />
            ))}
        </svg>
      )}
      <ol className="sl-pg-grid">{children}</ol>
    </div>
  )
}

/** road = Think path 한 줄에서 앞 칸에서 이 칸으로 오는 길의 종류(지도 길과 같은 문법: 밟힌 실선·점선·잠긴 점선). 지도·선반 칸은 없음. */
function Cell({ c, mini, road, eager, onLocked }: { c: GalleryCell; mini: boolean; road?: TrailKind; eager: boolean; onLocked(): void }) {
  const locked = c.state === 'locked'
  const next = c.state === 'next'
  const starSize = mini ? 18 : 22
  const crown = !locked && (
    <span className="sl-pg-crown" aria-hidden>
      {[0, 1, 2].map((i) => (
        <SandStar key={i} full={i < c.stars} size={starSize} />
      ))}
    </span>
  )
  // 'New'는 목록 마지막 1판만 — 모델이 걸쇠 칸·잠긴 월드(작은 칸)를 이미 뺐지만 그리는 쪽도 한 번 더 막는다
  const fresh = c.isNew && !locked && !mini
  const body = (
    <>
      {crown}
      <span className="sl-pg-frame">
        {fresh && <span className="sl-pg-new">New</span>}
        {c.state === 'clear' && <ClearStamp />}
        {next && <span className="sl-pg-glow" aria-hidden />}
        {next && <Pennant />}
        <span className="sl-pg-well">
          <img
            src={thumbSrc(c.id)}
            width={160}
            height={240}
            alt=""
            aria-hidden="true"
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
          />
          {locked && <BrassLatch size={mini ? 26 : 34} />}
        </span>
      </span>
      <span className="sl-pg-plate">
        <span className="sl-pg-n">{c.id}</span> <span className="sl-pg-pn">{c.name}</span>
      </span>
      {c.think && <span className="sl-pg-tier">Think</span>}
    </>
  )
  // 보이는 글자(Think·New)는 접근 이름에도(label-in-name)
  const tags = `${c.think ? ', Think' : ''}${fresh ? ', new' : ''}`
  const status =
    c.state === 'next'
      ? `next room, ${c.stars} of 3 stars`
      : c.state === 'clear'
        ? `cleared, ${c.stars} of 3 stars`
        : 'not played yet'
  return (
    <li className={`sl-pg-cell${mini ? ' is-mini' : ''}`} data-id={c.id} data-state={c.state} data-stars={c.stars} data-road={road}>
      {locked ? (
        <button type="button" className="sl-pg-card is-locked" aria-label={`${c.id} ${c.name}, locked. ${c.lock}${c.think ? ' Think room.' : ''}`} onClick={onLocked}>
          {body}
        </button>
      ) : (
        <a
          className="sl-pg-card"
          href={`/play/${c.id}`}
          aria-label={`${c.id} ${c.name}, ${status}${tags}`}
          aria-current={next ? 'step' : undefined}
          data-stars={c.stars}
        >
          {body}
        </a>
      )}
    </li>
  )
}
