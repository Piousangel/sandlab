// 운영안 v2 결정적 검사(scripts/checks/)의 테스트. 일부러 상한을 넘는 입력으로 '실패해야 할 때 실패'하는지 본다.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { LIMITS, checkBudget, findModelNames, run } from './docs-budget.mjs'
import { parseOwnerReply, validateOpenDecisions } from './decisions.mjs'
import {
  classifyHighRisk, findOverlaps, gateDecision, overlapSummary,
  FREEZE_FILE, changedPaths, parseFreeze, previewLockDecision, renderDecision, renderExceptions,
  BLIND_STATUS_CONTEXT, blindPathsDecision, releaseWhitelist, treeDiffPaths,
  RELEASE_SHARE, releaseTestExempt, mergeCommit,
} from './pr-guard.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function fakeRepo(files) {
  const dir = mkdtempSync(path.join(tmpdir(), 'docs-budget-'))
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true })
    writeFileSync(path.join(dir, rel), text)
  }
  return dir
}
const base = { 'CLAUDE.md': 'c\n', 'docs/team/SHIFT.md': 's\n', 'docs/team/NORTH-STAR.md': 'n\n', 'HANDOFF.md': 'h\n' }

describe('docs-budget: 필독 세트·인계 상한·모델명', () => {
  it('이 저장소는 통과한다(필독 ≤30KB, 인계 ≤10KB·150줄, 지시 문서에 모델명 없음)', () => {
    const { sizes, errors } = run(ROOT)
    expect(errors).toEqual([])
    expect(sizes.reduce((s, x) => s + x.bytes, 0)).toBeLessThanOrEqual(LIMITS.mustReadBytes)
  })

  it('필독 합계가 상한을 넘으면 실패한다', () => {
    const dir = fakeRepo({ ...base, 'docs/team/SHIFT.md': '가'.repeat(11_000) }) // 33,000B
    expect(run(dir).errors.join('\n')).toMatch(/필독 세트 합계 \d+B > 상한/)
  })

  it('인계가 바이트·줄 상한을 넘으면 실패한다', () => {
    const big = fakeRepo({ ...base, 'HANDOFF.md': 'x'.repeat(LIMITS.handoffBytes + 1) })
    expect(run(big).errors.join('\n')).toMatch(/인계 HANDOFF\.md \d+B > 상한/)
    const long = fakeRepo({ ...base, 'HANDOFF.md': '줄\n'.repeat(LIMITS.handoffLines + 1) })
    expect(run(long).errors.join('\n')).toMatch(/151줄 > 상한 150줄/)
  })

  it('샌드랩 인계 경로(.claude/handoff/main.md)를 쓴다', () => {
    const rest = { ...base }
    delete rest['HANDOFF.md']
    const dir = fakeRepo({ ...rest, '.claude/handoff/main.md': 'y'.repeat(LIMITS.handoffBytes + 5) })
    expect(run(dir).errors.join('\n')).toMatch(/\.claude\/handoff\/main\.md/)
  })

  it('필독 파일이 없으면 실패한다', () => {
    const rest = { ...base }
    delete rest['docs/team/SHIFT.md']
    expect(run(fakeRepo(rest)).errors.join('\n')).toMatch(/SHIFT\.md이 없다/)
  })

  it('지시 문서의 모델명을 잡고, agents·archive는 보지 않는다', () => {
    expect(findModelNames('공저자 Claude Sonnet 5.5\nOpus4 설계')).toEqual([
      { line: 1, match: 'Sonnet 5' },
      { line: 2, match: 'Opus4' },
    ])
    expect(findModelNames('Haiku는 단순 확인, sonnet 별칭은 허용')).toEqual([])
    const dir = fakeRepo({
      ...base,
      'docs/team/routines/work.md': 'model: Haiku 4.5\n',
      '.claude/agents/checker.md': 'model: Haiku 4.5\n',
      'docs/archive/old.md': 'Sonnet 5.5\n',
    })
    const errs = run(dir).errors
    expect(errs).toHaveLength(1)
    expect(errs[0]).toMatch(/docs\/team\/routines\/work\.md:1 모델명/)
  })

  it('checkBudget 순수 판정', () => {
    const ok = [{ file: 'HANDOFF.md', bytes: 100, lines: 3 }]
    expect(checkBudget(ok, 'HANDOFF.md')).toEqual([])
    expect(checkBudget(ok, 'HANDOFF.md', { mustReadBytes: 50, handoffBytes: 1000, handoffLines: 10 })).toHaveLength(1)
  })
})

describe('decisions: open.json 스키마와 오너 답 형식', () => {
  const good = {
    id: 'D-1124-03', site: 'hub', title: '말랑 홍보 재개', options: ['재개', '보류 유지'], default: 2,
    deadline: '2026-11-25T20:00+09:00', reversible: true, highRisk: false, reason: '7일 완료율 근거', status: 'open', answer: null,
  }

  it('저장소의 decisions/open.json이 통과한다', () => {
    expect(validateOpenDecisions(JSON.parse(readFileSync(path.join(ROOT, 'decisions/open.json'), 'utf8')))).toEqual([])
  })

  it('올바른 항목은 통과, 틀린 항목은 이유와 함께 실패', () => {
    expect(validateOpenDecisions({ version: 1, decisions: [good] })).toEqual([])
    const bad = validateOpenDecisions({
      version: 1,
      decisions: [
        { ...good, id: 'D-1324-01' },
        { ...good, options: ['a', 'b', 'c', 'd'] },
        { ...good, status: 'answered', answer: null },
        { ...good, id: 'D-1124-04', status: 'defaulted', highRisk: true },
        good,
        good,
      ],
    }).join('\n')
    expect(bad).toMatch(/id는 D-MMDD-NN/)
    expect(bad).toMatch(/options는 비지 않은 문자열 1~3개/)
    expect(bad).toMatch(/answered면 answer/)
    expect(bad).toMatch(/defaulted\)은 되돌릴 수 있고 high-risk가 아닐 때만/)
    expect(bad).toMatch(/id 중복/)
    expect(validateOpenDecisions([])).toEqual(['최상위가 객체가 아니다'])
  })

  it('오너 답은 `D-MMDD-NN: <번호>`만 인정한다', () => {
    expect(parseOwnerReply('D-1124-03: 2')).toEqual({ id: 'D-1124-03', choice: 2 })
    expect(parseOwnerReply('  D-1124-03:1 ')).toEqual({ id: 'D-1124-03', choice: 1 })
    for (const no of ['2', '2번', 'D-1124-03 2', 'd-1124-03: 2', 'D-1124-03: 2 좋아요', 'D-1124-3: 2', 'D-1132-01: 1', '좋아 D-1124-03: 2']) {
      expect(parseOwnerReply(no), no).toBeNull()
    }
  })
})

