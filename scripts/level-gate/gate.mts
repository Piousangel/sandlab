/**
 * 레벨 관문 한 명령(#257, D-1203-12) — 레벨 id 하나로 '머리 쓰는 판' 3층 판정 중 기계가 할 수 있는 것을 한 번에 돌리고 마크다운 표를 낸다.
 *
 *   pnpm level:gate <id> [--as mid|hard|finale] [--force] [--no-build] [--out out | --out 결과.jsonl] [--md 파일] [--workers n]
 *       (a) 솔버: difficulty.json(lh 일치면 그대로, 아니면 새로 측정 — 리포트는 쓰지 않는다)을 mid 이상 기준으로 판정
 *           (= `pnpm spill:difficulty <id> --as mid`), knower 실측(null 금지), 판 묶음 decoy 비율, M2 ≤2%(기록)
 *       함정 원인(#263): 등록 함정 × (탭 없음/탭 0) 런의 원인 코드(cause.ts) ≥2종 — 2-9부터 FAIL, 그 전 판 INFO
 *       첫 프레임 시각(#263): 썸네일 L*<20 ≤55%·빈 흙 덩어리 ≤25% — 경고만(exit 불변). 단 --fail-visual이면 빈 흙 덩어리만 FAIL 대상
 *       --fail-visual(#339, D-1210-02 새 후보 전용): 빈 흙 덩어리 >25%면 그 행 FAIL·exit 1(경계 25%는 통과). 기존 판에는 켜지 않는다
 *           (켜면 라이브 17판 중 11판이 떨어진다). --out *.jsonl이면 후보 한 줄(kind=candidate, 지형 key·격자·관문 M2)을 더 남긴다 → tally.mjs.
 *           라이브 17판(LEGACY_INTRO)은 플래그를 줘도 후보 줄을 남기지 않는다
 *       --round <꼬리표>(#339): 후보 줄에 재설계 회차 꼬리표를 싣는다(원리마다 다르게, 예: p1-r2). tally의 'r 회차'가 센다
 *       콘텐츠: LEVEL_NOTES 설계 노트·수치 대조·고유 문장, 빌드 `<main>` ≥320단어·이웃 Jaccard ≤0.35(check:thin 셈), 썸네일 최신
 *       기록 지표(#281, D-1204-03 O3 ③): 정답 이웃 칸(놓는 수 1타일 이웃) 대각 누수 실패율·누수 셀·첫 누수 틱 — INFO(exit 불변)
 *       --out *.jsonl(#281): 판정 행마다 한 줄 + summary 한 줄을 파일 끝에 덧붙인다(결과 보관). 확장자가 .jsonl이 아니면 기존대로 빌드 폴더
 *       (b) 대리: `blind score`를 돌렸으면 그 결과, 아니면 PENDING. (c) 오너: 항상 PENDING(사람)
 *       exit: (a)·콘텐츠에 FAIL이 있으면 1
 *
 *   pnpm level:gate causes <id> [--md 파일] [--out 결과.jsonl] [--fail-visual] [--round 꼬리표]   # 함정 원인·대각 누수·시각 경고만(빌드·측정 없이 수 초).
 *       exit: 함정 원인 FAIL이면 1, --fail-visual이면 빈 흙 덩어리 FAIL도 1
 *
 *   pnpm level:gate causes <id> --variants <저장소 밖 파일> [--only-variants] [--salts 0-15] [--out 결과.jsonl] [--md 파일] [--round 꼬리표] [--fail-visual]
 *       (#350, D-1210-06 새 후보 종이 탈락 ①②) --variants나 --salts가 있으면 salt 스윕만 한다(둘 다 없으면 위 기존 명령 그대로).
 *       ① 변형마다 salt(기본 0-15)를 돌려 '≥2종 PASS n/16 · 함정별 최빈 n/16' — 16/16 그리고 함정마다 최빈 ≥15/16이면 PASS.
 *       ② 변형 메타 `c1`(등록 함정 번호 0부터, 또는 ActionTuple[] 계획)이 있으면 'C1 실패 n/16 · 원인 상이 Y/N' — 16/16 실패, 16/16 원인 상이면 PASS.
 *          레벨 정의·lh는 바꾸지 않는다(c1은 변형 파일에만 둔다). 메타가 없으면 ②는 N/A.
 *       판 이름·변형 name·계획은 출력하지 않는다(변형은 #1·#2…, --variants 경로는 <variants>로 가린다 — #339 위생).
 *       --out *.jsonl이면 변형마다 후보 한 줄(cause·c1·정의 지문 c1def) → tally.mjs '종이① a · 종이② b(N/A c)'(#368: 같은 key의 다른 정의는 '정의 미봉인'). exit: ①·② FAIL(--fail-visual이면 격자 FAIL도)이 있으면 1
 *       ③(#351) 변형마다 첫 프레임 대비 경고 행 — 변형 시작 픽셀(thumbPixels) L*<20 면적, 맞닿은 재료 쌍 ΔE00 <20 그리고 휘도비 <1.3,
 *          배경 대비 <3:1 재료(firstframe.ts). WARN·INFO만이라 판정·exit 불변. 현재 지형(라이브 판)에는 새 행 0. m2 --variants도 같은 표를 붙인다
 *
 *   pnpm level:gate m2 <id> --salts 0-63 [--variants 파일.ts] [--md 파일] [--json 파일] [--out 결과.jsonl] [--fail-visual] [--round 꼬리표] [--workers n]   # 밤사이 일괄 M2 필터
 *       --variants의 변형은 새 후보다: 변형마다 빈 흙 덩어리(격자)를 같이 재고, --out *.jsonl이면 변형마다 후보 한 줄을 남긴다(#339).
 *       --fail-visual이면 격자 탈락 변형은 M2를 재지 않고 건너뛰고(후보 줄은 남김, M2 salt 0), 그런 변형이 있으면 exit 1(측정식 불일치 2가 우선).
 *       측정식 불일치(exit 2)면 후보 줄을 남기지 않는다(믿을 수 없는 M2를 세지 않는다).
 *       후보 salt(× 지형 변형: default export LevelDef[])마다 dev 클리어 + M2만 재고 ≤5% 통과 표. id의 현재 salt가 목록에 있고
 *       difficulty.json이 최신이면 그 줄을 리포트 random과 대조한다(어긋나면 exit 2 — 측정식 불일치).
 *
 *   pnpm level:gate blind prep <id> [--boards 2-5,2-6,<id>] [--port 4870] [--sessions 3] [--skip-build] [--no-selftest] [--bin 폴더] [--fresh]
 *       고정 커밋 빌드(prepare.mts) → 하네스 세션 N개를 포트를 나눠 띄움(백그라운드) → 그 상태에서 selftest(15/15) → 세션마다 brief 생성.
 *       대리 투입은 사람·코디네이터가 brief를 새 세션에 그대로 준다(리포 경로를 주지 않는다).
 *   pnpm level:gate blind score <id> [--end]
 *       (--end면 세션 서버 종료) → 세션마다 check(무결성 + report.md) → (b) 표. 원인 일치는 사람 판정: causes.json의 match를 채우고 다시 돌린다.
 *       exit: FAIL 1, PENDING 2, PASS 0
 *
 *   pnpm level:gate seal-check --variants <저장소 밖 파일> [--seal-at <ISO> --updated-at <ISO>] [--jsonl <결과.jsonl…>] [--sessions <폴더|record.json>] [--md 파일]
 *       (#395, D-1211-04) C1 사전 봉인이 '사전'인지 기계로 판정한다. 시뮬 0. 변형마다 c1def(12hex)를 낸다(c1·함정·좌표·이름은 출력 0).
 *       --seal-at(봉인 댓글 created_at)·--updated-at을 주면 판정: 편집 0 그리고 그 c1def 후보 줄(causes --variants)의 첫 .at과
 *       첫 대리 startedAt보다 앞서면 사전, 아니면 사후(seal.ts). c1def 없는 줄(m2 등)은 세지 않는다. --jsonl 뒤 경로는 여러 개 받는다.
 *       exit: 사전 0 · 사후 1 · 입력 오류 2. 시각 없이 돌리면 c1def만 내고 0
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { appendFileSync, closeSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { fileURLToPath } from 'node:url'
import { LEVEL_NOTES } from '../../src/content/level-notes'
import type { LevelDef } from '../../src/lib/spill/level/define'
import { levelHash } from '../../src/lib/spill/level/hash'
import { LEVELS } from '../../src/lib/spill/levels'
import { tierOf, type LevelMetrics, type Report } from '../../src/lib/spill/difficulty/judge'
import { measureLevel } from '../../src/lib/spill/difficulty/measure'
import { SIM_VERSION, TIERS, type Tier } from '../../src/lib/spill/difficulty/rules'
import { loadPages } from '../checks/thin.mjs'
import { checkRecord, renderReport, type BlindRecord } from '../qa/blind/record'
import { parseLevel } from '../../src/lib/spill/level/parse'
import { M } from '../../src/lib/spill/sim/materials'
import { H, W } from '../../src/lib/spill/sim/grid'
import { decoyCauseRuns, sweepCauseRuns, type C1Meta } from './causes'
import { decodePng, gridCheck, visualRows } from './visual'
import { causeRows, decoyCauseCell, blindRows, fillBrief, leakRows, m2Pass, notesRows, numbersTable, overall, pageRows, parseSalts, renderM2, renderRows, sessionSummary, solverRows, splitOut, targetRuns, toJsonl, gateTier, candidateJsonl, candidateKey, isNewCandidateId, m2Candidates, selfCandidates, sweepRows, sweepPrint, causeSweep, c1Sweep, type BlindSession, type Candidate, type GateRow, type M2Row } from './lib'
import { firstFrameLine, variantFirstFrameRows } from './firstframe'
import { leakSummary, neighborLeakRuns } from './leak'
import { measureM2 } from './m2'
import { parseJsonlText, renderSeal, sealCheck, sealPrints } from './seal'
import { defaultWorkers, poolRunner } from './pool'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '../..')
const REPORT_FILE = join(ROOT, 'src/lib/spill/levels/difficulty.json')
const BLIND = join(ROOT, 'node_modules/.cache/sandlab-blind')
const GATE_DIR = (id: string) => join(BLIND, 'gate', id)

const args = process.argv.slice(2)
const VALUED = ['--as', '--out', '--md', '--json', '--workers', '--salts', '--variants', '--boards', '--port', '--sessions', '--bin', '--round', '--seal-at', '--updated-at', '--jsonl', '--sessions']
const flag = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined }
const has = (n: string) => args.includes(n)
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && VALUED.includes(args[i - 1])))
const git = (...a: string[]) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim()
const die = (m: string): never => { console.error(m); process.exit(1) }
const defOf = (id: string): LevelDef => LEVELS.find((l) => l.id === id) ?? die(`unknown level id: ${id} (있는 판: ${LEVELS.map((l) => l.id).join(' ')})`)
const workers = () => Number(flag('--workers') ?? defaultWorkers())
/** #339: 새 후보 모드(빈 흙 덩어리 >25% FAIL) */
const failVisual = () => has('--fail-visual')
if ((has('--fail-visual') || flag('--round') !== undefined) && flag('--out') !== undefined && !splitOut(flag('--out')).jsonl)
  console.error(`[gate] 주의: --out ${flag('--out')}은 .jsonl이 아니라 후보 줄(tally)을 남기지 않는다`)
