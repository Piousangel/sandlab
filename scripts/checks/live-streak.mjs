/**
 * check-live KST 날짜 연속 일수(#284 1번, D-1206-02 범위 1·D-1210-11 조건 ④).
 *
 * 왜: GitHub 예약 실행은 몇 시간씩 늦고(실측 +4h57m~+9h24m) 가끔 빠진다(12-09 06:50Z 성공 뒤 12-10 KST 예약 run 없음).
 * UTC 날짜로 세면 22:23Z 예약이 다음 날로 넘어가 같은 날이 둘로 갈리거나 비고, '7회 연속'은 하루 2회 실행에서 뜻이 흐려진다.
 * 그래서 run 횟수가 아니라 **KST 날짜**로 센다.
 *
 * 규칙(이슈 #284 범위 1)
 *  - run의 KST 날짜 = createdAt(예약이 트리거된 시각) + 9시간의 날짜.
 *  - 세는 run: event === 'schedule' 이고 끝난(status completed) run. 수동 실행(workflow_dispatch 등)은 성공·실패 모두 세지 않는다.
 *    cancelled·skipped는 뺀다(concurrency 대기 취소 등 — 실패도 성공도 아니다).
 *  - 그 날 ok = 센 run ≥1 이고 그중 success 아닌 것(failure·timed_out·startup_failure …) 0. 하루 2회(예약 + 백업)여도 1일이다.
 *  - from(T+1, KST) 이전 날은 보지 않는다. run이 없는 날·실패한 날은 연속 일수가 0부터 다시.
 *  - 오늘(now의 KST 날짜)은 아직 끝나지 않았다 — 센 run이 없으면 보류(리셋하지 않음), 실패가 있으면 0.
 *
 * 실행: node scripts/checks/live-streak.mjs --runs runs.json [--from 2026-12-15] [--need 7] [--summary out.md]
 *   runs.json = `gh run list -w check-live.yml -L 200 --json event,status,conclusion,createdAt,databaseId` 출력.
 *   보고만 한다(exit 0). 입력이 깨졌으면 exit 2.
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const KST_MS = 9 * 3_600_000
const DAY_MS = 86_400_000
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const EXCLUDED = new Set(['cancelled', 'skipped'])

/** 시각(ISO 문자열·Date) → KST 날짜 'YYYY-MM-DD' */
export function kstDate(at) {
  const t = at instanceof Date ? at.getTime() : Date.parse(at)
  if (Number.isNaN(t)) throw new Error(`시각이 아니다: ${at}`)
  return new Date(t + KST_MS).toISOString().slice(0, 10)
}

/** KST 날짜 d에서 n일 뒤(음수면 앞) */
export const shiftDate = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10)
const nextDate = (d) => shiftDate(d, 1)

/**
 * runs = [{ createdAt, event, status, conclusion }] (gh run list --json, 순서 무관)
 * → { from, today, need, streak, met, days: [{ date, success, failure, state: 'ok'|'fail'|'none'|'pending' }] }
 */
export function liveStreak(runs, { from, now = new Date(), need = 7 } = {}) {
  if (from != null && !DATE_RE.test(from)) throw new Error(`from은 YYYY-MM-DD(KST)여야 한다: ${from}`)
  const counted = (runs ?? []).filter((r) => r.event === 'schedule' && r.status === 'completed' && !EXCLUDED.has(r.conclusion))
  const byDay = new Map()
  for (const r of counted) {
    const d = kstDate(r.createdAt ?? r.created_at)
    const e = byDay.get(d) ?? { success: 0, failure: 0 }
    if (r.conclusion === 'success') e.success++
    else e.failure++
    byDay.set(d, e)
  }
  const today = kstDate(now)
  const start = from ?? [...byDay.keys()].sort()[0]
  const days = []
  let streak = 0
  for (let d = start; d && d <= today; d = nextDate(d)) {
    const e = byDay.get(d) ?? { success: 0, failure: 0 }
    const state = e.failure > 0 ? 'fail' : e.success > 0 ? 'ok' : d === today ? 'pending' : 'none'
    if (state === 'ok') streak++
    else if (state !== 'pending') streak = 0
    days.push({ date: d, ...e, state })
  }
  return { from: start ?? null, today, need, streak, met: streak >= need, days }
}

/** 집계 시작 전(today < from)이면 리허설 창 시작일 = 오늘 포함 최근 need일의 첫날, 아니면 null(리허설 없음) */
export function rehearsalFrom(today, from, need = 7) {
  if (!from || today >= from) return null
  return shiftDate(today, 1 - need)
}

/** 결과 → run 요약용 마크다운 */
export function toMarkdown(s, title = `check-live KST 연속 일수 ${s.streak}/${s.need}${s.met ? ' — 충족' : ''}`) {
  const lines = [
    `## ${title}`,
    '',
    `집계 시작 ${s.from ?? '-'} · 오늘 ${s.today}(KST) · schedule run만, 수동·cancelled 제외, 빠진 날·실패한 날은 0부터. 이 run 자신은 아직 끝나지 않아 빠진다.`,
  ]
  if (s.days.length) {
    lines.push('', '| KST 날짜 | success | 실패 | 판정 |', '|---|---|---|---|')
    for (const d of s.days) lines.push(`| ${d.date} | ${d.success} | ${d.failure} | ${d.state} |`)
  }
  return lines.join('\n') + '\n'
}

function arg(args, name) {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

function main() {
  const args = process.argv.slice(2)
  const runsPath = arg(args, '--runs')
  if (!runsPath) throw new Error('--runs <gh run list JSON> 가 필요하다')
  const from = arg(args, '--from') || undefined
  const runs = JSON.parse(readFileSync(runsPath, 'utf8'))
  const need = Number(arg(args, '--need') ?? 7)
  const s = liveStreak(runs, { from, need })
  let md = toMarkdown(s)
  // 집계 시작 전(T 이전)에는 최근 need일을 리허설로 같이 찍는다 — 장치가 도는지 보는 용도, 조건 ④에는 세지 않는다
  const rf = rehearsalFrom(s.today, from, need)
  if (rf) {
    const pre = liveStreak(runs, { from: rf, need })
    md += '\n' + toMarkdown(pre, `리허설(집계 전 — 조건 ④에 세지 않음) 최근 ${need}일 연속 ${pre.streak}`)
  }
  process.stdout.write(md)
  const sumPath = arg(args, '--summary')
  if (sumPath) writeFileSync(sumPath, md)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main()
  } catch (e) {
    console.error(e)
    process.exit(2)
  }
}
