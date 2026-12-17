/**
 * 지표 파일 표기 — daily-metrics.mjs가 찍는 줄 가운데 뜻을 바로잡은 것들(순수 함수, 테스트 대상).
 * - #296(D-1209-03): '첫 Run까지 시간'(D-1203-12 기록 지표)은 play_first_move value(착지→이 페이지 첫 수 ms) 중앙값이다(firstRunLine).
 *   '7일 누적 1'은 결함이 아니라 창 문제였다 — 이벤트가 12-03 02:43Z 배포부터만 있는데, 7일 puzzle_land·challenge_start는 대부분 배포 전 행이었다.
 *   그래서 첫 수와 나란히 적는 puzzle_land는 같은 창(배포 뒤)만 센다.
 * - D-1209-11: `daily_start`는 /daily 마운트 때 나가는 조회 이벤트다(시작 버튼 아님). '데일리 페이지 조회'로 적고
 *   클리어율의 분모로 쓰지 않는다. 고유 기기 수는 '데일리 페이지 조회 기기'로 따로 적는다.
 * - D-1210-03(#344): 일별 기기 퍼널과 12-07 이후 보드 진입 0의 판정 한 줄, D-1210-04 재론 트리거 한 줄(funnelLines).
 * - D-1209-11(#312): QA 태그 landing 기기를 코호트 전체(11-20~)에서 골라 재방문·데일리 연속·#344 퍼널에서 기기째 뺀다(qaDevices).
 */
import { dropQa } from './north-star.mjs'

/** 이벤트 이름 → 지표 파일 표기. 원래 이름은 괄호로 남겨 AE 쿼리와 맞춰 볼 수 있게 한다. */
const EVENT_LABEL = { daily_start: '데일리 페이지 조회(daily_start)' }

/** 원본 행 조회·계산이 실패했을 때만 쓰는 줄(뒤에 이유를 붙인다) — 값을 지어내지 않는다. */
export const FIRST_RUN_FAIL_LINE = '첫 Run까지 시간(play_first_move): 측정 실패'

/** @param {{ event: string, n: number | string }[]} rows */
export function eventsLine(rows) {
  return `AE 이벤트 (7일): ${rows.map((r) => `${EVENT_LABEL[r.event] ?? r.event}=${r.n}`).join(' · ') || '없음'}`
}

/**
 * @param {unknown[]} devices devicesSql(['daily_start']) 결과(기기당 1행)
 * @param {Set<string> | null} [qa] #312 QA 기기 집합(north-star.mjs dropQa와 같은 뜻)
 */
export function dailyViewLine(devices, qa) {
  const { kept, note } = dropQa(devices, qa)
  return `데일리 페이지 조회 기기(7일, 고유 기기, daily_start): ${kept.length}${note} — 조회 이벤트라 클리어율 분모 아님(D-1209-11)`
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

/** challenge_clear 덧붙임 x = [moves, par](#301). 둘 다 1~9999 정수가 아니면 null — double3~4가 없으면 0,0(덧붙임 없음). */
export function parseClearX(x) {
  if (!Array.isArray(x) || x.length !== 2) return null
  const ns = x.map((v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v))
  return ns.every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 9999) ? ns : null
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
      v: Number(r.v) || 0, // double2: landing 1=홈·0=그 밖, gpu_unsupported 0=홈 샌드박스·1=퍼즐(#344)
      w: Number(r.w) || 1,
      x: r.e === 'challenge_fail' ? parseFailX([r.x1, r.x2, r.x3]) : r.e === 'challenge_clear' ? parseClearX([r.x1, r.x2]) : null,
      daily: false,
    }
  })
  const views = new Set(out.filter((r) => r.e === 'daily_start' && r.d).map((r) => `${r.d}|${r.day}|${r.ref}`))
  for (const r of out) r.daily = r.e.startsWith('challenge_') && views.has(`${r.d}|${r.day}|${r.ref}`)
  return out
}

const weight = (rs) => rs.reduce((s, r) => s + r.w, 0)
const devicesOf = (rs) => new Set(rs.filter((r) => r.d).map((r) => r.d))

/** 클라이언트(SpillPlayer)·서버 허용 목록(worker/track.ts)과 같은 이름 — worker/track.test.ts가 셋이 맞는지 본다. */
export const FIRST_MOVE_EVENT = 'play_first_move'

