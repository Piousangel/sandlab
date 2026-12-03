/**
 * 캡처 대리 하네스(#222) 자가 점검 — 오답 검사 먼저.
 *
 *   npx tsx scripts/qa/blind/selftest.mts [포트=4879]
 *
 * 1) 운영자가 아는 수로 실제 하네스(브라우저·page.clock)를 돈다: 2-5 dev 드롭, 1-5 파기+'지금' 탭(클리어), 1-5 탭 없음(실패·원인 gates).
 * 2) 재검증(check)이 전부 OK여야 한다.
 * 3) 기록을 일부러 틀리게 고친 사본(픽셀 이동·탭 틱 ±·옛 frame*30+15 공식)은 재검증이 불일치로 잡아야 한다.
 * 하나라도 어긋나면 exit 1. 결과: <저장>/selftest/selftest.json
 */
import { spawn } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
// @ts-expect-error — .mjs QA 헬퍼(타입 없음)
import { ROOT } from '../lib/deps.mjs'
import { LEVELS } from '../../../src/lib/spill/levels'
import { parseLevel } from '../../../src/lib/spill/level/parse'
import { gateBoxes } from '../../../src/lib/spill/play/input'
import { W } from '../../../src/lib/spill/sim/grid'
import { cssToPng, tileToPng } from './convert'
import { checkRecord, type BlindRecord } from './record'

const PORT = process.argv[2] ?? '4879'
const HERE = dirname(fileURLToPath(import.meta.url))
const DEST = join(ROOT, 'node_modules/.cache/sandlab-blind/sessions')
const SESS = 'selftest'
rmSync(join(DEST, SESS), { recursive: true, force: true })
const REC = join(DEST, SESS, 'record.json')

const h = spawn('npx', ['tsx', join(HERE, 'harness.mts'), SESS, PORT, join(ROOT, 'node_modules/.cache/sandlab-blind/current'), DEST], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise<void>((ok, bad) => { h.stdout.on('data', (d: Buffer) => { process.stdout.write(d); if (/ready/.test(String(d))) ok() }); h.on('exit', (c) => bad(new Error(`harness exit ${c}`))) })

async function cmd(c: string, q: Record<string, string | number> = {}): Promise<string> {
  const u = new URL(`http://127.0.0.1:${PORT}/${c}`)
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, String(v))
  const t = await (await fetch(u)).text()
  if (t.startsWith('ERROR')) throw new Error(`${c}: ${t}`)
  return t
}
const rec = (): BlindRecord => JSON.parse(readFileSync(REC, 'utf8'))
const rectOf = (k: string) => rec().levels[k].rect!
async function runToEnd() { for (let i = 0; i < 30; i++) if (/run has ended/.test(await cmd('go', { n: 4 }))) return; throw new Error('끝나지 않음') }

const checks: { name: string; want: string; got: string; pass: boolean }[] = []
const expect = (name: string, want: string, got: string) => checks.push({ name, want, got, pass: want === got })

try {
  // 2-5: dev 드롭 (11,23) — 보정 대리와 별개로 하네스 자체가 클리어를 재현하는지
  await cmd('open', { id: '2-5' })
  const r25 = rectOf('2-5')
  const p = tileToPng(11, 23, r25, { drop: true })
  await cmd('place', p)
  await cmd('button', { name: 'Run' })
  await runToEnd()
  // 1-5: 파기 (25,36)→(25,39), 프레임 틱 ≥ 70에서 '지금' 탭 → 클리어
  await cmd('open', { id: '1-5' })
  const r15 = rectOf('1-5')
  await cmd('drag', (() => { const a = tileToPng(25, 36, r15), b = tileToPng(25, 39, r15); return { x1: a.x, y1: a.y, x2: b.x, y2: b.y } })())
  await cmd('button', { name: 'Run' })
  await cmd('go', { n: 2 }) // 프레임 2장(약 77틱) 뒤 '지금' 탭 → 약 92틱(dev 100)
  const g = gateBoxes(parseLevel(LEVELS.find((l) => l.id === '1-5')!)).find((b) => b.name === 'g1')!
  const css = r15.width / W
  await cmd('tap', { x: cssToPng(r15.left + (g.x + g.w / 2) * css), y: cssToPng(r15.top + (g.y + g.h / 2) * css) })
  await runToEnd()
  // 같은 판 Retry → 탭 없이 끝까지 → 실패(원인 gates)
  await cmd('button', { name: 'Retry' })
  await cmd('button', { name: 'Run' })
  await runToEnd()
  await cmd('note', { kind: 'cause', text: '문을 안 열어서 물이 고였다' })
} finally {
  await cmd('end').catch(() => '')
}

