import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import Page from './page'
import DailyPage from '../daily/page'
import { CLEARS_PER_HOUR, handleSpill, type SpillDb } from '../../../worker/spill'
import { TBUCKET_TICKS } from '@/lib/spill/client/hist'
import { PRIVACY_MAIN_UPDATED } from '@/lib/hub-lastmod'

// #477: /privacy·/daily의 전송·저장 문장 = 실제 코드가 보내고 저장하는 필드. 코드가 필드를 더하거나 빼면 여기서 빨강이 되고,
// 그때 글(과 이 표)을 같이 고친다. 표의 왼쪽은 코드에서 읽고(소스 정규식·핸들러 실행), 오른쪽은 글에 꼭 있어야 할 낱말이다.

const mainText = (el: React.ReactElement) => {
  const html = renderToStaticMarkup(el)
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
  return main
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
}
const privacy = mainText(<Page />)
const daily = mainText(<DailyPage />)
const src = (p: string) => readFileSync(p, 'utf8')
/** `{ a, b: c(), d }` 꼴 객체 리터럴의 키 */
const keysOf = (literal: string) => literal.split(',').map((s) => s.split(':')[0].trim()).filter(Boolean)

describe('퍼즐 클리어 전송(#477) — 클라이언트 본문·서버 저장 = /privacy·/daily 글', () => {
  // 클라이언트: SpillPlayer가 postClear에 넘기는 본문(레벨 id는 URL 경로 /api/spill/level/<id>/clear)
  const CLEAR_BODY: Record<string, string> = { pid: 'random player id', moves: 'moves', ticks: 'how long the run took', lh: 'its version' }
  it('SpillPlayer postClear 본문 키가 표와 같다', () => {
    const m = src('src/components/spill/SpillPlayer.tsx').match(/postClear\(level\.id, \{([^}]*)\}/)
    expect(m, 'postClear 호출부').toBeTruthy()
    expect(keysOf(m![1]).sort()).toEqual(Object.keys(CLEAR_BODY).sort())
  })
  it.each(Object.entries(CLEAR_BODY))('본문 %s → 두 글 모두 "%s"', (_k, phrase) => {
    expect(privacy).toContain(phrase)
    expect(daily).toContain(phrase)
  })

  // 서버: handleSpill이 실제로 쓰는 INSERT 열
  const STORED: Record<string, Record<string, string>> = {
    spill_seen: { level_id: 'the level', pid: 'the player id', ip: 'shortened IP hash', created_at: 'the time it arrived' },
    spill_hist: { level_id: 'tally for that level', lh: 'tally for that level', moves: 'The moves', tbucket: 'half-second steps', cnt: 'tally' },
  }
  it('첫 클리어만 저장하고, 저장 열이 표와 같다', async () => {
    const sql: string[] = []
    let first = true
    const db: SpillDb = {
      prepare(q: string) {
        sql.push(q)
        const stmt = {
          bind: () => stmt,
          all: async <T,>() => ({ results: [{ n: 0 }] as T[] }),
          run: async () => {
            const changes = /INSERT OR IGNORE INTO spill_seen/.test(q) ? (first ? 1 : 0) : 1
            if (/spill_seen/.test(q)) first = false
            return { meta: { changes } }
          },
        }
        return stmt
      },
    }
    const known = new Map([['1-1', 'lh1']])
    const body = JSON.stringify({ pid: 'a'.repeat(32), moves: 3, ticks: 600, lh: 'lh1' })
    const post = () => handleSpill(new Request('https://x/api/spill/level/1-1/clear', { method: 'POST', body }), db, known, { ip: 'hash', now: 1 })
    expect((await (await post())!.json()).counted).toBe(true)
    expect((await (await post())!.json()).counted).toBe(false) // 같은 플레이어 id의 두 번째 클리어 = 저장 0('Later clears … are not stored')
    expect(sql.filter((q) => /spill_hist/.test(q))).toHaveLength(1)
    for (const [table, cols] of Object.entries(STORED)) {
      const q = sql.find((s) => new RegExp(`INSERT[^(]*INTO ${table} \\(`).test(s))
      expect(q, table).toBeTruthy()
      const got = q!.match(/\(([^)]*)\)/)![1].split(',').map((c) => c.trim())
      expect(got.sort(), table).toEqual(Object.keys(cols).sort())
      for (const phrase of Object.values(cols)) expect(privacy, `${table} → "${phrase}"`).toContain(phrase)
    }
    expect(privacy).toContain('Later clears of the same level are not stored')
  })
  it(`숫자: 시간당 ${CLEARS_PER_HOUR}건, 시간 칸 ${TBUCKET_TICKS}틱 = 0.5초(60틱/초), IP 해시 = SHA-256 앞 12바이트`, () => {
    expect(privacy).toContain(`no more than ${CLEARS_PER_HOUR} clears an hour`)
    expect(TBUCKET_TICKS / 60).toBe(0.5)
    expect(src('worker/index.ts')).toMatch(/digest\('SHA-256'[^\n]*\n[^\n]*\.slice\(0, 12\)/)
    expect(privacy).toContain('the first 12 bytes of a SHA-256 digest')
    expect(daily).toContain('shortened hash of your IP address')
  })
})