const gridOf = (def: LevelDef) => ({ mat: parseLevel(def).mat, w: W, h: H, empty: M.empty, dirt: M.dirt })

function loadReport(): Report {
  try {
    const r = JSON.parse(readFileSync(REPORT_FILE, 'utf8')) as Report
    return r.sim === SIM_VERSION ? r : { about: '', sim: SIM_VERSION, levels: {} }
  } catch {
    return { about: '', sim: SIM_VERSION, levels: {} }
  }
}

/** --out *.jsonl: 결과 보관(덧붙이기). candidates가 있으면(새 후보) kind=candidate 줄을 끝에 더한다(#339 tally). */
function archive(cmd: string, id: string, rows: readonly GateRow[], summary: Record<string, unknown>, candidates: readonly Candidate[] = []) {
  const file = splitOut(flag('--out')).jsonl
  if (!file) return
  const meta = { id, cmd, commit: git('rev-parse', '--short=12', 'HEAD'), at: new Date().toISOString() }
  const text = toJsonl(meta, rows, { args: cmd === 'causes' ? safeArgs() : args.join(' '), ...summary }) + candidates.map((c) => candidateJsonl(meta, c, flag('--round'))).join('')
  mkdirSync(dirname(resolve(file)), { recursive: true })
  appendFileSync(resolve(file), text)
  console.error(`→ ${resolve(file)} (+${text.split('\n').length - 1}줄)`)
}