/**
 * #296: since(ISO 시각) 이후 클리어 가운데 첫 수 기록이 없는 것. 차집합 ≥1 = 결함, 0 = 표본 부족(8회차 회의).
 * 기기 차집합 = 클리어 기기 − 첫 수 기기.
 * 페이지 차집합 = 클리어 중, 그 기기의 클리어 직전 착지(puzzle_land, 페이지 로드마다 1회) 뒤~클리어 사이에 같은 판 첫 수가 없는 페이지.
 * 다른 판이나 이전 페이지 로드의 첫 수로 가려지는 부분 누락(데일리·특정 입력 경로만 빠지는 경우)까지 본다.
 * puzzle_land는 판 id가 아니라 UA 분류를 싣기 때문에 '직전 착지'로 페이지를 가른다. 착지 기록이 없으면 그 전 첫 수 아무것이나 인정한다.
 * 한계: 탭 두 개를 오가며 플레이하면 다른 탭의 착지가 끼어 오탐할 수 있다 — 차집합 클리어 목록(시각·판)으로 사람이 확인한다.
 */
export function diagnoseFirstMove(rows, since) {
  const from = Date.parse(since)
  const rs = rows.filter((r) => r.t >= from)
  const clears = rs.filter((r) => r.e === 'challenge_clear')
  const C = devicesOf(clears)
  const moves = rs.filter((r) => r.e === FIRST_MOVE_EVENT && r.d)
  const F = devicesOf(moves)
  const gapSet = new Set([...C].filter((d) => !F.has(d)))
  const gap = gapSet.size
  const lands = rs.filter((r) => r.e === 'puzzle_land' && r.d)
  const pageOf = (c) => lands.reduce((m, r) => (r.d === c.d && r.t <= c.t && r.t > m ? r.t : m), -Infinity)
  const missed = []
  const pages = new Set()
  for (const c of clears) {
    if (!c.d) continue
    const start = pageOf(c)
    if (moves.some((m) => m.d === c.d && m.ref === c.ref && m.t >= start && m.t <= c.t)) continue
    missed.push(c)
    pages.add(`${c.d}|${c.ref}|${start}`)
  }
  const pageGap = pages.size
  // 차집합 클리어의 시각·판(기기 id는 적지 않는다) — 데일리·배포 경계·탭 오감 등 오판 여부를 사람이 확인할 수 있게. 기기 차집합 ⊆ 페이지 차집합
  const gapClears = missed.map((r) => `${new Date(r.t).toISOString().slice(5, 16).replace('T', ' ')}Z ${r.ref}${r.daily ? '(데일리)' : ''}`)
  const noDevice = weight(clears.filter((r) => !r.d))
  const verdict =
    C.size === 0
      ? '판정 불가(클리어 기기 0)'
      : gap >= 1
        ? `결함 — 클리어 기기 ${C.size} 중 첫 수 기록 없음 ${gap}`
        : pageGap >= 1
          ? `결함 — 페이지 ${pageGap}개에서 클리어 전 같은 판 첫 수 기록 없음(클리어 기기 ${C.size})`
          : `표본 부족 — 차집합 0(클리어 기기 ${C.size})`
  return { clearDevices: C.size, firstMoveDevices: F.size, gap, pageGap, gapClears, noDevice, verdict }
}

/**
 * #296 '첫 Run까지 시간'(D-1203-12 기록 지표, 관문 아님): play_first_move value = 착지(puzzle_land) → 이 페이지 첫 수 ms, 페이지당 1회(#215).
 * 넘긴 행(이미 창으로 자른 것)에서 첫 수 중앙값(가중치만큼)과 같은 창의 puzzle_land 수를 센다.
 */
export function firstMoveStats(rows) {
  const fm = rows.filter((r) => r.e === FIRST_MOVE_EVENT)
  const vals = []
  for (const r of fm) for (let i = 0; i < Math.max(1, Math.round(r.w)); i++) vals.push(r.v)
  vals.sort((a, b) => a - b)
  const n = vals.length
  const medianMs = n === 0 ? null : n % 2 ? vals[(n - 1) / 2] : (vals[n / 2 - 1] + vals[n / 2]) / 2
  // rows = 실제 표본(AE 행) 수 — 표본 표기(D-1209-11)는 이것으로 정한다. n = 가중치(_sample_interval)를 넣은 추정 건수(중앙값에만 쓴다)
  return { rows: fm.length, n, medianMs, lands: weight(rows.filter((r) => r.e === 'puzzle_land')) }
}

/**
 * 지표 파일 한 줄: 7일과 배포 뒤 누적. 두 창 모두 배포 시각(FIRST_MOVE_DEPLOYED) 앞은 자른다 — #296의 '7일 누적 1'은
 * 배포 전 puzzle_land·challenge_start가 대부분인 7일 합과 배포 뒤에만 있는 첫 수를 나란히 읽은 데서 나왔다.
 * N<10이면 값을 적지 않는다(D-1209-11, #300 '추정하지 않음').
 * @param {ReturnType<typeof parseRows>} rows
 * @param {number} now epoch ms
 */
