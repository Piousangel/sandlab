#!/usr/bin/env node
// PR 가드(운영안 v2, docs/team/SHIFT.md 4장·5장) — .github/workflows/pr-guard.yml이 부른다.
//   node scripts/checks/pr-guard.mjs high-risk <PR번호>  → 고위험 경로면 `high-risk` 라벨을 붙이고,
//        `high-risk`인데 `owner-ok`·`team-2review` 라벨도 승인 리뷰 2개도 없으면 exit 1(머지 차단 표시. 필수 체크 지정은 오너 몫)
//   node scripts/checks/pr-guard.mjs overlap <PR번호>    → 다른 열린 PR과 같은 파일을 바꾸면 체크 요약(job summary)에 적는다(exit 0, 코멘트 없음)
//   node scripts/checks/pr-guard.mjs render <PR번호> [SHA] → 렌더·크롬 경로 규칙(#231) 판정을 커밋 상태 `pr-guard/render`로 올린다
//        같은 실행에서 blind-paths(#321, D-1209-14) 판정도 커밋 상태 `pr-guard/blind-paths`로 올린다
//   node scripts/checks/pr-guard.mjs render-sync         → 열린 PR 전부에 같은 판정(render·blind-paths)을 다시 올린다(동결 표식이 main에서 바뀔 때)
//   node scripts/checks/pr-guard.mjs blind-paths <PR번호> → blind-paths 판정만 출력한다(상태를 쓰지 않는 읽기 전용 점검, 실패면 exit 1)
//   node scripts/checks/pr-guard.mjs preview-lock        → deploy-preview가 잠긴 ref 외로 dispatch되면 exit 1
//   (render·render-sync는 .github/workflows/render-guard.yml이 main 체크아웃으로 부른다 — PR이 바꾼 판정 코드는 돌지 않는다)
// 판정 로직은 순수 함수(classifyHighRisk·gateDecision·findOverlaps)로 두고 테스트한다. gh CLI와 GH_TOKEN·GITHUB_REPOSITORY가 필요하다.
// 같은 파일이 minigames-hub·sandlab 두 저장소에 있다(규칙은 두 저장소의 경로 합집합).

import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const HIGH_RISK_LABEL = 'high-risk'
export const OWNER_OK_LABEL = 'owner-ok'
/** 팀 내부 2중 리뷰(D-1124-02): 리뷰 루틴이 서로 다른 리뷰 2회를 PR 코멘트로 남긴 뒤 붙인다. owner-ok와 같은 효력. */
export const TEAM_2REVIEW_LABEL = 'team-2review'
/** 예전 overlap 경고 코멘트 표식. 지금은 코멘트를 달지 않고, 이 표식이 있는 옛 코멘트는 지운다. */
export const OVERLAP_MARKER = '<!-- pr-guard:overlap -->'

