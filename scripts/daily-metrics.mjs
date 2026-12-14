/**
 * 데일리 스탠드업용 지표 요약 — 어제(24h)와 지난 7일을 나란히 찍는다.
 *
 * 소스
 *   - D1(원격): wrangler OAuth 로그인만 있으면 된다. 갤러리 업로드·투표, Spill 첫 클리어, 옛 데일리 제출.
 *   - Analytics Engine(선택): CF_ACCOUNT_ID + CF_API_TOKEN(Account Analytics Read) 환경변수가 있으면
 *     이벤트별 카운트와 referrer 상위를 추가로 찍는다. 없으면 건너뛴다.
 *   - 존 트래픽(선택): 같은 토큰에 Zone:Read + Zone Analytics:Read가 있으면 일별 요청·페이지뷰·고유 방문자(봇 포함)를 찍는다.
 *
 * 다른 프로젝트로 옮길 때는 QUERIES 표만 바꾼다(출력·실행 로직은 공용).
 *
 * 실행: node scripts/daily-metrics.mjs
 */

import { devicesSql, firstPourSql, northStarLines, TOUCH_EVENTS } from './north-star.mjs'
import { COHORT_SINCE, dailyViewLine, eventsLine, failRetryLines, FIRST_RUN_FAIL_LINE, firstRunLine, parseRows, qaDevices, rawEventsSql } from './metrics-report.mjs'

/** 측정 PR(익명 기기 id·first_stroke) prod 배포일(UTC). 이 날 전 이벤트엔 기기 id가 없다. */
const MEASURE_SINCE = '2026-11-20'
const DB = 'sandlab-gallery'
const ZONE = 'sandlab.app'
const DAY = 86_400_000

// [라벨, (since: epoch ms) => SQL]. 결과는 첫 행의 n 컬럼.
const QUERIES = [
  ['갤러리 업로드', (s) => `SELECT COUNT(*) n FROM scenes WHERE created_at > ${s}`],
  ['갤러리 투표', (s) => `SELECT COUNT(*) n FROM votes WHERE created_at > ${s}`],
  ['Spill 첫 클리어', (s) => `SELECT COUNT(*) n FROM spill_seen WHERE created_at > ${s}`],
  ['Spill 클리어 유저(IP)', (s) => `SELECT COUNT(DISTINCT ip) n FROM spill_seen WHERE created_at > ${s}`],
  ['옛 데일리 제출', (s) => `SELECT COUNT(*) n FROM daily_results WHERE created_at > ${s}`],
]

const BREAKDOWN = {
  label: 'Spill 레벨별 첫 클리어 (7일)',
  sql: (s) =>
    `SELECT level_id k, COUNT(*) n FROM spill_seen WHERE created_at > ${s} GROUP BY level_id ORDER BY level_id`,
}

// D1 REST API 직접 조회(wrangler CLI는 실패 원인을 'Command failed'로만 남겨 진단이 안 됐다).
// 필요 권한: 토큰 Account 정책의 D1 Edit(쿼리 엔드포인트). 네트워크 실패는 2번까지 재시도.
const D1_ID = '75e9cf5f-82b9-4784-9a5b-cec215df3909' // wrangler.jsonc의 database_id
async function d1(sql, tries = 3) {
  const { CF_ACCOUNT_ID: acct, CF_API_TOKEN: token } = process.env
  if (!acct || !token) throw new Error('CF_ACCOUNT_ID·CF_API_TOKEN 없음')
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${acct}/d1/database/${D1_ID}/query`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ sql }),
      })
      const j = await res.json().catch(() => ({}))
      if (!res.ok || !j.success) {
        const msg = (j.errors ?? []).map((e) => `${e.code} ${e.message}`).join('; ') || `HTTP ${res.status}`
        const err = new Error(`D1 ${res.status}: ${msg}`)
        err.permanent = res.status === 400 || res.status === 401 || res.status === 403
        throw err
      }
      return j.result[0].results
    } catch (e) {
      if (e.permanent || i >= tries) throw e
    }
  }
}

async function ae(sql) {
  const { CF_ACCOUNT_ID: id, CF_API_TOKEN: token } = process.env
  if (!id || !token) return null
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${id}/analytics_engine/sql`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: sql,
  })
  if (!res.ok) throw new Error(`AE ${res.status}: ${await res.text()}`)
  return (await res.json()).data
}