/** --fail-visual로 돈 판 하나 = 새 후보 하나(플래그가 없거나 라이브 17판이면 후보 기록 0). gate는 잰 M2(현재 salt)를 싣는다 */
function selfCandidate(def: LevelDef, random?: { n: number; clears: number }): Candidate[] {
  if (failVisual() && !isNewCandidateId(def.id)) console.error(`[gate] ${def.id}는 라이브 판 — --fail-visual 판정은 내지만 후보 줄은 남기지 않는다`)
  return selfCandidates(def, failVisual(), gridCheck(gridOf(def)), random)
}

function write(file: string | undefined, text: string) {
  if (!file) return
  mkdirSync(dirname(resolve(file)), { recursive: true })
  writeFileSync(resolve(file), text)
  console.error(`→ ${resolve(file)}`)
}

/** 함정 원인(FAIL 대상) + 첫 프레임 시각(경고만, --fail-visual이면 빈 흙 덩어리 FAIL) — 빌드·측정 없이 돈다 */
function causeAndVisual(id: string, def: LevelDef) {
  const runs = decoyCauseRuns(def)
  const png = join(ROOT, 'public/ui-next/levels', `${id}.png`)
  const img = existsSync(png) ? decodePng(readFileSync(png)) : null
  const leak = leakSummary(neighborLeakRuns(def))
  return { runs, leak, cause: causeRows(id, runs), leakRows: leakRows(leak), visual: visualRows(img, gridOf(def), png.replace(ROOT + '/', ''), { failVisual: failVisual() }) }
}

const warnLine = (rows: readonly GateRow[]) => {
  const w = rows.filter((r) => r.verdict === 'WARN')
  return w.length ? `**시각 경고 ${w.length}건**(판정 불변): ${w.map((r) => `${r.item} ${r.got.split(' (')[0]}`).join(', ')}` : ''
}

/** 저장소 밖 변형 파일(default export LevelDef[] | LevelDef, 또는 variants) — m2·causes 스윕이 같이 쓴다 */
async function loadVariants(vf: string): Promise<(LevelDef & { c1?: C1Meta })[]> {
  const mod = (await import(resolve(vf))) as { default?: LevelDef[] | LevelDef; variants?: LevelDef[] }
  const list = mod.variants ?? (Array.isArray(mod.default) ? mod.default : mod.default ? [mod.default] : [])
  if (!list.length) die(`${vf}: default export(LevelDef 또는 LevelDef[]) 또는 variants가 없다`)
  return list
}

/** #350: --variants 경로는 판·원리 이름이 들어갈 수 있어 결과(표·jsonl args)에 남기지 않는다 */
const safeArgs = () => args.map((a, i) => (i > 0 && args[i - 1] === '--variants' ? '<variants>' : a)).join(' ')