describe('pr-guard: 고위험 분류·관문·겹침', () => {
  it('고위험 경로를 잡고 인계 폴더·일반 코드는 통과시킨다', () => {
    const r = classifyHighRisk([
      { filename: '.claude/settings.json' },
      { filename: '.claude/handoff/main.md' },
      { filename: 'scripts/hooks/guard-bash.mjs' },
      { filename: '.github/workflows/deploy.yml' },
      { filename: '.github/workflows/ci.yml' },
      { filename: 'wrangler.jsonc' },
      { filename: 'migrations/0003_x.sql' },
      { filename: 'db/schema.sql' },
      { filename: 'src/app/page.tsx', patch: '@@\n+const a = 1' },
    ])
    expect(r).toEqual([
      '.claude/settings.json — .claude/ 설정·에이전트·스킬(루틴 동작이 바뀐다)',
      '.github/workflows/deploy.yml — 배포 워크플로',
      'db/schema.sql — D1 schema·migrations',
      'migrations/0003_x.sql — D1 schema·migrations',
      'scripts/hooks/guard-bash.mjs — scripts/hooks/ (Claude Code hook)',
      'wrangler.jsonc — wrangler 설정',
    ])
  })

  it('바뀐 줄 내용으로 저장 키·광고·slug/레벨 id 삭제를 잡는다(추가만은 통과, 테스트 파일 제외)', () => {
    const r = classifyHighRisk([
      { filename: 'src/lib/bestScore.ts', patch: "@@\n-const KEY = 'best:'\n+localStorage.setItem(k, v)" },
      { filename: 'src/lib/ads/config.ts', patch: '@@\n-export const ADS_ENABLED = false\n+export const ADS_ENABLED = true' },
      { filename: 'src/lib/games/registry.ts', patch: "@@\n-  { slug: 'snake' },\n+  { slug: 'snake-2' }," },
      { filename: 'src/lib/spill/levels/w1/index.ts', patch: "@@\n+  { id: '1-11' }," },
      { filename: 'src/lib/bestScore.test.ts', patch: '@@\n+localStorage.clear()' },
    ])
    expect(r).toEqual([
      'src/lib/ads/config.ts — 광고 켜기·위치',
      'src/lib/bestScore.ts — 저장 형식(브라우저 저장 키)',
      'src/lib/games/registry.ts — slug 목록(기존 slug 변경·삭제)',
    ])
    expect(classifyHighRisk([{ filename: 'src/lib/spill/levels/w1/index.ts', patch: "@@\n-  { id: '1-3' }," }])).toEqual([
      'src/lib/spill/levels/w1/index.ts — 레벨 id 목록(기존 id 변경·삭제)',
    ])
    expect(classifyHighRisk([{ filename: 'scripts/checks/pr-guard.mjs' }, { filename: '.github/workflows/pr-guard.yml' }])).toHaveLength(2)
    // 가드 워크플로를 여러 파일로 나눠도(overlap 분리) 전부 머지 관문 자체로 센다
    expect(classifyHighRisk([{ filename: '.github/workflows/pr-guard-overlap.yml' }])).toHaveLength(1)
    expect(classifyHighRisk([{ filename: '.github/workflows/render-guard.yml' }])).toHaveLength(1)
    expect(classifyHighRisk([{ filename: '.github/workflows/render-guard-sync.yml' }])).toHaveLength(1)
    expect(classifyHighRisk([{ filename: '.github/blind-freeze' }])[0]).toMatch(/블라인드 동결 표식/)
    expect(classifyHighRisk([{ filename: 'docs/x.md', previous_filename: '.claude/team/charter.md' }])[0]).toMatch(/^\.claude\/team\/charter\.md/)
  })

  it('관문: high-risk면 owner-ok·team-2review 또는 리뷰어별 마지막 승인 2개가 있어야 통과', () => {
    expect(gateDecision({ labels: [], reviews: [] }).ok).toBe(true)
    expect(gateDecision({ labels: ['high-risk'], reviews: [] }).ok).toBe(false)
    expect(gateDecision({ labels: ['high-risk', 'owner-ok'], reviews: [] }).ok).toBe(true)
    expect(gateDecision({ labels: ['high-risk', 'team-2review'], reviews: [] }).ok).toBe(true)
    expect(gateDecision({ labels: ['high-risk', 'team-2review'], reviews: [] }).why).toMatch(/team-2review/)
    // 라벨 이름이 비슷해도 통과하지 못한다 — 정확히 team-2review만
    expect(gateDecision({ labels: ['high-risk', 'team-review', '2review'], reviews: [] }).ok).toBe(false)
    const t = (m) => `2026-11-24T0${m}:00:00Z`
    const two = [
      { author: 'a', state: 'APPROVED', submittedAt: t(1) },
      { author: 'b', state: 'APPROVED', submittedAt: t(2) },
    ]
    expect(gateDecision({ labels: ['high-risk'], reviews: two }).ok).toBe(true)
    // 같은 사람 승인 두 번은 1개, 나중 CHANGES_REQUESTED는 승인을 지운다, COMMENTED는 상태를 바꾸지 않는다
    expect(gateDecision({ labels: ['high-risk'], reviews: [two[0], { ...two[0], submittedAt: t(3) }] }).ok).toBe(false)
    expect(gateDecision({ labels: ['high-risk'], reviews: [...two, { author: 'b', state: 'CHANGES_REQUESTED', submittedAt: t(4) }] }).ok).toBe(false)
    expect(gateDecision({ labels: ['high-risk'], reviews: [...two, { author: 'b', state: 'COMMENTED', submittedAt: t(5) }] }).ok).toBe(true)
  })

  it('겹침: 코드 파일만 센다(문서·decisions 제외)', () => {
    const o = findOverlaps(['src/a.ts', 'HANDOFF.md', 'docs/x.png', 'decisions/open.json'], [
      { number: 7, title: 'B', files: ['src/a.ts', 'HANDOFF.md'] },
      { number: 3, title: 'A', files: ['HANDOFF.md', 'docs/x.png'] },
    ])
    expect(o).toEqual([{ number: 7, title: 'B', files: ['src/a.ts'] }])
    expect(findOverlaps(['HANDOFF.md'], [{ number: 3, title: 'A', files: ['HANDOFF.md'] }], { excludeDocs: false })).toHaveLength(1)
    // 겹침은 정보 표기(체크 요약) — 같은 정보를 남기되 ⚠️ 경고 표시는 없다
    expect(overlapSummary(o)).toContain('#7 B: `src/a.ts`')
    expect(overlapSummary(o)).toContain('열린 PR 1개')
    expect(overlapSummary(o)).not.toMatch(/⚠|경고/)
    expect(overlapSummary([])).toContain('같은 코드 파일을 바꾸지 않는다')
    expect(overlapSummary([])).not.toMatch(/⚠|경고/)
  })
})

