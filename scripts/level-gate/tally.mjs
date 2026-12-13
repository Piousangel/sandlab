#!/usr/bin/env node
/**
 * 후보 숫자 줄(#339, D-1210-02 · #208) — `level:gate --out *.jsonl` 누적본에서 새 후보 기록(kind=candidate)만 세어 한 줄을 낸다.
 *
 *   node scripts/level-gate/tally.mjs [--seal <지문>] <결과.jsonl…>
 *   → 후보 n · 격자 통과 n · M2 통과 n · r 회차 n                                   (스윕 기록이 없을 때 — 기존 줄 그대로)
 *   → 후보 n · 격자 g · M2 m · r k · 종이① a · 종이② b(N/A c) · 종이③ 손표 · 결정 프레임 경고 손표(기록)[ · 정의 미봉인 u]
 *                                                                                (스윕 기록이 있을 때 — #208 줄 형식, D-1210-10)
 *
 * 후보 기록은 두 군데서만 생긴다(기존 판 기록은 세지 않는다):
 *   - `level:gate m2 <id> --variants <파일> --out x.jsonl` — 변형마다 한 줄(현재 지형 줄은 후보가 아니다)
 *   - `level:gate <id>|causes <id> --fail-visual --out x.jsonl` — 새 후보 모드로 돌린 판 한 줄
 *   - `level:gate causes <id> --variants <파일> --salts 0-15 --out x.jsonl`(#350) — 변형마다 한 줄(cause·c1·c1def)
 * 셈:
 *   - 후보 = 지형 key(salt를 뺀 레벨 해시) 서로 다른 수. 같은 후보를 다시 재도 한 번만 센다.
 *   - 격자 통과 = 빈 칸 덩어리 ≤25%(visual.ts gridCheck 판정을 그대로 기록한 값, 경계 25%는 통과).
 *   - M2 통과 = 격자 통과 후보 중 dev 클리어 그리고 M2 ≤5%인 salt가 하나라도 있는 후보(깔때기: 격자 탈락은 M2 통과에 넣지 않는다).
 *   - r 회차 = `--round <꼬리표>`로 남긴 서로 다른 꼬리표 수(원리마다 다른 꼬리표를 쓴다, 예: p1-r2). 꼬리표 없는 기록은 세지 않는다.
 *     `<코드>-r0` 꼬리표는 재설계 회차가 아니라 세지 않는다(#368).
 *   - 스윕 칸(#350 D-1210-06, #368 D-1210-10)은 스윕 기록(cause·c1)이 하나라도 있을 때만 낸다. 격자 깔때기와 무관하게 센다.
 *     · 정의 지문 c1def = 그 줄을 잰 종이 ①② 정의(등록 함정 + C1 메타)의 sha256 앞 12자(lib.ts sweepPrint).
 *       같은 key의 스윕 줄은 지문이 하나일 때만 합친다(같은 정의 재측정은 한 기록이라도 통과면 통과).
 *       지문이 없는 줄이 있거나 지문이 둘 이상이면 OR로 합치지 않고 '정의 미봉인'으로 따로 센다(①②·N/A 어디에도 넣지 않는다).
 *       --seal <지문>(봉인한 정의, 12자 이상 hex — 앞 12자로 맞춘다)을 주면 그 지문의 줄만 세고, 그 지문 줄이 없는 후보는 정의 미봉인이다.
 *     · 종이① = 원인 ≥2종이 salt 16/16(16개 이상 잰 salt 전부)이고 함정마다 최빈 원인 ≥15/16인 기록이 있는 후보.
 *     · 종이② = 첫 직관 수 decoy가 salt 16/16 실패하고 그 원인이 다른 함정과 모두 다른 기록이 있는 후보.
 *       C1 메타가 없는 후보(② N/A)는 FAIL과 섞지 않고 (N/A c)로 따로 센다. N/A는 통과가 아니다.
 *     · 종이③·결정 프레임 경고는 tally가 모르는 칸이라 '손표'로 비워 두고 사람이 채운다.
 * 판 이름·지형·key·꼬리표는 출력하지 않는다(숫자만). 빈 파일이면 0 줄이다.
 */
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * @typedef {{ salts: number, pass: number, mode: number }} CauseSweep
 * @typedef {{ salts: number, fail: number, distinct: number }} C1Sweep
 * @typedef {{ kind: 'candidate', key: string, grid: { cells: number, total: number, pass: boolean }, m2?: { salts: number, pass: number }, cause?: CauseSweep, c1?: C1Sweep, c1def?: string, round?: string }} CandidateRecord
 * @typedef {{ candidates: number, grid: number, m2: number, rounds: number, cause?: number, c1?: number, c1na?: number, unsealed?: number }} Tally
 */

/** 종이 ①②의 salt 수(D-1210-06: salt 0-15) */
export const SWEEP_SALTS = 16
/** 함정마다 최빈 원인 기준: 16개 중 15(잰 salt 수에 비례, 올림) */
export const modeNeed = (/** @type {number} */ salts) => Math.ceil((salts * 15) / 16)

/** 종이 ①: salt 16개 이상을 재서 전부 ≥2종이고, 함정마다 최빈 원인 ≥15/16 */
export const causePass = (/** @type {CauseSweep | undefined} */ c) =>
  !!c && c.salts >= SWEEP_SALTS && c.pass === c.salts && c.mode >= modeNeed(c.salts)

/** 종이 ②: salt 16개 이상을 재서 C1이 전부 실패하고, 전부 원인이 다른 함정과 다르다 */
export const c1Pass = (/** @type {C1Sweep | undefined} */ c) =>
  !!c && c.salts >= SWEEP_SALTS && c.fail === c.salts && c.distinct === c.salts