/** #350 종이 ①② salt 스윕 — 변형(새 후보)마다 원인 ≥2종·최빈·C1. 기존 causes 판정은 건드리지 않는다 */
async function causesSweep(id: string) {
  const base = defOf(id)
  const salts = parseSalts(flag('--salts') ?? '0-15')
  const targets: { label: string; def: LevelDef; c1?: C1Meta; candidate: boolean }[] = [{ label: `${id} (현재 지형)`, def: base, candidate: false }]
  const vf = flag('--variants')
  if (vf) {
    ;(await loadVariants(vf)).forEach(({ c1, ...d }, i) => targets.push({ label: `#${i + 1}`, def: { ...d, id }, c1, candidate: true }))
    if (has('--only-variants')) targets.shift()
  }
  const t0 = performance.now()
  const rows: GateRow[] = []
  const cands: Candidate[] = []
  const nums: Record<string, unknown>[] = []
  for (const t of targets) {
    const per = sweepCauseRuns(t.def, salts, t.c1)
    const grid = gridCheck(gridOf(t.def))
    rows.push(...sweepRows(t.label, per))
    // #351 종이 ③: 변형(새 후보)만 첫 프레임 L*·재료 쌍·배경 대비 경고 행(판정·exit 불변). 현재 지형(라이브 판)은 새 행 0
    if (t.candidate) rows.push(...variantFirstFrameRows(t.label, t.def))
    if (failVisual() && t.candidate) rows.push({ layer: '첫 프레임 격자', item: t.label, need: '빈 흙 최대 덩어리 ≤ 보드 25% (--fail-visual)', got: `${grid.cells}/${grid.total}`, verdict: grid.pass ? 'PASS' : 'FAIL' })
    const cause = causeSweep(per)
    const c1 = c1Sweep(per) ?? undefined
    const c1def = sweepPrint(t.def, t.c1) // #368: 같은 key의 다른 정의를 tally가 합치지 않게
    nums.push({ label: t.label, cause, ...(c1 ? { c1 } : {}) })
    if (t.candidate) cands.push({ key: candidateKey(t.def), grid, cause, ...(c1 ? { c1 } : {}), c1def })
    else cands.push(...selfCandidate(t.def).map((c) => ({ ...c, cause, ...(c1 ? { c1 } : {}), c1def })))
    console.error(`  ${t.label}: ① ${cause.pass}/${cause.salts}·최빈 ${cause.mode}${c1 ? ` ② 실패 ${c1.fail}·상이 ${c1.distinct}` : ''}`)
  }
  const verdict = overall(rows)
  const secs = (performance.now() - t0) / 1000
  const md = [`## 종이 ①② 함정 원인 salt 스윕 — ${id} (지형 ${targets.length} × salt ${salts.length}, ${secs.toFixed(0)}s): **${verdict}**`, '', renderRows(rows), '', `<sub>pnpm level:gate ${safeArgs()} · 커밋 ${git('rev-parse', '--short=12', 'HEAD')}</sub>`].join('\n')
  console.log(md)
  write(flag('--md'), md + '\n')
  archive('causes', id, rows, { verdict, salts: salts.length, sweep: nums }, cands)
  process.exit(verdict === 'FAIL' ? 1 : 0)
}

async function causesOnly(id: string) {
  if (flag('--variants') !== undefined || flag('--salts') !== undefined) return causesSweep(id)
  const def = defOf(id)
  const { runs, leak, cause, leakRows: lr, visual } = causeAndVisual(id, def)
  // 플래그가 없으면 시각 행은 WARN·INFO뿐이라 판정은 함정 원인만으로 정해진다(기존 그대로)
  const verdict = overall(failVisual() ? [...cause, ...visual] : cause)
  const all = [...cause, ...lr, ...visual]
  const md = [`## 함정 원인·첫 프레임 — ${id} ${def.name}: **${verdict}**`, '', renderRows(all), '', `함정별 원인 코드: ${decoyCauseCell(runs).replace(/<br>/g, ' · ')}`, warnLine(visual) ? `\n${warnLine(visual)}` : '', '', `<sub>pnpm level:gate ${args.join(' ')} · 커밋 ${git('rev-parse', '--short=12', 'HEAD')}</sub>`].join('\n')
  console.log(md)
  write(flag('--md'), md + '\n')
  archive('causes', id, all, { verdict, causes: runs, leak }, selfCandidate(def))
  process.exit(verdict === 'FAIL' ? 1 : 0)
}

