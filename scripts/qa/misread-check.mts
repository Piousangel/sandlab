/**
 * 대리 판독 혼동 사후 코딩 계산(#309) — 기준표 `docs/qa/misread-coding-v1.md` 5절.
 *
 *   npx tsx scripts/qa/misread-check.mts <코딩.json>
 *
 * 코딩.json(저장소 밖에 둔다):
 *   {
 *     "sealedSha256": "<#309 봉인 댓글의 기준표 sha256>",
 *     "proxyVerdict": "PASS" | "FAIL" | "PENDING",   // 관문 (b) 대리 행의 원래 판정
 *     "baseline": false,                             // 2-8·2-9 소급이면 true(판정 변경 0)
 *     "sessions": [{ "name": "...", "inDenominator": true, "coderA": "오독", "coderB": "맞음" }]
 *   }
 * 기준표 파일의 sha256이 sealedSha256과 다르면 exit 1(봉인 뒤 기준이 바뀌었다).
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyRule, CRITERIA_FILE, infoLine, misreadRule, type CodedSession, type MisreadResult, type ProxyVerdict } from './misread-coding.js'

export interface CheckInput {
  sealedSha256: string
  proxyVerdict: ProxyVerdict
  baseline: boolean
  sessions: CodedSession[]
}

export type CheckOutput =
  | { ok: false; error: string }
  | { ok: true; result: MisreadResult; info: string; before: ProxyVerdict; after: ProxyVerdict; baseline: boolean }

/** 기준표 바이트의 해시를 봉인 해시와 대조한 뒤 규칙을 계산한다. 파일·프로세스는 건드리지 않는다. */
export function runCheck(input: CheckInput, criteria: Uint8Array | string): CheckOutput {
  const sha = createHash('sha256').update(criteria).digest('hex')
  if (!input.sealedSha256 || sha !== input.sealedSha256.toLowerCase()) {
    return { ok: false, error: `기준표 sha256 불일치: 파일 ${sha} ≠ 봉인 ${input.sealedSha256 || '(없음)'} — 봉인본으로만 판정한다` }
  }
  if (!['PASS', 'FAIL', 'PENDING'].includes(input.proxyVerdict)) {
    return { ok: false, error: `proxyVerdict는 PASS·FAIL·PENDING 중 하나다(받은 값: ${String(input.proxyVerdict)})` }
  }
  const result = misreadRule(input.sessions)
  const baseline = input.baseline === true
  return { ok: true, result, info: infoLine(result, sha), before: input.proxyVerdict, after: applyRule(input.proxyVerdict, result.hit, baseline), baseline }
}

function main() {
  const input = JSON.parse(readFileSync(resolve(process.argv[2] ?? ''), 'utf8')) as CheckInput
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
  const out = runCheck(input, readFileSync(join(root, CRITERIA_FILE)))
  if (!out.ok) {
    console.error(out.error)
    process.exit(1)
  }
  console.table(out.result.merged)
  console.log(out.info)
  console.log(`대리 행: ${out.before} → ${out.after}${out.baseline ? ' (소급 기준선, 판정 변경 0)' : ''}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
