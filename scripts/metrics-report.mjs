/**
 * 지표 파일 표기 — daily-metrics.mjs가 찍는 줄 가운데 뜻을 바로잡은 것들(순수 함수, 테스트 대상).
 * - D-1209-03: `play_first_move`가 결함 조사 중(#296)이라 '첫 Run까지 시간'은 고칠 때까지 '측정 불가'로 적는다.
 * - D-1209-11: `daily_start`는 /daily 마운트 때 나가는 조회 이벤트다(시작 버튼 아님). '데일리 페이지 조회'로 적고
 *   클리어율의 분모로 쓰지 않는다. 고유 기기 수는 '데일리 페이지 조회 기기'로 따로 적는다.
 */

/** 이벤트 이름 → 지표 파일 표기. 원래 이름은 괄호로 남겨 AE 쿼리와 맞춰 볼 수 있게 한다. */
const EVENT_LABEL = { daily_start: '데일리 페이지 조회(daily_start)' }

export const FIRST_RUN_LINE = '첫 Run까지 시간(play_first_move): 측정 불가 — 계측 결함 조사 중(#296, D-1209-03)'

/** @param {{ event: string, n: number | string }[]} rows */
export function eventsLine(rows) {
  return `AE 이벤트 (7일): ${rows.map((r) => `${EVENT_LABEL[r.event] ?? r.event}=${r.n}`).join(' · ') || '없음'}`
}

/** @param {unknown[]} devices devicesSql(['daily_start']) 결과(기기당 1행) */
export function dailyViewLine(devices) {
  return `데일리 페이지 조회 기기(7일, 고유 기기, daily_start): ${devices.length} — 조회 이벤트라 클리어율 분모 아님(D-1209-11)`
}

// ── #296 진단·#300 실패·재시도 보고 ─────────────────────────────────────────────
// AE 원본 행을 한 번 읽어(SELECT만) JS에서 센다. 주 약 20기기·하루 수십 행이라 원본이 작고,
// AE SQL의 미확인 함수(날짜 절단·DISTINCT)를 쓰지 않아도 된다.

/** 측정 PR(기기 id) 배포일 = 누적 코호트 시작(D-1209-11). */
export const COHORT_SINCE = '2026-11-20'
/** play_first_move(#215, 377b15d) prod 배포 시각(deploy run 12-03 02:42Z). 차집합은 이 뒤 이벤트만 본다 — 배포 전 클리어를 결함으로 세지 않게. */
export const FIRST_MOVE_DEPLOYED = '2026-12-03T02:43:00Z'
/** 일별 표 시작일(UTC). */
export const FIRST_MOVE_SINCE = '2026-12-03'
const DAY = 86_400_000

/** D-1209-11: N<10 '표본 부족', 10≤N<30 '방향만', 그 이상은 표시 없음. */
export function sampleTag(N) {
  if (N < 10) return '표본 부족'
  if (N < 30) return '방향만'
  return ''
}

/** n/N 표기. 표본 부족이면 비율을 적지 않는다(추정 금지). */
export function ratio(n, N) {
  const tag = sampleTag(N)
  if (tag === '표본 부족') return `${n}/${N} (표본 부족)`
  const pct = `${n}/${N} = ${Math.round((n / N) * 100)}%`
  return tag ? `${pct} (${tag})` : pct
}

/**
 * 원본 행 쿼리. days = 오늘까지 넉넉한 일수(누적 창은 JS에서 COHORT_SINCE로 자른다).
 * 열(worker/index.ts track): blob1 이벤트, blob2 referrer 호스트, blob4 = /api/track ref(레벨 id), blob5 기기 id.
 */
export function rawEventsSql(days) {
  return `SELECT blob1 AS e, blob4 AS ref, blob5 AS d, timestamp AS t, double2 AS v,
       double3 AS x1, double4 AS x2, double5 AS x3, _sample_interval AS w
     FROM sandlab_events WHERE timestamp > NOW() - INTERVAL '${days}' DAY LIMIT 100000`
}

/** challenge_fail 덧붙임 x = [attemptNo, 첫 수 클러스터, 원인 코드]. 작은 정수 3개(attemptNo ≥1)가 아니면 null(worker/track.ts parseExtra와 같은 범위). */
export function parseFailX(x) {
  if (!Array.isArray(x) || x.length !== 3) return null
  const ns = x.map((v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v))
  if (!ns.every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 9999)) return null
  return ns[0] >= 1 ? ns : null // double3~5가 없으면 0,0,0 — 덧붙임 없음
}

