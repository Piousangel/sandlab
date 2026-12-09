#!/usr/bin/env node
/**
 * 후보 숫자 줄(#339, D-1210-02 · #208) — `level:gate --out *.jsonl` 누적본에서 새 후보 기록(kind=candidate)만 세어 한 줄을 낸다.
 *
 *   node scripts/level-gate/tally.mjs <결과.jsonl…>
 *   → 후보 n · 격자 통과 n · M2 통과 n · r 회차 n
 *
 * 후보 기록은 두 군데서만 생긴다(기존 판 기록은 세지 않는다):
 *   - `level:gate m2 <id> --variants <파일> --out x.jsonl` — 변형마다 한 줄(현재 지형 줄은 후보가 아니다)
 *   - `level:gate <id>|causes <id> --fail-visual --out x.jsonl` — 새 후보 모드로 돌린 판 한 줄
 * 셈:
 *   - 후보 = 지형 key(salt를 뺀 레벨 해시) 서로 다른 수. 같은 후보를 다시 재도 한 번만 센다.
 *   - 격자 통과 = 빈 칸 덩어리 ≤25%(visual.ts gridCheck 판정을 그대로 기록한 값, 경계 25%는 통과).
 *   - M2 통과 = 격자 통과 후보 중 dev 클리어 그리고 M2 ≤5%인 salt가 하나라도 있는 후보(깔때기: 격자 탈락은 M2 통과에 넣지 않는다).
 *   - r 회차 = `--round <꼬리표>`로 남긴 서로 다른 꼬리표 수(원리마다 다른 꼬리표를 쓴다, 예: p1-r2). 꼬리표 없는 기록은 세지 않는다.
 * 판 이름·지형·key·꼬리표는 출력하지 않는다(숫자만). 빈 파일이면 0 줄이다.
 */
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/**
 * @typedef {{ kind: 'candidate', key: string, grid: { cells: number, total: number, pass: boolean }, m2?: { salts: number, pass: number }, round?: string }} CandidateRecord
 * @typedef {{ candidates: number, grid: number, m2: number, rounds: number }} Tally
 */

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
  /** @type {Map<string, { grid: boolean, m2: boolean }>} */
  const by = new Map()
  const rounds = new Set()
  for (const r of records) {
    if (r?.kind !== 'candidate' || typeof r.key !== 'string') continue
    const c = by.get(r.key) ?? { grid: false, m2: false }
    if (r.grid?.pass === true) c.grid = true
    if ((r.m2?.pass ?? 0) > 0) c.m2 = true
    by.set(r.key, c)
    if (typeof r.round === 'string' && r.round) rounds.add(r.round)
  }
  const all = [...by.values()]
  return { candidates: all.length, grid: all.filter((c) => c.grid).length, m2: all.filter((c) => c.grid && c.m2).length, rounds: rounds.size }
}

/** @param {Tally} t */
export const formatTally = (t) => `후보 ${t.candidates} · 격자 통과 ${t.grid} · M2 통과 ${t.m2} · r 회차 ${t.rounds}`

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