// ───────────────────────── 한 명령 관문 ─────────────────────────
async function gate(id: string) {
  const def = defOf(id)
  const as = flag('--as') as Tier | undefined
  if (as !== undefined && !TIERS.includes(as)) die(`--as: ${TIERS.join('|')}`)
  const tier = gateTier(tierOf(def), as)
  const t0 = performance.now()

  // (a) 솔버
  const report = loadReport()
  const cached = report.levels[id]
  const fresh = !!cached && cached.lh === levelHash(def) && cached.sim === SIM_VERSION
  let m: LevelMetrics
  let solverSrc: string
  if (fresh && !has('--force')) {
    m = cached
    solverSrc = `difficulty.json (lh ${cached.lh} 일치, 측정 ${cached.sims} sims)`
  } else {
    console.error(`[gate] ${id} 측정 중(${workers()} workers) — mid 판은 수 분 걸린다`)
    const pool = poolRunner(workers())
    const s0 = performance.now()
    m = await measureLevel(def, pool.run)
    await pool.close()
    solverSrc = `새로 측정 ${m.sims} sims ${((performance.now() - s0) / 1000).toFixed(0)}s (리포트에 쓰지 않음)${fresh ? ' — difficulty.json과 ' + (JSON.stringify(m) === JSON.stringify(cached) ? '같음' : '**다름**') : ''}`
  }
  const others = Object.values(report.levels).filter((x) => x.id !== id && LEVELS.some((l) => l.id === x.id))
  const rows: GateRow[] = solverRows(m, tier, others, fresh)
  if (fresh && has('--force') && JSON.stringify(m) !== JSON.stringify(cached))
    rows.push({ layer: `(a) 솔버 ${tier}`, item: '재측정 = 리포트', need: '같아야 한다(결정적)', got: '다름 — pnpm spill:difficulty --check', verdict: 'FAIL' })

  // 콘텐츠: Notes(빌드 없이)
  const testSrc = readFileSync(join(ROOT, 'src/content/level-notes.test.ts'), 'utf8')
  const designRequired = [...(/DESIGN_REQUIRED\s*=\s*\[([^\]]*)\]/.exec(testSrc)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1])
  rows.push(...notesRows(id, LEVEL_NOTES, fresh ? m : null, designRequired))

  // 콘텐츠: 빌드 HTML
  const buildDir = splitOut(flag('--out')).buildDir
  const outDir = resolve(ROOT, buildDir ?? 'out')
  let buildNote: string
  if (!has('--no-build') && !buildDir) {
    console.error('[gate] pnpm run build:prod (약 30초)')
    const b = spawnSync('pnpm', ['run', 'build:prod'], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] })
    if (b.status !== 0) die('build:prod 실패')
    buildNote = `방금 빌드 ${git('rev-parse', '--short=12', 'HEAD')}${git('status', '--porcelain', '--', 'src', 'public').length ? '+작업 트리' : ''}`
  } else {
    const stamp = join(outDir, '..', 'build.json')
    const page = join(outDir, 'play', `${id}.html`)
    const age = existsSync(page) ? statSync(page).mtime : null
    buildNote = existsSync(stamp) ? `고정 빌드 ${JSON.parse(readFileSync(stamp, 'utf8')).commit}` : `기존 ${outDir.replace(ROOT + '/', '')}${age ? ' ' + age.toISOString().slice(0, 16) : ''}`
    if (age && age.getTime() / 1000 < Number(git('log', '-1', '--format=%ct'))) buildNote += ' — HEAD 커밋보다 오래됨'
  }
  const pages = existsSync(join(outDir, 'sitemap.xml')) ? loadPages(outDir) : []
  rows.push(...pageRows(id, pages, buildNote))
  const th = spawnSync('npx', ['tsx', join(ROOT, 'scripts/gen-level-thumbs.mts'), '--check'], { cwd: ROOT, encoding: 'utf8' })
  rows.push({ layer: '콘텐츠 빌드', item: '썸네일', need: 'gen-level-thumbs --check', got: (th.stdout + th.stderr).trim().split('\n').slice(-1)[0] ?? '', verdict: th.status === 0 ? 'PASS' : 'FAIL' })
  const cv = causeAndVisual(id, def)
  rows.push(...cv.cause, ...cv.leakRows, ...cv.visual)

  const machine = overall(rows)
  // (b)·(c)
  const blind = existsSync(join(GATE_DIR(id), 'score.json')) ? (JSON.parse(readFileSync(join(GATE_DIR(id), 'score.json'), 'utf8')) as { rows: GateRow[]; at: string; commit: string }) : null
  const later: GateRow[] = blind
    ? blind.rows.map((r) => ({ ...r, got: `${r.got} (score ${blind.at.slice(0, 16)}, 빌드 ${blind.commit})` }))
    : [{ layer: '(b) 대리', item: '캡처 대리 3명', need: '첫 시도 클리어 ≤1/3 · 8회 안 클리어 ≥2/3 · 원인 일치 ≥2/3', got: `아직 — pnpm level:gate blind prep ${id}`, verdict: 'PENDING' }]
  later.push({ layer: '(c) 오너', item: '오너 블라인드', need: '2-2 기준선보다 높음, 없으면 ≥7(D-1203-10)', got: '사람 판정', verdict: 'PENDING' })

  const md = [
    `## 레벨 관문 — ${id} ${def.name} (판정 등급 ${tier}${tier !== tierOf(def) ? `, 선언 ${tierOf(def)}` : ''})`,
    '',
    `기계 관문 (a)+콘텐츠: **${machine}** · (b) 대리: **${overall(later.filter((r) => r.layer === '(b) 대리'))}** · (c) 오너: PENDING`,
    ...(warnLine(cv.visual) ? ['', warnLine(cv.visual)] : []),
    '',
    renderRows([...rows, ...later]),
    '',
    `솔버 수치(${solverSrc}):`,
    '',
    numbersTable(m, cv.runs),
    '',
    `<sub>pnpm level:gate ${args.join(' ')} · 커밋 ${git('rev-parse', '--short=12', 'HEAD')} · ${((performance.now() - t0) / 1000).toFixed(0)}s</sub>`,
  ].join('\n')
  console.log(md)
  write(flag('--md'), md + '\n')
  archive('gate', id, [...rows, ...later], { tier, machine, blind: overall(later.filter((r) => r.layer === '(b) 대리')), solver: solverSrc, metrics: m, causes: cv.runs, leak: cv.leak }, selfCandidate(def, m.random))
  process.exit(machine === 'FAIL' ? 1 : 0)
}