export function firstRunLine(rows, now) {
  const deployed = Date.parse(FIRST_MOVE_DEPLOYED)
  const part = (name, keep) => {
    const s = firstMoveStats(rows.filter((r) => r.t >= deployed && keep(r)))
    const tag = sampleTag(s.rows) // 가중 건수가 아니라 실제 행 수 — 샘플링된 1행이 'N=10 방향만'이 되지 않게
    const val = tag === '표본 부족' ? '—' : `${(Math.round(s.medianMs / 100) / 10).toFixed(1)}초`
    const w = s.n !== s.rows ? ` · 가중 ${s.n}건` : ''
    return `${name} ${val} (N=${s.rows}${tag ? ` ${tag}` : ''}${w}, 같은 창 puzzle_land ${s.lands})`
  }
  const since = FIRST_MOVE_DEPLOYED.slice(5, 16).replace('T', ' ')
  return `첫 Run까지 시간(${FIRST_MOVE_EVENT} = 착지→첫 수, 페이지당 1회 중앙값): ${part('7일', (r) => r.t > now - 7 * DAY)} · ${part(`배포 뒤 누적(${since}Z~)`, () => true)}`
}

/** #301: 자동 힌트 노출·Watch 시작(건수·기기)과 Par 달성(x 있는 클리어 중 moves ≤ par, 가중치). 클라이언트 발화 전에는 0이 정상. */
export function hintParLine(rows) {
  const hint = rows.filter((r) => r.e === 'hint_shown')
  const watch = rows.filter((r) => r.e === 'watch_start')
  const clears = rows.filter((r) => r.e === 'challenge_clear')
  const withX = clears.filter((r) => r.x)
  const par = withX.filter((r) => r.x[0] <= r.x[1])
  return `- 힌트·Watch·Par(#301): hint_shown ${weight(hint)}건(기기 ${devicesOf(hint).size}) · watch_start ${weight(watch)}건(기기 ${devicesOf(watch).size}) · challenge_clear ${weight(clears)}건 중 x 있음 ${weight(withX)} · Par 달성(moves ≤ par) ${ratio(weight(par), weight(withX))}`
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
 * @param {typeof funnelLines} [funnel] #344 덩어리(테스트에서 실패를 흉내 낼 때만 바꾼다)
 */
export function failRetryLines(all, now, funnel = funnelLines) {
  const today = new Date(now).toISOString().slice(0, 10)
  const qa = qaDevices(all) // 코호트 전체에서 고른다 — 7일 창에서도 이 집합으로 뺀다(8회차: 7일 넘게 지나 다시 온 QA 기기)
  const windows = [
    ['7일', all.filter((r) => r.t > now - 7 * DAY)],
    [`누적 ${COHORT_SINCE.slice(5)}~`, all.filter((r) => r.day >= COHORT_SINCE)],
  ]
  const L = []
  const diag = diagnoseFirstMove(all, FIRST_MOVE_DEPLOYED)
  L.push(`### #296 play_first_move 진단 (배포 ${FIRST_MOVE_DEPLOYED.replace('T', ' ').slice(0, 16)}Z 뒤, 기기 = blob5)`)
  L.push(`- 판정: ${diag.verdict}`)
  L.push(`- 클리어 기기 ${diag.clearDevices} · 첫 수 기록 기기 ${diag.firstMoveDevices} · 클리어 있는데 첫 수 없음 ${diag.gap} · 페이지 차집합 ${diag.pageGap} · 기기 id 없는 클리어 ${diag.noDevice}건`)
  if (diag.gapClears.length) L.push(`- 차집합 클리어(직전 착지 뒤 같은 판 첫 수 없음): ${diag.gapClears.join(' · ')}`)
  const EV = ['puzzle_land', 'challenge_start', 'challenge_clear', FIRST_MOVE_EVENT, 'challenge_fail']
  L.push('', '| 날짜(UTC) | puzzle_land | challenge_start | challenge_clear | play_first_move | challenge_fail | fail/start |', '|---|---:|---:|---:|---:|---:|---:|')
  for (const c of dailyCounts(all, FIRST_MOVE_SINCE, EV)) {
    const fs = c.challenge_start ? `${Math.round((c.challenge_fail / c.challenge_start) * 100)}%` : '—'
    L.push(`| ${c.day} | ${EV.map((e) => c[e]).join(' | ')} | ${fs} |`)
  }
  const sampled = all.filter((r) => r.w > 1).length
  L.push(`- 샘플링: _sample_interval>1 행 ${sampled}개${sampled ? ' — 가중치로 셈' : ' — 표본 추출 없음'}`)

  L.push('', '### #300 실패·재시도 (레벨 플레이 기준, 데일리 표시 행은 따로)')
  L.push(qaLine(all, qa))
  for (const [name, rs] of windows) {
    const clean = withoutDevices(rs, qa) // 재방문·데일리 줄만 QA 제외(#312). 실패·재시도·대리값은 그대로
    const lv = rs.filter((r) => !r.daily)
    const f = failReport(lv)
    const fr = proxyFirstRun(lv)
    const runs = weight(lv.filter((r) => r.e === 'challenge_start'))
    const starters = devicesOf(lv.filter((r) => r.e === 'challenge_start')).size
    const rv = revisit(clean, today)
    const dly = clean.filter((r) => r.daily)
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
    L.push(hintParLine(lv)) // #301 — 창 덩어리 끝(위 6줄 순서 불변)
  }
  // #344: daily-metrics.mjs를 바꾸지 않고(#312와 겹침 0) 같은 원본 행 덩어리 끝에 붙인다. 퍼널이 실패해도 위 #296·#300 줄은 남긴다.
  try {
    L.push('', ...funnel(all, now))
  } catch (e) {
    L.push('', `### #344 일별 기기 퍼널: 실패 (${String(e?.message ?? e).split('\n')[0]})`)
  }
  return L
}

// ── #344 일별 기기 퍼널(D-1210-03) ─────────────────────────────────────────────
// 기기 = blob5(기기 id 없는 행은 세지 않는다). 날 = UTC 날짜. 창 합계는 기기-일(같은 기기라도 날이 다르면 따로) 단위다.
// 퍼널은 같은 UTC 날의 같은 기기로 묶는다: 방문(landing) → 홈 landing → 첫 붓기 · 보드 진입(daily_start∪puzzle_land) → Run → 클리어.
// 첫 붓기는 홈 안의 곁가지라 보드 진입의 분모는 홈 landing이다(D-1210-03 판정 규칙 ④와 같은 비율).

/** 기준선·비교 창(UTC 날, 양끝 포함). D-1210-03. */
export const FUNNEL_BASE = ['2026-11-20', '2026-12-06']
export const FUNNEL_BASE_LATE = ['2026-12-03', '2026-12-06']
export const FUNNEL_CMP = ['2026-12-07', '2026-12-13']
/** '최근 7일' 비교 창 일수. 카드(12-10)의 비교 창은 지났으니 판정 규칙·문턱·기준선은 그대로 두고 비교 창만 바꿔 한 줄 병기한다. */
export const RECENT_DAYS = 7
/** 상위 3기기 점유율 구간(카드 #344 범위 5). 마지막 구간 끝은 오늘. */
export const SHARE_SEGMENTS = [['2026-11-20', '2026-12-01'], ['2026-12-02', '2026-12-03'], ['2026-12-04', '2026-12-06'], ['2026-12-07', null]]
/** 판정 문턱(D-1210-03). 퍼센트 정수로 두고 정수 교차곱으로 비교한다(0.7을 곱하면 70% 경계가 부동소수 오차로 흔들린다). */
export const SHARE_MIN_PCT = 70
export const COMPOSITION_MIN_PCT = 70
export const HOME_N_MIN = 20
/** 재론 트리거(D-1210-04): 14일 안에 번호 차이 9로 같은 판 재조회 기기 ≥3, 또는 데일리 조회 기기 N≥10. */
export const RELITIGATE_DAYS = 14
export const RELITIGATE_REPEAT = 3
export const RELITIGATE_N = 10
const CYCLE = 9 // 데일리 풀 9판 — 번호 차이 9 = 같은 판(scripts/checks/daily-map.test.ts가 고정)
const WINDOW30 = 30 * 60_000

const pct = (x) => `${Math.round(x * 100)}%`
const addDays = (day, k) => new Date(Date.parse(day) + k * DAY).toISOString().slice(0, 10)
const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY)

