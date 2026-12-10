// check-live KST 날짜 연속 일수(#284 1번, D-1206-02·D-1210-11 조건 ④) 경계 테스트.
// 규칙: run의 KST 날짜(createdAt + 9h)로 묶는다. 그 날 schedule run이 ≥1 success이고 실패 0이면 그날 ok.
// run 없는 날·실패한 날은 0부터. 수동 실행(workflow_dispatch 등)·cancelled·끝나지 않은 run은 세지 않는다. 오늘은 끝나지 않았으니 run이 없으면 보류.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { kstDate, liveStreak, rehearsalFrom, shiftDate, toMarkdown } from './live-streak.mjs'

const run = (createdAt, conclusion = 'success', event = 'schedule', status = 'completed') => ({ createdAt, conclusion, event, status })
// 7일 창 12-15~12-21(T=12-14, D-1210-11). now는 12-21 21:00 KST
const NOW = new Date('2026-12-21T12:00:00Z')
const FROM = '2026-12-15'
/** 12-15~12-21 매일 예약 run 1회(전날 22:23Z 예약 + 5시간 지연 = 03:23Z = 12:23 KST) */
const week = () => [15, 16, 17, 18, 19, 20, 21].map((d) => run(`2026-12-${d}T03:23:00Z`))

describe('kstDate — KST 자정 경계', () => {
  it('14:59:59Z는 그날, 15:00:00Z는 다음 KST 날짜', () => {
    expect(kstDate('2026-12-14T14:59:59Z')).toBe('2026-12-14')
    expect(kstDate('2026-12-14T15:00:00Z')).toBe('2026-12-15')
  })
  it('22:23Z 예약(07:23 KST)과 8시간 늦은 06:23Z(15:23 KST)는 같은 KST 날짜 — UTC로 세면 날이 갈린다', () => {
    expect(kstDate('2026-12-14T22:23:00Z')).toBe('2026-12-15')
    expect(kstDate('2026-12-15T06:23:00Z')).toBe('2026-12-15')
  })
  it('백업 cron 02:23Z(11:23 KST)에 +9h24m 지연(20:47 KST)도 같은 날', () => {
    expect(kstDate('2026-12-15T11:47:00Z')).toBe('2026-12-15')
  })
  it('shiftDate는 월말·연말을 넘는다', () => {
    expect(shiftDate('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDate('2026-12-14', -6)).toBe('2026-12-08')
  })
  it('잘못된 시각은 throw', () => {
    expect(() => kstDate('nope')).toThrow()
  })
})

describe('liveStreak — 7일 연속', () => {
  it('7일 매일 success면 7·충족', () => {
    const s = liveStreak(week(), { from: FROM, now: NOW })
    expect(s.days.map((d) => d.date)).toEqual(['2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21'])
    expect(s.days.every((d) => d.state === 'ok')).toBe(true)
    expect(s.streak).toBe(7)
    expect(s.met).toBe(true)
  })

  it('KST 자정 직전(14:59Z)·직후(15:00Z) run은 다른 날로 센다', () => {
    // 12-15 23:59 KST 한 번, 12-16 00:00 KST 한 번 → 두 날 모두 ok
    const s = liveStreak([run('2026-12-15T14:59:00Z'), run('2026-12-15T15:00:00Z')], { from: FROM, now: new Date('2026-12-16T12:00:00Z') })
    expect(s.days).toEqual([
      { date: '2026-12-15', success: 1, failure: 0, state: 'ok' },
      { date: '2026-12-16', success: 1, failure: 0, state: 'ok' },
    ])
    expect(s.streak).toBe(2)
  })

  it('KST 자정 전후 run 둘을 UTC 날짜로 세면 같은 날이 된다(오답 대조) — KST로는 두 날', () => {
    const a = '2026-12-15T14:59:00Z'
    const b = '2026-12-15T15:00:00Z'
    expect(a.slice(0, 10)).toBe(b.slice(0, 10))
    expect(kstDate(a)).not.toBe(kstDate(b))
  })

  it('하루 2회(예약 + 백업) 모두 success여도 그날은 1일', () => {
    const runs = [...week(), run('2026-12-16T02:23:00Z'), run('2026-12-18T11:47:00Z')]
    const s = liveStreak(runs, { from: FROM, now: NOW })
    expect(s.days.find((d) => d.date === '2026-12-16')).toEqual({ date: '2026-12-16', success: 2, failure: 0, state: 'ok' })
    expect(s.streak).toBe(7)
  })

  it('하루 2회 중 하나라도 failure면 그날은 실패 → 다음 날부터 0에서 다시', () => {
    const runs = [...week(), run('2026-12-18T11:00:00Z', 'failure')] // 12-18 20:00 KST 실패
    const s = liveStreak(runs, { from: FROM, now: NOW })
    expect(s.days.find((d) => d.date === '2026-12-18')?.state).toBe('fail')
    expect(s.streak).toBe(3) // 12-19·20·21
    expect(s.met).toBe(false)
  })

  it('timed_out·startup_failure도 실패로 센다', () => {
    for (const c of ['timed_out', 'startup_failure']) {
      const s = liveStreak([...week(), run('2026-12-21T05:00:00Z', c)], { from: FROM, now: NOW })
      expect(s.streak).toBe(0)
    }
  })

  it('빠진 날(run 0)은 0부터 다시 센다', () => {
    const runs = week().filter((r) => kstDate(r.createdAt) !== '2026-12-17')
    const s = liveStreak(runs, { from: FROM, now: NOW })
    expect(s.days.find((d) => d.date === '2026-12-17')).toEqual({ date: '2026-12-17', success: 0, failure: 0, state: 'none' })
    expect(s.streak).toBe(4) // 12-18~21
    expect(s.met).toBe(false)
  })

  it('수동 실행(workflow_dispatch)은 빠진 날을 메우지 못한다', () => {
    const runs = [...week().filter((r) => kstDate(r.createdAt) !== '2026-12-17'), run('2026-12-17T03:00:00Z', 'success', 'workflow_dispatch')]
    const s = liveStreak(runs, { from: FROM, now: NOW })
    expect(s.days.find((d) => d.date === '2026-12-17')?.state).toBe('none')
    expect(s.streak).toBe(4)
  })

  it('수동 실행 실패는 예약 기록을 깨지 않는다(세지 않음)', () => {
    const s = liveStreak([...week(), run('2026-12-19T03:00:00Z', 'failure', 'workflow_dispatch')], { from: FROM, now: NOW })
    expect(s.streak).toBe(7)
  })

  it('skipped run도 빼고(실패 아님) 빠진 날을 메우지 못한다', () => {
    expect(liveStreak([...week(), run('2026-12-19T02:23:00Z', 'skipped')], { from: FROM, now: NOW }).streak).toBe(7)
    const only = [...week().filter((r) => kstDate(r.createdAt) !== '2026-12-19'), run('2026-12-19T02:23:00Z', 'skipped')]
    expect(liveStreak(only, { from: FROM, now: NOW }).days.find((d) => d.date === '2026-12-19')?.state).toBe('none')
  })

  it('cancelled run은 빼고(실패 아님), cancelled만 있는 날은 빠진 날', () => {
    const runs = [...week(), run('2026-12-20T02:23:00Z', 'cancelled')]
    expect(liveStreak(runs, { from: FROM, now: NOW }).streak).toBe(7)
    const only = [...week().filter((r) => kstDate(r.createdAt) !== '2026-12-20'), run('2026-12-20T02:23:00Z', 'cancelled')]
    const s = liveStreak(only, { from: FROM, now: NOW })
    expect(s.days.find((d) => d.date === '2026-12-20')?.state).toBe('none')
    expect(s.streak).toBe(1)
  })

  it('오늘 run이 아직 없으면 보류(리셋하지 않음), 오늘 실패하면 0', () => {
    const runs = week().filter((r) => kstDate(r.createdAt) !== '2026-12-21')
    const s = liveStreak(runs, { from: FROM, now: NOW })
    expect(s.days.at(-1)).toEqual({ date: '2026-12-21', success: 0, failure: 0, state: 'pending' })
    expect(s.streak).toBe(6)
    expect(s.met).toBe(false)
    expect(liveStreak([...runs, run('2026-12-21T05:00:00Z', 'failure')], { from: FROM, now: NOW }).streak).toBe(0)
  })

  it('진행 중(in_progress·queued) run은 세지 않는다', () => {
    const runs = [...week().filter((r) => kstDate(r.createdAt) !== '2026-12-21'), run('2026-12-21T05:00:00Z', null, 'schedule', 'in_progress')]
    const s = liveStreak(runs, { from: FROM, now: NOW })
    expect(s.days.at(-1)?.state).toBe('pending')
  })

  it('from 앞(T 이전) run은 세지 않는다', () => {
    const runs = [run('2026-12-13T03:00:00Z'), run('2026-12-14T03:00:00Z'), ...week()]
    const s = liveStreak(runs, { from: FROM, now: NOW })
    expect(s.days[0].date).toBe(FROM)
    expect(s.streak).toBe(7)
  })

  it('from이 아직 오지 않았으면 0일·days 빈 배열', () => {
    const s = liveStreak(week(), { from: FROM, now: new Date('2026-12-14T12:00:00Z') })
    expect(s).toMatchObject({ streak: 0, met: false, days: [] })
  })

  it('from 없으면 첫 schedule run 날부터 — 실제 기록(12-04 수동·12-05~08 실패·12-09 성공, 12-10 예약 run 없음)', () => {
    const real = [
      run('2026-12-09T06:50:57Z', 'success'),
      run('2026-12-08T07:46:33Z', 'failure'),
      run('2026-12-07T03:38:12Z', 'failure'),
      run('2026-12-06T03:20:42Z', 'failure'),
      run('2026-12-05T03:41:52Z', 'failure'),
      run('2026-12-04T01:17:50Z', 'failure', 'workflow_dispatch'),
    ]
    // 12-10 14:54 KST 시점: 12-10은 보류라 1, 12-11 21:00 KST까지 run이 없으면 12-10이 빠진 날로 확정 → 0
    const at1210 = liveStreak(real, { now: new Date('2026-12-10T05:54:00Z') })
    expect(at1210.days[0].date).toBe('2026-12-05')
    expect(at1210.days.at(-1)).toEqual({ date: '2026-12-10', success: 0, failure: 0, state: 'pending' })
    expect(at1210.streak).toBe(1)
    expect(liveStreak(real, { now: new Date('2026-12-11T12:00:00Z') }).streak).toBe(0)
  })

  it('from 형식이 틀리면 throw', () => {
    expect(() => liveStreak([], { from: '12-15', now: NOW })).toThrow()
  })

  it('need를 바꿀 수 있다(기본 7)', () => {
    expect(liveStreak(week(), { from: FROM, now: NOW, need: 8 }).met).toBe(false)
  })
})

describe('rehearsalFrom — 집계 전 리허설 창(12-13·12-14 리허설 경로)', () => {
  it('집계 시작 전이면 오늘 포함 최근 7일의 첫날', () => {
    expect(rehearsalFrom('2026-12-13', FROM)).toBe('2026-12-07')
    expect(rehearsalFrom('2026-12-14', FROM)).toBe('2026-12-08')
    const pre = liveStreak([], { from: rehearsalFrom('2026-12-14', FROM) ?? undefined, now: new Date('2026-12-14T05:00:00Z') })
    expect(pre.days).toHaveLength(7)
  })
  it('집계 시작일·그 뒤나 from 없으면 리허설 없음', () => {
    expect(rehearsalFrom('2026-12-15', FROM)).toBeNull()
    expect(rehearsalFrom('2026-12-20', FROM)).toBeNull()
    expect(rehearsalFrom('2026-12-13', undefined)).toBeNull()
  })
})

describe('toMarkdown', () => {
  it('연속 일수·날짜별 표를 찍는다', () => {
    const md = toMarkdown(liveStreak(week(), { from: FROM, now: NOW }))
    expect(md).toContain('연속 일수 7/7')
    expect(md).toContain('| 2026-12-15 | 1 | 0 | ok |')
  })
  it('제목을 바꿀 수 있다(리허설)', () => {
    expect(toMarkdown(liveStreak([], { from: FROM, now: NOW }), '리허설')).toMatch(/^## 리허설\n/)
  })
})

// #377(D-1210-12): 예약 지연 관측 최대 +13h22m(difficulty-nightly 17:47Z → 12-10 07:09Z).
// 백업이 이만큼 늦어도 원래 KST 날짜 안에 돌아야 그날이 0회가 되지 않는다. 옛 백업 `23 2`(11:23 KST)는 넘어가고 `23 15`(00:23 KST)는 남는다.
const MAX_DELAY_MS = (13 * 60 + 22) * 60_000
/** cron 'M H * * *'(UTC)이 KST 날짜 day에 트리거되는 시각(ms) */
const cronAtKst = (cron, day) => {
  const m = /^(\d+) (\d+) \* \* \*$/.exec(cron)
  if (!m) throw new Error(`매일 고정 시각 cron이 아니다: ${cron}`)
  const [min, hourUtc] = [Number(m[1]), Number(m[2])]
  return Date.parse(`${day}T00:00:00+09:00`) + ((hourUtc + 9) % 24) * 3_600_000 + min * 60_000
}
const delayed = (cron, day, ms = MAX_DELAY_MS) => new Date(cronAtKst(cron, day) + ms).toISOString()
/** check-live.yml의 schedule cron 목록(워크플로 파일을 직접 읽는다 — 숫자가 되돌아가면 여기서 빨강) */
const workflowCrons = () =>
  [...readFileSync(new URL('../../.github/workflows/check-live.yml', import.meta.url), 'utf8').matchAll(/^\s*- cron: '([^']+)'/gm)].map((m) => m[1])

describe('백업 cron 00:23 KST — 지연 +13h22m에도 같은 KST 날짜(#377)', () => {
  it('cron 시각 환산: 23 22 → 07:23 KST, 23 15 → 00:23 KST, 23 2 → 11:23 KST', () => {
    expect(new Date(cronAtKst('23 22 * * *', '2026-12-16')).toISOString()).toBe('2026-12-15T22:23:00.000Z')
    expect(new Date(cronAtKst('23 15 * * *', '2026-12-16')).toISOString()).toBe('2026-12-15T15:23:00.000Z')
    expect(new Date(cronAtKst('23 2 * * *', '2026-12-16')).toISOString()).toBe('2026-12-16T02:23:00.000Z')
  })

  it('00:23 KST run(+13h22m 지연) + 07:23 KST run = 같은 날 1일', () => {
    const backup = delayed('23 15 * * *', '2026-12-16') // 12-16 13:45 KST
    const main = new Date(cronAtKst('23 22 * * *', '2026-12-16')).toISOString() // 12-16 07:23 KST
    expect(kstDate(backup)).toBe('2026-12-16')
    const s = liveStreak([run(main), run(backup)], { from: '2026-12-16', now: new Date('2026-12-17T03:00:00Z') })
    expect(s.days[0]).toEqual({ date: '2026-12-16', success: 2, failure: 0, state: 'ok' })
    expect(s.streak).toBe(1)
  })

  it('오답 대조: 옛 백업 23 2(11:23 KST)는 +13h22m이면 다음 날 00:45 KST로 넘어가 그날 0회', () => {
    const late = delayed('23 2 * * *', '2026-12-16')
    expect(kstDate(late)).toBe('2026-12-17')
    // 07:23 KST 예약이 빠진 날, 백업만 믿으면 12-16은 빈 날 → 0부터 다시
    const s = liveStreak([run(late)], { from: '2026-12-16', now: new Date('2026-12-17T12:00:00Z') })
    expect(s.days[0]).toEqual({ date: '2026-12-16', success: 0, failure: 0, state: 'none' })
    // 새 백업이면 같은 상황에서 12-16이 ok
    expect(liveStreak([run(delayed('23 15 * * *', '2026-12-16'))], { from: '2026-12-16', now: new Date('2026-12-17T12:00:00Z') }).days[0].state).toBe('ok')
  })

  it('check-live.yml: 07:23 KST(23 22)는 그대로, 백업은 23 15 — 모든 cron이 +13h22m 늦어도 원래 KST 날짜 안', () => {
    const crons = workflowCrons()
    expect(crons).toEqual(['23 22 * * *', '23 15 * * *'])
    for (const c of crons) {
      for (const day of ['2026-12-15', '2026-12-21', '2026-12-31']) expect(kstDate(delayed(c, day)), `${c} @ ${day}`).toBe(day)
    }
  })
})
