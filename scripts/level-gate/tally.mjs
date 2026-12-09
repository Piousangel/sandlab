#!/usr/bin/env node
/**
 * 후보 숫자 줄(#339, D-1210-02 · #208) — `level:gate --out *.jsonl` 누적본에서 새 후보 기록(kind=candidate)만 세어 한 줄을 낸다.
 *
 *   node scripts/level-gate/tally.mjs <결과.jsonl…>
 *   → 후보 n · 격자 통과 n · M2 통과 n · r 회차 n[ · 종이(원인) 통과 n · C1 통과 n]
 *
 * 후보 기록은 두 군데서만 생긴다(기존 판 기록은 세지 않는다):
 *   - `level:gate m2 <id> --variants <파일> --out x.jsonl` — 변형마다 한 줄(현재 지형 줄은 후보가 아니다)
 *   - `level:gate <id>|causes <id> --fail-visual --out x.jsonl` — 새 후보 모드로 돌린 판 한 줄
 *   - `level:gate causes <id> --variants <파일> --salts 0-15 --out x.jsonl`(#350) — 변형마다 한 줄(cause·c1)
 * 셈:
 *   - 후보 = 지형 key(salt를 뺀 레벨 해시) 서로 다른 수. 같은 후보를 다시 재도 한 번만 센다.
 *   - 격자 통과 = 빈 칸 덩어리 ≤25%(visual.ts gridCheck 판정을 그대로 기록한 값, 경계 25%는 통과).
 *   - M2 통과 = 격자 통과 후보 중 dev 클리어 그리고 M2 ≤5%인 salt가 하나라도 있는 후보(깔때기: 격자 탈락은 M2 통과에 넣지 않는다).
 *   - r 회차 = `--round <꼬리표>`로 남긴 서로 다른 꼬리표 수(원리마다 다른 꼬리표를 쓴다, 예: p1-r2). 꼬리표 없는 기록은 세지 않는다.
 *   - 종이(원인) 통과(#350, D-1210-06 ①) = 원인 ≥2종이 salt 16/16(16개 이상 잰 salt 전부)이고 함정마다 최빈 원인 ≥15/16인 기록이 있는 후보.
 *   - C1 통과(#350, D-1210-06 ②) = 첫 직관 수 decoy가 salt 16/16 실패하고 그 원인이 다른 함정과 모두 다른 기록이 있는 후보.
 *   - 두 칸은 스윕 기록(cause·c1)이 하나라도 있을 때만 덧붙인다(스윕 전 기록만 있으면 기존 줄 그대로). 격자 깔때기와 무관하게 센다.
 * 판 이름·지형·key·꼬리표는 출력하지 않는다(숫자만). 빈 파일이면 0 줄이다.
 */
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * @typedef {{ salts: number, pass: number, mode: number }} CauseSweep
 * @typedef {{ salts: number, fail: number, distinct: number }} C1Sweep
 * @typedef {{ kind: 'candidate', key: string, grid: { cells: number, total: number, pass: boolean }, m2?: { salts: number, pass: number }, cause?: CauseSweep, c1?: C1Sweep, round?: string }} CandidateRecord
 * @typedef {{ candidates: number, grid: number, m2: number, rounds: number, cause?: number, c1?: number }} Tally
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

/**
 * @param {readonly Record<string, any>[]} records
 * @returns {Tally}
 */
export function tally(records) {
  /** @type {Map<string, { grid: boolean, m2: boolean, cause: boolean, c1: boolean }>} */
  const by = new Map()
  const rounds = new Set()
  let swept = false
  for (const r of records) {
    if (r?.kind !== 'candidate' || typeof r.key !== 'string') continue
    const c = by.get(r.key) ?? { grid: false, m2: false, cause: false, c1: false }
    if (r.grid?.pass === true) c.grid = true
    if ((r.m2?.pass ?? 0) > 0) c.m2 = true
    if (r.cause || r.c1) swept = true
    if (causePass(r.cause)) c.cause = true
    if (c1Pass(r.c1)) c.c1 = true
    by.set(r.key, c)
    if (typeof r.round === 'string' && r.round) rounds.add(r.round)
  }
  const all = [...by.values()]
  const base = { candidates: all.length, grid: all.filter((c) => c.grid).length, m2: all.filter((c) => c.grid && c.m2).length, rounds: rounds.size }
  return swept ? { ...base, cause: all.filter((c) => c.cause).length, c1: all.filter((c) => c.c1).length } : base
}

/** @param {Tally} t */
export const formatTally = (t) =>
  `후보 ${t.candidates} · 격자 통과 ${t.grid} · M2 통과 ${t.m2} · r 회차 ${t.rounds}` + (t.cause === undefined ? '' : ` · 종이(원인) 통과 ${t.cause} · C1 통과 ${t.c1 ?? 0}`)

const isMain = () => {
  try {
    return !!process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])
  } catch {
    return false
  }
}

if (isMain()) {
  const files = process.argv.slice(2)
  if (!files.length) {
    console.error('usage: node scripts/level-gate/tally.mjs <결과.jsonl…>')
    process.exit(1)
  }
  try {
    console.log(formatTally(tally(files.flatMap((f) => parseJsonl(readFileSync(f, 'utf8'))))))
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e))
    process.exit(1)
  }
}