/** 이항 비율 95% 상한. n=0이면 3/N(셋의 규칙), n>0이면 단측 정확(Clopper-Pearson) 상한. 100%에서 자른다. */
export function upper95(n, N) {
  if (N <= 0 || n >= N) return 1
  if (n === 0) return Math.min(1, 3 / N)
  // P(X ≤ n | N, p) = 0.05인 p — 이분법(CDF는 p에 대해 감소)
  const cdf = (p) => {
    let logC = 0
    let s = 0
    for (let k = 0; k <= n; k++) {
      if (k > 0) logC += Math.log(N - k + 1) - Math.log(k)
      s += Math.exp(logC + k * Math.log(p) + (N - k) * Math.log1p(-p))
    }
    return s
  }
  let lo = n / N
  let hi = 1
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (cdf(mid) > 0.05) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** 퍼널 n/N 표기: D-1209-11 표본 표기(ratio) + n=0이면 95% 상한 3/N. */
export function funnelRatio(n, N) {
  return n === 0 && N > 0 ? `${ratio(n, N)} · 상한 ${pct(upper95(0, N))}` : ratio(n, N)
}

/** 기기-일 묶음: Map<'day|기기', 기록>. from~to(UTC 날, 양끝 포함) 행만. */
function deviceDays(rows, from, to) {
  const m = new Map()
  for (const r of rows) {
    if (!r.d || r.day < from || r.day > to) continue
    const k = `${r.day}|${r.d}`
    let g = m.get(k)
    if (!g) m.set(k, (g = { day: r.day, homeT: [], boardT: [], landing: false, nonhome: false, fs: false, ds: false, pl: false, cs: false, cc: false, gpu: false }))
    if (r.e === 'landing') {
      g.landing = true
      if (r.v === 1) g.homeT.push(r.t)
      else g.nonhome = true
    } else if (r.e === 'first_stroke') g.fs = true
    else if (r.e === 'daily_start' || r.e === 'puzzle_land') {
      g[r.e === 'daily_start' ? 'ds' : 'pl'] = true
      g.boardT.push(r.t)
    } else if (r.e === 'challenge_start') g.cs = true
    else if (r.e === 'challenge_clear') g.cc = true
    else if (r.e === 'gpu_unsupported' && r.v === 0) g.gpu = true
  }
  return m
}

/** 기기-일 기록들 → 퍼널 칸 수. */
function tally(groups) {
  const c = { V: 0, H: 0, NH: 0, FS: 0, DS: 0, PL: 0, B: 0, R: 0, C: 0, HFS: 0, HB: 0, HBR: 0, HBRC: 0, H30: 0, instr: 0 }
  const gpu = { with: { n: 0, N: 0 }, without: { n: 0, N: 0 } }
  for (const g of groups) {
    const home = g.homeT.length > 0
    const board = g.ds || g.pl
    c.V += g.landing ? 1 : 0
    c.H += home ? 1 : 0
    c.NH += g.nonhome ? 1 : 0
    c.FS += g.fs ? 1 : 0
    c.DS += g.ds ? 1 : 0
    c.PL += g.pl ? 1 : 0
    c.B += board ? 1 : 0
    c.R += g.cs ? 1 : 0
    c.C += g.cc ? 1 : 0
    c.instr += g.cs && !g.pl ? 1 : 0 // 판정 ① 계측: puzzle_land 없이 challenge_start
    if (!home) continue
    c.HFS += g.fs ? 1 : 0
    c.HB += board ? 1 : 0
    c.HBR += board && g.cs ? 1 : 0
    c.HBRC += board && g.cs && g.cc ? 1 : 0
    c.H30 += g.homeT.some((h) => g.boardT.some((b) => b >= h && b - h <= WINDOW30)) ? 1 : 0 // 보조 열
    const side = g.gpu ? gpu.with : gpu.without // WebGPU 없는 홈은 'Solve today'가 첫 화면 안 — 표시만
    side.N++
    if (board) side.n++
  }
  return { ...c, gpu }
}

/** UTC 일별 기기 수 표(from~to 모든 날, 이벤트 없는 날은 0). */
export function dailyFunnel(rows, from, to) {
  const byDay = new Map()
  for (const g of deviceDays(rows, from, to).values()) (byDay.get(g.day) ?? byDay.set(g.day, []).get(g.day)).push(g)
  const out = []
  for (let day = from; day <= to; day = addDays(day, 1)) out.push({ day, ...tally(byDay.get(day) ?? []) })
  return out
}

/** 창 합계(기기-일). days = 오늘에서 자른 창 일수(부분 창이면 7보다 작다). */
export function windowFunnel(rows, from, to, today) {
  const end = to < today ? to : today
  const days = end < from ? 0 : dayDiff(from, end) + 1
  return { from, to, days, ...tally(deviceDays(rows, from, end).values()) }
}

/** from~to(to=null이면 끝 없음) puzzle_land·challenge_start 가중 건수 중 상위 3기기 몫. */
export function top3Share(rows, from, to) {
  const by = new Map()
  for (const r of rows) {
    if (!r.d || (r.e !== 'puzzle_land' && r.e !== 'challenge_start') || r.day < from || (to && r.day > to)) continue
    by.set(r.d, (by.get(r.d) ?? 0) + r.w)
  }
  const ws = [...by.values()].sort((a, b) => b - a)
  return { top: ws.slice(0, 3).reduce((s, w) => s + w, 0), total: ws.reduce((s, w) => s + w, 0), devices: ws.length }
}

/**
 * D-1210-03 판정(위에서부터 첫 해당). 70% 비교는 정수 교차곱(×100 대 ×70)이라 경계가 부동소수 오차로 흔들리지 않는다.
 * @param {{ instr: number, baseTop3: {top: number, total: number}, base: {days: number, NH: number, PL: number, H: number, HB: number}, cmp: {days: number, NH: number, PL: number, H: number, HB: number} }} a
 * @returns {{ branch: string, why: string }}
 */
export function funnelVerdict({ instr, baseTop3, base, cmp }) {
  if (instr >= 1) return { branch: '계측', why: `비교 창에 puzzle_land 없는 challenge_start 기기-일 ${instr}` }
  if (baseTop3.total > 0 && baseTop3.top * 100 >= baseTop3.total * SHARE_MIN_PCT)
    return { branch: '기준선 오염', why: `기준선 상위 3기기 점유율 ${pct(baseTop3.top / baseTop3.total)} (${baseTop3.top}/${baseTop3.total}건) ≥ ${SHARE_MIN_PCT}%` }
  // 하루 평균 감소 X_b/days_b − X_c/days_c를 days_b·days_c로 곱한 정수
  const drop = (k) => base[k] * cmp.days - cmp[k] * base.days
  const dPL = drop('PL')
  const dNH = drop('NH')
  const perDay = (x) => (base.days && cmp.days ? (x / (base.days * cmp.days)).toFixed(2) : '—')
  if (cmp.days > 0 && dPL > 0 && dNH * 100 >= dPL * COMPOSITION_MIN_PCT)
    return { branch: '유입 구성 변화', why: `하루 평균 비홈 landing 기기 감소 ${perDay(dNH)} ≥ puzzle_land 기기 감소 ${perDay(dPL)}의 ${COMPOSITION_MIN_PCT}%` }
  const baseRate = base.H > 0 ? base.HB / base.H : null
  const ub = upper95(cmp.HB, cmp.H)
  if (cmp.H >= HOME_N_MIN && baseRate !== null && ub < baseRate / 2)
    return { branch: '동선', why: `홈→보드 진입 ${cmp.HB}/${cmp.H}, 95% 상한 ${pct(ub)} < 기준선 ${pct(baseRate)}의 절반` }
  const parts = [`홈 landing 기기-일 ${cmp.H}${cmp.H < HOME_N_MIN ? ` < ${HOME_N_MIN}` : ''}`, `홈→보드 상한 ${cmp.H ? pct(ub) : '—'}`, `기준선 ${baseRate === null ? '—' : pct(baseRate)}`]
  if (dPL > 0) parts.push(`비홈 감소 ${perDay(dNH)}/puzzle_land 감소 ${perDay(dPL)}`)
  else parts.push('puzzle_land 감소 없음')
  return { branch: '판정 불가', why: parts.join(' · ') }
}

// ── #312 QA 기기 제외(D-1209-11, 8·11회차) ─────────────────────────────────────
/**
 * QA 태그 landing ref. `tag-qa` = src/lib/sand/landing.ts LANDING_TAGS에 qa가 들어간 뒤(12-13 뒤, 동결 해제 후) 값.
 * `tag-other` = 그 전까지 `?ref=qa`가 기록되는 값(모르는 ?ref= 태그는 모두 tag-other). 마케팅 링크는 알려진 태그만 쓰고,
 * 12-01~10 지표 10개에서 tag-other는 0이었다(과거 오염 0, 8회차 실측). src 변경이 머지되면 tag-other를 뺄지 다시 본다.
 * `tag-itch`(#427)는 외부 유입이라 여기 넣지 않는다 — LANDING_TAGS에 itch가 없던 동안 `?ref=itch`는 tag-other로 QA에 빠졌다.
 */
export const QA_LANDING_REFS = ['tag-qa', 'tag-other']
const QA_REFS = new Set(QA_LANDING_REFS)

/**
 * QA 기기: 코호트(COHORT_SINCE~) 전체에서 QA 태그 landing이 한 번이라도 있는 기기(blob5). 7일 창이 아니다(8회차 PX).
 * 한계: 태그 없이 들어온 팀 기기는 못 잡는다(#344 '기준선 상위 3기기 점유율' 가지가 따로 잡는다).
 */
export function qaDevices(rows) {
  return new Set(rows.filter((r) => r.d && r.e === 'landing' && QA_REFS.has(r.ref) && r.day >= COHORT_SINCE).map((r) => r.d))
}

/**
 * 기기째 뺀다 — landing 행만이 아니라 그 기기의 모든 행(daily_start·challenge_* 등). 기기 id 없는 행은 남긴다.
 * @template {{ d: string }} T
 * @param {T[]} rows
 * @param {Set<string>} set
 * @returns {T[]}
 */
export function withoutDevices(rows, set) {
  return set.size ? rows.filter((r) => !set.has(r.d)) : rows
}

/** 지표 파일 한 줄: 'QA 제외 기기 n'(카드 #312 수락 기준), 태그별 기기 수, 적용 범위, 한계. 기기 id는 적지 않는다. */
export function qaLine(rows, qa) {
  const by = QA_LANDING_REFS.map((ref) => {
    const n = new Set(rows.filter((r) => r.d && qa.has(r.d) && r.e === 'landing' && r.ref === ref && r.day >= COHORT_SINCE).map((r) => r.d)).size
    return `${ref} ${n}`
  })
  return (
    `- QA 제외 기기 ${qa.size} (#312, 코호트 ${COHORT_SINCE.slice(5)}~ 전체에서 landing ${by.join(' · ')}기기, 겹치면 하나로) — ` +
    '재방문·데일리·북극성 기기 수·#344 퍼널에서 기기째 뺌(#296 진단·실패·재시도·대리값은 그대로) · 태그 없이 들어온 팀 기기는 못 잡음(#344 상위 3기기 가지)'
  )
}

/** D-1210-04 재론 트리거: 최근 14일(오늘 포함) 안에서 번호 차이 9로 같은 판(ref)을 다시 조회한 기기, 데일리 조회 기기 N. */
export function relitigate(rows, now) {
  const today = new Date(now).toISOString().slice(0, 10)
  const from = addDays(today, -(RELITIGATE_DAYS - 1))
  const views = new Map()
  for (const r of rows) {
    if (!r.d || r.e !== 'daily_start' || r.day < from || r.day > today) continue
    ;(views.get(r.d) ?? views.set(r.d, new Set()).get(r.d)).add(`${r.day}|${r.ref}`)
  }
  let repeat = 0
  for (const set of views.values()) if ([...set].some((k) => { const [day, ref] = k.split('|'); return set.has(`${addDays(day, CYCLE)}|${ref}`) })) repeat++
  const dailyN = views.size
  return { repeat, dailyN, fired: repeat >= RELITIGATE_REPEAT || dailyN >= RELITIGATE_N }
}

/** 최근 7일 = 오늘 빼고 어제까지 완결된 UTC 7일(양끝 포함). 기준선과 겹치면 기준선 다음 날부터 자른다. */
export function recentWindow(today) {
  const from = addDays(today, -RECENT_DAYS)
  const afterBase = addDays(FUNNEL_BASE[1], 1)
  return [from < afterBase ? afterBase : from, addDays(today, -1)]
}

function verdictFor(rows, today, cmpWindow = FUNNEL_CMP) {
  const base = windowFunnel(rows, ...FUNNEL_BASE, today)
  const cmp = windowFunnel(rows, ...cmpWindow, today)
  return funnelVerdict({ instr: cmp.instr, baseTop3: top3Share(rows, ...FUNNEL_BASE), base, cmp })
}

/**
 * 지표 파일 #344 덩어리: 일별 표(11-20~오늘), 창 요약, 상위 3기기 점유율, 판정(카드 정의 비교 창 + 최근 7일), 재론 트리거 한 줄. 기기 id·경로는 적지 않는다.
 * @param {ReturnType<typeof parseRows>} all
 * @param {number} now epoch ms
 */
export function funnelLines(all0, now) {
  const today = new Date(now).toISOString().slice(0, 10)
  const qa = qaDevices(all0)
  const all = withoutDevices(all0, qa) // #312: 표·창 요약·점유율·재론 트리거는 QA 제외 뒤. 판정만 제외 전·후 둘 다
  const L = [`### #344 일별 기기 퍼널 (D-1210-03, UTC 날·기기 = blob5, 같은 날 같은 기기로 묶음, QA 제외 후 — 기기 ${qa.size}, #312)`]
  L.push('| 날짜(UTC) | 방문(landing) | 홈 landing | 비홈 landing | 첫 붓기 | daily_start | puzzle_land | 보드 진입(∪) | Run | 클리어 | 홈→보드 | 홈→보드 30분 |')
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|')
  for (const c of dailyFunnel(all, COHORT_SINCE, today)) {
    L.push(`| ${c.day} | ${c.V} | ${c.H} | ${c.NH} | ${c.FS} | ${c.DS} | ${c.PL} | ${c.B} | ${c.R} | ${c.C} | ${funnelRatio(c.HB, c.H)} | ${funnelRatio(c.H30, c.H)} |`)
  }
  L.push('- 보드 진입 = 같은 날 daily_start 또는 puzzle_land(/play·데일리 보드). Run = challenge_start, 클리어 = challenge_clear. 홈→보드 30분은 보조 열이다.')
  L.push('', '**창 요약(기기-일)**')
  const recent = recentWindow(today)
  const windows = [['기준선', ...FUNNEL_BASE], ['기준선(병기)', ...FUNNEL_BASE_LATE], ['비교', ...FUNNEL_CMP], [`최근 ${RECENT_DAYS}일`, ...recent]]
  for (const [name, from, to] of windows) {
    const w = windowFunnel(all, from, to, today)
    const full = dayDiff(from, to) + 1
    const span = `${name} ${from.slice(5)}~${to.slice(5)}${w.days < full ? ` (부분 ${w.days}/${full}일)` : ` (${full}일)`}`
    if (w.days === 0) {
      L.push(`- ${span}: 아직 시작 전`)
      continue
    }
    L.push(
      `- ${span}: 방문 ${w.V} → 홈 landing ${funnelRatio(w.H, w.V)} → 첫 붓기 ${funnelRatio(w.HFS, w.H)} · 보드 진입 ${funnelRatio(w.HB, w.H)}` +
        ` → Run ${funnelRatio(w.HBR, w.HB)} → 클리어 ${funnelRatio(w.HBRC, w.HBR)}`,
    )
    L.push(
      `  - 보조: 30분 창 ${funnelRatio(w.H30, w.H)} · 비홈 landing ${w.NH} · puzzle_land ${w.PL} · 계측(puzzle_land 없는 Run) ${w.instr}` +
        ` · 시작 화면 누수(보드 뒤 Run 없음) ${w.HB - w.HBR} · WebGPU 없음 홈→보드 ${funnelRatio(w.gpu.with.n, w.gpu.with.N)}, 있음 ${funnelRatio(w.gpu.without.n, w.gpu.without.N)} (판정 미사용)`,
    )
  }
  const segs = SHARE_SEGMENTS.map(([from, to]) => {
    const s = top3Share(all, from, to)
    return `${from.slice(5)}~${to ? to.slice(5) : ''} ${s.total ? `${pct(s.top / s.total)} (${s.top}/${s.total}건, 기기 ${s.devices})` : '— (0건)'}`
  })
  L.push(`- puzzle_land·challenge_start 상위 3기기 점유율: ${segs.join(' · ')}`)
  const before = verdictFor(all0, today)
  const after = verdictFor(all, today)
  const cmpDays = windowFunnel(all, ...FUNNEL_CMP, today).days
  const partial = cmpDays < 7 ? ` — 비교 창 부분 ${cmpDays}/7일, 확정은 12-14 보고` : ''
  const same = before.branch === after.branch ? '같음' : '다름'
  L.push('', `- 판정(D-1210-03, QA 제외 전): ${before.branch} — ${before.why}${partial}`)
  L.push(`- 판정(D-1210-03, QA 제외 후 · 기기 ${qa.size}): ${after.branch} — ${after.why} (제외 전과 ${same})`)
  // 위 두 줄 = 카드 정의 그대로(비교 12-07~13). 아래 한 줄 = 같은 규칙·문턱·기준선, 비교 창만 최근 7일(QA 제외 후, 제외 전 값 병기).
  const rBefore = verdictFor(all0, today, recent)
  const rAfter = verdictFor(all, today, recent)
  L.push(
    `- 판정(D-1210-03, 최근 ${RECENT_DAYS}일 ${recent.map((d) => d.slice(5)).join('~')} · 기준선·문턱 그대로, QA 제외 후 · 기기 ${qa.size}): ${rAfter.branch} — ${rAfter.why}` +
      ` (제외 전 ${rBefore.branch} — ${rBefore.branch === rAfter.branch ? '같음' : '다름'})`,
  )
  const rl = relitigate(all, now)
  L.push(
    `- 재론 트리거(D-1210-04, ${RELITIGATE_DAYS}일): 번호 차이 ${CYCLE}로 같은 판 재조회 기기 ${rl.repeat}(≥${RELITIGATE_REPEAT}) · 데일리 조회 기기 N=${rl.dailyN}(≥${RELITIGATE_N}) → ${rl.fired ? '발동 — D2 회의에 새 근거로' : '미발동'}`,
  )
  return L
}