describe('pr-guard: 렌더·크롬 동결(#231)', () => {
  const ON = { renderFreeze: true }
  const OFF = { renderFreeze: false }
  const pr = (files, { labels = [], body = '', freeze = OFF } = {}) => renderDecision({ files, labels, body, freeze })
  // 12-03 기준 열린 PR2(#256)와 로컬 PR3(card/227-pr3-layout)가 바꾸는 파일 일부 — 동결 대상이어야 한다
  const PR2 = ['src/ui-next/spill/SpillHud.tsx', 'src/ui-next/spill/spill.css', 'src/components/spill/SpillPlayer.tsx', 'src/ui-next/icons/icons.ts', 'src/ui-next/spill/hudV3.test.tsx']
  const PR3 = ['src/ui-next/result/result.css', 'src/ui-next/play/play.css', 'src/ui-next/spill/controls.css', 'scripts/checks/thin.mjs']
  // #218(2-8 레벨)은 render·크롬 경로가 아니다 — 동결 중에도 통과
  const PR218 = ['src/lib/spill/levels/w2/rain-check.ts', 'src/content/level-notes.ts', 'public/ui-next/levels/2-8.png']

  it('동결 꺼짐: render 경로는 render-card 라벨 또는 2-8-readability·bugfix 예외 줄이 있어야 통과', () => {
    expect(pr(['src/lib/spill/render/board.ts']).ok).toBe(false)
    expect(pr(['src/lib/spill/render/canvas.ts'], { labels: ['render-card'] }).ok).toBe(true)
    expect(pr(['src/lib/spill/render/fx.ts'], { body: '요약\nrender-exception: 2-8-readability\n' }).ok).toBe(true)
    expect(pr(['src/lib/spill/render/fx.ts'], { body: '- render-exception: bugfix' }).ok).toBe(true)
    // 동결 밖에서 zero-pixel은 render-card를 대신하지 못한다
    expect(pr(['src/lib/spill/render/fx.ts'], { body: 'render-exception: zero-pixel' }).ok).toBe(false)
    // 크롬 경로·테스트만·다른 경로는 동결 밖에서 제한 없음(이전 이름도 본다)
    expect(pr(PR2).ok).toBe(true)
    expect(pr(['src/lib/spill/render/render.test.ts']).ok).toBe(true)
    expect(pr(['src/lib/spill/x.ts', 'src/lib/spill/render/old.ts']).ok).toBe(false)
    // 이름 변경으로 render 밖으로 빼도 이전 이름(previous_filename)으로 잡는다(PR files API 형식)
    expect(changedPaths([{ filename: 'src/lib/spill/moved.ts', previous_filename: 'src/lib/spill/render/board.ts' }, 'a.ts'])).toEqual(['src/lib/spill/moved.ts', 'src/lib/spill/render/board.ts', 'a.ts'])
    expect(pr([{ filename: 'src/lib/spill/moved.ts', previous_filename: 'src/lib/spill/render/board.ts' }]).ok).toBe(false)
    expect(pr([{ filename: 'src/ui-next/home/moved.css', previous_filename: 'src/ui-next/spill/spill.css' }], { freeze: ON }).ok).toBe(false)
  })

  it('테스트 제외는 확장자에 고정 — 제품 코드가 import할 수 있는 test 데이터·__tests__ 픽스처는 센다', () => {
    for (const f of ['src/ui-next/spill/a.test.tsx', 'src/ui-next/spill/a.spec.ts', 'src/lib/spill/render/a.test.mjs']) expect(pr([f], { freeze: ON }).ok, f).toBe(true)
    for (const f of ['src/ui-next/spill/palette.test.data.ts', 'src/lib/spill/render/__tests__/fixture.ts']) expect(pr([f], { freeze: ON }).ok, f).toBe(false)
  })

  it('동결 켜짐: render·크롬 경로는 라벨·판독/버그 예외로도 실패, zero-pixel 줄만 통과', () => {
    for (const f of ['src/lib/spill/render/board.ts', 'src/ui-next/spill/spill.css', 'src/ui-next/result/model.ts', 'src/ui-next/play/LevelAside.tsx', 'src/components/spill/Hud.tsx']) {
      expect(pr([f], { freeze: ON }).ok, f).toBe(false)
    }
    const r = pr(['src/lib/spill/render/board.ts'], { freeze: ON, labels: ['render-card'], body: 'render-exception: bugfix' })
    expect(r.ok).toBe(false)
    expect(r.why).toMatch(/동결/)
    // zero-pixel은 본문 줄 + 리뷰어 render-zero-pixel 라벨이 함께 있어야 통과(둘 중 하나만은 실패)
    const ZP = 'render-exception: zero-pixel'
    expect(pr(PR2, { freeze: ON, body: ZP, labels: ['render-zero-pixel'] }).ok).toBe(true)
    expect(pr(PR2, { freeze: ON, body: ZP }).why).toMatch(/render-zero-pixel 라벨이 없다/)
    expect(pr(PR2, { freeze: ON, body: ZP }).ok).toBe(false)
    expect(pr(PR2, { freeze: ON, labels: ['render-zero-pixel'] }).ok).toBe(false)
    // 줄이 따로 있어야 하고, HTML 주석·코드 펜스 안의 줄은 세지 않는다
    const L = ['render-zero-pixel']
    expect(pr(PR2, { freeze: ON, labels: L, body: '여기서는 render-exception: zero-pixel 을 쓰지 않는다' }).ok).toBe(false)
    expect(pr(PR2, { freeze: ON, labels: L, body: `요약\n<!--\n${ZP}\n-->\n끝` }).ok).toBe(false)
    expect(pr(PR2, { freeze: ON, labels: L, body: `요약\n\`\`\`\n${ZP}\n\`\`\`\n끝` }).ok).toBe(false)
    expect(pr(PR2, { freeze: ON, labels: L, body: `\`\`\`\nx\n\`\`\`\n${ZP}` }).ok).toBe(true) // 펜스 밖 줄은 센다
    expect(renderExceptions(`<!-- ${ZP}`)).toEqual(new Set()) // 닫히지 않은 주석도 본문 끝까지 숨김
  })

  it('동결 켜짐: 열린 PR2·PR3는 잡고 #218·문서·테스트만 바꾼 PR은 통과', () => {
    const d2 = pr(PR2, { freeze: ON })
    expect(d2.ok).toBe(false)
    expect(d2.hits).toEqual(['src/components/spill/SpillPlayer.tsx', 'src/ui-next/icons/icons.ts', 'src/ui-next/spill/SpillHud.tsx', 'src/ui-next/spill/spill.css'])
    // /play 픽셀을 같이 바꾸는 공용 자산(아이콘·토큰·폰트)도 동결, shell·home은 아니다
    for (const f of ['public/ui-next/icons.svg', 'src/ui-next/tokens.css', 'src/ui-next/fonts.css', 'src/ui-next/fonts/a.woff2']) expect(pr([f], { freeze: ON }).ok, f).toBe(false)
    for (const f of ['src/ui-next/shell/ShellHeader.tsx', 'src/ui-next/home/home.css']) expect(pr([f], { freeze: ON }).ok, f).toBe(true)
    expect(pr(PR3, { freeze: ON }).ok).toBe(false)
    expect(pr(PR218, { freeze: ON }).ok).toBe(true)
    expect(pr(['docs/learn/x.md', 'src/content/learn/x.ts', 'src/ui-next/spill/spill.test.tsx'], { freeze: ON }).ok).toBe(true)
    expect(pr(['src/ui-next/spillover/a.ts', 'src/ui-next/home/a.tsx'], { freeze: ON }).ok).toBe(true)
  })

  it('표식 파일: 저장소 값은 동결 해제(RENDER_FREEZE=0)·preview 잠금은 형식만 검사, 주석·빈 파일 처리', () => {
    const repoFile = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../..', FREEZE_FILE), 'utf8')
    const repo = parseFreeze(repoFile)
    expect(repo.renderFreeze).toBe(false)
    // previewLock만 형식 검사(잠금·해제 PR마다 값이 바뀐다): '0' · 7~40자 소문자 hex SHA · 브랜치 이름
    const lockOk = (v) => v === '0' || /^[0-9a-f]{7,40}$/.test(v) || (/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(v) && !v.includes('..') && !v.endsWith('/') && !v.endsWith('.lock'))
    expect(lockOk(repo.previewLock), `PREVIEW_LOCK=${repo.previewLock}`).toBe(true)
    for (const bad of ['', 'abc!', 'a b', '../x', 'x..y', '-x', 'x/', 'x.lock']) expect(lockOk(bad), bad).toBe(false) // 오답 검사
    for (const good of ['0', 'abcdef1', '891b236eb7da5b3df6c6963c5985792fffe760dd', 'card/186-level-2-8']) expect(lockOk(good), good).toBe(true)
    expect(parseFreeze('')).toEqual({ renderFreeze: false, previewLock: '' })
    expect(parseFreeze('# RENDER_FREEZE=1\nRENDER_FREEZE=0\n').renderFreeze).toBe(false)
    expect(parseFreeze('RENDER_FREEZE = 1 \nPREVIEW_LOCK=card/186-level-2-8').previewLock).toBe('card/186-level-2-8')
    // 줄 끝 주석 허용 — '1 # on'이 꺼짐으로 읽히면 안 된다
    expect(parseFreeze('RENDER_FREEZE=1 # 12-04 대리 시작\nPREVIEW_LOCK=abcdef1  # #218')).toEqual({ renderFreeze: true, previewLock: 'abcdef1' })
    expect(renderExceptions('render-exception: Zero-Pixel\nrender-exception: bugfix')).toEqual(new Set(['zero-pixel', 'bugfix']))
  })

  it('preview 잠금: 0·빈 값 통과, 1 전부 막음, 잠긴 브랜치·SHA만 통과', () => {
    const at = (lock, ref = 'refs/heads/main', sha = 'abcdef1234567890') => previewLockDecision({ lock, ref, sha }).ok
    expect(at('')).toBe(true)
    expect(at('0')).toBe(true)
    expect(at('1')).toBe(false)
    expect(at('card/186-level-2-8', 'refs/heads/card/186-level-2-8')).toBe(true)
    expect(at('card/186-level-2-8')).toBe(false)
    expect(at('abcdef1')).toBe(true)
    expect(at('abcdef2')).toBe(false)
    expect(at('abc')).toBe(false) // 7자 미만 SHA는 SHA로 보지 않는다
  })
})