const toMs = (t) => (typeof t === 'number' ? t : Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t.replace(' ', 'T') : `${t.replace(' ', 'T')}Z`))

/**
 * AE 행 → 정규화 행. daily = 같은 기기·같은 UTC 날·같은 ref에 daily_start가 있는 challenge_* 행(D-1209-11 데일리/레벨 분리).
 * @param {unknown} rows
 */
export function parseRows(rows) {
  if (!Array.isArray(rows)) return []
  const out = rows.map((r) => {
    const t = toMs(r.t)
    return {
      e: String(r.e ?? ''),
      ref: String(r.ref ?? ''),
      d: String(r.d ?? ''),
      t,
      day: new Date(t).toISOString().slice(0, 10),
      w: Number(r.w) || 1,
      x: r.e === 'challenge_fail' ? parseFailX([r.x1, r.x2, r.x3]) : null,
      daily: false,
    }
  })
  const views = new Set(out.filter((r) => r.e === 'daily_start' && r.d).map((r) => `${r.d}|${r.day}|${r.ref}`))
  for (const r of out) r.daily = r.e.startsWith('challenge_') && views.has(`${r.d}|${r.day}|${r.ref}`)
  return out
}

const weight = (rs) => rs.reduce((s, r) => s + r.w, 0)
const devicesOf = (rs) => new Set(rs.filter((r) => r.d).map((r) => r.d))

/** #296: since(ISO 시각) 이후 클리어 기기 가운데 play_first_move 기록이 없는 기기. 차집합 ≥1 = 결함, 0 = 표본 부족(8회차 회의). */
export function diagnoseFirstMove(rows, since) {
  const from = Date.parse(since)
  const rs = rows.filter((r) => r.t >= from)
  const clears = rs.filter((r) => r.e === 'challenge_clear')
  const C = devicesOf(clears)
  const F = devicesOf(rs.filter((r) => r.e === 'play_first_move'))
  const gapSet = new Set([...C].filter((d) => !F.has(d)))
  const gap = gapSet.size
  // 차집합 기기의 클리어 시각·판(기기 id는 적지 않는다) — 데일리·배포 경계 등 오판 여부를 사람이 확인할 수 있게
  const gapClears = clears.filter((r) => gapSet.has(r.d)).map((r) => `${new Date(r.t).toISOString().slice(5, 16).replace('T', ' ')}Z ${r.ref}${r.daily ? '(데일리)' : ''}`)
  const noDevice = weight(clears.filter((r) => !r.d))
  const verdict =
    C.size === 0 ? '판정 불가(클리어 기기 0)' : gap >= 1 ? `결함 — 클리어 기기 ${C.size} 중 첫 수 기록 없음 ${gap}` : `표본 부족 — 차집합 0(클리어 기기 ${C.size})`
  return { clearDevices: C.size, firstMoveDevices: F.size, gap, gapClears, noDevice, verdict }
}

/** 일별 이벤트 수(가중치) 표. */
export function dailyCounts(rows, since, events) {
  const days = [...new Set(rows.filter((r) => r.day >= since).map((r) => r.day))].sort()
  return days.map((day) => {
    const c = Object.fromEntries(events.map((e) => [e, weight(rows.filter((r) => r.day === day && r.e === e))]))
    return { day, ...c }
  })
}

/** #300-1: challenge_fail 원인 코드·시도 번호 분포. 시도 5 이상은 5로 묶는다. */
export function failReport(rows) {
  const fails = rows.filter((r) => r.e === 'challenge_fail')
  const byCause = {}
  const byAttempt = {}
  for (const r of fails) {
    if (!r.x) continue
    byCause[r.x[2]] = (byCause[r.x[2]] ?? 0) + r.w
    const a = Math.min(r.x[0], 5)
    byAttempt[a] = (byAttempt[a] ?? 0) + r.w
  }
  return { total: weight(fails), noX: weight(fails.filter((r) => !r.x)), byCause, byAttempt }
}

