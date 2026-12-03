/**
 * 캡처 대리 하네스(#222) — 무결성 재검증 + D-1203-02 기록 MD.
 *
 *   npx tsx scripts/qa/blind/check.mts <record.json>
 *
 * 기록된 대리 입력을 같은 컨트롤러로 다시 두고 evaluate로도 돌려 화면 결과(cleared·실패 사유·끝 틱·salt·lh·수·원인 코드)와 맞춘다.
 * 결과: 같은 폴더에 check.json·report.md. 불일치(하네스 버그)가 하나라도 있으면 exit 1 — 그 시도는 재실행한다.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { LEVELS } from '../../../src/lib/spill/levels'
import { checkRecord, renderReport, type BlindRecord } from './record'

const file = resolve(process.argv[2] ?? '')
const rec = JSON.parse(readFileSync(file, 'utf8')) as BlindRecord
const rows = checkRecord(rec, LEVELS)
const dir = dirname(file)
writeFileSync(join(dir, 'check.json'), JSON.stringify(rows, null, 2))
writeFileSync(join(dir, 'report.md'), renderReport(rec, rows))
console.table(rows.map((r) => ({ level: r.level, n: r.n, screen: r.screen ? `${r.screen.cleared ? 'clear' : r.screen.reason}@${r.screen.endTick}` : '—', rerun: r.rerun ? `${r.rerun.cleared ? 'clear' : r.rerun.reason}@${r.rerun.endTick}` : '—', cause: r.rerun?.cause ?? '—', status: r.status, diffs: r.integrity?.diffs.join('; ') ?? '' })))
console.log(`→ ${join(dir, 'report.md')}`)
if (rows.some((r) => r.status === 'MISMATCH' || r.status === 'NO-END')) process.exit(1)