describe('pr-guard: blind-paths(#321 1부, D-1209-14·15)', () => {
  // 가상 PR로 판정한다. 파일 이름은 지어낸 것이다(실제 레벨 이름을 쓰지 않는다).
  const LOCK = { renderFreeze: false, previewLock: '1a8c00ba01d89f83739d11cb3490493914097a1d' }
  const WL = ['src/lib/spill/levels/w2/index.ts', 'src/lib/spill/levels/w2/sample-next.ts', 'src/lib/spill/levels/difficulty.json']
  const bp = (files, { freeze = LOCK, lockDiff, whitelist = WL } = {}) => blindPathsDecision({ files, freeze, lockDiff, whitelist })

  it('① D-1208-03 경로(src/lib/spill·src/ui-next·src/components)를 바꾼 PR은 실패(테스트 파일·이전 이름 포함)', () => {
    expect(BLIND_STATUS_CONTEXT).toBe('pr-guard/blind-paths')
    for (const f of ['src/ui-next/spill/SpillHud.tsx', 'src/components/spill/DailySpill.tsx', 'src/lib/spill/play/controller.ts', 'src/lib/spill/play/controller.test.ts', 'src/ui-next/home/home.css']) {
      const d = bp([f], { lockDiff: [f] })
      expect(d.ok, f).toBe(false)
      expect(d.hits, f).toEqual([f])
    }
    // 이름을 바꿔 경로 밖으로 빼도 이전 이름으로 잡는다
    expect(bp([{ filename: 'src/lib/moved.ts', previous_filename: 'src/ui-next/spill/goalLine.ts' }], { lockDiff: ['src/ui-next/spill/goalLine.ts'] }).ok).toBe(false)
    // 열린 대기 PR 모양(SpillHud·spill.css / DailySpill·DailyStart / controller) — LOCK 대비 diff가 화이트리스트 밖이다
    const pr314 = ['package.json', 'src/ui-next/spill/SpillHud.tsx', 'src/ui-next/spill/spill.css']
    expect(bp(pr314, { lockDiff: ['src/ui-next/spill/SpillHud.tsx', 'src/ui-next/spill/spill.css', ...WL] }).ok).toBe(false)
    // LOCK 대비 diff를 못 구했으면(undefined) 통과시키지 않는다(fail-closed)
    expect(bp(['src/ui-next/spill/a.ts']).ok).toBe(false)
  })

  it('② 경로 밖 PR은 통과, src/app·public은 막지 않고 보고만 한다', () => {
    const d = bp(['scripts/checks/pr-guard.mjs', 'docs/x.md', 'src/app/play/[id]/page.tsx', 'public/ui-next/levels/levels.json', 'src/content/level-notes.ts'])
    expect(d.ok).toBe(true)
    expect(d.hits).toEqual([])
    expect(d.report).toEqual(['public/ui-next/levels/levels.json', 'src/app/play/[id]/page.tsx'])
    expect(d.why).toMatch(/보고/)
    // 비슷한 이름은 경로가 아니다(접두 일치는 폴더 경계까지)
    expect(bp(['src/lib/spillover/a.ts', 'src/ui-nextgen/a.ts', 'src/componentsx/a.ts', 'src/lib/games/registry.ts']).ok).toBe(true)
  })

  it('③ 출시 PR: LOCK 대비 병합 diff가 #262 몫 레벨 데이터 화이트리스트 안이면 통과', () => {
    const files = ['src/lib/spill/levels/w2/index.ts', 'src/lib/spill/client/cause.ts', 'public/ui-next/levels/2-x.png']
    const d = bp(files, { lockDiff: ['src/lib/spill/levels/difficulty.json', 'src/lib/spill/levels/w2/sample-next.ts'] })
    expect(d.ok).toBe(true)
    expect(d.why).toMatch(/출시/)
    expect(bp(files, { lockDiff: [] }).ok).toBe(true) // LOCK과 경로가 같으면 diff 0
  })

  it('④ 화이트리스트 밖 1파일이라도 있으면 실패하고, 그 파일을 이유에 적는다', () => {
    const d = bp(['src/lib/spill/levels/w2/index.ts'], { lockDiff: [...WL, 'src/lib/spill/client/cause.ts'] })
    expect(d.ok).toBe(false)
    expect(d.outside).toEqual(['src/lib/spill/client/cause.ts'])
    // 상태 설명(description)에는 파일 이름을 적지 않고 개수만 적는다(#331 리뷰 제안) — 파일은 outside·로그로 본다
    expect(d.why).toMatch(/화이트리스트 밖 1개/)
    expect(d.why).not.toMatch(/cause|src\//)
    // 화이트리스트가 비어 있으면(못 구함) diff 0인 PR만 통과
    expect(bp(['src/ui-next/a.ts'], { lockDiff: ['src/ui-next/a.ts'], whitelist: [] }).ok).toBe(false)
  })

  it('PREVIEW_LOCK이 SHA가 아니면(0·1·브랜치·빈 값) blind-paths는 꺼짐(통과)', () => {
    for (const previewLock of ['', '0', '1', 'card/186-level-2-8', 'abc']) {
      expect(bp(['src/ui-next/spill/spill.css'], { freeze: { renderFreeze: false, previewLock } }).ok, previewLock).toBe(true)
    }
    expect(bp(['src/ui-next/spill/spill.css'], { freeze: { renderFreeze: false, previewLock: 'ABCDEF1' }, lockDiff: ['src/ui-next/spill/spill.css'] }).ok).toBe(false)
  })

  it('트리 diff: git diff <A> <B> --name-only와 같다(추가·삭제·내용·모드), 경로 밖은 뺀다', () => {
    const t = (o) => Object.entries(o).map(([p, sha]) => ({ path: p, sha, mode: '100644', type: 'blob' }))
    const A = t({ 'src/ui-next/a.ts': '1', 'src/ui-next/b.ts': '2', 'src/lib/spill/c.ts': '3', 'src/app/x.tsx': '9', 'src/ui-next/d': 'tree' })
    const B = t({ 'src/ui-next/a.ts': '1', 'src/lib/spill/c.ts': '4', 'src/components/new.tsx': '5', 'src/app/x.tsx': '8' })
    B.push({ path: 'src/ui-next/e', sha: 'x', mode: '040000', type: 'tree' })
    expect(treeDiffPaths(A, B)).toEqual(['src/components/new.tsx', 'src/lib/spill/c.ts', 'src/ui-next/b.ts', 'src/ui-next/d'])
    const M = [{ path: 'src/ui-next/a.ts', sha: '1', mode: '100755', type: 'blob' }]
    expect(treeDiffPaths(t({ 'src/ui-next/a.ts': '1' }), M)).toEqual(['src/ui-next/a.ts'])
    expect(treeDiffPaths(A, A)).toEqual([])
  })

  it('화이트리스트 = #262 몫 파일 중 src/lib/spill/levels/ 아래만(비레벨 cause 3파일·경로 밖은 뺀다)', () => {
    const share = ['public/ui-next/levels/levels.json', 'src/content/level-notes.ts', 'src/lib/spill/client/cause.ts', 'src/lib/spill/client/cause.test.ts',
      'src/lib/spill/play/cause.test.ts', 'src/lib/spill/levels/difficulty.json', 'src/lib/spill/levels/w2/sample-next.ts', 'src/lib/spill/levels/levels.test.ts']
    expect(releaseWhitelist(share)).toEqual(['src/lib/spill/levels/difficulty.json', 'src/lib/spill/levels/levels.test.ts', 'src/lib/spill/levels/w2/sample-next.ts'])
  })
})

describe('pr-guard: 출시 PR 테스트 되돌림 좁은 예외·병합 커밋 parents[0]=base(#333, D-1209-16)', () => {
  // 가상 이름이다(실제 레벨·파일 이름을 쓰지 않는다). share = '#262 몫'(그 PR이 바꾼 파일 전부), BASE = RELEASE_SHARE.base 트리.
  const LOCK = { renderFreeze: false, previewLock: '1a8c00ba01d89f83739d11cb3490493914097a1d' }
  const LV = ['src/lib/spill/levels/w2/a.ts', 'src/lib/spill/levels/w2/b.ts', 'src/lib/spill/levels/difficulty.json']
  const REVERT = 'src/lib/spill/play/k.test.ts' // #262가 바꾼 테스트 — 출시 트리에서는 base판으로 되돌린다
  const SHARE = [...LV, REVERT, 'src/lib/spill/client/c.ts', 'src/lib/spill/client/c.test.ts', 'src/lib/spill/play/k.test.data.ts', 'src/content/notes.ts']
  const t = (o, mode = '100644') => Object.entries(o).map(([p, sha]) => ({ path: p, sha, mode, type: 'blob' }))
  const BASE = t({ [REVERT]: 'b0', 'src/lib/spill/client/c.ts': 'c0', 'src/lib/spill/client/c.test.ts': 'ct0', 'src/lib/spill/play/k.test.data.ts': 'kd0', 'src/lib/spill/play/other.test.ts': 'o0', 'src/ui-next/spill/x.test.tsx': 'x0' })
  const ex = (lockDiff, merge, { share = SHARE, baseTree = BASE, mode } = {}) => releaseTestExempt(lockDiff, { share, mergeTree: t(merge, mode), baseTree })
  /** 출시 PR 모양: 레벨 데이터(화이트리스트) + 되돌린 테스트 1개. merge = 출시 병합 트리의 해당 파일 blob */
  const decide = (lockDiff, merge, opts) => blindPathsDecision({
    files: ['src/lib/spill/levels/w2/a.ts', 'src/lib/spill/client/c.ts'], freeze: LOCK, lockDiff,
    whitelist: releaseWhitelist(SHARE), testExempt: ex(lockDiff, merge, opts),
  })
  const release = [...LV, REVERT]

  it('고정값: 예외의 기준 blob은 #218 head(891b236)판이다', () => {
    expect(RELEASE_SHARE.base).toBe('891b236eb7da5b3df6c6963c5985792fffe760dd')
  })

  it('정상 출시 묶음(레벨 데이터 + #262 몫 테스트가 891b236판 blob)은 통과, 설명은 개수만', () => {
    expect(ex(release, { [REVERT]: 'b0' })).toEqual([REVERT])
    const d = decide(release, { [REVERT]: 'b0' })
    expect(d.ok).toBe(true)
    expect(d.outside).toEqual([])
    expect(d.why).toMatch(/출시 PR 예외/)
    expect(d.why).toMatch(/레벨 데이터 3개/)
    expect(d.why).toMatch(/891b236판 테스트 1개/)
    expect(d.why).not.toMatch(/src\/|k\.test/)
  })

  it('① 같은 테스트 파일이 다른 blob(또는 다른 mode·삭제)이면 실패', () => {
    for (const merge of [{ [REVERT]: 'b1' }, {}]) {
      const d = decide(release, merge)
      expect(d.ok, JSON.stringify(merge)).toBe(false)
      expect(d.outside).toEqual([REVERT])
    }
    expect(decide(release, { [REVERT]: 'b0' }, { mode: '100755' }).ok).toBe(false)
    // 기준 트리에 그 파일이 없으면(둘 다 없음 = 같음으로 보지 않는다) 실패
    expect(decide(release, {}, { baseTree: [] }).ok).toBe(false)
  })

  it('② #262 몫이지만 테스트 파일이 아니면 blob이 891b236판과 같아도 실패(비테스트·x.test.data.ts)', () => {
    for (const f of ['src/lib/spill/client/c.ts', 'src/lib/spill/play/k.test.data.ts']) {
      const merge = { [f]: f.endsWith('c.ts') ? 'c0' : 'kd0' }
      expect(ex([...LV, f], merge), f).toEqual([])
      const d = decide([...LV, f], merge)
      expect(d.ok, f).toBe(false)
      expect(d.outside, f).toEqual([f])
    }
  })

  it('③ #262 몫이 아닌 테스트 파일은 blob이 891b236판과 같아도 실패', () => {
    for (const f of ['src/lib/spill/play/other.test.ts', 'src/ui-next/spill/x.test.tsx']) {
      const merge = { [f]: f.includes('other') ? 'o0' : 'x0' }
      const d = decide([...LV, f], merge)
      expect(d.ok, f).toBe(false)
      expect(d.outside, f).toEqual([f])
    }
  })

  it('세 조건을 다 만족하는 파일만 뺀다 — 한 파일이라도 어긋나면 전체 실패', () => {
    const d = decide([...release, 'src/lib/spill/client/c.test.ts'], { [REVERT]: 'b0', 'src/lib/spill/client/c.test.ts': 'ct1' })
    expect(d.ok).toBe(false)
    expect(d.outside).toEqual(['src/lib/spill/client/c.test.ts'])
  })

  it('레벨 폴더 안이지만 #262 몫이 아닌 파일이 LOCK과 다르면 실패(#331 리뷰 제안, 단독 #218 모양) — 설명에는 이름 대신 개수', () => {
    const stray = 'src/lib/spill/levels/w2/zz.ts'
    const d = decide([...release, stray], { [REVERT]: 'b0' })
    expect(d.ok).toBe(false)
    expect(d.outside).toEqual([stray])
    expect(d.why).toMatch(/화이트리스트 밖 1개\(레벨 데이터 1개\)/)
    expect(d.why).not.toMatch(/levels\/|zz/)
  })

  it('기존 대기 PR(#314·#315·#278 모양)은 여전히 실패 — 그 PR의 테스트 파일은 #262 몫이 아니다', () => {
    const shapes = {
      314: ['src/ui-next/spill/SpillHud.tsx', 'src/ui-next/spill/headerChips.test.tsx', 'src/ui-next/spill/spill.css'],
      315: ['src/components/spill/DailySpill.tsx', 'src/ui-next/spill/DailyStart.tsx', 'src/ui-next/spill/goalLine.ts', 'src/ui-next/spill/spill.test.tsx'],
      278: ['src/lib/spill/play/controller.test.ts', 'src/lib/spill/play/controller.ts'],
    }
    for (const [n, files] of Object.entries(shapes)) {
      const lockDiff = [...files, ...LV]
      // 테스트 파일 blob이 기준 트리와 같다고 해도(최악) #262 몫이 아니라 빠지지 않는다
      const baseTree = t(Object.fromEntries(files.map((f) => [f, 's'])))
      const testExempt = releaseTestExempt(lockDiff, { share: SHARE, mergeTree: baseTree, baseTree })
      expect(testExempt, n).toEqual([])
      const d = blindPathsDecision({ files, freeze: LOCK, lockDiff, whitelist: releaseWhitelist(SHARE), testExempt })
      expect(d.ok, n).toBe(false)
      expect(d.outside, n).toEqual([...files].sort())
    }
  })

  it('예외 목록은 LOCK 대비 diff 안의 파일만 뺀다(diff 밖 경로를 넘겨도 통과시키지 않는다)', () => {
    const d = blindPathsDecision({ files: ['src/ui-next/a.ts'], freeze: LOCK, lockDiff: ['src/ui-next/a.ts'], whitelist: [], testExempt: [REVERT] })
    expect(d.ok).toBe(false)
  })

  describe('mergeCommit: 병합 커밋이 최신 head·최신 base 기준일 때만 판정한다', () => {
    const HEAD = 'h'.repeat(40)
    const MAIN = 'a'.repeat(40)
    const OLD = 'o'.repeat(40)
    /** 가짜 GitHub API. steps[i] = i번째 읽기의 {merge, parents, baseHead, mergeable} */
    const fake = (steps) => {
      let i = -1
      const calls = []
      const cur = () => steps[Math.min(i, steps.length - 1)]
      const api = (p) => {
        calls.push(p)
        if (p === 'pulls/7') { i++; return { merge_commit_sha: cur().merge, mergeable: cur().mergeable ?? true, head: { sha: HEAD }, base: { ref: 'main' } } }
        if (p === 'git/ref/heads/main') return { object: { sha: cur().baseHead ?? MAIN } }
        if (p.startsWith('git/commits/')) return { parents: cur().parents.map((sha) => ({ sha })) }
        throw new Error(`unexpected ${p}`)
      }
      let slept = 0
      return { api, calls, sleep: () => { slept++ }, slept: () => slept }
    }
    const run = (steps, head = HEAD) => {
      const f = fake(steps)
      let out
      let err
      try { out = mergeCommit(7, head, { api: f.api, sleep: f.sleep, tries: 3 }) } catch (e) { err = e }
      return { out, err, slept: f.slept(), calls: f.calls }
    }

    it('parents = [현재 base head, PR head]이면 그 병합 커밋', () => {
      const r = run([{ merge: 'm1', parents: [MAIN, HEAD] }])
      expect(r.err).toBeUndefined()
      expect(r.out).toBe('m1')
      expect(r.slept).toBe(0)
    })

    it('④ parents[0]이 현재 main head가 아니면(옛 병합 커밋) 기다렸다 다시 읽고, 끝까지 다르면 판정하지 않는다(던짐)', () => {
      const r = run([{ merge: 'm0', parents: [OLD, HEAD] }])
      expect(r.out).toBeUndefined()
      expect(r.err?.message).toMatch(/base main/)
      expect(r.err?.message).toMatch(/다시 판정/)
      expect(r.slept).toBe(2)
    })

    it('재시도 중 GitHub가 병합 커밋을 다시 계산하면 새 커밋으로 판정한다', () => {
      const r = run([{ merge: 'm0', parents: [OLD, HEAD] }, { merge: 'm1', parents: [MAIN, HEAD] }])
      expect(r.out).toBe('m1')
      expect(r.slept).toBe(1)
    })

    it('parents[1]이 head가 아니거나, 충돌(mergeable=false)·병합 커밋 없음이면 던진다', () => {
      expect(run([{ merge: 'm1', parents: [MAIN, OLD] }]).err?.message).toMatch(/head/)
      expect(run([{ merge: 'm1', parents: [MAIN, HEAD], mergeable: false }]).err?.message).toMatch(/충돌/)
      expect(run([{ merge: null, parents: [] }]).err?.message).toMatch(/병합 커밋이 없다/)
    })

    it('base가 판정 도중 움직이면(같은 parents인데 main head가 바뀜) 통과시키지 않는다', () => {
      expect(run([{ merge: 'm1', parents: [MAIN, HEAD], baseHead: OLD }]).err).toBeDefined()
    })
  })
})

// ---------- check:thin(D-1202-09 #205): 얇은 페이지 검사가 '실패해야 할 때 실패'하는지 ----------
import { LIMITS as THIN, W1_FLOOR, analyze, countTag, htmlPathFor, jaccard, mainText, shingles, words } from './thin.mjs'

const lorem = (seed, n) => Array.from({ length: n }, (_, i) => `w${seed}x${i}`).join(' ')
const page = (body, { main = 1, h1 = 1 } = {}) =>
  `<html><body><header><a>Menu</a></header>${'<h1>T</h1>'.repeat(h1)}${main ? `<main>${body}</main>`.repeat(main) : body}<script>var x="<main>"</script></body></html>`
const okSite = (extra = []) => [
  { path: '/', html: page(lorem('home', 400)) },
  { path: '/play/1-1', html: page(lorem('a', 320)) },
  { path: '/play/1-2', html: page(lorem('b', 320)) },
  ...extra,
]

describe('check:thin', () => {
  it('URL → out/ HTML 경로', () => {
    expect(htmlPathFor('https://sandlab.app')).toBe('index.html')
    expect(htmlPathFor('https://sandlab.app/play/2-6')).toBe('play/2-6.html')
    expect(htmlPathFor('https://sandlab.app/learn/')).toBe('learn.html')
  })
  it('태그 세기: <main class>는 세고 <mainx>·스크립트 안 문자열은 analyze가 빼고 센다', () => {
    expect(countTag('<main class="a"></main><mainx>', 'main')).toBe(1)
    expect(analyze(okSite()).failures).toEqual([])
  })
  it('단어는 <main> 안만(헤더 메뉴·스크립트 제외), 구두점만인 토큰은 빼고', () => {
    const t = mainText(page('Hello, world — 3 cells · ok'))
    expect(words(t)).toEqual(['hello', 'world', '3', 'cells', 'ok'])
  })
  it('<main> 0개·2개, <h1> 0개·2개면 실패', () => {
    for (const opt of [{ main: 0 }, { main: 2 }, { h1: 0 }, { h1: 2 }]) {
      const r = analyze(okSite([{ path: '/daily', html: page(lorem('d', 400), opt) }]))
      expect(r.failures.some((f) => f.startsWith('/daily:')), JSON.stringify(opt)).toBe(true)
    }
  })
  it(`300단어 미만이 ${THIN.maxThin}쪽이면 통과, ${THIN.maxThin + 1}쪽이면 실패(contact·terms 제외)`, () => {
    const thin = (k) => Array.from({ length: k }, (_, i) => ({ path: `/t${i}`, html: page(lorem(`t${i}`, 120)) }))
    const exempt = [{ path: '/contact', html: page('short') }, { path: '/terms', html: page('short') }]
    expect(analyze(okSite([...thin(THIN.maxThin), ...exempt])).failures).toEqual([])
    expect(analyze(okSite(thin(THIN.maxThin + 1))).failures.join()).toMatch(/300단어 미만 4쪽/)
  })
  it(`W1 레벨 화면(/play/1-<n>) <main> ${THIN.w1Min}단어 미만이면 실패, 다른 월드·공략은 대상 아님(#227 단언 7)`, () => {
    expect(analyze(okSite([{ path: '/play/1-3', html: page(lorem('c', THIN.w1Min)) }])).failures).toEqual([])
    const r = analyze(okSite([{ path: '/play/1-3', html: page(lorem('c', THIN.w1Min - 1)) }]))
    expect(r.failures.join()).toMatch(/\/play\/1-3: W1 레벨 <main> 319단어/)
    const other = analyze(okSite([{ path: '/play/2-3', html: page(lorem('e', 310)) }, { path: '/play/1-3/guide', html: page(lorem('f', 310)) }]))
    expect(other.failures).toEqual([])
    // 래칫(12-03 1-6 319·1-10 317)은 #227 PR3에서 320을 채워 지웠다 — 이제 1-6·1-10도 320 미만이면 실패
    expect(Object.keys(W1_FLOOR)).toEqual([])
    expect(analyze(okSite([{ path: '/play/1-6', html: page(lorem('g', 319)) }])).failures.join()).toMatch(/1-6: W1 레벨 <main> 319단어 < 320/)
    expect(analyze(okSite([{ path: '/play/1-10', html: page(lorem('h', 319)) }])).failures.join()).toMatch(/1-10: W1 레벨 <main> 319단어 < 320/)
  })
  it('홈 350단어 미만이면 실패', () => {
    const r = analyze([{ path: '/', html: page(lorem('h', 340)) }])
    expect(r.failures.join()).toMatch(/홈 340단어/)
  })
  it('레벨 화면 쌍 Jaccard >0.35 실패, >0.30 경고, 공략(/guide)은 비교하지 않는다', () => {
    const shared = lorem('s', 200)
    const lvl = (id, own) => ({ path: `/play/${id}`, html: page(`${shared} ${lorem(id, own)}`) })
    // 공통 196 shingle + 고유 → 고유가 적을수록 Jaccard가 높다
    const hi = analyze([{ path: '/', html: page(lorem('home', 400)) }, lvl('x-1', 100), lvl('x-2', 100)])
    expect(hi.failures.join()).toMatch(/Jaccard/)
    const mid = analyze([{ path: '/', html: page(lorem('home', 400)) }, lvl('y-1', 195), lvl('y-2', 195)])
    expect(mid.failures).toEqual([])
    expect(mid.warnings.join()).toMatch(/Jaccard/)
    const guide = analyze([{ path: '/', html: page(lorem('home', 400)) }, lvl('z-1', 10), { path: '/play/z-1/guide', html: page(`${shared} ${lorem('g', 10)}`) }])
    expect(guide.pairs).toEqual([])
  })
  it('shingle·Jaccard 기본 성질', () => {
    const a = shingles(words('a b c d e f'))
    expect(a.size).toBe(2)
    expect(jaccard(a, a)).toBe(1)
    expect(jaccard(a, shingles(words('v w x y z')))).toBe(0)
  })
})