// ───────────────────────── 밤사이 일괄 M2 ─────────────────────────
async function m2(id: string) {
  const base = defOf(id)
  const salts = flag('--salts') ? parseSalts(flag('--salts')!) : [base.salt]
  const variants: { label: string; def: LevelDef }[] = [{ label: `${id} (현재 지형)`, def: base }]
  const vf = flag('--variants')
  if (vf) {
    const list = await loadVariants(vf)
    list.forEach((d, i) => variants.push({ label: `${d.name ?? 'variant'} #${i + 1}`, def: { ...d, id } }))
    if (has('--only-variants')) variants.shift()
  }
  // #339: --variants 변형 = 새 후보. 격자(빈 흙 덩어리)는 salt와 무관하니 변형마다 한 번 잰다. 현재 지형(등록 판)은 후보가 아니다.
  const cand: Record<string, { key: string; grid: ReturnType<typeof gridCheck> }> = {}
  for (const v of variants) if (v.def !== base) cand[v.label] = { key: candidateKey(v.def), grid: gridCheck(gridOf(v.def)) }
  // --fail-visual: 격자 탈락 변형은 이미 탈락이라 M2를 재지 않는다(밤사이 일괄 시간 절약)
  const skipped = failVisual() ? variants.filter((v) => cand[v.label] && !cand[v.label].grid.pass) : []
  if (skipped.length) {
    console.error(`[m2] --fail-visual: 격자 탈락 변형 ${skipped.length}개는 M2를 건너뛴다`)
    for (const v of skipped) variants.splice(variants.indexOf(v), 1)
  }
  const total = variants.length * salts.length
  console.error(`[m2] ${id}: 변형 ${variants.length} × salt ${salts.length} = ${total}건, ${workers()} workers`)
  const pool = poolRunner(workers())
  const rows: M2Row[] = []
  const t0 = performance.now()
  let sims = 0
  for (const v of variants)
    for (const salt of salts) {
      const s0 = performance.now()
      const r = await measureM2(v.def, salt, pool.run)
      sims += r.sims
      const row: M2Row = { variant: v.label, salt, par: r.par, devClears: r.devClears, n: r.n, clears: r.clears, exhaustive: r.exhaustive, secs: (performance.now() - s0) / 1000 }
      rows.push(row)
      console.error(`  ${rows.length}/${total} ${v.label} salt ${salt}: dev ${r.devClears ? 'clear' : 'FAIL'} M2 ${r.clears}/${r.n} ${m2Pass(row) ? 'PASS' : 'FAIL'} (${row.secs.toFixed(1)}s)`)
    }
  await pool.close()
  const secs = (performance.now() - t0) / 1000
  // 측정식 대조: 현재 지형·현재 salt 줄 = difficulty.json random
  const rep = loadReport().levels[id]
  const self = rows.find((r) => r.variant === variants[0].label && r.salt === base.salt && variants[0].def === base)
  let cross = '대조 없음(현재 salt가 목록에 없거나 difficulty.json이 낡음)'
  let crossBad = false
  if (self && rep && rep.lh === levelHash(base)) {
    crossBad = self.n !== rep.random.n || self.clears !== rep.random.clears
    cross = `현재 salt ${base.salt} = difficulty.json random ${rep.random.clears}/${rep.random.n}: ${crossBad ? `**다름**(m2 ${self.clears}/${self.n})` : '같음'}`
  }
  const pass = rows.filter(m2Pass)
  const cands = Object.values(cand)
  const gridFail = cands.filter((c) => !c.grid.pass).length
  // #351 종이 ③: 변형마다 첫 프레임 대비 경고 행(격자 탈락으로 M2를 건너뛴 변형도 잰다). 판정·exit 불변
  const ffRows = variants.concat(skipped).filter((v) => cand[v.label]).flatMap((v) => variantFirstFrameRows(v.label, v.def))
  const gridLine = cands.length ? `새 후보 격자(빈 흙 덩어리 ≤25%) 통과 ${cands.length - gridFail}/${cands.length}${failVisual() && gridFail ? ' — **FAIL**(--fail-visual)' : ''}` : ''
  const md = [`## M2 일괄 — ${id} (${total}건, ${sims} sims, ${secs.toFixed(0)}s, ${(sims / secs).toFixed(1)} sims/s)`, '', `≤5% 통과 ${pass.length}/${rows.length} · 측정식 ${cross}`, ...(gridLine ? ['', gridLine] : []), '', renderM2(rows), '', ...(ffRows.length ? [firstFrameLine(ffRows), '', renderRows(ffRows), ''] : [])].join('\n')
  console.log(md)
  write(flag('--md'), md)
  write(flag('--json'), JSON.stringify({ id, salts, variants: variants.map((v) => v.label), rows, sims, secs }, null, 2) + '\n')
  // 측정식 불일치면 M2 수치를 믿을 수 없어 후보 줄을 남기지 않는다(summary만)
  archive('m2', id, [], { salts: salts.length, variants: Object.keys(cand).length, m2Pass: pass.length, m2Rows: rows.length, gridFail, cross, crossBad }, crossBad ? [] : m2Candidates(rows, cand))
  process.exit(crossBad ? 2 : failVisual() && gridFail ? 1 : 0)
}

// ───────────────────────── 캡처 대리 병렬 ─────────────────────────
interface Manifest {
  id: string
  commit: string
  build: string
  boards: string
  bin: string
  createdAt: string
  sessions: { name: string; port: number; pid: number; log: string; brief: string; record: string }[]
}

const portFree = (port: number) => new Promise<boolean>((ok) => { const s = createServer().once('error', () => ok(false)).once('listening', () => s.close(() => ok(true))).listen(port, '127.0.0.1') })
async function waitReady(log: string, secs = 90) {
  for (let i = 0; i < secs * 4; i++) {
    const t = existsSync(log) ? readFileSync(log, 'utf8') : ''
    if (/ready \d+/.test(t)) return t.trim().split('\n').find((l) => /ready \d+/.test(l))!
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`하네스가 ${secs}초 안에 ready를 안 냈다: ${log}\n${existsSync(log) ? readFileSync(log, 'utf8') : ''}`)
}