/** 경로만 보고 고위험인 것. [정규식, 이유] */
const PATH_RULES = [
  [/^\.claude\/(?!handoff\/)/, '.claude/ 설정·에이전트·스킬(루틴 동작이 바뀐다)'],
  [/^scripts\/hooks\//, 'scripts/hooks/ (Claude Code hook)'],
  [/^\.github\/workflows\/deploy[^/]*\.ya?ml$/, '배포 워크플로'],
  [/^wrangler\.(jsonc?|toml)$/, 'wrangler 설정'],
  [/^(db\/|migrations\/)/, 'D1 schema·migrations'],
  [/^schema\.sql$/, 'D1 schema'],
  [/^scripts\/checks\/pr-guard\.mjs$/, 'PR 가드 판정 로직(머지 관문 자체)'],
  [/^\.github\/workflows\/pr-guard[^/]*\.ya?ml$/, 'PR 가드 워크플로(머지 관문 자체)'],
  [/^\.github\/workflows\/render-guard[^/]*\.ya?ml$/, '렌더 동결 가드 워크플로(머지 관문 자체, #231)'],
  [/^\.github\/blind-freeze$/, '블라인드 동결 표식(켜기·해제도 2중 리뷰, #231)'],
]

const TEST_RE = /(\.test\.|\.spec\.|^e2e\/|__tests__\/)/

/** 바뀐 줄 내용으로 고위험인 것. file 조건 + 줄 조건(added/removed). */
const CONTENT_RULES = [
  { file: /^(src|worker)\//, line: /localStorage|sessionStorage|STORAGE_KEY|storageKey/, sides: ['+', '-'], why: '저장 형식(브라우저 저장 키)' },
  { file: /^src\//, line: /\b(ADS_ENABLED|adsenseEnabled)\b/, sides: ['+', '-'], why: '광고 켜기·위치' },
  { file: /^src\/lib\/games\/registry\.ts$/, line: /\bslug\s*:/, sides: ['-'], why: 'slug 목록(기존 slug 변경·삭제)' },
  { file: /^src\/lib\/spill\/levels\//, line: /\bid\s*:\s*['"`]/, sides: ['-'], why: '레벨 id 목록(기존 id 변경·삭제)' },
]

/**
 * @param {{filename: string, previous_filename?: string, patch?: string}[]} files  GitHub PR files API 형식
 * @returns {string[]} 고위험 이유(`파일 — 이유`), 없으면 빈 배열
 */
export function classifyHighRisk(files) {
  const reasons = new Set()
  for (const f of files) {
    const names = [f.filename, f.previous_filename].filter(Boolean)
    for (const name of names) {
      for (const [re, why] of PATH_RULES) if (re.test(name)) reasons.add(`${name} — ${why}`)
    }
    if (TEST_RE.test(f.filename) || !f.patch) continue
    const changed = f.patch.split('\n').filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l))
    for (const rule of CONTENT_RULES) {
      if (!rule.file.test(f.filename)) continue
      if (changed.some((l) => rule.sides.includes(l[0]) && rule.line.test(l.slice(1)))) reasons.add(`${f.filename} — ${rule.why}`)
    }
  }
  return [...reasons].sort()
}

/**
 * 고위험 머지 관문. reviews = [{author, state, submittedAt}] — 리뷰어마다 마지막 상태만 센다.
 * @returns {{ok: boolean, why: string}}
 */
export function gateDecision({ labels, reviews }) {
  const names = new Set(labels)
  if (!names.has(HIGH_RISK_LABEL)) return { ok: true, why: 'high-risk 아님' }
  if (names.has(OWNER_OK_LABEL)) return { ok: true, why: 'owner-ok 라벨' }
  if (names.has(TEAM_2REVIEW_LABEL)) return { ok: true, why: 'team-2review 라벨(팀 내부 2중 리뷰)' }
  const last = new Map()
  for (const r of [...reviews].sort((a, b) => String(a.submittedAt).localeCompare(String(b.submittedAt)))) {
    if (r.state === 'COMMENTED' || r.state === 'PENDING') continue // 코멘트는 승인 상태를 바꾸지 않는다
    last.set(r.author, r.state)
  }
  const approvals = [...last.values()].filter((s) => s === 'APPROVED').length
  if (approvals >= 2) return { ok: true, why: `승인 리뷰 ${approvals}개` }
  return { ok: false, why: `high-risk인데 owner-ok·team-2review 라벨도 승인 리뷰 2개도 없다(승인 ${approvals}개). 서로 다른 독립 리뷰 2회를 PR 코멘트로 남긴 뒤 리뷰 루틴이 team-2review를 붙인다` }
}

const DOC_RE = /(\.md$|^docs\/|^decisions\/)/

/**
 * @param {string[]} mine  이 PR이 바꾼 파일
 * @param {{number: number, title: string, files: string[]}[]} others  다른 열린 PR
 * @returns {{number: number, title: string, files: string[]}[]} 겹치는 PR과 파일(문서 제외)
 */
export function findOverlaps(mine, others, { excludeDocs = true } = {}) {
  const keep = (f) => !(excludeDocs && DOC_RE.test(f))
  const set = new Set(mine.filter(keep))
  return others
    .map((o) => ({ number: o.number, title: o.title, files: o.files.filter((f) => keep(f) && set.has(f)).sort() }))
    .filter((o) => o.files.length > 0)
    .sort((a, b) => a.number - b.number)
}

/** 체크 요약(GITHUB_STEP_SUMMARY)용 정보 표기. 겹침은 실패도 경고도 아니다 — 같은 정보를 체크 상세에만 남긴다. */
export function overlapSummary(overlaps) {
  if (!overlaps.length) return '### overlap\n지금은 다른 열린 PR과 같은 코드 파일을 바꾸지 않는다(문서 제외).'
  const lines = overlaps.map((o) => `- #${o.number} ${o.title}: ${o.files.map((f) => `\`${f}\``).join(', ')}`)
  return `### overlap\n참고: 열린 PR ${overlaps.length}개와 같은 코드 파일을 바꾼다(문서 제외) — 이어받거나, 먼저 머지될 PR을 기다리거나, 다른 카드를 고른다(SHIFT 5장).\n${lines.join('\n')}`
}

// ---------------------------------------------------------------- 렌더·크롬 동결(#231, D-1203-05·10·11)
// 판정은 job 실패가 아니라 PR head 커밋 상태(RENDER_STATUS_CONTEXT)로 올린다 — 동결 표식이 main에서 바뀌면
// render-sync가 열린 PR 전부의 상태를 다시 써서, 표식 전에 초록이었던 PR도 빨강이 된다(해제하면 다시 초록).

export const RENDER_CARD_LABEL = 'render-card'
export const RENDER_STATUS_CONTEXT = 'pr-guard/render'
/** 동결 표식 파일. PR이 아니라 main(기준 브랜치)에 있는 값을 읽는다 — PR이 표식을 바꿔 자기 자신을 풀 수 없다. */
export const FREEZE_FILE = '.github/blind-freeze'

/** 리뷰어가 픽셀 비교를 확인한 뒤 붙이는 라벨. 동결 중 zero-pixel 예외는 본문 줄 + 이 라벨이 함께 있어야 유효하다. */
export const ZERO_PIXEL_LABEL = 'render-zero-pixel'

const RENDER_RE = /^src\/lib\/spill\/render\// // BOARD_STYLE 기본값(render/canvas.ts) 포함
// D-1203-10 크롬 경로 + /play 픽셀을 같이 바꾸는 공용 자산(아이콘·토큰·폰트 — 같은 결정의 '0픽셀 PR(토큰·preload)' 예외가 전제하는 범위)
const CHROME_RE = /^(src\/(ui-next\/(spill|result|play|icons|fonts)|components\/spill)\/|src\/ui-next\/(tokens|fonts)\.css$|public\/ui-next\/icons\.svg$)/
/** 렌더 판정에서 빼는 테스트 파일 — 확장자에 고정(제품 코드가 import할 수 있는 `x.test.data.ts`·`__tests__/fixture.ts`는 센다). */
const RENDER_TEST_RE = /\.(test|spec)\.[cm]?[jt]sx?$/
const EXCEPTION_RE = /^[ \t>*-]*render-exception:[ \t]*([a-z0-9-]+)[ \t]*$/gim
/** 동결이 꺼져 있을 때 render-card 라벨 대신 통과시키는 예외(리뷰가 확인). */
const OPEN_EXCEPTIONS = ['2-8-readability', 'bugfix']
/** 동결 중에도 통과시키는 예외 — 0픽셀 PR(토큰·preload). 본문 줄 + 리뷰어 라벨 ZERO_PIXEL_LABEL. */
const FREEZE_EXCEPTION = 'zero-pixel'

/** `KEY=VALUE` 줄(# 주석·빈 줄 무시)을 읽는다. 파일이 없으면 text=''로 부른다 → 동결 꺼짐·잠금 없음. */
export function parseFreeze(text) {
  const kv = {}
  for (const raw of String(text ?? '').split('\n')) {
    const line = raw.replace(/\s#.*$/, '').trim() // 줄 끝 주석 허용(`RENDER_FREEZE=1 # on`)
    const m = /^([A-Z_]+)\s*=\s*(.*)$/.exec(line)
    if (m && !line.startsWith('#')) kv[m[1]] = m[2].trim()
  }
  return { renderFreeze: kv.RENDER_FREEZE === '1', previewLock: kv.PREVIEW_LOCK ?? '' }
}

/** 본문의 `render-exception: <이름>` 줄. HTML 주석·코드 펜스 안의 줄은 보이지 않거나 인용이라 세지 않는다. */
export function renderExceptions(body) {
  const visible = String(body ?? '')
    .replace(/<!--[\s\S]*?(-->|$)/g, '')
    .replace(/^[ \t]*(```|~~~)[\s\S]*?(^[ \t]*\1|(?![\s\S]))/gm, '')
  return new Set([...visible.matchAll(EXCEPTION_RE)].map((m) => m[1].toLowerCase()))
}

/** PR files API 형식({filename, previous_filename}) 또는 경로 문자열 → 바뀐 경로(이전 이름 포함). */
export function changedPaths(files) {
  return files.flatMap((f) => (typeof f === 'string' ? [f] : [f.filename, f.previous_filename].filter(Boolean)))
}

/**
 * @param {{files: (string|{filename: string, previous_filename?: string})[], labels: string[], body: string, freeze: {renderFreeze: boolean}}} pr
 * @returns {{ok: boolean, why: string, hits: string[]}}
 */
export function renderDecision({ files, labels, body, freeze }) {
  const code = [...new Set(changedPaths(files))].filter((f) => !RENDER_TEST_RE.test(f)).sort() // 테스트만 바꾸면 화면이 안 바뀐다
  const render = code.filter((f) => RENDER_RE.test(f))
  const chrome = code.filter((f) => CHROME_RE.test(f))
  const ex = renderExceptions(body)
  if (freeze.renderFreeze) {
    const hits = [...new Set([...render, ...chrome])].sort()
    if (!hits.length) return { ok: true, why: '블라인드 동결 중 — render·크롬 경로 변경 없음', hits }
    const line = ex.has(FREEZE_EXCEPTION)
    const label = labels.includes(ZERO_PIXEL_LABEL)
    if (line && label) return { ok: true, why: `블라인드 동결 중이지만 render-exception: ${FREEZE_EXCEPTION} + ${ZERO_PIXEL_LABEL} 라벨(리뷰가 픽셀 비교 확인)`, hits }
    const need = line ? `리뷰어 ${ZERO_PIXEL_LABEL} 라벨이 없다` : `0픽셀이면 본문 render-exception: ${FREEZE_EXCEPTION} + 리뷰어 ${ZERO_PIXEL_LABEL} 라벨`
    return { ok: false, why: `블라인드 동결 중 render·크롬 경로 ${hits.length}개 변경 — 해제 뒤 머지(${need})`, hits }
  }
  if (!render.length) return { ok: true, why: 'render 경로 변경 없음', hits: [] }
  if (labels.includes(RENDER_CARD_LABEL)) return { ok: true, why: `${RENDER_CARD_LABEL} 라벨`, hits: render }
  const open = OPEN_EXCEPTIONS.find((e) => ex.has(e))
  if (open) return { ok: true, why: `render-exception: ${open}(리뷰가 확인)`, hits: render }
  return { ok: false, why: `render 경로 ${render.length}개 변경인데 ${RENDER_CARD_LABEL} 라벨도 render-exception(${OPEN_EXCEPTIONS.join('|')}) 줄도 없다`, hits: render }
}

/**
 * deploy-preview 잠금. lock = '' | '0' → 잠금 없음, '1' → 전부 막음, 그 밖 → 그 브랜치 이름 또는 커밋 SHA(앞 7자 이상)만 허용.
 * @returns {{ok: boolean, why: string}}
 */
export function previewLockDecision({ lock, ref, sha }) {
  const l = String(lock ?? '').trim()
  if (l === '' || l === '0') return { ok: true, why: 'PREVIEW_LOCK 꺼짐' }
  if (l === '1') return { ok: false, why: 'PREVIEW_LOCK=1 — 블라인드 기간이라 preview 배포를 전부 막는다' }
  const name = String(ref ?? '').replace(/^refs\/heads\//, '')
  if (l === name || l === ref) return { ok: true, why: `PREVIEW_LOCK=${l} 브랜치와 같다` }
  if (/^[0-9a-f]{7,40}$/i.test(l) && String(sha ?? '').toLowerCase().startsWith(l.toLowerCase())) return { ok: true, why: `PREVIEW_LOCK=${l} 커밋과 같다` }
  return { ok: false, why: `PREVIEW_LOCK=${l} — 잠긴 ref만 배포할 수 있다(이번 ref ${name || '?'} @ ${String(sha ?? '?').slice(0, 7)})` }
}

// ---------------------------------------------------------------- blind-paths(#321 1부, D-1209-14·15, D-1208-03)
// main의 PREVIEW_LOCK이 커밋 SHA이면(블라인드 측정 SHA가 잠겨 있으면) D-1208-03 경로를 바꾼 PR을 `pr-guard/blind-paths` 실패로 올린다.
// 예외는 출시 PR 하나: `git diff <PREVIEW_LOCK> refs/pull/N/merge -- <경로> --name-only`가 #262 몫 레벨 데이터(화이트리스트) 안이면 통과.
// 좁은 추가 예외(D-1209-16, #333): 화이트리스트 밖 파일이 ① #262 몫 ② `*.test.*` ③ 병합 트리 blob = RELEASE_SHARE.base판 blob이면 뺀다
// (#262의 테스트 변경을 base판으로 되돌린 것만 받는다). 병합 커밋은 parents[0] = 현재 base head, parents[1] = PR head일 때만 쓴다.
// src/app·public은 막지 않고 보고만 한다. render 판정·.github/blind-freeze·PREVIEW_LOCK 동작은 그대로다(별도 상태).

export const BLIND_STATUS_CONTEXT = 'pr-guard/blind-paths'
/** D-1208-03 경로(폴더 경계까지 일치 — src/lib/spillover 같은 이름은 아니다). 테스트 파일도 센다(D-1209-15 `git diff` 0줄 기준과 같다). */
const BLIND_RE = /^src\/(lib\/spill|ui-next|components)\//
/** 막지 않고 보고만 하는 경로(플레이 화면을 같이 그리는 앱 경로·정적 자산). */
const BLIND_REPORT_RE = /^(src\/app|public)\//
/** 레벨 데이터 = 이 폴더 아래(#262의 비레벨 파일 client/cause.ts·client/cause.test.ts·play/cause.test.ts는 밖이다, D-1209-10). */
const LEVEL_DATA_RE = /^src\/lib\/spill\/levels\//
/**
 * '#262 몫' = PR #262가 바꾼 파일. 고정 SHA 둘의 compare(3점, merge-base 기준 = PR 파일 목록과 같다)로 구해 파일 이름을 코드에 적지 않는다.
 * 두 SHA는 PR #262 파일 목록과 일치하는 고정 쌍이다(12-09 대조): base = #218 head(891b236, 출시 묶음의 #218), head = blind ref에 들어간
 * #262 head(D-1209-14). base는 테스트 되돌림 예외(D-1209-16)의 기준 blob이기도 하다.
 */
export const RELEASE_SHARE = { pr: 262, base: '891b236eb7da5b3df6c6963c5985792fffe760dd', head: 'd79d0bea705b188144ccc8244b770d40faefe44c' }

const isShaLock = (lock) => /^[0-9a-f]{7,40}$/i.test(String(lock ?? '').trim())
/** 테스트 되돌림 예외의 '테스트 파일' — `*.test.<js|ts 계열>`만(제품 코드가 import할 수 있는 `x.test.data.ts`·spec·fixture는 아니다). */
const RELEASE_TEST_RE = /\.test\.[cm]?[jt]sx?$/

/** #262 몫 파일 목록 → 출시 PR 화이트리스트(레벨 데이터 폴더 안만). */
export function releaseWhitelist(shareFiles) {
  return [...new Set(shareFiles)].filter((f) => LEVEL_DATA_RE.test(f)).sort()
}

/**
 * 테스트 되돌림 좁은 예외(D-1209-16): LOCK 대비 diff 중 세 조건을 모두 만족하는 파일만 돌려준다.
 *   ① share(#262 몫 = PR #262가 바꾼 파일)에 있다 ② `*.test.*` 파일이다 ③ 병합 트리의 mode·blob이 baseTree(RELEASE_SHARE.base)판과 같다.
 * 어느 트리에든 그 파일이 없으면 같다고 보지 않는다(삭제·추가는 예외가 아니다).
 * @param {string[]} lockDiff
 * @param {{share: string[], mergeTree: {path: string, sha: string, mode: string, type: string}[], baseTree: {path: string, sha: string, mode: string, type: string}[]}} t
 * @returns {string[]}
 */
export function releaseTestExempt(lockDiff, { share, mergeTree, baseTree }) {
  const shared = new Set(share)
  const blob = (tree) => new Map(tree.filter((e) => e.type === 'blob').map((e) => [e.path, `${e.mode}:${e.sha}`]))
  const M = blob(mergeTree)
  const B = blob(baseTree)
  return [...new Set(lockDiff)]
    .filter((f) => shared.has(f) && RELEASE_TEST_RE.test(f) && M.has(f) && B.has(f) && M.get(f) === B.get(f))
    .sort()
}

/**
 * 두 트리(git trees API recursive 항목 {path, sha, mode, type})의 경로 안 차이 = `git diff A B --name-only -- <경로>`.
 * blob(파일)·commit(서브모듈)만 비교한다 — tree 항목은 폴더라 내용 차이는 그 아래 파일로 잡힌다.
 */
export function treeDiffPaths(a, b, re = BLIND_RE) {
  const index = (t) => new Map(t.filter((e) => e.type !== 'tree' && re.test(e.path)).map((e) => [e.path, `${e.mode}:${e.sha}`]))
  const A = index(a)
  const B = index(b)
  const out = new Set()
  for (const [p, v] of A) if (B.get(p) !== v) out.add(p)
  for (const p of B.keys()) if (!A.has(p)) out.add(p)
  return [...out].sort()
}

/** 상태 설명용 개수 표기 — 파일 이름은 적지 않는다(레벨 데이터는 폴더 안 개수로 묶는다, #331 리뷰). */
function countNote(paths) {
  const level = paths.filter((f) => LEVEL_DATA_RE.test(f)).length
  const other = paths.length - level
  return [level ? `레벨 데이터 ${level}개` : '', other ? `그 밖 ${other}개` : ''].filter(Boolean).join('·')
}

/**
 * @param {{files: (string|{filename: string, previous_filename?: string})[], freeze: {previewLock: string},
 *          lockDiff?: string[], whitelist?: string[], testExempt?: string[]}} pr  lockDiff = LOCK 대비 병합 커밋의 경로 안 diff(못 구했으면 undefined),
 *          testExempt = releaseTestExempt 결과(테스트 되돌림 좁은 예외, D-1209-16)
 * @returns {{ok: boolean, why: string, hits: string[], report: string[], outside: string[]}}  why(상태 설명)에는 파일 이름 없이 개수만 적는다
 */
export function blindPathsDecision({ files, freeze, lockDiff, whitelist = [], testExempt = [] }) {
  const paths = [...new Set(changedPaths(files))].sort()
  const hits = paths.filter((f) => BLIND_RE.test(f))
  const report = paths.filter((f) => BLIND_REPORT_RE.test(f))
  const note = report.length ? ` · 보고(막지 않음): src/app·public ${report.length}개` : ''
  const lock = String(freeze?.previewLock ?? '').trim()
  if (!isShaLock(lock)) return { ok: true, why: `PREVIEW_LOCK이 커밋 SHA가 아니다(${lock || '빈 값'}) — blind-paths 꺼짐${note}`, hits, report, outside: [] }
  const at = lock.slice(0, 7)
  if (!hits.length) return { ok: true, why: `PREVIEW_LOCK=${at} — D-1208-03 경로 변경 없음${note}`, hits, report, outside: [] }
  if (!Array.isArray(lockDiff)) return { ok: false, why: `PREVIEW_LOCK=${at} 중 D-1208-03 경로 ${hits.length}개 변경 — LOCK 대비 병합 diff를 구하지 못해 통과시키지 않는다`, hits, report, outside: hits }
  const allowed = new Set(whitelist)
  const exempt = new Set(testExempt)
  const inWl = lockDiff.filter((f) => allowed.has(f))
  const reverted = lockDiff.filter((f) => !allowed.has(f) && exempt.has(f))
  const outside = lockDiff.filter((f) => !allowed.has(f) && !exempt.has(f)).sort()
  if (!outside.length) {
    const rv = reverted.length ? ` + #${RELEASE_SHARE.pr} 몫 ${RELEASE_SHARE.base.slice(0, 7)}판 테스트 ${reverted.length}개` : ''
    return { ok: true, why: `PREVIEW_LOCK=${at} — 출시 PR 예외: LOCK 대비 병합 diff ${lockDiff.length}개 = #${RELEASE_SHARE.pr} 몫 레벨 데이터 ${inWl.length}개${rv}${note}`, hits, report, outside }
  }
  return { ok: false, why: `PREVIEW_LOCK=${at} 측정 중 D-1208-03 경로 변경 — 상태 확정 뒤 머지(LOCK 대비 화이트리스트 밖 ${outside.length}개(${countNote(outside)}))`, hits, report, outside }
}

// ---------------------------------------------------------------- gh 호출(Actions)

function gh(args, { json = true } = {}) {
  const out = execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  return json ? JSON.parse(out) : out
}

function repo() {
  const r = process.env.GITHUB_REPOSITORY
  if (!r) throw new Error('GITHUB_REPOSITORY가 없다')
  return r
}

/** PR 파일 목록(patch 포함). --paginate는 페이지마다 배열을 이어 붙이므로 --slurp 없이 jq로 한 줄씩 받는다. */
function prFiles(n) {
  const out = gh(['api', '--paginate', `repos/${repo()}/pulls/${n}/files`, '--jq', '.[] | {filename, previous_filename, patch} | @json'], { json: false })
  return out.split('\n').filter(Boolean).map((l) => JSON.parse(l))
}

function cmdHighRisk(n) {
  const reasons = classifyHighRisk(prFiles(n))
  const view = gh(['pr', 'view', String(n), '-R', repo(), '--json', 'labels,reviews'])
  const labels = view.labels.map((l) => l.name)
  if (reasons.length) {
    console.log(`고위험 경로 ${reasons.length}건:\n${reasons.map((r) => `  - ${r}`).join('\n')}`)
    if (!labels.includes(HIGH_RISK_LABEL)) {
      gh(['pr', 'edit', String(n), '-R', repo(), '--add-label', HIGH_RISK_LABEL], { json: false })
      labels.push(HIGH_RISK_LABEL)
      console.log(`'${HIGH_RISK_LABEL}' 라벨을 붙였다`)
    }
  } else console.log('고위험 경로 없음')
  const reviews = view.reviews.map((r) => ({ author: r.author?.login ?? '?', state: r.state, submittedAt: r.submittedAt }))
  const gate = gateDecision({ labels, reviews })
  console.log(`관문: ${gate.ok ? '통과' : '실패'} — ${gate.why}`)
  if (!gate.ok) process.exit(1)
}

function cmdOverlap(n) {
  const mine = prFiles(n).flatMap((f) => [f.filename, f.previous_filename].filter(Boolean))
  const open = gh(['pr', 'list', '-R', repo(), '--state', 'open', '--limit', '50', '--json', 'number,title'])
  const others = open
    .filter((p) => p.number !== n)
    .map((p) => ({ ...p, files: gh(['pr', 'view', String(p.number), '-R', repo(), '--json', 'files']).files.map((f) => f.path) }))
  const overlaps = findOverlaps(mine, others)
  const summary = overlapSummary(overlaps)
  console.log(summary)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`)
  // 이 가드가 예전에 단 ⚠️ 경고 코멘트(봇 작성 + 표식)가 남아 있으면 지운다(정보는 체크 요약으로 옮겼다). 동시 실행이 먼저 지웠으면(404) 넘어간다.
  const comments = gh(['api', '--paginate', `repos/${repo()}/issues/${n}/comments`, '--jq', '.[] | {id, body, user: .user.login} | @json'], { json: false })
    .split('\n').filter(Boolean).map((l) => JSON.parse(l))
  for (const c of comments.filter((c) => c.user === 'github-actions[bot]' && c.body.includes(OVERLAP_MARKER))) {
    try {
      gh(['api', '-X', 'DELETE', `repos/${repo()}/issues/comments/${c.id}`], { json: false })
      console.log(`예전 overlap 코멘트 ${c.id}를 지웠다`)
    } catch (e) {
      if (!/HTTP 404|Not Found/.test(`${e.stderr ?? ''}${e.message ?? ''}`)) throw e
    }
  }
  if (overlaps.length) console.log(`::notice title=pr-guard overlap::열린 PR ${overlaps.map((o) => `#${o.number}`).join(' ')}과 같은 파일을 바꾼다(정보, 체크 요약 참고)`)
}

/** main(또는 기준 브랜치)의 동결 표식. 파일이 없으면(404) '' → 동결 꺼짐. 다른 오류는 그대로 던진다(판정 없이 job 실패). */
function readFreeze(ref = 'main') {
  try {
    return parseFreeze(gh(['api', `repos/${repo()}/contents/${FREEZE_FILE}?ref=${encodeURIComponent(ref)}`, '-H', 'Accept: application/vnd.github.raw'], { json: false }))
  } catch (e) {
    if (/HTTP 404|Not Found/.test(`${e.stderr ?? ''}${e.message ?? ''}`)) return parseFreeze('')
    throw e
  }
}

function renderOne(n, freeze, sha) {
  const view = gh(['pr', 'view', String(n), '-R', repo(), '--json', 'labels,body,headRefOid'])
  const head = sha || view.headRefOid // render 잡은 이벤트의 head SHA를 넘긴다(실행 중 새 푸시와의 경합 방지)
  const d = renderDecision({ files: prFiles(n), labels: view.labels.map((l) => l.name), body: view.body, freeze })
  console.log(`#${n} ${head.slice(0, 7)} ${d.ok ? '통과' : '실패'} — ${d.why}${d.hits.length ? `\n${d.hits.map((h) => `    ${h}`).join('\n')}` : ''}`)
  const runUrl = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL ?? 'https://github.com'}/${repo()}/actions/runs/${process.env.GITHUB_RUN_ID}` : ''
  gh(['api', '-X', 'POST', `repos/${repo()}/statuses/${head}`,
    '-f', `state=${d.ok ? 'success' : 'failure'}`, '-f', `context=${RENDER_STATUS_CONTEXT}`,
    '-f', `description=${d.why.slice(0, 140)}`, ...(runUrl ? ['-f', `target_url=${runUrl}`] : [])], { json: false })
  return d
}

/** git trees API(recursive). 잘렸으면(truncated) 차이를 놓칠 수 있으니 던진다(fail-closed). */
function treeEntries(sha) {
  const t = gh(['api', `repos/${repo()}/git/trees/${sha}?recursive=1`])
  if (t.truncated) throw new Error(`트리 ${String(sha).slice(0, 7)}가 잘렸다(truncated) — blind-paths 판정 불가`)
  return t.tree
}

/** blind-paths용 캐시: LOCK 트리·#262 몫·기준 트리는 실행마다 한 번만 받는다(render-sync가 PR 여러 개를 돈다). */
function blindContext(freeze) {
  const lock = String(freeze.previewLock ?? '').trim()
  let lockTree
  let share
  let baseTree
  const shareFiles = () => (share ??= gh(['api', `repos/${repo()}/compare/${RELEASE_SHARE.base}...${RELEASE_SHARE.head}`, '--jq', '[.files[].filename]']))
  return {
    freeze,
    lockTree: () => (lockTree ??= treeEntries(lock)),
    share: shareFiles,
    whitelist: () => releaseWhitelist(shareFiles()),
    baseTree: () => (baseTree ??= treeEntries(RELEASE_SHARE.base)),
  }
}

/** 저장소 기준 REST 읽기(`repos/<repo>/<p>`). mergeCommit 테스트는 이것을 가짜로 바꿔 넣는다. */
const repoApi = (p) => gh(['api', `repos/${repo()}/${p}`])
const sleepMs = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)

/**
 * refs/pull/N/merge 커밋. 최신 head를 최신 base에 병합한 커밋인지 확인한다 — parents[1] = PR head, parents[0] = 지금 base 브랜치 head
 * (출시 PR은 base = main, D-1209-16). base·head가 움직이면 GitHub가 병합 커밋을 다시 계산하므로 몇 번 기다렸다 다시 읽고,
 * 그래도 없거나(충돌·계산 중) 옛 커밋이면 던진다(fail-closed — 판정하지 않고 상태 error).
 * @param {number} n
 * @param {string|undefined} head  판정할 head SHA(없으면 PR의 현재 head)
 * @param {{api?: (p: string) => any, sleep?: (ms: number) => void, tries?: number, waitMs?: number}} [o]
 * @returns {string} 병합 커밋 SHA
 */
export function mergeCommit(n, head, { api = repoApi, sleep = sleepMs, tries = 5, waitMs = 4000 } = {}) {
  let why = ''
  for (let i = 0; i < tries; i++) {
    if (i) sleep(waitMs)
    const p = api(`pulls/${n}`)
    const want = head || p.head.sha
    if (p.mergeable === false) { why = `#${n}이 base ${p.base.ref}와 충돌한다(mergeable=false)`; continue }
    if (!p.merge_commit_sha) { why = `#${n} 병합 커밋이 없다(충돌이거나 계산 중)`; continue }
    const parents = api(`git/commits/${p.merge_commit_sha}`).parents.map((c) => c.sha)
    const base = api(`git/ref/heads/${p.base.ref}`).object.sha
    const at = p.merge_commit_sha.slice(0, 7)
    if (parents[1] !== want) { why = `#${n} 병합 커밋 ${at}이 head ${String(want).slice(0, 7)} 기준이 아니다`; continue }
    if (parents[0] !== base) { why = `#${n} 병합 커밋 ${at}의 첫 부모 ${String(parents[0]).slice(0, 7)}이 지금 base ${p.base.ref} head ${String(base).slice(0, 7)}가 아니다(낡은 병합 커밋)`; continue }
    return p.merge_commit_sha
  }
  throw new Error(`${why} — 다시 판정해야 한다`)
}

/** blind-paths 판정. post=false면 상태를 쓰지 않는다(읽기 전용 점검). 판정 중 오류는 상태 error로 올리고 다시 던진다. */
function blindOne(n, ctx, sha, { post = true } = {}) {
  const head = sha || gh(['pr', 'view', String(n), '-R', repo(), '--json', 'headRefOid']).headRefOid
  const write = (state, why) => {
    if (!post) return
    const runUrl = process.env.GITHUB_RUN_ID ? `${process.env.GITHUB_SERVER_URL ?? 'https://github.com'}/${repo()}/actions/runs/${process.env.GITHUB_RUN_ID}` : ''
    gh(['api', '-X', 'POST', `repos/${repo()}/statuses/${head}`,
      '-f', `state=${state}`, '-f', `context=${BLIND_STATUS_CONTEXT}`,
      '-f', `description=${why.slice(0, 140)}`, ...(runUrl ? ['-f', `target_url=${runUrl}`] : [])], { json: false })
  }
  try {
    const files = prFiles(n)
    let d = blindPathsDecision({ files, freeze: ctx.freeze })
    if (!d.ok && d.hits.length && isShaLock(ctx.freeze.previewLock)) {
      // 경로를 건드린 PR만 LOCK 대비 병합 diff를 구한다(출시 PR 예외 확인)
      const mergeTree = treeEntries(mergeCommit(n, head))
      const lockDiff = treeDiffPaths(ctx.lockTree(), mergeTree)
      const whitelist = ctx.whitelist()
      // 테스트 되돌림 예외(D-1209-16): 화이트리스트 밖 파일이 있을 때만 #262 몫·기준 트리를 받아 확인한다
      const rest = lockDiff.filter((f) => !whitelist.includes(f))
      const testExempt = rest.length ? releaseTestExempt(rest, { share: ctx.share(), mergeTree, baseTree: ctx.baseTree() }) : []
      d = blindPathsDecision({ files, freeze: ctx.freeze, lockDiff, whitelist, testExempt })
    }
    // 로그에도 레벨 폴더 파일 이름은 적지 않는다(개수만, #331 리뷰) — 그 밖 경로는 이름을 적는다
    const named = (label, list) => [...list.filter((h) => !LEVEL_DATA_RE.test(h)).map((h) => `    ${label} ${h}`),
      ...(list.some((h) => LEVEL_DATA_RE.test(h)) ? [`    ${label} 레벨 데이터 ${list.filter((h) => LEVEL_DATA_RE.test(h)).length}개`] : [])]
    const lines = [...named('경로', d.hits), ...named('LOCK 대비 화이트리스트 밖', d.outside), ...d.report.map((h) => `    보고 ${h}`)]
    console.log(`#${n} ${head.slice(0, 7)} blind-paths ${d.ok ? '통과' : '실패'} — ${d.why}${lines.length ? `\n${lines.join('\n')}` : ''}`)
    write(d.ok ? 'success' : 'failure', d.why)
    return d
  } catch (e) {
    const msg = String(e.stderr || e.message).trim().split('\n')[0]
    try { write('error', `blind-paths 판정 오류 — ${msg}`) } catch { /* 상태도 못 쓰면 원래 오류를 던진다 */ }
    throw e
  }
}

function cmdRender(n, sha) {
  const base = gh(['pr', 'view', String(n), '-R', repo(), '--json', 'baseRefName']).baseRefName
  const freeze = readFreeze(base)
  console.log(`동결 표식(${base}:${FREEZE_FILE}): RENDER_FREEZE=${freeze.renderFreeze ? 1 : 0}`)
  renderOne(n, freeze, sha)
  // blind-paths는 항상 main의 표식을 읽는다(D-1209-14). render 판정과 상태를 따로 올린다.
  const main = base === 'main' ? freeze : readFreeze('main')
  console.log(`blind-paths(main:${FREEZE_FILE}): PREVIEW_LOCK=${main.previewLock || '(없음)'}`)
  blindOne(n, blindContext(main), sha)
}

function cmdBlindPaths(n) {
  const freeze = readFreeze('main')
  console.log(`blind-paths(main:${FREEZE_FILE}): PREVIEW_LOCK=${freeze.previewLock || '(없음)'} — 읽기 전용(상태를 쓰지 않는다)`)
  if (!blindOne(n, blindContext(freeze), undefined, { post: false }).ok) process.exit(1)
}

const SYNC_LIMIT = 300

function cmdRenderSync() {
  const freeze = readFreeze('main')
  console.log(`동결 표식(main:${FREEZE_FILE}): RENDER_FREEZE=${freeze.renderFreeze ? 1 : 0}`)
  const open = gh(['pr', 'list', '-R', repo(), '--state', 'open', '--base', 'main', '--limit', String(SYNC_LIMIT), '--json', 'number'])
  if (open.length >= SYNC_LIMIT) console.log(`::warning::열린 PR이 ${SYNC_LIMIT}개 이상 — 목록 밖 PR은 재판정되지 않았다`)
  const bad = []
  const errors = []
  const blindBad = []
  const ctx = blindContext(freeze)
  console.log(`blind-paths(main:${FREEZE_FILE}): PREVIEW_LOCK=${freeze.previewLock || '(없음)'}`)
  for (const p of open) {
    try {
      if (!renderOne(p.number, freeze).ok) bad.push(p.number)
      if (!blindOne(p.number, ctx).ok) blindBad.push(p.number)
    } catch (e) {
      errors.push(p.number) // 하나가 실패해도 나머지 PR 상태는 다시 쓴다
      console.log(`::error::#${p.number} 재판정 실패: ${String(e.stderr || e.message).trim().split('\n')[0]}`)
    }
  }
  console.log(`열린 PR ${open.length}개 중 실패 ${bad.length}개${bad.length ? `: ${bad.map((n) => `#${n}`).join(' ')}` : ''}, 오류 ${errors.length}개${errors.length ? `: ${errors.map((n) => `#${n}`).join(' ')}` : ''}`)
  console.log(`blind-paths 실패 ${blindBad.length}개${blindBad.length ? `: ${blindBad.map((n) => `#${n}`).join(' ')}` : ''}`)
  if (errors.length) process.exit(1) // 옛 상태가 남은 PR이 있다 — 잡을 빨강으로
}

function cmdPreviewLock() {
  const fromVar = (process.env.PREVIEW_LOCK ?? '').trim()
  const lock = fromVar || readFreeze('main').previewLock
  const d = previewLockDecision({ lock, ref: process.env.GITHUB_REF, sha: process.env.GITHUB_SHA })
  console.log(`preview 잠금(${fromVar ? '저장소 변수 PREVIEW_LOCK' : `main:${FREEZE_FILE}`}): ${d.ok ? '통과' : '막음'} — ${d.why}`)
  if (!d.ok) process.exit(1)
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  const [cmd, num] = process.argv.slice(2)
  const n = Number(num)
  if (cmd === 'render-sync') cmdRenderSync()
  else if (cmd === 'preview-lock') cmdPreviewLock()
  else if (!Number.isInteger(n) || n <= 0) {
    console.error('사용법: pr-guard.mjs high-risk|overlap|render|blind-paths <PR번호> | render-sync | preview-lock')
    process.exit(2)
  } else if (cmd === 'high-risk') cmdHighRisk(n)
  else if (cmd === 'render') cmdRender(n, process.argv[4])
  else if (cmd === 'overlap') cmdOverlap(n)
  else if (cmd === 'blind-paths') cmdBlindPaths(n)
  else {
    console.error(`알 수 없는 명령: ${cmd}`)
    process.exit(2)
  }
}