const now = Date.now()
const d1Since = now - DAY
const d7Since = now - 7 * DAY

console.log(`# 샌드랩 지표 — ${new Date(now).toISOString().slice(0, 16).replace('T', ' ')} UTC\n`)
console.log('| 지표 | 24h | 7일 |\n|---|---:|---:|')
for (const [label, q] of QUERIES) {
  try {
    console.log(`| ${label} | ${(await d1(q(d1Since)))[0].n} | ${(await d1(q(d7Since)))[0].n} |`)
  } catch (e) {
    console.log(`| ${label} | 실패 | ${String(e.message).split('\n')[0]} |`)
  }
}

// 오늘 방문자(홈 공개 줄과 같은 숫자 — 워커가 같은 날 같은 IP를 한 번만 센 고유 방문자, 봇 UA 제외, UTC 날짜).
// 보고 형식(OPERATING·SESSION-GUIDE): '방문자(UTC): 어제 N / 오늘 지금까지 N'.
try {
  const today = new Date(now).toISOString().slice(0, 10)
  const yday = new Date(now - DAY).toISOString().slice(0, 10)
  const rows = await d1(`SELECT day, visitors FROM visit_days WHERE day > '${new Date(d7Since).toISOString().slice(0, 10)}' ORDER BY day`)
  const v = (d) => rows.find((r) => r.day === d)?.visitors ?? 0
  console.log(`\n방문자(UTC, 사이트 집계): 어제 ${v(yday)} / 오늘 지금까지 ${v(today)} (${new Date(now).toISOString().slice(11, 16)} UTC 기준)`)
  console.log(`방문자 7일: ${rows.map((r) => `${r.day.slice(5)}=${r.visitors}`).join(' · ') || '없음'}`)
} catch (e) {
  console.log(`\n방문자: 실패 (${String(e.message).split('\n')[0]})`)
}

try {
  const rows = await d1(BREAKDOWN.sql(d7Since))
  console.log(`\n${BREAKDOWN.label}: ${rows.length ? rows.map((r) => `${r.k}=${r.n}`).join(' · ') : '없음'}`)
} catch (e) {
  console.log(`\n${BREAKDOWN.label}: 실패 (${e.message.split('\n')[0]})`)
}