async function blindPrep(id: string) {
  defOf(id)
  const n = Number(flag('--sessions') ?? 3)
  const base = Number(flag('--port') ?? 4870)
  const boards = flag('--boards') ?? [...new Set(['2-5', '2-6', id])].join(', ')
  for (const b of boards.split(',').map((x) => x.trim())) defOf(b)
  // 1) 고정 커밋 빌드
  execFileSync('npx', ['tsx', join(ROOT, 'scripts/qa/blind/prepare.mts'), ...(has('--skip-build') ? ['--skip-build'] : [])], { cwd: ROOT, stdio: 'inherit' })
  const buildDir = readlinkSync(join(BLIND, 'current'))
  const build = JSON.parse(readFileSync(join(buildDir, 'build.json'), 'utf8')) as { commit: string }
  const names = Array.from({ length: n }, (_, i) => `${id}-${build.commit.slice(0, 7)}-${String.fromCharCode(65 + i)}`)
  const ports = names.map((_, i) => base + i)
  const selfPort = base + n
  for (const p of [...ports, selfPort]) if (!(await portFree(p))) die(`포트 ${p}가 쓰이는 중 — --port로 다른 시작 포트를 준다`)
  const DEST = join(BLIND, 'sessions')
  for (const s of names)
    if (existsSync(join(DEST, s))) {
      if (!has('--fresh')) die(`세션 ${s}가 이미 있다(같은 빌드로 이어 쓰면 기록이 섞인다) — --fresh로 지우고 새로 시작`)
      rmSync(join(DEST, s), { recursive: true, force: true })
    }
  // 2) 하네스 N개(백그라운드, 이 명령이 끝나도 산다)
  const gd = GATE_DIR(id)
  mkdirSync(gd, { recursive: true })
  rmSync(join(gd, 'score.json'), { force: true })
  const bin = resolve(flag('--bin') ?? join(tmpdir(), 'sandlab-blind', `${id}-${build.commit.slice(0, 7)}`))
  mkdirSync(bin, { recursive: true })
  cpSync(join(ROOT, 'scripts/qa/blind/play.sh'), join(bin, 'play.sh'))
  const sessions: Manifest['sessions'] = []
  for (const [i, name] of names.entries()) {
    const log = join(gd, `harness-${name}.log`)
    const fd = openSync(log, 'w')
    const h = spawn('npx', ['tsx', join(ROOT, 'scripts/qa/blind/harness.mts'), name, String(ports[i]), buildDir, DEST], { cwd: ROOT, detached: true, stdio: ['ignore', fd, fd] })
    h.unref()
    closeSync(fd)
    sessions.push({ name, port: ports[i], pid: h.pid ?? -1, log, brief: join(bin, `brief-${name}.md`), record: join(DEST, name, 'record.json') })
  }
  for (const s of sessions) console.log(await waitReady(s.log))
  // 3) 세션 N개가 떠 있는 상태에서 selftest — 병렬 브라우저가 틱·기록을 흔들지 않는지(15/15)
  if (!has('--no-selftest')) {
    const st = spawnSync('npx', ['tsx', join(ROOT, 'scripts/qa/blind/selftest.mts'), String(selfPort)], { cwd: ROOT, encoding: 'utf8' })
    const res = JSON.parse(readFileSync(join(DEST, 'selftest', 'selftest.json'), 'utf8')) as { checks: { pass: boolean }[] }
    const ok = res.checks.filter((c) => c.pass).length
    console.log(`selftest(세션 ${n}개 동시) ${ok}/${res.checks.length}`)
    if (st.status !== 0 || ok !== res.checks.length) {
      for (const s of sessions) await fetch(`http://127.0.0.1:${s.port}/end`).catch(() => null)
      die(`selftest 실패 — 세션을 닫았다. 대리를 투입하지 않는다.\n${st.stdout.slice(-3000)}`)
    }
  }
  // 4) brief
  const tpl = readFileSync(join(ROOT, 'scripts/qa/blind/brief.md'), 'utf8')
  for (const s of sessions) writeFileSync(s.brief, fillBrief(tpl, { SESS: s.name.slice(-1), PLAY: `sh ${join(bin, 'play.sh')}`, PORT: s.port, BOARDS: boards, TARGET: id }))
  const man: Manifest = { id, commit: build.commit, build: buildDir, boards, bin, createdAt: new Date().toISOString(), sessions }
  writeFileSync(join(gd, 'manifest.json'), JSON.stringify(man, null, 2))
  console.log(['', `## 캡처 대리 준비 — ${id} (빌드 ${build.commit}, 판 ${boards})`, '', '| 대리 | 세션 | 포트 | brief(새 세션에 그대로) |', '|---|---|---|---|', ...sessions.map((s) => `| ${s.name.slice(-1)} | ${s.name} | ${s.port} | ${s.brief} |`), '', `끝나면: pnpm level:gate blind score ${id} --end`].join('\n'))
}

async function blindScore(id: string) {
  const gd = GATE_DIR(id)
  const mf = join(gd, 'manifest.json')
  if (!existsSync(mf)) die(`${mf} 없음 — 먼저 pnpm level:gate blind prep ${id}`)
  const man = JSON.parse(readFileSync(mf, 'utf8')) as Manifest
  if (has('--end')) for (const s of man.sessions) await fetch(`http://127.0.0.1:${s.port}/end`).then((r) => r.text()).catch(() => '')
  const causesFile = join(gd, 'causes.json')
  const causes = (existsSync(causesFile) ? JSON.parse(readFileSync(causesFile, 'utf8')) : {}) as Record<string, { code: string | null; screen: string | null; said: string; match: boolean | null }>
  const sessions: BlindSession[] = []
  const per: string[] = ['| 세션 | 목표 판 실행 | 첫 시도 | 클리어 시도 | 첫 실패 원인 코드 | 대리가 말한 원인 | 원인 일치 | 무결성 불일치 | report |', '|---|---|---|---|---|---|---|---|---|']
  for (const s of man.sessions) {
    if (!existsSync(s.record)) { sessions.push({ name: s.name, rows: [], causeMatch: null }); per.push(`| ${s.name} | 기록 없음 | | | | | | | |`); continue }
    const rec = JSON.parse(readFileSync(s.record, 'utf8')) as BlindRecord
    const rows = checkRecord(rec, LEVELS)
    const dir = dirname(s.record)
    writeFileSync(join(dir, 'check.json'), JSON.stringify(rows, null, 2))
    writeFileSync(join(dir, 'report.md'), renderReport(rec, rows))
    const first = targetRuns(rows, id)[0]
    const firstKey = first?.level
    const said = rec.notes.filter((x) => x.level === firstKey && x.kind === 'cause' && x.attempt === first?.n).map((x) => x.text).join(' / ')
    const sum0 = sessionSummary({ name: s.name, rows, causeMatch: null }, id)
    if (sum0.inCauseDenominator) causes[s.name] = { code: sum0.firstFailCause, screen: first?.screen?.causeText ?? null, said, match: causes[s.name]?.match ?? null }
    const b: BlindSession = { name: s.name, rows, causeMatch: causes[s.name]?.match ?? null }
    sessions.push(b)
    const sum = sessionSummary(b, id)
    per.push(`| ${s.name} | ${sum.runs} | ${sum.runs ? (sum.firstClear ? '클리어' : '실패') : '—'} | ${sum.clearAt ?? '✗'} | ${sum.firstFailCause ?? '—'} | ${said.replace(/\|/g, '\\|') || '—'} | ${sum.inCauseDenominator ? (sum.causeMatch === null ? '☐' : sum.causeMatch ? 'Y' : 'N') : '분모 밖'} | ${sum.bad} | ${join(dir, 'report.md')} |`)
  }
  writeFileSync(causesFile, JSON.stringify(causes, null, 2) + '\n')
  const rows = blindRows(sessions, id)
  const verdict = overall(rows)
  writeFileSync(join(gd, 'score.json'), JSON.stringify({ at: new Date().toISOString(), commit: man.commit, verdict, rows }, null, 2))
  const md = [`## 캡처 대리 채점 — ${id} (빌드 ${man.commit}): **${verdict}**`, '', renderRows(rows), '', per.join('\n'), '', `원인 일치는 사람 판정이다: ${causesFile} 의 match(true/false)를 채우고 다시 돌린다.`].join('\n')
  console.log(md)
  write(flag('--md'), md + '\n')
  process.exit(verdict === 'FAIL' ? 1 : verdict === 'PENDING' ? 2 : 0)
}