/** #300-2: 레벨별 — 실패 ≥1 기기 중 첫 실패 뒤 같은 판 재시작(challenge_start)·클리어한 기기. 레벨 플레이만. */
export function retryByLevel(rows) {
  const lv = rows.filter((r) => r.d && !r.daily)
  const out = {}
  for (const ref of [...new Set(lv.filter((r) => r.e === 'challenge_fail').map((r) => r.ref))].sort()) {
    const firstFail = new Map()
    for (const r of lv) if (r.e === 'challenge_fail' && r.ref === ref && !(firstFail.get(r.d) <= r.t)) firstFail.set(r.d, r.t)
    const after = (e) => new Set(lv.filter((r) => r.e === e && r.ref === ref && firstFail.has(r.d) && r.t > firstFail.get(r.d)).map((r) => r.d)).size
    out[ref] = { N: firstFail.size, retry: after('challenge_start'), clear: after('challenge_clear') }
  }
  return out
}

/** #300-3 대리 '첫 Run까지 시간': 기기별 첫 puzzle_land → 그 뒤 첫 challenge_start, 중앙값(초). */
export function proxyFirstRun(rows) {
  const land = new Map()
  for (const r of rows) if (r.e === 'puzzle_land' && r.d && !(land.get(r.d) <= r.t)) land.set(r.d, r.t)
  const gaps = []
  for (const [d, t0] of land) {
    const s = rows.filter((r) => r.e === 'challenge_start' && r.d === d && r.t >= t0).reduce((m, r) => Math.min(m, r.t), Infinity)
    if (s !== Infinity) gaps.push((s - t0) / 1000)
  }
  gaps.sort((a, b) => a - b)
  const m = gaps.length
  const medianSec = m === 0 ? null : m % 2 ? gaps[(m - 1) / 2] : (gaps[m / 2 - 1] + gaps[m / 2]) / 2
  return { n: m, medianSec: medianSec === null ? null : Math.round(medianSec), landOnly: land.size - m }
}

/** #300-6 재방문(D-1209-11). D1·D1–7은 관찰 가능한 기기만 분모(첫날 < 오늘, 첫날 ≤ 오늘-7). */
export function revisit(rows, today) {
  const days = new Map()
  for (const r of rows) if (r.d) (days.get(r.d) ?? days.set(r.d, new Set()).get(r.d)).add(r.day)
  const todayMs = Date.parse(today)
  let d1 = 0, d1N = 0, d17 = 0, d17N = 0, two = 0
  for (const set of days.values()) {
    const ds = [...set].sort()
    const first = Date.parse(ds[0])
    const offs = ds.map((d) => Math.round((Date.parse(d) - first) / DAY))
    if (ds.length >= 2) two++
    if (first < todayMs) {
      d1N++
      if (offs.includes(1)) d1++
    }
    if (first <= todayMs - 7 * DAY) {
      d17N++
      if (offs.some((o) => o >= 1 && o <= 7)) d17++
    }
  }
  const dailyDays = new Map()
  for (const r of rows) if (r.d && r.e === 'daily_start') (dailyDays.get(r.d) ?? dailyDays.set(r.d, new Set()).get(r.d)).add(r.day)
  const streak = [...dailyDays.values()].filter((s) => s.size >= 2).length
  return { cohort: days.size, d1: { n: d1, N: d1N }, d17: { n: d17, N: d17N }, twoDays: { n: two, N: days.size }, dailyStreak: { n: streak, N: dailyDays.size } }
}