const base = rec()
const rows = checkRecord(base, LEVELS)
expect('정답 기록: 시도 수', '3', String(rows.length))
expect('정답 기록: 전부 OK', 'OK,OK,OK', rows.map((r) => r.status).join(','))
expect('2-5 dev 클리어(화면)', 'true', String(rows[0]?.screen?.cleared))
expect('1-5 탭 클리어(화면)', 'true', String(rows[1]?.screen?.cleared))
expect('1-5 탭 없음 원인 코드(재실행)', 'gates', String(rows[2]?.rerun?.cause))
expect('1-5 탭 없음 채점 원인 코드(재실행 failCause)', 'gates', String(rows[2]?.integrity?.cause))
// 알려진 UI 문제(SpillPlayer가 fail 이벤트 안에서 낡은 getState로 원인을 계산): 화면은 dry로 보인다 — 무결성과 따로 표시되는지
expect('UI 원인 불일치는 무결성과 따로 표시', 'true', String(rows[2]?.integrity?.ok === true && (rows[2]?.integrity?.uiCauseMismatch !== null || rows[2]?.screen?.cause === 'gates')))
const tap = base.levels['1-5'].events.find((e) => e.k === 'tap') as Extract<BlindRecord['levels'][string]['events'][number], { k: 'tap' }>
expect('탭 틱 = 프레임 틱 + 15 × 배속', String(tap.frameTick + 15 * tap.speed), String(tap.tick))

// 오답 검사: 기록 사본을 틀리게 고친다
function mutated(name: string, f: (r: BlindRecord) => void, level: string, n: number) {
  const r = structuredClone(base)
  f(r)
  const row = checkRecord(r, LEVELS).find((x) => x.level === level && x.n === n)
  checks.push({ name: `오답: ${name}`, want: 'MISMATCH', got: `${row?.status} ${row?.integrity?.diffs.join('; ') ?? ''}`, pass: row?.status === 'MISMATCH' })
}
const moveX = (r: BlindRecord, dx: number) => { for (const e of r.levels['2-5'].events) if (e.k === 'place') e.at = { x: e.at.x + dx, y: e.at.y } }
const tapTick = (r: BlindRecord, f: (t: number, e: { frameTick: number }) => number) => { for (const e of r.levels['1-5'].events) if (e.k === 'tap') e.tick = f(e.tick, e) }
mutated('2-5 드롭 픽셀 +16px(1타일 오른쪽)', (r) => moveX(r, 16), '2-5', 1)
mutated('2-5 드롭 픽셀 +160px', (r) => moveX(r, 160), '2-5', 1)
mutated('1-5 탭 틱 +1', (r) => tapTick(r, (t) => t + 1), '1-5', 1)
mutated('1-5 탭 틱 −15(반응 안 더함)', (r) => tapTick(r, (t) => t - 15), '1-5', 1)
mutated('1-5 탭 틱 +300(늦게)', (r) => tapTick(r, (t) => t + 300), '1-5', 1)
mutated('1-5 화면 끝 틱 +6(옛 ±6 허용)', (r) => { const s = r.levels['1-5'].attempts[0].screen!; s.endTick += 6 }, '1-5', 1)
mutated('1-5 화면 실패 사유 바꿈(cleared만 보면 못 잡음)', (r) => { const s = r.levels['1-5'].attempts[1].screen!; s.reason = 'timeout' }, '1-5', 2)

const out = join(DEST, SESS, 'selftest.json')
writeFileSync(out, JSON.stringify({ apiBlocked: base.meta.apiBlocked, probe: base.meta.probe, checks }, null, 2))
console.table(checks)
console.log(`/api 차단 ${base.meta.apiBlocked}건 · 틱 읽기 ${base.meta.probe} → ${out}`)
process.exit(checks.every((c) => c.pass) ? 0 : 1)