/** --jsonl 뒤의 경로들(다음 --플래그 전까지, --jsonl을 여러 번 줘도 된다) */
const multi = (n: string) => args.flatMap((a, i) => {
  if (a !== n) return []
  const out: string[] = []
  for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) out.push(args[j])
  return out
})

/** record.json 하나 또는 그 부모 폴더(세션 폴더마다 record.json) → startedAt 목록 */
function sessionStarts(p: string): string[] {
  const one = (f: string) => String((JSON.parse(readFileSync(f, 'utf8')) as { startedAt?: unknown }).startedAt ?? '')
  if (statSync(p).isFile()) return [one(p)]
  return readdirSync(p).map((d) => join(p, d, 'record.json')).filter((f) => existsSync(f)).map(one)
}

/** #395 seal-check — 입력 오류는 exit 2(사후 1과 섞지 않는다) */
async function sealCheckCmd() {
  const bad = (m: string): never => { console.error(`[seal-check] 입력 오류: ${m}`); process.exit(2) }
  const vf = flag('--variants') ?? bad('--variants <저장소 밖 파일>이 필요하다')
  if (!existsSync(resolve(vf))) bad('--variants 파일이 없다')
  let prints: ReturnType<typeof sealPrints> = []
  try {
    const mod = (await import(resolve(vf))) as { default?: LevelDef[] | LevelDef; variants?: LevelDef[] }
    prints = sealPrints(mod.variants ?? (Array.isArray(mod.default) ? mod.default : mod.default ? [mod.default] : []))
  } catch (e) { bad(`--variants를 읽지 못했다 (${(e as Error).message.split('\n')[0]})`) }
  if (!prints.length) bad('--variants에 변형이 없다(default export LevelDef[] | LevelDef, 또는 variants)')
  const sealAt = flag('--seal-at')
  const updatedAt = flag('--updated-at')
  if (sealAt === undefined && updatedAt === undefined) {
    const md = ['## 봉인 지문(c1def) — 변형마다', '', '| 변형 | c1def |', '|---|---|', ...prints.map((p) => `| ${p.label} | \`${p.c1def}\` |`)].join('\n')
    console.log(md)
    write(flag('--md'), md + '\n')
    process.exit(0)
  }
  if (sealAt === undefined || updatedAt === undefined) bad('--seal-at과 --updated-at은 함께 준다(편집 여부 판정)')
  const lines: Record<string, unknown>[] = []
  for (const f of multi('--jsonl')) {
    if (!existsSync(resolve(f))) bad(`--jsonl 파일이 없다: ${f}`)
    try { lines.push(...parseJsonlText(readFileSync(resolve(f), 'utf8'), f)) } catch (e) { bad((e as Error).message) }
  }
  const sp = flag('--sessions')
  let sessions: string[] = []
  if (sp !== undefined) {
    if (!existsSync(resolve(sp))) bad(`--sessions 경로가 없다: ${sp}`)
    try { sessions = sessionStarts(resolve(sp)) } catch (e) { bad(`--sessions를 읽지 못했다 (${(e as Error).message})`) }
  }
  const r = sealCheck({ prints, sealAt: sealAt!, updatedAt: updatedAt!, lines, sessions })
  const md = renderSeal(r)
  if (r.exit === 2) bad(r.error ?? 'unknown')
  console.log(md)
  write(flag('--md'), md + '\n')
  process.exit(r.exit)
}

const [a0, a1, a2] = pos
if (!a0) die('usage: pnpm level:gate <id> | causes <id> | m2 <id> --salts 0-63 | blind prep <id> | blind score <id> | seal-check --variants <파일>')
if (a0 === 'seal-check') await sealCheckCmd()
else if (a0 === 'causes') await causesOnly(a1 ?? die('causes <id>'))
else if (a0 === 'm2') await m2(a1 ?? die('m2 <id>'))
else if (a0 === 'blind' && a1 === 'prep') await blindPrep(a2 ?? die('blind prep <id>'))
else if (a0 === 'blind' && a1 === 'score') await blindScore(a2 ?? die('blind score <id>'))
else await gate(a0)