/** 원인 코드 이름(src/lib/spill/client/cause.ts CAUSE_CODES와 같은 순서 — 바뀌면 여기도). */
const CAUSE_NAMES = ['other', 'bad', 'crate', 'gates', 'timeout', 'acid', 'spark', 'dry', 'short', 'acid-water', 'acid-stone', 'dry-split', 'bad-acid', 'bad-gate']
const dist = (o, name = (k) => k) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${name(k)}=${n}`).join(' · ') || '없음'

/**
 * 지표 파일에 찍을 #296·#300 덩어리. 창 둘: 7일(now-7d 뒤)과 누적(COHORT_SINCE~).
 * @param {ReturnType<typeof parseRows>} all
 * @param {number} now epoch ms
 */
export function failRetryLines(all, now) {
  const today = new Date(now).toISOString().slice(0, 10)
  const windows = [
    ['7일', all.filter((r) => r.t > now - 7 * DAY)],
    [`누적 ${COHORT_SINCE.slice(5)}~`, all.filter((r) => r.day >= COHORT_SINCE)],
  ]
  const L = []
  const diag = diagnoseFirstMove(all, FIRST_MOVE_DEPLOYED)
  L.push(`### #296 play_first_move 진단 (배포 ${FIRST_MOVE_DEPLOYED.replace('T', ' ').slice(0, 16)}Z 뒤, 기기 = blob5)`)
  L.push(`- 판정: ${diag.verdict}`)
  L.push(`- 클리어 기기 ${diag.clearDevices} · 첫 수 기록 기기 ${diag.firstMoveDevices} · 클리어 있는데 첫 수 없음 ${diag.gap} · 기기 id 없는 클리어 ${diag.noDevice}건`)
  if (diag.gapClears.length) L.push(`- 차집합 기기의 클리어: ${diag.gapClears.join(' · ')}`)
  const EV = ['puzzle_land', 'challenge_start', 'challenge_clear', 'play_first_move', 'challenge_fail']
  L.push('', '| 날짜(UTC) | puzzle_land | challenge_start | challenge_clear | play_first_move | challenge_fail | fail/start |', '|---|---:|---:|---:|---:|---:|---:|')
  for (const c of dailyCounts(all, FIRST_MOVE_SINCE, EV)) {
    const fs = c.challenge_start ? `${Math.round((c.challenge_fail / c.challenge_start) * 100)}%` : '—'
    L.push(`| ${c.day} | ${EV.map((e) => c[e]).join(' | ')} | ${fs} |`)
  }
  const sampled = all.filter((r) => r.w > 1).length
  L.push(`- 샘플링: _sample_interval>1 행 ${sampled}개${sampled ? ' — 가중치로 셈' : ' — 표본 추출 없음'}`)

  L.push('', '### #300 실패·재시도 (레벨 플레이 기준, 데일리 표시 행은 따로)')
  for (const [name, rs] of windows) {
    const lv = rs.filter((r) => !r.daily)
    const f = failReport(lv)
    const fr = proxyFirstRun(lv)
    const runs = weight(lv.filter((r) => r.e === 'challenge_start'))
    const starters = devicesOf(lv.filter((r) => r.e === 'challenge_start')).size
    const rv = revisit(rs, today)
    const dly = rs.filter((r) => r.daily)
    L.push(`**${name}**`)
    L.push(`- challenge_fail ${f.total}건(x 없음 ${f.noX}) · 원인: ${dist(f.byCause, (k) => CAUSE_NAMES[k] ?? k)} · 시도 번호(5=5+): ${dist(f.byAttempt)}`)
    const lvl = Object.entries(retryByLevel(lv)).map(([ref, v]) => `${ref} 재시도 ${ratio(v.retry, v.N)}, 클리어 ${ratio(v.clear, v.N)}`)
    L.push(`- 실패 뒤(레벨별, 실패 ≥1 기기 분모): ${lvl.join(' · ') || '없음'}`)
    const frTag = sampleTag(fr.n)
    const frVal = frTag === '표본 부족' ? '—' : `${fr.medianSec}초` // N<10은 추정하지 않는다(#300 수락 기준)
    L.push(`- 첫 Run까지 시간 대리값(첫 puzzle_land→첫 challenge_start 중앙값): ${frVal} (N=${fr.n}${frTag ? ` ${frTag}` : ''}, 시작 없음 ${fr.landOnly}기기)`)
    L.push(`- challenge_start: Run ${runs}회 · 고유 기기 ${starters}`)
    L.push(`- 재방문(코호트 ${rv.cohort}기기): D1 ${ratio(rv.d1.n, rv.d1.N)} · D1–7 ${ratio(rv.d17.n, rv.d17.N)} · 2일 이상 ${ratio(rv.twoDays.n, rv.twoDays.N)}`)
    L.push(`- 데일리: 연속(조회 2일 이상) ${ratio(rv.dailyStreak.n, rv.dailyStreak.N)} · 데일리 표시 challenge_* ${weight(dly)}건(clear ${weight(dly.filter((r) => r.e === 'challenge_clear'))})${sampleTag(rv.dailyStreak.N) === '표본 부족' ? ' — 라이브로 판정 불가' : ''}`)
  }
  return L
}