/** JSONL 텍스트 → 객체 배열. 빈 줄은 건너뛰고, 깨진 줄은 줄 번호와 함께 던진다. */
export function parseJsonl(text) {
  /** @type {Record<string, unknown>[]} */
  const out = []
  text.split('\n').forEach((line, i) => {
    if (!line.trim()) return
    try {
      out.push(JSON.parse(line))
    } catch {
      throw new Error(`${i + 1}번째 줄이 JSON이 아니다: ${line.slice(0, 40)}`)
    }
  })
  return out
}

/** 정의 지문 길이(sha256 hex 앞 12자) */
export const PRINT_LEN = 12
/** --seal 값: 지문(12자) 또는 sha256 전체처럼 12자 이상 hex */
export const isSeal = (/** @type {unknown} */ s) => typeof s === 'string' && /^[0-9a-f]{12,64}$/i.test(s)
/** r 회차가 아닌 꼬리표: 재설계 전 원판(`<코드>-r0`) */
const isRoundZero = (/** @type {string} */ tag) => /(^|-)r0$/i.test(tag)

/**
 * 같은 key의 스윕 줄 → 봉인 정의 1개의 줄만. 지문이 없는 줄이 있거나 지문이 둘 이상(seal 없을 때), 또는 seal과 맞는 줄이 없으면 null(정의 미봉인).
 * @param {readonly Record<string, any>[]} rows
 * @param {string | undefined} seal
 */
function sealedRows(rows, seal) {
  if (seal !== undefined) {
    const want = seal.slice(0, PRINT_LEN).toLowerCase()
    const mine = rows.filter((r) => typeof r.c1def === 'string' && r.c1def.toLowerCase() === want)
    return mine.length ? mine : null
  }
  if (rows.some((r) => typeof r.c1def !== 'string' || !r.c1def)) return null
  return new Set(rows.map((r) => r.c1def)).size === 1 ? rows : null
}

/**
 * @param {readonly Record<string, any>[]} records
 * @param {{ seal?: string }} [opts] seal = 봉인한 정의 지문(이 지문의 스윕 줄만 센다)
 * @returns {Tally}
 */
export function tally(records, opts = {}) {
  if (opts.seal !== undefined && !isSeal(opts.seal)) throw new Error('--seal: 정의 지문은 12자 이상 hex다')
  /** @type {Map<string, { grid: boolean, m2: boolean, sweeps: Record<string, any>[] }>} */
  const by = new Map()
  const rounds = new Set()
  for (const r of records) {
    if (r?.kind !== 'candidate' || typeof r.key !== 'string') continue
    const c = by.get(r.key) ?? { grid: false, m2: false, sweeps: [] }
    if (r.grid?.pass === true) c.grid = true
    if ((r.m2?.pass ?? 0) > 0) c.m2 = true
    if (r.cause || r.c1) c.sweeps.push(r)
    by.set(r.key, c)
    if (typeof r.round === 'string' && r.round && !isRoundZero(r.round)) rounds.add(r.round)
  }
  const all = [...by.values()]
  const base = { candidates: all.length, grid: all.filter((c) => c.grid).length, m2: all.filter((c) => c.grid && c.m2).length, rounds: rounds.size }
  if (!all.some((c) => c.sweeps.length)) return base
  let cause = 0
  let c1 = 0
  let c1na = 0
  let unsealed = 0
  for (const c of all) {
    if (!c.sweeps.length) continue
    const rows = sealedRows(c.sweeps, opts.seal)
    if (!rows) {
      unsealed++
      continue
    }
    if (rows.some((r) => causePass(r.cause))) cause++
    if (!rows.some((r) => r.c1)) c1na++
    else if (rows.some((r) => c1Pass(r.c1))) c1++
  }
  return { ...base, cause, c1, c1na, unsealed }
}

/** @param {Tally} t */
export const formatTally = (t) =>
  t.cause === undefined
    ? `후보 ${t.candidates} · 격자 통과 ${t.grid} · M2 통과 ${t.m2} · r 회차 ${t.rounds}`
    : `후보 ${t.candidates} · 격자 ${t.grid} · M2 ${t.m2} · r ${t.rounds} · 종이① ${t.cause} · 종이② ${t.c1 ?? 0}(N/A ${t.c1na ?? 0}) · 종이③ 손표 · 결정 프레임 경고 손표(기록)` +
      (t.unsealed ? ` · 정의 미봉인 ${t.unsealed}` : '')

/** CLI 인자 → { seal, files }. --seal 값이 없거나 형식이 틀리면 던진다 */
export function parseArgs(/** @type {readonly string[]} */ argv) {
  /** @type {string | undefined} */
  let seal
  const files = []
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] !== '--seal') {
      files.push(argv[i])
      continue
    }
    seal = argv[++i]
    if (!isSeal(seal)) throw new Error('--seal: 정의 지문은 12자 이상 hex다')
  }
  return { seal, files }
}

const isMain = () => {
  try {
    return !!process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])
  } catch {
    return false
  }
}

if (isMain()) {
  const usage = 'usage: node scripts/level-gate/tally.mjs [--seal <정의 지문>] <결과.jsonl…>'
  try {
    const { seal, files } = parseArgs(process.argv.slice(2))
    if (!files.length) {
      console.error(usage)
      process.exit(1)
    }
    console.log(formatTally(tally(files.flatMap((f) => parseJsonl(readFileSync(f, 'utf8'))), { seal })))
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e))
    process.exit(1)
  }
}