describe('사용 카운트·방문자 수(#477)', () => {
  it('브라우저 trackEvent 본문 키 = event·ref·value·x·d(기기 id)', () => {
    const m = src('src/lib/sand/gallery.ts').match(/JSON\.stringify\(x \? \{([^}]*)\} : \{([^}]*)\}\)/)
    expect(m, 'trackEvent 본문').toBeTruthy()
    expect(keysOf(m![1])).toEqual(['event', 'ref', 'value', 'x', 'd'])
    expect(privacy).toContain('random device id')
    expect(daily).toContain('random device id')
    expect(privacy).toContain('a small number or two about the event') // value·x
  })
  it('워커가 싣는 칸 = 이벤트·referrer·국가·장면/퍼즐·기기 id', () => {
    const m = src('worker/index.ts').match(/blobs: \[([^\]]*)\]/)
    expect(keysOf(m![1])).toEqual(['event', 'ref', 'country', 'sceneId', 'device'])
    for (const phrase of ['event type', 'the website that linked to us', 'your country', 'which scene or puzzle', 'random device id']) expect(privacy).toContain(phrase)
  })
  it('서버가 직접 세는 이벤트(투표·업로드·공유 링크 열기)는 기기 id 없이 — 글도 그렇게 말한다', () => {
    const calls = src('worker/index.ts').match(/track\(env, '[a-z_]+', request[^)]*\)/g) ?? []
    expect(calls.length).toBeGreaterThan(0)
    for (const c of calls) expect(c.split(',').length, c).toBeLessThanOrEqual(5) // device 인자(6번째) 없음
    expect(privacy).toContain('publishing, voting and opening a shared link are counted by our server and carry no id')
  })
  it('방문자 수: 하루 단위 키로 만든 IP 해시만, 날이 지나면 지운다', () => {
    const v = src('src/lib/visitors.ts')
    expect(v).toMatch(/INSERT OR IGNORE INTO visit_seen \(day, h\)/)
    expect(v).toMatch(/DELETE FROM visit_seen[^']*WHERE day < \?/)
    expect(v).toMatch(/UPDATE visit_days SET salt = NULL WHERE day < \?/)
    for (const phrase of ['one empty request per day (UTC)', 'keyed hash of your IP address', 'replaced every day', "that day's hashes are deleted"]) expect(privacy).toContain(phrase)
    expect(daily).toContain('one empty request a day for the visitor count')
  })
})

describe('/privacy 날짜', () => {
  it('화면의 Last updated = sitemap lastmod 표 값', () => {
    const d = new Date(`${PRIVACY_MAIN_UPDATED.date}T00:00:00Z`)
    expect(privacy).toContain(`Last updated: ${d.getUTCDate()} ${d.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })} ${d.getUTCFullYear()}`)
  })
})