try {
  const events = await ae(
    `SELECT blob1 AS event, SUM(_sample_interval) AS n FROM sandlab_events
     WHERE timestamp > NOW() - INTERVAL '7' DAY GROUP BY event ORDER BY n DESC`,
  )
  if (!events) {
    console.log('\nAE: CF_ACCOUNT_ID·CF_API_TOKEN 없음 — 건너뜀')
  } else {
    console.log(`\n${eventsLine(events)}`)
    // #312: 누적 창(11-20~) 원본 행을 북극성보다 먼저 SELECT 한 번으로 읽어 QA 기기 집합(코호트 전체)을 만든다.
    // 실패하면 qa = null — 북극성 줄은 '미적용'으로 적고, 아래 #296·#300 보고는 실패 한 줄로 남는다.
    let raw = null
    let rawErr = null
    try {
      raw = parseRows(await ae(rawEventsSql(Math.ceil((now - Date.parse(COHORT_SINCE)) / DAY) + 1)))
    } catch (e) {
      rawErr = e
    }
    // #296: '첫 Run까지 시간' = play_first_move 중앙값(같은 원본 행). 북극성 쿼리가 실패해도 남게 이벤트 줄 바로 뒤
    try {
      if (rawErr) throw rawErr
      console.log(firstRunLine(raw, now))
    } catch (e) {
      console.log(`${FIRST_RUN_FAIL_LINE} — ${String(e?.message ?? e).split('\n')[0]}`)
    }
    const refs = await ae(
      `SELECT blob2 AS ref, SUM(_sample_interval) AS n FROM sandlab_events
       WHERE timestamp > NOW() - INTERVAL '7' DAY AND blob2 != '' GROUP BY ref ORDER BY n DESC LIMIT 5`,
    )
    console.log(`referrer 상위: ${refs.map((r) => `${r.ref}=${r.n}`).join(' · ') || '없음'}`)
    // 유입(landing 이벤트, 11-16~): blob4 = tag-<?ref= 채널> | ref-<referrer 분류> | direct
    const landings = await ae(
      `SELECT blob4 AS src, SUM(_sample_interval) AS n FROM sandlab_events
       WHERE timestamp > NOW() - INTERVAL '7' DAY AND blob1 = 'landing' GROUP BY src ORDER BY n DESC LIMIT 12`,
    )
    console.log(`유입 태그(?ref=)·referrer 분류 (7일, landing): ${landings.map((r) => `${r.src}=${r.n}`).join(' · ') || '없음(계측 배포 전이거나 방문 없음)'}`)
    const qa = raw ? qaDevices(raw) : null
    // 북극성(NORTH-STAR 2장): 기기 id(blob5)는 측정 PR 배포(MEASURE_SINCE) 뒤 이벤트에만 있다.
    try {
      const [touched, dailyClear, pour, dailyView] = await Promise.all([
        ae(devicesSql(TOUCH_EVENTS)),
        ae(devicesSql(['daily_clear'])),
        ae(firstPourSql()),
        ae(devicesSql(['daily_start'])),
      ])
      console.log('')
      for (const line of northStarLines({ touched, dailyClear, pour, since: MEASURE_SINCE, today: new Date(now).toISOString().slice(0, 10), qa })) console.log(line)
      console.log(dailyViewLine(dailyView, qa))
    } catch (e) {
      console.log(`\n북극성: 실패 (${String(e.message).split('\n')[0]})`) // 위 이벤트 표는 이미 찍혔다
    }
    // #296 진단·#300 실패·재시도 보고(D-1209-03·05·11): 위에서 읽은 원본 행을 JS에서 센다(QA 제외 #312는 metrics-report.mjs 안).
    try {
      if (rawErr) throw rawErr
      const rows = raw
      console.log(`\n## 실패·재시도 보고 (#296·#300, AE 원본 ${rows.length}행)\n`)
      for (const line of failRetryLines(rows, now)) console.log(line)
    } catch (e) {
      console.log(`\n실패·재시도 보고: 실패 (${String(e.message).split('\n')[0]})`)
    }
  }
} catch (e) {
  console.log(`\nAE: 실패 (${e.message})`)
}

// 존 트래픽: 최근 7일 일별 (봇 포함 — 추세만 본다)
async function cfApi(path, init) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    headers: { authorization: `Bearer ${process.env.CF_API_TOKEN}`, 'content-type': 'application/json' },
  })
  const j = await res.json()
  if (!res.ok || j.errors?.length) throw new Error(JSON.stringify(j.errors ?? res.status))
  return j
}
try {
  if (!process.env.CF_API_TOKEN) {
    console.log('\n존 트래픽: CF_API_TOKEN 없음 — 건너뜀')
  } else {
    const zoneId = (await cfApi(`/zones?name=${ZONE}`)).result[0]?.id
    if (!zoneId) throw new Error(`zone ${ZONE} 없음`)
    const since = new Date(now - 7 * DAY).toISOString().slice(0, 10)
    const q = `{ viewer { zones(filter:{zoneTag:"${zoneId}"}) { httpRequests1dGroups(limit:8, filter:{date_geq:"${since}"}, orderBy:[date_ASC]) { dimensions { date } sum { requests pageViews } uniq { uniques } } } } }`
    const rows = (await cfApi('/graphql', { method: 'POST', body: JSON.stringify({ query: q }) })).data.viewer.zones[0]
      .httpRequests1dGroups
    console.log(`\n존 트래픽 ${ZONE} (봇 포함, UTC 일별)\n\n| 날짜 | 고유 방문자 | 페이지뷰 | 요청 |\n|---|---:|---:|---:|`)
    for (const r of rows) console.log(`| ${r.dimensions.date} | ${r.uniq.uniques} | ${r.sum.pageViews} | ${r.sum.requests} |`)
  }
} catch (e) {
  console.log(`\n존 트래픽: 실패 (${e.message})`)
}
