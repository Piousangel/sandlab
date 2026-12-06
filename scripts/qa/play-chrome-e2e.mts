#!/usr/bin/env -S npx tsx
/**
 * /play 크롬 정리 결정적 단언(카드 #227, D-1203-07 수락 기준 11개) — prod 빌드(out/, ui-next 셸)를 3폭으로 연다.
 *
 *   pnpm run build:prod && npx tsx scripts/qa/play-chrome-e2e.mts [--out <dir>] [--json r.json] [--shots <dir>] [--mutate board|header|scroll|words|dupbtn] [--quick]
 *
 * 390×844 DPR2(터치) · 1366×768 · 1440×900 × /play/1-1·1-3·2-5 × 준비(첫 화면)·실패(수 없이 Run)·클리어(1-1·1-3 dev 해답).
 * `/api/**`·분석·광고 요청은 route abort(서버도 /api를 404) — 라이브 분석 요청 0. 시계는 `page.clock`으로 고정 — goto 전에 install + pauseAt(fixClock)이라
 * 페이지 시간(rAF·타이머·Date)은 `runFor`로만 흐른다(#280: install만 하면 가짜 시계가 실시간으로 흘러 보드 그림이 찍을 때마다 달랐다).
 *
 * 단언마다 상태가 있다(아래 ASSERTIONS):
 *  - on    : 지금 켜져 있다. 틀리면 exit 1.
 *  - xfail : 기대 실패 — PR2(C: HUD·도구바·글자·버튼)·PR3(D: 레벨 카드·결과 판·사이드바)가 통과시킬 항목(PR3에서 [1+][2+][3+][5+][6][12+]을 켰다). 지금 값을 기록만 하고
 *            exit에 영향 없다. 통과하면 XPASS로 알린다 → 그 PR에서 `on`으로 바꾼다(한 번 켠 단언은 다시 끄지 않는다).
 *  - 다른 곳 : 이 스크립트 밖에서 도는 단언(vitest·하네스) — 목록에만 있다.
 *
 * --mutate 오답 검사(켜진 단언이 빨개야 정상, exit 1):
 *   board  = 데스크톱 진행 줄 +5px(CSS만 커짐 — 그린 높이 ≠ chrome.ts 예산) → [9] 진행 줄·도구 줄 = 예산
 *   header = 헤더 CSS 높이 60(chrome.ts 44·52 그대로) → [9] 보드 rect(보드가 아래로 밀림)
 *   scroll = html·body overflow-x:hidden + 보드 칸 뒤 2000px 띠(숨은 가로 스크롤) → [9] 가로 스크롤
 *   words  = 서버 HTML `<main>`의 <p>를 지움 → [7] W1 단어 수
 *   dupbtn = 헤더에 'Sound again' 버튼을 더함 → [4] 첫 단어 중복(PR2 — main은 #250 뒤 이미 초록이라 변이로 확인)
 *   keys   = window 캡처 단계에서 keydown 전파를 끊는다(노트 아래 배치의 Space·방향키 막기 처리기가 못 돈다) → [17] 키 스크롤
 * --expect side|below|fill: 이 빌드의 데스크톱 노트 배치(#227 PR3b, D-1203-13 — 기본 = NEXT_PUBLIC_PLAY_DESK 또는 deskLayout.ts 기본값).
 *   below·fill이면 [16] SEO·[17] 스크롤 위험을, fill이면 [18] 무대 채움을 켠다. PR3 빌드(6ba9ef2)에 기본값(fill)으로 돌리면 빨강 = 오답 검사.
 * --ref <dir>: 390 스크린숏 diff 0 기준 빌드 — [16] '390 diff 0'(PR3b가 390을 바꾸지 않음). 없으면 그 행은 건너뛴다.
 *   PR3b 단독이면 PR3 6ba9ef2 out, #227 스택이면 PR3b만 뺀 빌드(PR2 326426c ← PR3 6ba9ef2 병합) out — PR2의 390 트레이 변경(Run 폭 104)이 기준에도 있어야 한다(#280).
 * --det <n>: 결정성 검사만 — [16] 잡기를 같은 빌드(--out)로 n쌍(첫 화면·실패 각각) 찍어 raw 픽셀 차이가 모두 0인지 본다(#280). 다른 단언은 돌지 않는다.
 * --shots <dir>: 전후 캡처 6장면(① 1-3 첫 화면 ② 1-3 수 없이 Run 실패 ③ 2-5 수 없이 Run ④ 1-1 클리어 ⑤ 1-3 클리어 ⑥ 1-3 Dig 선택) × 3폭.
 *   같은 시계·같은 입력이라 빌드 둘을 찍어 픽셀을 비교할 수 있다(0픽셀 PR 증명·PR2·3 전후 캡처).
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
// @ts-expect-error — .mjs 도구(타입 없음)
import { ROOT, launch } from './lib/deps.mjs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { serve } from './lib/server.mjs'
// @ts-expect-error — .mjs 도구(타입 없음)
import { mainText, words, LIMITS as THIN, isW1Level, w1MinFor } from '../checks/thin.mjs'
import { LEVELS } from '../../src/lib/spill/levels'
import type { LevelDef } from '../../src/lib/spill/level/define'
import { deskLayout, type DeskLayout } from '../../src/ui-next/spill/deskLayout'

type State = 'on' | 'xfail' | 'elsewhere'
/**
 * 수락 기준(#227 코멘트 순서 + D-1203-09 추가). PR2·3은 여기 state만 바꾼다.
 * PR2(#227 C)는 [1]·[2]·[3]·[5]·[12]를 둘로 나눴다: 'HUD 범위'(.sl-sp-main에서 결과 판 .sl-rs·대화상자 제외 — PR2 파일 SpillHud.tsx·spill.css가 그리는 것)는 on,
 * '전체'(+ 사이드바 Field notes·결과 판 — PR3 파일)는 n에 '+'를 붙여 xfail로 남긴다(PR3이 켠다).
 */
/** [14] D-1203-11 ⑧: 무대 면 ≥ 뷰포트 55% · 첫 화면 L*≥85 면적 ≤45%(PR2 849976f 1366 77.8%·1440 65.4%) */
const STAGE_MIN = 0.55
const LIGHT_MAX = 0.45
/** [15] 보상 연출 상한 = --sl-t-reward-max */
const REWARD_MS = 900
/** [18] D-1203-13 ㉰: 무대 면 ≥ 뷰포트 88% · 첫 화면 L*≥85 ≤15% · L*≥95 점광원(16×16 칸이 전부 L*≥95) 0 */
const FILL_STAGE_MIN = 0.88
const FILL_LIGHT_MAX = 0.15
/** [16] PR3 빌드(6ba9ef2) 서버 HTML <main> 실측 — 단어 수(check:thin 계산식)·<details>·hidden 속성 수. 노트 배치는 CSS만이라 같아야 한다 */
const PR3_MAIN: Record<string, { words: number; details: number; hidden: number }> = {
  '1-1': { words: 350, details: 1, hidden: 1 },
  '1-3': { words: 339, details: 1, hidden: 1 },
  '2-5': { words: 541, details: 1, hidden: 1 },
}
/** [18] 레벨 카드 폭(D-1203-13: 왼쪽·오른쪽 짝 카드 같은 폭) */
const CARD_W: Record<string, number> = { '1366': 307, '1440': 264 }
export const ASSERTIONS: { n: string; state: State; title: string; pr?: string; where?: string }[] = [
  { n: '1', state: 'on', pr: 'PR2', title: 'HUD 범위: 보이는 글자 font-size 집합 ⊆ {12,14,17,24}, h1 ≥22' },
  { n: '1+', state: 'on', pr: 'PR3', title: '전체(<main> — 사이드바·결과 판 포함): 글자 ⊆ {12,14,17,24}' },
  { n: '1h', state: 'on', pr: 'PR2', title: '390 헤더 자식 bbox ⊆ 헤더 44(눈썹·h1 한 줄, D-1203-09 명세 정정)' },
  { n: '2', state: 'on', pr: 'PR2', title: 'HUD 범위: JetBrains 요소의 글자는 숫자 정규식만' },
  { n: '2+', state: 'on', pr: 'PR3', title: '전체: JetBrains 요소의 글자는 숫자 정규식만' },
  { n: '3', state: 'on', pr: 'PR2', title: 'HUD 범위: 버튼은 원형(w=h ≥44, r ≥h/2)이나 pill(w>h, r ≥h/2)뿐, box-shadow ≤1층' },
  { n: '3+', state: 'on', pr: 'PR3', title: '전체(결과 판 버튼 포함): 원형·pill뿐, box-shadow ≤1층' },
  { n: '4', state: 'on', pr: 'PR2', title: '보이는 버튼 접근 이름 첫 단어 중복 0(전체)' },
  { n: '5', state: 'on', pr: 'PR2', title: 'HUD 범위(준비·실패): .sl-sp-main 안 /\\bpar\\b/i 가시 노드 정확히 1' },
  { n: '5+', state: 'on', pr: 'PR3', title: '전체(클리어 결과 판 포함): .sl-sp-main 안 par 가시 노드 정확히 1' },
  { n: '6', state: 'on', pr: 'PR3', title: 'aside 문장 중복 0', where: 'vitest src/ui-next/play/asideDup.test.tsx(전 레벨) + 여기서 3판' },
  { n: '7', state: 'on', title: `W1 전 판 <main> ≥${THIN.w1Min}단어(1-6·1-10 바닥 319·317 + 320 모두 on, PR3)`, where: '여기 + check:thin(CI)' },
  // 12-03 main에서 이미 3폭 통과(결과 판 v3) — PR3(결과 판 정리)이 깨지 않게 지금 켠다
  { n: '8', state: 'on', title: '1-1 클리어: 별과 Next 1개가 보이고 Next의 elementFromPoint가 자기 자신' },
  { n: '9', state: 'on', title: '보드 rect 정확값·진행 줄/도구 줄 = 예산(준비·실패; 클리어는 변환 전 레이아웃 크기) + 숨은 가로 스크롤 0(전 상태)' },
  { n: '10', state: 'elsewhere', title: 'chrome.ts hudDims 표(390·360·375·414·1366·1440) 불변', where: 'vitest src/ui-next/spill/chrome.test.ts' },
  { n: '11', state: 'elsewhere', title: '하네스 계약 15/15', where: 'pnpm qa:blind:selftest · vitest scripts/qa/blind' },
  // D-1203-09 재질 정리(PR2 둘째 커밋)
  { n: '12', state: 'on', pr: 'PR2', title: 'HUD 범위: box-shadow ≤2층(보드 액자 .sl-sp-glass만 ≤3), border-radius 값 ≤5종' },
  { n: '12+', state: 'on', pr: 'PR3', title: '전체(결과 판 포함): box-shadow ≤2층, border-radius 값 ≤5종' },
  { n: '12i', state: 'on', pr: 'PR2', title: 'HUD 아이콘(svg) 렌더 높이 20 하나 + 스프라이트 아이콘 stroke 2·round' },
  // #218 리허설에서 발견(390 실패, 도구 2개 판의 Retry가 [286→391.4] — 1.4px 화면 밖). 코디네이터 지시로 PR2에 추가
  { n: '13', state: 'on', pr: 'PR2', title: '390 실패 화면: 보이는 버튼 rect ⊆ 뷰포트(1-1·1-3·2-5 + 도구 2개 판 1-5·2-8)' },
  // #227 PR3 — reviewer 3/3 공통 지적 ①('1366·1440이 웹 문서 + 작은 게임 창')·②('클리어 순간 연출 없음')를 숫자로
  { n: '14', state: 'on', pr: 'PR3', title: `데스크톱 첫 화면 = 게임 무대(D-1203-11 ⑧): 무대 면 ≥ 뷰포트 ${STAGE_MIN * 100}% · 첫 화면 L*≥85 픽셀 ≤ ${LIGHT_MAX * 100}% · 무대–사이드바 ≥24 · 카드 right ≤ 액자 left − 12 · 보드 조상 transform/filter/zoom/contain 0 · dashed 테 0 · 1440 L2·Hint 중복 0` },
  { n: '16', state: 'on', pr: 'PR3b', title: '노트 첫 화면 아래(D-1203-13 SEO 조건): 서버 <main> 단어 수 ≥ PR3·<details>·hidden 수 = PR3 · aside 보임(높이>0)·top ≥ 뷰포트 · aside 안 order≠0·display:contents 0 · 첫 화면 <a href="#field-notes"> → aside 안 대상 · h1·목표 첫 화면 · 390 스크린숏 diff 0(--ref)' },
  { n: '17', state: 'on', pr: 'PR3b', title: '스크롤 전환 위험(D-1203-13): 무대 하단 = 뷰포트 · 1366·1440 결과 판·실패 카드 ⊆ 뷰포트 · Space·방향키 scrollY 0 · Retry 뒤 scrollY 0 · Next 뒤 scrollY 0 · 앵커 뒤 포커스 노트 안 → Shift+Tab으로 나감 · 뒤로가기 복원 · 첫 화면 CLS 0' },
  { n: '18', state: 'on', pr: 'PR3b', title: `㉰ 무대 채움: 무대 면 ≥ ${FILL_STAGE_MIN * 100}% · L*≥85 ≤ ${FILL_LIGHT_MAX * 100}% · L*≥95 점광원 0 · 짝 카드 같은 폭(1366 307·1440 264)·같은 top · 헤더 띠 배경 합침(무대 top 0, 헤더 52 그대로)` },
  { n: '15', state: 'on', pr: 'PR3', title: `클리어 연출: 별이 하나씩 찍히고(판 등장 때 < 3) 판 등장 + ${REWARD_MS}ms 안에 3개·완료 · 액자 뒤 햇살 애니메이션 ≤ ${REWARD_MS}ms · 데스크톱 보드 조상 transform none · reduced-motion은 애니메이션 0` },
]
const STATE = new Map(ASSERTIONS.map((a) => [a.n, a.state]))
type N = string | number

const argv = process.argv.slice(2)
const opt = (k: string, d: string) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d)
const OUT = resolve(ROOT, opt('--out', 'out'))
const JSON_OUT = opt('--json', '')
const SHOTS = opt('--shots', '')
const MUTATE = opt('--mutate', '')
const QUICK = argv.includes('--quick')
const EXPECT: DeskLayout = deskLayout(opt('--expect', process.env.NEXT_PUBLIC_PLAY_DESK ?? ''))
const BELOW = EXPECT !== 'side'
const FILL = EXPECT === 'fill'
const REF = opt('--ref', '')
const DET = Number(opt('--det', '0'))
const BLOCK = /\/api\/|cdn-cgi\/(rum|beacon)|googlesyndication|googletagmanager|google-analytics|doubleclick|adtrafficquality/
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

interface View { name: string; viewport: { width: number; height: number }; deviceScaleFactor: number; isMobile?: boolean; hasTouch?: boolean; board: { x: number; y: number; w: number; h: number } }
/** 보드 rect 정확값(D-1203-07 12-03 실측 = boardSize.test 표) */
const VIEWS: View[] = [
  { name: '390', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, board: { x: 35, y: 120, w: 320, h: 480 } },
  { name: '1366', viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, board: { x: 363, y: 72, w: 320, h: 480 } },
  { name: '1440', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, board: { x: 320, y: 72, w: 480, h: 720 } },
]
const IDS = QUICK ? ['1-1'] : ['1-1', '1-3', '2-5']
const CLEAR_IDS = new Set(['1-1', '1-3'])
const level = (id: string) => (LEVELS as LevelDef[]).find((l) => l.id === id)!
/** 시계 고정(#280, D-1204-05 [16]): goto 전에 install + pauseAt — 이 뒤 페이지 시간은 runFor로만 흐른다(실시간 0). 같은 입력이면 같은 그림 */
const T0 = Date.parse('2026-12-03T00:00:00Z')
async function fixClock(page: any) {
  await page.clock.install({ time: T0 })
  await page.clock.pauseAt(T0 + 1000)
}
/**
 * 시계 진행 = 16ms 프레임 격자의 배수(올림). 가짜 rAF는 performance.now 16ms 격자에서 돌고, 문서마다 performance.now 시작 오프셋이 0~7ms 흔들린다(#280 실측).
 * 진행 길이가 격자 배수가 아니면 오프셋에 따라 프레임이 하나 더 돌아(보석 후광 맥동 위상이 바뀜) 같은 빌드 두 번이 달랐다(16장 중 2~3장). 배수면 프레임 수가 오프셋과 무관하다.
 */
const FRAME_MS = 16
const tick = (page: any, ms: number) => page.clock.runFor(Math.ceil(ms / FRAME_MS) * FRAME_MS)
/**
 * 픽셀 비교 캡처(#280): CSS 애니메이션·전환은 page.clock 밖(실시간)이라, 찍는 순간 합성기(compositor)에 걸려 있느냐에 따라
 * 끝 상태가 같아도 래스터가 1~16씩 달랐다(390 클리어 결과 판의 잃은 별 27px — 단독 재현 16장 중 6장, 실패 비네트 전체 화면 ±9).
 * 찍기 직전에 유한 애니메이션을 끝 상태 인라인 스타일로 굳히고(finish → commitStyles → cancel), 전환은 잠시 끈다(끝값 = 기본 스타일).
 * 찍은 뒤 인라인 스타일·끈 규칙을 되돌린다 — 다음 단계(측정·입력)는 그대로. 의사 요소 키프레임은 commitStyles가 안 돼 finish만 한다.
 */
async function snap(page: any, opt: Record<string, unknown>): Promise<Buffer> {
  await page.evaluate(() => {
    const saved: { el: Element; style: string | null }[] = []
    const st = document.createElement('style')
    st.setAttribute('data-e2e-still', '')
    st.textContent = '*,*::before,*::after{transition:none!important}'
    document.head.appendChild(st)
    for (const a of document.getAnimations()) {
      const ef = a.effect as KeyframeEffect | null
      if (!ef || ef.getTiming().iterations === Infinity || a instanceof CSSTransition) continue
      a.finish()
      const t = ef.target
      if (!t || ef.pseudoElement) continue
      if (!saved.some((x) => x.el === t)) saved.push({ el: t, style: t.getAttribute('style') })
      try {
        a.commitStyles()
        a.cancel()
      } catch {}
    }
    ;(window as any).__e2eStill = saved
  })
  const png: Buffer = await page.screenshot({ animations: 'disabled', caret: 'hide', ...opt })
  await page.evaluate(() => {
    for (const { el, style } of ((window as any).__e2eStill ?? []) as { el: Element; style: string | null }[]) {
      if (style === null) el.removeAttribute('style')
      else el.setAttribute('style', style)
    }
    document.querySelectorAll('style[data-e2e-still]').forEach((e) => e.remove())
  })
  return png
}

const MUT_CSS: Record<string, string> = {
  board: '.sl-spill[data-desk] .sl-sp-line{height:29px!important}',
  header: '.sl-sp-hdr{height:auto!important;min-height:60px!important}',
  scroll: 'html,body{overflow-x:hidden!important}.sl-sp-stage::after{content:"";position:absolute;left:0;top:0;width:2000px;height:1px}',
}
/** 스크립트 변이(오답 검사) */
const MUT_JS: Record<string, string> = {
  keys: "addEventListener('keydown', (e) => e.stopImmediatePropagation(), true)",
}

// ---------- 결과 모음 ----------
const results: { n: string; state: State; name: string; ok: boolean; detail: string }[] = []
const fails: string[] = []
const xpass = new Set<string>()
const xfailSeen = new Set<string>()
const check = (nn: N, name: string, ok: boolean, detail = '', force?: State) => {
  const n = String(nn)
  const state = force ?? STATE.get(n) ?? 'on'
  results.push({ n, state, name, ok, detail })
  const tag = ok ? (state === 'xfail' ? 'XPASS' : 'OK   ') : state === 'xfail' ? 'xfail' : 'FAIL '
  console.log(`${tag} [${n}] ${name}${detail ? ' — ' + detail : ''}`)
  if (state === 'xfail') (ok ? xpass : xfailSeen).add(n)
  if (!ok && state !== 'xfail') fails.push(`[${n}] ${name} ${detail}`)
}

// ---------- 7: W1 <main> 단어 수(서버 HTML — 브라우저 없이) ----------
const w1 = readdirSync(join(OUT, 'play'))
  .filter((f) => /^1-\d+\.html$/.test(f))
  .map((f) => `/play/${f.replace(/\.html$/, '')}`)
  .filter((p) => isW1Level(p))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
check(7, `W1 레벨 HTML ${w1.length}개 찾음`, w1.length >= 9, w1.join(' '))
for (const p of w1) {
  let html = readFileSync(join(OUT, `${p.slice(1)}.html`), 'utf8')
  if (MUTATE === 'words') html = html.replace(/<p[\s>][\s\S]*?<\/p>/g, '')
  const n = (words(mainText(html)) as string[]).length
  const floor: number = w1MinFor(p)
  // 12-03 main에서 이미 320 미만인 판(thin.mjs W1_FLOOR)은 바닥(래칫), 그리고 320 — PR3(About 요약 'Your goal:' 문장)에서 켰다
  check(7, `${p} <main> ≥${floor}단어`, n >= floor, `${n}`)
  if (floor < THIN.w1Min) check(7, `${p} <main> ≥${THIN.w1Min}단어(PR3)`, n >= THIN.w1Min, `${n}`)
}

// ---------- 16: 서버 HTML <main>(노트 배치는 CSS만 — 단어·details·hidden 그대로) ----------
if (BELOW)
  for (const id of IDS) {
    const html = readFileSync(join(OUT, `play/${id}.html`), 'utf8')
    const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? ''
    const n = (words(mainText(html)) as string[]).length
    const det = (main.match(/<details/g) ?? []).length
    const hid = (main.match(/\shidden(=|\s|>)/g) ?? []).length
    const b = PR3_MAIN[id]
    check(16, `/play/${id} 서버 <main> 단어 ${n} ≥ PR3 ${b.words} · details ${det} = ${b.details} · hidden ${hid} = ${b.hidden}`, n >= b.words && det === b.details && hid === b.hidden)
  }

const srv = await serve(OUT, 0, { api: 'none' })
const BASE: string = srv.base
const browser = await launch()
console.log(`base ${BASE} (out ${OUT}) expect ${EXPECT}${MUTATE ? ` [mutate ${MUTATE}]` : ''}`)

async function open(view: View, path: string, cls = false) {
  const { name: _n, board: _b, ...ctxOpt } = view
  const ctx = await browser.newContext(ctxOpt)
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => r.abort())
  // tsx(esbuild keepNames)가 evaluate 함수에 __name(...)을 끼워 넣는다 — 페이지에 같은 이름을 둔다
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('spill.v1.sound', '0')
    } catch {}
  })
  if (MUT_JS[MUTATE]) await ctx.addInitScript({ content: MUT_JS[MUTATE] })
  if (MUT_CSS[MUTATE]) {
    await ctx.addInitScript((c: string) => {
      addEventListener('DOMContentLoaded', () => {
        const s = document.createElement('style')
        s.textContent = c
        document.head.appendChild(s)
      })
    }, MUT_CSS[MUTATE])
  }
  // [17] 첫 화면 CLS — 로드 처음부터 layout-shift 합(입력 직후 제외)
  if (cls)
    await ctx.addInitScript(() => {
      ;(window as any).__cls = 0
      try {
        new PerformanceObserver((l) => {
          for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).__cls += e.value
        }).observe({ type: 'layout-shift', buffered: true })
      } catch {}
    })
  const page = await ctx.newPage()
  await fixClock(page)
  await page.goto(BASE + path, { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await tick(page, 3000)
  // [4] 오답 검사: 헤더에 'Sound'로 시작하는 보이는 버튼을 하나 더(main은 #250 뒤 이미 중복 0이라 이 변이로 빨간지 본다)
  if (MUTATE === 'dupbtn')
    await page.evaluate(() => {
      const b = document.createElement('button')
      b.setAttribute('aria-label', 'Sound again')
      b.textContent = '♪'
      document.querySelector('.sl-sp-hdr')?.appendChild(b)
    })
  return { ctx, page }
}

async function until(page: any, fn: string, step = 500, max = 120_000) {
  for (let t = 0; t < max; t += step) {
    if (await page.evaluate(fn)) return true
    await tick(page, step)
  }
  return false
}
const runLabel = `document.querySelector('[data-spill-run]')?.innerText.trim()`
const clearedJs = `!!document.querySelector('.sl-spill [data-state="clear"]') || ${runLabel} === 'Next' || !!document.querySelector('[role=dialog]')`

/** dev 해답의 dig·line을 마우스 끌기로 놓는다(message-line-e2e와 같은 방식) */
async function playDev(page: any, def: LevelDef) {
  const ov = page.locator('[data-spill-board] canvas').last()
  const q = await ov.boundingBox()
  const px = (tx: number, ty: number) => [q.x + ((tx + 0.5) / 40) * q.width, q.y + ((ty + 0.5) / 60) * q.height]
  for (const a of (def.dev ?? []).filter((x) => x[1] === 'dig' || x[1] === 'line')) {
    const [ax, ay] = px(a[2] as number, a[3] as number)
    const [bx, by] = px(a[4] as number, a[5] as number)
    await page.mouse.move(ax, ay)
    await page.mouse.down()
    for (let i = 1; i <= 8; i++) await page.mouse.move(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)
    await page.mouse.up()
    await tick(page, 200)
  }
}

/** 한 상태의 원자료 — 단언은 이 값으로만 판정한다(PR2·3 전후 비교용으로 JSON에 그대로 남긴다) */
async function measure(page: any) {
  return page.evaluate(() => {
    const scope = (document.querySelector('main') ?? document.body) as HTMLElement
    const vis = (el: Element) => {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) return false
      if (typeof (el as any).checkVisibility === 'function' && !(el as any).checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false
      return !el.closest('[hidden],[inert],[aria-hidden="true"]')
    }
    // 눈에 보이는가(PR2 HUD 범위 행) — aria-hidden 장식(눈썹·아이콘)도 화면에 그려지면 센다
    const seen = (el: Element) => {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) return false
      if (typeof (el as any).checkVisibility === 'function' && !(el as any).checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false
      return !el.closest('[hidden],[inert]')
    }
    // HUD 범위(PR2): .sl-sp-main 안에서 결과 판(.sl-rs)·대화상자 밖 — SpillHud.tsx·spill.css가 그리는 것
    const spMain = document.querySelector('.sl-sp-main')
    const inHud = (el: Element) => !!spMain?.contains(el) && !el.closest('.sl-rs, [role=dialog]')
    // 1·2·5: 보이는 글자 노드
    const sizes: Record<string, number> = {}
    const mono: string[] = []
    const par: string[] = []
    const hudSizes: Record<string, number> = {}
    const hudMono: string[] = []
    const hudPar: string[] = []
    const walk = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      const t = walk.currentNode as Text
      const el = t.parentElement
      const txt = (t.textContent ?? '').trim()
      if (!el || !txt || !seen(el)) continue
      const aria = vis(el)
      const rg = document.createRange()
      rg.selectNodeContents(t)
      const rr = rg.getBoundingClientRect()
      if (rr.width === 0 || rr.height === 0) continue
      const cs = getComputedStyle(el)
      const fs = String(Math.round(parseFloat(cs.fontSize) * 100) / 100)
      const isMono = /JetBrains/i.test(cs.fontFamily.split(',')[0])
      if (aria) {
        sizes[fs] = (sizes[fs] ?? 0) + 1
        if (isMono) mono.push(txt)
        if (spMain?.contains(el) && /\bpar\b/i.test(txt)) par.push(txt)
      }
      if (inHud(el)) {
        hudSizes[fs] = (hudSizes[fs] ?? 0) + 1
        if (isMono) hudMono.push(txt)
        if (/\bpar\b/i.test(txt)) hudPar.push(txt)
      }
    }
    // 12: 그림자 층·모서리 값(HUD 범위 / 전체 .sl-sp-main) — 보이는 요소만, 0 모서리는 세지 않는다
    const layers = (v: string) => (v === 'none' ? 0 : v.split(/,(?![^(]*\))/).length)
    const shadowBad: string[] = []
    const hudShadowBad: string[] = []
    const radii = new Set<string>()
    const hudRadii = new Set<string>()
    for (const el of spMain ? [spMain, ...spMain.querySelectorAll('*')] : []) {
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue
      if (!seen(el)) continue
      const cs = getComputedStyle(el)
      const n = layers(cs.boxShadow)
      const cap = (el as HTMLElement).classList?.contains('sl-sp-glass') ? 3 : 2
      const cls = `${el.tagName.toLowerCase()}.${String((el as HTMLElement).className?.baseVal ?? (el as HTMLElement).className ?? '').split(' ')[0]}`
      if (n > cap) {
        shadowBad.push(`${cls} ${n}`)
        if (inHud(el)) hudShadowBad.push(`${cls} ${n}`)
      }
      for (const v of [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius]) {
        if (parseFloat(v) === 0) continue
        radii.add(v)
        if (inHud(el)) hudRadii.add(v)
      }
    }
    // 12i: HUD 아이콘 — 크롬(헤더·목표 띠·트레이)의 보이는 svg 렌더 높이, <use> 스프라이트 획 굵기·끝. 보드 위 온보딩 손(overlay)은 크롬이 아니다
    const icons = [...(spMain?.querySelectorAll('.sl-sp-hdr svg, .sl-sp-strip svg, .sl-sp-tray svg') ?? [])].filter((e) => inHud(e) && seen(e))
    const iconBad = icons.map((e) => ({ c: String(e.getAttribute('class') ?? e.querySelector('use')?.getAttribute('href') ?? 'svg'), h: Math.round(e.getBoundingClientRect().height * 10) / 10 })).filter((x) => Math.abs(x.h - 20) > 0.5).map((x) => `${x.c} ${x.h}`)
    const strokeBad: string[] = []
    for (const u of icons.flatMap((e) => [...e.querySelectorAll('use')])) {
      const id = (u.getAttribute('href') ?? '').slice(1)
      const sym = id ? document.getElementById(id) : null
      for (const sh of sym ? [...sym.querySelectorAll('[stroke]')] : []) {
        if (sh.getAttribute('stroke-width') !== '2' || sh.getAttribute('stroke-linecap') !== 'round' || sh.getAttribute('stroke-linejoin') !== 'round') strokeBad.push(id)
      }
    }
    // 1h: 헤더 자식 bbox ⊆ 헤더
    const hdr = document.querySelector('.sl-sp-hdr')
    const hr = hdr?.getBoundingClientRect()
    // 제목 칸(눈썹·배지·h1)의 보이는 글자가 h1 한 줄 안에 — 눈썹을 h1 위에 쌓으면 빨강(D-1203-09 '눈썹을 h1과 같은 줄에')
    const h1r = document.querySelector('h1')?.getBoundingClientRect()
    const titleRow = [...document.querySelectorAll('.sl-sp-titles *')].filter((e) => seen(e) && e.children.length === 0 && (e.textContent ?? '').trim()).map((e) => [e, e.getBoundingClientRect()] as const).filter(([, r]) => !h1r || r.top < h1r.top - 0.5 || r.bottom > h1r.bottom + 0.5).map(([e, r]) => `'${(e.textContent ?? '').trim().slice(0, 20)}' ${r.top.toFixed(1)}~${r.bottom.toFixed(1)}`)
    const hdrOut = hdr && hr ? [...hdr.querySelectorAll('*')].filter((e) => seen(e) && !e.closest('[role=dialog]')).map((e) => [e, e.getBoundingClientRect()] as const).filter(([, r]) => r.top < hr.top - 0.5 || r.bottom > hr.bottom + 0.5).map(([e, r]) => `${e.tagName.toLowerCase()}.${String((e as HTMLElement).className?.baseVal ?? (e as HTMLElement).className ?? '').split(' ')[0]} ${r.top.toFixed(1)}~${r.bottom.toFixed(1)}`) : ['헤더 없음']
    const h1 = document.querySelector('h1')
    const h1Size = h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0
    // 3·4·8: 보이는 버튼
    // 버튼 = button·role=button + 버튼 모양 링크(결과 판 Next = a.sl-rs-go[data-rs-next])
    const btns = [...document.querySelectorAll('button, [role=button], a[data-rs-next]')].filter(vis).map((b) => {
      const r = b.getBoundingClientRect()
      const cs = getComputedStyle(b)
      const rad = (v: string) => (v.endsWith('%') ? (parseFloat(v) / 100) * Math.min(r.width, r.height) : parseFloat(v) || 0)
      const radius = Math.min(rad(cs.borderTopLeftRadius), rad(cs.borderTopRightRadius), rad(cs.borderBottomLeftRadius), rad(cs.borderBottomRightRadius))
      const shadow = cs.boxShadow === 'none' ? 0 : cs.boxShadow.split(/,(?![^(]*\))/).length
      const name = (b.getAttribute('aria-label') || (b as HTMLElement).innerText || '').trim().replace(/\s+/g, ' ')
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const hit = cx >= 0 && cy >= 0 && cx < innerWidth && cy < innerHeight ? document.elementFromPoint(cx, cy) : null
      const hitCls = hit && !(hit === b || b.contains(hit)) ? `${hit.tagName.toLowerCase()}.${String((hit as HTMLElement).className?.baseVal ?? (hit as HTMLElement).className ?? '').split(' ')[0]}` : ''
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, hud: inHud(b), hitCls, name, next: b.hasAttribute('data-rs-next') || /^Next\b/.test(name), cls: String((b as HTMLElement).className || ''), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, radius: Math.round(radius * 10) / 10, shadow, self: !!hit && (hit === b || b.contains(hit)) }
    })
    // 6: aside 문장
    const aside = document.querySelector('.sl-sp-aside') as HTMLElement | null
    const sentences = (aside?.innerText ?? '')
      .split(/\n+|(?<=[.!?])\s+/)
      .map((s) => s.toLowerCase().replace(/[.,;:!?'"’]/g, '').replace(/\s+/g, ' ').trim()) // asideDup.test.tsx와 같은 비교 규칙
      .filter((s) => s.split(' ').length >= 3)
    const dupSentences = [...new Set(sentences.filter((s, i) => sentences.indexOf(s) !== i))]
    // 8: 별(결과 판)
    const stars = [...document.querySelectorAll('.sl-rs-plate, [class*="sl-rs-star"]')].filter(vis).length
    // 9: 보드·가로 스크롤(문서·body·main·스필 루트 — overflow-x:hidden으로 숨긴 넘침도 잡는다)
    const boardEl = document.querySelector('[data-spill-board]') as HTMLElement | null
    const board = boardEl?.getBoundingClientRect().toJSON() ?? null
    // 변환 전 레이아웃 크기 — 390 클리어는 결과 시트 때문에 보드를 transform으로 줄여 보여 준다(기존 동작, 예산과 무관)
    const boardLayout = boardEl ? { w: boardEl.offsetWidth, h: boardEl.offsetHeight } : null
    // 그린 높이 = 예산(board-size-e2e와 같은 단언): chrome.ts가 인라인으로 내린 높이와 실제 높이
    const budget = (s: string) => {
      const e = document.querySelector(s) as HTMLElement | null
      return e ? { h: e.getBoundingClientRect().height, budget: parseFloat(e.style.height || 'NaN') } : null
    }
    const lineBudget = budget('.sl-sp-line')
    const toolsBudget = budget('.sl-sp-tools')
    const cw = document.documentElement.clientWidth
    const scrollers = (['html', 'body', 'main', '.sl-spill', '.sl-sp-main', '.sl-sp-stage'] as const)
      .map((s) => [s, document.querySelector(s)] as const)
      .filter(([, e]) => !!e)
      .map(([s, e]) => ({ s, sw: e!.scrollWidth, cw: e!.clientWidth }))
    const hscroll = scrollers.filter((x) => x.sw > Math.max(x.cw, x.s === 'html' || x.s === 'body' ? cw : x.cw) + 1).map((x) => `${x.s} ${x.sw}/${x.cw}`)
    // 14: 첫 화면 게임 영역 — 레벨 카드·보드 액자·트레이의 합친 bbox(뷰포트로 자름) / 뷰포트, 노트 글(aside) 위치, 카드·액자 간격
    const rectOf = (s: string) => { const e = document.querySelector(s) as HTMLElement | null; if (!e || !seen(e)) return null; return e.getBoundingClientRect() }
    const plane = rectOf('.sl-sp-stageplane')
    const gameArea = plane ? (Math.max(0, Math.min(innerWidth, plane.right) - Math.max(0, plane.left)) * Math.max(0, Math.min(innerHeight, plane.bottom) - Math.max(0, plane.top))) / (innerWidth * innerHeight) : 0
    const asideLeft = (document.querySelector('.sl-sp-aside') as HTMLElement | null)?.getBoundingClientRect().left ?? 0
    const planeGap = plane ? asideLeft - plane.right : -1
    // 보드 조상(D-1203-09·11): transform·filter·zoom·contain 0
    const ancBad: string[] = []
    for (let e = document.querySelector('[data-spill-board]')?.parentElement ?? null; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e)
      const bad = [cs.transform !== 'none' && `transform ${cs.transform}`, cs.filter !== 'none' && `filter ${cs.filter}`, (cs as any).zoom && (cs as any).zoom !== '1' && `zoom ${(cs as any).zoom}`, cs.contain !== 'none' && `contain ${cs.contain}`].filter(Boolean)
      if (bad.length) ancBad.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} ${bad.join(' ')}`)
    }
    const dashed = [...(document.querySelector('main') ?? document.body).querySelectorAll('*')].filter((e) => seen(e) && /dashed/.test(getComputedStyle(e).borderStyle)).map((e) => `${e.tagName.toLowerCase()}.${String((e as HTMLElement).className?.baseVal ?? (e as HTMLElement).className ?? '').split(' ')[0]}`)
    const l2s = [...document.querySelectorAll('.sl-sp-l2')].filter((e) => seen(e) && (e.textContent ?? '').trim()).map((e) => (e.textContent ?? '').trim())
    const hints = [...document.querySelectorAll('.sl-sp-hintbtn')].filter((e) => seen(e)).length
    const cardR = rectOf('.sl-sp-card')?.right ?? null
    const glassL = rectOf('.sl-sp-glass')?.left ?? null
    // 16·17·18(PR3b): 노트 자리·앵커·첫 화면 경계·카드 짝
    const asideEl = document.querySelector('.sl-sp-aside') as HTMLElement | null
    const ar = asideEl?.getBoundingClientRect()
    const asideInfo = asideEl && ar ? { top: ar.top + scrollY, h: ar.height, vis: typeof (asideEl as any).checkVisibility === 'function' ? (asideEl as any).checkVisibility({ visibilityProperty: true, opacityProperty: true }) : true, display: getComputedStyle(asideEl).display } : null
    const orderBad = asideEl ? [asideEl, ...asideEl.querySelectorAll('*')].map((e) => [e, getComputedStyle(e)] as const).filter(([, cs]) => cs.order !== '0' || cs.display === 'contents').map(([e, cs]) => `${e.tagName.toLowerCase()}.${String((e as HTMLElement).className?.baseVal ?? (e as HTMLElement).className ?? '').split(' ')[0]} order ${cs.order} ${cs.display}`) : []
    const anchorEl = document.querySelector('a[href="#field-notes"]') as HTMLElement | null
    const anr = anchorEl && seen(anchorEl) ? anchorEl.getBoundingClientRect() : null
    const anchor = anr ? { top: anr.top + scrollY, bottom: anr.bottom + scrollY, target: !!asideEl?.querySelector('#field-notes') } : null
    const abs = (s: string) => { const r = rectOf(s); return r ? { l: r.left, t: r.top + scrollY, r: r.right, b: r.bottom + scrollY, w: r.width, h: r.height } : null }
    const cards = [...document.querySelectorAll('.sl-sp-card')].filter(seen).map((e) => { const r = e.getBoundingClientRect(); return { side: (e as HTMLElement).dataset.side ?? 'l', l: r.left, t: r.top + scrollY, w: r.width, h: r.height } })
    const firstScreen = { h1: abs('h1'), goals: abs('.sl-sp-card .sl-sp-goals') ?? abs('.sl-sp-goals'), main: abs('.sl-sp-main'), tray: abs('.sl-sp-tray'), plane: abs('.sl-sp-stageplane'), hdr: abs('.sl-sp-hdr'), rs: abs('.sl-rs'), failCard: abs('.sl-sp-card:not([data-side])') }
    const layout = { notes: (document.querySelector('.sl-spill') as HTMLElement | null)?.dataset.notes ?? null, fill: !!document.querySelector('.sl-spill[data-fill]') }
    return { asideInfo, orderBad, anchor, cards, firstScreen, layout, scrollY, gameArea, planeGap, ancBad, dashed, l2Dup: l2s.length - new Set(l2s).size, hints, cardR, glassL, vh: innerHeight, sizes, hudSizes, h1Size, h1Text: h1?.textContent ?? '', h1Name: h1?.textContent?.replace(/\s+/g, ' ').trim() ?? '', mono, hudMono, par, hudPar, shadowBad, hudShadowBad, radii: [...radii], hudRadii: [...hudRadii], iconBad, strokeBad: [...new Set(strokeBad)], hdrH: hr?.height ?? 0, hdrOut, titleRow, btns, dupSentences, stars, board, boardLayout, lineBudget, toolsBudget, hscroll, docScroll: { sw: document.documentElement.scrollWidth, cw } }
  })
}

const NUMERIC = /^[\d\s.,/:×x%+−-]*s?$/
const ALLOWED = new Set(['12', '14', '17', '24'])
type M = Awaited<ReturnType<typeof measure>>
const raw: Record<string, M> = {}

/** [13] 보이는 버튼이 뷰포트 안(가로·세로, 0.5px 허용) */
function checkInView(tag: string, m: M) {
  const vw = m.docScroll.cw
  const out = m.btns.filter((b: M['btns'][number]) => b.l < -0.5 || b.t < -0.5 || b.r > vw + 0.5 || b.b > VIEWS[0].viewport.height + 0.5)
  check('13', `${tag} 보이는 버튼 ${m.btns.length}개 rect ⊆ 뷰포트 ${vw}×${VIEWS[0].viewport.height}`, out.length === 0, out.map((b: M['btns'][number]) => `${b.name} [${b.l.toFixed(1)}→${b.r.toFixed(1)}]×[${b.t.toFixed(1)}→${b.b.toFixed(1)}]`).join(', '))
}

function judge(view: View, id: string, st: string, m: M) {
  const tag = `${view.name} ${id} ${st}`
  raw[tag] = m
  type B = M['btns'][number]
  const sizeRow = (n: string, label: string, sz: Record<string, number>) => {
    const bad = Object.keys(sz).filter((s) => !ALLOWED.has(s))
    check(n, `${tag} ${label}글자 단 ⊆ {12,14,17,24}·h1 ≥22`, bad.length === 0 && m.h1Size >= 22, `단 ${Object.keys(sz).sort((a, b) => +a - +b).join('/')} (${Object.keys(sz).length}단) · h1 ${m.h1Size}`)
  }
  sizeRow('1', 'HUD ', m.hudSizes)
  sizeRow('1+', '전체 ', m.sizes)
  if (view.name === '390')
    check('1h', `${tag} 헤더 ${m.hdrH} 자식 bbox ⊆ 헤더 · 제목 글자 h1 한 줄 · h1 '${m.h1Name}'`, m.hdrOut.length === 0 && Math.abs(m.hdrH - 44) < 0.5 && m.titleRow.length === 0 && m.h1Name.startsWith(`${id} `), [...m.hdrOut, ...m.titleRow].slice(0, 4).join(', '))
  const monoRow = (n: string, label: string, list: string[]) => {
    const monoBad = list.filter((t: string) => !NUMERIC.test(t))
    check(n, `${tag} ${label}mono 글자 = 숫자만`, monoBad.length === 0, monoBad.slice(0, 6).join(' | '))
  }
  monoRow('2', 'HUD ', m.hudMono)
  monoRow('2+', '전체 ', m.mono)
  const shapeRow = (n: string, label: string, list: B[]) => {
    const shapeBad = list.filter((b: B) => {
      const round = Math.abs(b.w - b.h) < 1 && b.w >= 44 && b.radius >= b.h / 2 - 0.5
      const pill = b.w > b.h && b.radius >= b.h / 2 - 0.5
      return !(round || pill) || b.shadow > 1
    })
    check(n, `${tag} ${label}버튼 원형·pill뿐, 그림자 ≤1층`, shapeBad.length === 0, `${shapeBad.length}/${list.length}: ` + shapeBad.slice(0, 5).map((b: B) => `${b.name || b.cls} ${b.w}×${b.h} r${b.radius} sh${b.shadow}`).join(', '))
  }
  shapeRow('3', 'HUD ', m.btns.filter((b: B) => b.hud))
  shapeRow('3+', '전체 ', m.btns)
  const first = m.btns.map((b: B) => b.name.split(/[\s,(·]/)[0]).filter(Boolean)
  const dup = [...new Set(first.filter((n: string, i: number) => first.indexOf(n) !== i))]
  check(4, `${tag} 버튼 이름 첫 단어 중복 0`, dup.length === 0, dup.join(', '))
  if (st !== '클리어') check('5', `${tag} HUD 'par' 가시 노드 = 1`, m.hudPar.length === 1, `${m.hudPar.length}: ${m.hudPar.slice(0, 4).join(' | ')}`)
  check('5+', `${tag} .sl-sp-main 'par' 가시 노드 = 1`, m.par.length === 1, `${m.par.length}: ${m.par.slice(0, 4).join(' | ')}`)
  check('12', `${tag} HUD 그림자 ≤2층(액자 ≤3)·모서리 ≤5종`, m.hudShadowBad.length === 0 && m.hudRadii.length <= 5, `그림자 초과 ${m.hudShadowBad.slice(0, 4).join(', ') || 0} · 모서리 ${m.hudRadii.length}종 ${m.hudRadii.join(' ')}`)
  check('12+', `${tag} 전체 그림자 ≤2층·모서리 ≤5종`, m.shadowBad.length === 0 && m.radii.length <= 5, `그림자 초과 ${m.shadowBad.slice(0, 4).join(', ') || 0} · 모서리 ${m.radii.length}종 ${m.radii.join(' ')}`)
  check('12i', `${tag} HUD 아이콘 높이 20·stroke 2 round`, m.iconBad.length === 0 && m.strokeBad.length === 0, `높이 ≠20: ${m.iconBad.slice(0, 5).join(', ') || 0} · 획: ${m.strokeBad.join(' ') || 0}`)
  if (view.name === '390' && st === '실패') checkInView(tag, m)
  if (st !== '클리어') {
    check(14, `${tag} 보드 조상 transform·filter·zoom·contain 0`, m.ancBad.length === 0, m.ancBad.join(', '))
    check(14, `${tag} dashed 테 0`, m.dashed.length === 0, m.dashed.slice(0, 4).join(', '))
    check(14, `${tag} L2 문장 중복 0 · Hint ≤1`, m.l2Dup === 0 && m.hints <= 1, `L2 중복 ${m.l2Dup} · Hint ${m.hints}`)
  }
  if (view.name !== '390' && st !== '클리어') {
    // 노트가 첫 화면 아래(PR3b)면 '무대–사이드바 간격'은 첫 화면에 사이드바가 없어 해당 없음
    const asideBelow = !!m.asideInfo && m.asideInfo.top >= m.vh - 0.5
    check(14, `${tag} 무대 면 ${(m.gameArea * 100).toFixed(1)}% ≥ ${STAGE_MIN * 100}% · 사이드바와 ${asideBelow ? '(노트 아래 — 해당 없음)' : m.planeGap.toFixed(0)} ≥ 24`, m.gameArea >= STAGE_MIN && (asideBelow || m.planeGap >= 24 - 0.5))
    check(14, `${tag} 레벨 카드 right ${m.cardR?.toFixed(1)} ≤ 액자 left ${m.glassL?.toFixed(1)} − 12`, m.cardR !== null && m.glassL !== null && m.cardR <= m.glassL - 12 + 0.5)
  }
  if (view.name !== '390' && BELOW) judgeBelow(view, id, st, m)
  check(6, `${tag} aside 문장 중복 0`, m.dupSentences.length === 0, m.dupSentences.slice(0, 3).join(' | '))
  const b = m.board
  const near = (a: number, e: number) => Math.abs(a - e) < 0.5
  if (st === '클리어') {
    const L = m.boardLayout
    check(9, `${tag} 보드 레이아웃 ${view.board.w}×${view.board.h}(변환 전)`, !!L && near(L.w, view.board.w) && near(L.h, view.board.h), L ? `${L.w}×${L.h} · 보이는 rect (${b?.x.toFixed(1)},${b?.y.toFixed(1)}) ${b?.width.toFixed(1)}×${b?.height.toFixed(1)}` : '보드 없음')
  } else check(9, `${tag} 보드 rect (${view.board.x},${view.board.y}) ${view.board.w}×${view.board.h}`, !!b && near(b.x, view.board.x) && near(b.y, view.board.y) && near(b.width, view.board.w) && near(b.height, view.board.h), b ? `(${b.x},${b.y}) ${b.width}×${b.height}` : '보드 없음')
  check(9, `${tag} 숨은 가로 스크롤 0`, m.hscroll.length === 0, m.hscroll.join(', '))
  const lb = m.lineBudget
  const tb = m.toolsBudget
  if (st !== '클리어') check(9, `${tag} 진행 줄·도구 줄 높이 = chrome.ts 예산`, !!lb && !!tb && near(lb.h, lb.budget) && near(tb.h, tb.budget), `line ${lb?.h}/${lb?.budget} tools ${tb?.h}/${tb?.budget}`)
}

/** [16][17][18] 데스크톱 노트 아래 배치(#227 PR3b) — 한 상태의 DOM 실측으로 */
function judgeBelow(view: View, id: string, st: string, m: M) {
  const tag = `${view.name} ${id} ${st}`
  const vh = m.vh
  const fs = m.firstScreen
  const inV = (r: { l: number; t: number; r: number; b: number } | null) => !!r && r.l >= -0.5 && r.t >= -0.5 && r.r <= m.docScroll.cw + 0.5 && r.b <= vh + 0.5
  const fmt = (r: { l: number; t: number; r: number; b: number } | null) => (r ? `[${r.l.toFixed(0)}→${r.r.toFixed(0)}]×[${r.t.toFixed(0)}→${r.b.toFixed(0)}]` : '없음')
  check(16, `${tag} 배치 data-notes=${m.layout.notes}${m.layout.fill ? '·fill' : ''} = 기대 ${EXPECT}`, m.layout.notes === 'below' && m.layout.fill === FILL)
  const a = m.asideInfo
  check(16, `${tag} 노트(aside) 보임·높이 ${a?.h.toFixed(0)} > 0·display ${a?.display} · top ${a?.top.toFixed(0)} ≥ 뷰포트 ${vh}`, !!a && a.vis && a.h > 0 && a.display !== 'none' && a.top >= vh - 0.5)
  check(16, `${tag} aside 안 order≠0·display:contents 0(읽기·Tab 순서 = DOM)`, m.orderBad.length === 0, m.orderBad.slice(0, 4).join(', '))
  check(16, `${tag} 첫 화면 <a href="#field-notes"> → aside 안 대상`, !!m.anchor && m.anchor.bottom <= vh + 0.5 && m.anchor.target, m.anchor ? `${m.anchor.top.toFixed(0)}~${m.anchor.bottom.toFixed(0)} 대상 ${m.anchor.target}` : '앵커 없음')
  if (st !== '클리어') check(16, `${tag} h1 ${fmt(fs.h1)}·목표 ${fmt(fs.goals)} 첫 화면 안`, inV(fs.h1) && inV(fs.goals))
  // 17: 무대 하단 경계 — 게임 열이 정확히 첫 화면 한 장, 트레이가 그 안
  check(17, `${tag} 무대 하단 = 뷰포트(.sl-sp-main ${fs.main?.t.toFixed(0)}~${fs.main?.b.toFixed(1)} · 트레이 bottom ${fs.tray?.b.toFixed(1)})`, !!fs.main && Math.abs(fs.main.t) < 0.5 && Math.abs(fs.main.b - vh) < 0.5 && !!fs.tray && fs.tray.b <= vh + 0.5)
  if (st === '실패') check(17, `${tag} 실패 카드 ${fmt(fs.failCard)} ⊆ 뷰포트`, fs.failCard ? inV(fs.failCard) : true, fs.failCard ? '' : '카드 없는 폭')
  if (st === '클리어') check(17, `${tag} 결과 판 ${fmt(fs.rs)} ⊆ 뷰포트`, inV(fs.rs))
  if (FILL && st === '준비') {
    check(18, `${tag} 무대 면 ${(m.gameArea * 100).toFixed(1)}% ≥ ${FILL_STAGE_MIN * 100}% · 무대 top ${fs.plane?.t.toFixed(1)} = 0(헤더 띠 합침) · 헤더 ${fs.hdr?.h} = 52`, m.gameArea >= FILL_STAGE_MIN && !!fs.plane && Math.abs(fs.plane.t) < 0.5 && !!fs.hdr && Math.abs(fs.hdr.h - 52) < 0.5)
    const l = m.cards.find((c: M['cards'][number]) => c.side === 'l')
    const r = m.cards.find((c: M['cards'][number]) => c.side === 'r')
    const want = CARD_W[view.name]
    check(18, `${tag} 짝 카드 폭 ${l?.w}·${r?.w} = ${want} · top ${l?.t}·${r?.t} 같음`, !!l && !!r && Math.abs(l.w - want) < 0.5 && Math.abs(r.w - want) < 0.5 && Math.abs(l.t - r.t) < 0.5)
  }
}

/** [17] 스크롤 전환 위험 — 노트가 첫 화면 아래인 데스크톱에서 실제로 굴려 본다 */
async function scrollRisk(view: View) {
  const v = view.name
  const scrollable = (page: any) => page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 100)
  // CLS·키
  {
    const { ctx, page } = await open(view, '/play/1-3', true)
    const cls = await page.evaluate(() => (window as any).__cls as number)
    check(17, `${v} 1-3 첫 화면 CLS ${cls} = 0`, cls === 0)
    const can = await scrollable(page)
    const keyOut: string[] = []
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.())
    for (const k of ['Space', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) {
      await page.keyboard.press(k)
      await tick(page, 300)
      await page.waitForTimeout(150)
      const y = await page.evaluate(() => scrollY)
      if (y !== 0) keyOut.push(`${k}→${y}`)
      if (y) await page.evaluate(() => scrollTo(0, 0))
    }
    // 게임 버튼(Run)에 포커스가 있을 때 방향키도
    await page.locator('[data-spill-run]').focus()
    await page.keyboard.press('ArrowDown')
    await tick(page, 300)
    await page.waitForTimeout(150)
    const y2 = await page.evaluate(() => scrollY)
    if (y2 !== 0) keyOut.push(`Run 포커스 ArrowDown→${y2}`)
    check(17, `${v} 1-3 Space·방향키 → scrollY 0(페이지 스크롤 가능 ${can})`, can && keyOut.length === 0, keyOut.join(', '))
    // 앵커 → 포커스 노트 안 → Shift+Tab으로 나감 → 뒤로가기 복원
    await page.locator('a[href="#field-notes"]').focus().catch(() => {})
    await page.keyboard.press('Enter')
    await tick(page, 300)
    await page.waitForTimeout(300)
    const at = await page.evaluate(() => ({ y: scrollY, inAside: !!document.activeElement?.closest('.sl-sp-aside'), id: document.activeElement?.id ?? '', hash: location.hash }))
    await page.keyboard.press('Tab')
    const tab = await page.evaluate(() => ({ inMain: !!document.activeElement?.closest('main'), tag: document.activeElement?.tagName ?? '' }))
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    const back = await page.evaluate(() => ({ inAside: !!document.activeElement?.closest('.sl-sp-aside'), tag: document.activeElement?.tagName ?? '', cls: String((document.activeElement as HTMLElement | null)?.className ?? '') }))
    check(17, `${v} 1-3 앵커 → scrollY ${at.y} > 0 · 포커스 #${at.id} 노트 안 ${at.inAside} · Tab ${tab.tag} · Shift+Tab ×2 → 노트 밖 ${back.tag}.${back.cls.split(' ')[0]}`, at.y > 0 && at.inAside && at.hash === '#field-notes' && tab.inMain && tab.tag !== 'BODY' && !back.inAside && back.tag !== 'BODY')
    await page.goBack()
    await page.waitForTimeout(400)
    const yb = await page.evaluate(() => ({ y: scrollY, hash: location.hash }))
    check(17, `${v} 1-3 앵커 뒤 뒤로가기 → scrollY ${yb.y} = 0 · hash '${yb.hash}'`, at.y > 0 && yb.y === 0 && yb.hash === '')
    // 노트 안 링크로 다른 쪽 → 뒤로가기 → 노트 자리 복원
    const y0 = await page.evaluate(() => { const t = document.querySelector('#field-notes') as HTMLElement | null; if (t) scrollTo(0, t.getBoundingClientRect().top + scrollY - 40); return scrollY })
    await page.waitForTimeout(200)
    const link = page.locator('.sl-sp-aside a[href$="/guide"]').first()
    if (y0 > 0 && (await link.count())) {
      // locator.click()은 링크를 화면 안으로 굴린 뒤 누른다(떠날 때 scrollY가 바뀜) — 노트 자리 그대로 누른다
      await Promise.all([page.waitForURL(/\/guide/), link.evaluate((e: HTMLElement) => e.click())])
      await page.goBack()
      await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
      await tick(page, 1000)
      await page.waitForTimeout(500)
      const yr = await page.evaluate(() => scrollY)
      check(17, `${v} 1-3 노트(scrollY ${y0}) → 공략 링크 → 뒤로가기 scrollY ${yr} 복원(±4)`, Math.abs(yr - y0) <= 4)
    } else check(17, `${v} 1-3 노트 자리로 스크롤 ${y0} > 0 · 공략 링크`, false)
    await ctx.close()
  }
  // Retry 뒤 맨 위
  {
    const { ctx, page } = await open(view, '/play/1-3')
    await page.locator('[data-spill-run]').click()
    await until(page, `${runLabel} === 'Retry'`, 500, 90_000)
    await tick(page, 600)
    const y0 = await page.evaluate(() => { scrollTo(0, 300); return scrollY })
    await page.evaluate(() => (document.querySelector('[data-spill-run]') as HTMLElement).click())
    await tick(page, 300)
    await page.waitForTimeout(200)
    const r = await page.evaluate(() => ({ y: scrollY, label: (document.querySelector('[data-spill-run]') as HTMLElement).innerText.trim() }))
    check(17, `${v} 1-3 실패 → scrollY ${y0} → Retry → '${r.label}' scrollY ${r.y} = 0`, y0 > 0 && r.y === 0 && r.label !== 'Retry')
    await ctx.close()
  }
  // Next 뒤 맨 위
  {
    const { ctx, page } = await open(view, '/play/1-1')
    await playDev(page, level('1-1'))
    await page.locator('[data-spill-run]').click()
    await until(page, clearedJs, 500, 90_000)
    await tick(page, 1500)
    const y0 = await page.evaluate(() => { scrollTo(0, 300); return scrollY })
    await page.evaluate(() => (document.querySelector('a[data-rs-next]') as HTMLElement | null)?.click())
    await page.waitForURL(/\/play\/1-2/).catch(() => {})
    await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
    const r = await page.evaluate(() => ({ y: scrollY, path: location.pathname }))
    check(17, `${v} 1-1 클리어 → scrollY ${y0} → Next → ${r.path} scrollY ${r.y} = 0`, y0 > 0 && r.path === '/play/1-2' && r.y === 0)
    await ctx.close()
  }
}

/** [16] 390 스크린숏 diff 0 — 기준 빌드(--ref)와 같은 시계·입력으로 1-3 첫 화면·실패를 찍어 픽셀 비교 */
async function diff390() {
  const ref = await serve(REF ? resolve(ROOT, REF) : OUT, 0, { api: 'none' })
  const grab = async (base: string, fail: boolean) => {
    const { name: _n, board: _b, ...ctxOpt } = VIEWS[0]
    const ctx = await browser.newContext(ctxOpt)
    await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => r.abort())
    await ctx.addInitScript({ content: 'window.__name = (f) => f' })
    await ctx.addInitScript(() => { try { localStorage.setItem('spill.v1.sound', '0') } catch {} })
    const page = await ctx.newPage()
    await fixClock(page)
    await page.goto(base + '/play/1-3', { waitUntil: 'load' })
    await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
    await tick(page, 3000)
    if (fail) {
      await page.locator('[data-spill-run]').click()
      await until(page, `${runLabel} === 'Retry'`, 500, 90_000)
      await tick(page, 600)
    }
    const png = await snap(page, { fullPage: true })
    await ctx.close()
    return png
  }
  // 픽셀 비교(PNG 바이트는 인코더 차이로 흔들릴 수 있다) — 같은 빌드 두 번 찍기의 잡음도 함께 재서 보고한다
  const pdiff = async (x: Buffer, y: Buffer) => {
    const ctx = await browser.newContext()
    await ctx.addInitScript({ content: 'window.__name = (f) => f' })
    const p = await ctx.newPage()
    await p.goto('about:blank')
    const r = await p.evaluate(async ([a, b]: string[]) => {
      const load = async (src: string) => { const img = new Image(); img.src = src; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d')!; g.drawImage(img, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data } }
      const A = await load(a)
      const B = await load(b)
      if (A.w !== B.w || A.h !== B.h) return { size: `${A.w}×${A.h} / ${B.w}×${B.h}`, n: -1 }
      let n = 0
      let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1
      for (let i = 0, j = 0; i < A.d.length; i += 4, j++)
        if (A.d[i] !== B.d[i] || A.d[i + 1] !== B.d[i + 1] || A.d[i + 2] !== B.d[i + 2]) {
          n++
          const x = j % A.w, y = (j / A.w) | 0
          x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
        }
      return { size: `${A.w}×${A.h}${n ? ` 다른 곳 (${x0},${y0})~(${x1},${y1})` : ''}`, n }
    }, [`data:image/png;base64,${x.toString('base64')}`, `data:image/png;base64,${y.toString('base64')}`])
    await ctx.close()
    return r
  }
  // 예전 흔들림(같은 빌드 두 번에도 수천 px)은 글자 opacity가 아니라 목표 보석 후광 맥동(render/overlay.ts drawGem pulse(timeMs))이 실시간 가짜 시계로 흐른 것이었다(#280).
  // 이제 시계가 멈춰 있어(fixClock) 한 쌍 raw 0으로 판정한다 — 최소값 고르기·마스크 없음.
  if (DET) {
    for (const fail of [false, true])
      for (let i = 0; i < DET; i++) {
        const d = await pdiff(await grab(BASE, fail), await grab(ref.base, fail))
        check(16, `결정성 ${i + 1}/${DET} 390 1-3 ${fail ? '실패' : '첫 화면'} 같은 빌드 두 번(전체 쪽 ${d.size}) raw ${d.n} = 0`, d.n === 0)
      }
    ref.close()
    return
  }
  for (const fail of [false, true]) {
    const d = await pdiff(await grab(BASE, fail), await grab(ref.base, fail))
    check(16, `390 1-3 ${fail ? '실패' : '첫 화면'} 스크린숏(전체 쪽 ${d.size}) 기준 빌드와 다른 픽셀 raw ${d.n} = 0(한 쌍)`, d.n === 0)
  }
  ref.close()
}

/** [14] 첫 화면 L*≥85 픽셀 비율 — 뷰포트 스크린숏을 빈 페이지 canvas로 풀어 CIE L*를 센다(외부 의존 0) */
async function lightShare(page: any): Promise<number> {
  return (await lightStats(page)).l85
}
/** 첫 화면 L*≥85 비율 + L*≥95 점광원 칸(16×16 칸이 전부 L*≥95) 수 */
async function lightStats(page: any): Promise<{ l85: number; spots95: number }> {
  const png: Buffer = await page.screenshot({ animations: 'disabled', caret: 'hide' })
  const ctx = await browser.newContext()
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  const p = await ctx.newPage()
  await p.goto('about:blank')
  const v = await p.evaluate(async (src: string) => {
    const img = new Image()
    img.src = src
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const g = c.getContext('2d')!
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data
    const lin = (u: number) => (u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4)
    let n = 0
    const hi = new Uint8Array(c.width * c.height)
    for (let i = 0, j = 0; i < d.length; i += 4, j++) {
      const y = 0.2126 * lin(d[i] / 255) + 0.7152 * lin(d[i + 1] / 255) + 0.0722 * lin(d[i + 2] / 255)
      const L = y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y
      if (L >= 85) n++
      if (L >= 95) hi[j] = 1
    }
    let spots = 0
    for (let by = 0; by + 16 <= c.height; by += 16)
      for (let bx = 0; bx + 16 <= c.width; bx += 16) {
        let all = true
        for (let yy = by; yy < by + 16 && all; yy++) for (let xx = bx; xx < bx + 16; xx++) if (!hi[yy * c.width + xx]) { all = false; break }
        if (all) spots++
      }
    return { l85: n / (d.length / 4), spots95: spots }
  }, `data:image/png;base64,${png.toString('base64')}`)
  await ctx.close()
  return v as { l85: number; spots95: number }
}

async function shot(page: any, name: string) {
  if (!SHOTS) return
  // 시계는 멈춰 있다(fixClock) — 캔버스 그림은 runFor로만 바뀐다. CSS 애니메이션·전환은 snap()이 끝 상태로 굳혀 찍는다
  writeFileSync(`${SHOTS}/${name}.png`, await snap(page, { fullPage: true }))
}

// --det: [16] 결정성만(같은 빌드 n쌍 raw 0) — 기준은 --ref, 없으면 --out 자신
if (DET) {
  await diff390()
  await browser.close()
  srv.close()
  const det = results.filter((r) => r.n === '16' && r.name.startsWith('결정성'))
  console.log(`\n결정성 ${det.filter((r) => r.ok).length}/${det.length} raw 0`)
  process.exit(det.every((r) => r.ok) ? 0 : 1)
}

for (const view of VIEWS) {
  for (const id of IDS) {
    const def = level(id)
    // 준비
    {
      const { ctx, page } = await open(view, `/play/${id}`)
      judge(view, id, '준비', await measure(page))
      if (view.name !== '390') {
        await page.waitForTimeout(300)
        const ls = await lightStats(page)
        const light = ls.l85
        check(14, `${view.name} ${id} 준비 첫 화면 L*≥85 ${(light * 100).toFixed(1)}% ≤ ${LIGHT_MAX * 100}%`, light <= LIGHT_MAX)
        if (FILL) check(18, `${view.name} ${id} 준비 첫 화면 L*≥85 ${(light * 100).toFixed(1)}% ≤ ${FILL_LIGHT_MAX * 100}% · L*≥95 점광원 칸 ${ls.spots95} = 0`, light <= FILL_LIGHT_MAX && ls.spots95 === 0)
      }
      if (id === '1-3') {
        await shot(page, `${view.name}-s1-1-3-ready`)
        const dig = page.locator('button.sl-sp-verb', { hasText: /Dig/ }).first()
        if (await dig.count()) {
          await dig.click()
          await tick(page, 300)
        }
        await shot(page, `${view.name}-s6-1-3-dig`)
      }
      // 실패: 수 없이 Run
      await page.locator('[data-spill-run]').click()
      const failed = await until(page, `${runLabel} === 'Retry'`, 500, 90_000)
      if (!failed) check(0, `${view.name} ${id} 수 없이 Run → 실패 도달`, false)
      await tick(page, 600)
      judge(view, id, '실패', await measure(page))
      if (id === '1-3') await shot(page, `${view.name}-s2-1-3-fail`)
      if (id === '2-5') await shot(page, `${view.name}-s3-2-5-fail`)
      await ctx.close()
    }
    // 클리어(dev 해답)
    if (CLEAR_IDS.has(id)) {
      const { ctx, page } = await open(view, `/play/${id}`)
      await playDev(page, def)
      await page.locator('[data-spill-run]').click()
      const cleared = await until(page, clearedJs, 500, 90_000)
      if (!cleared) check(0, `${view.name} ${id} dev 해답 → 클리어 도달`, false)
      await tick(page, 1500)
      // 390 결과 시트의 올라옴(CSS 전환)은 실제 시간으로 돈다(page.clock 밖) — 부하가 크면 시트가 아직 화면 아래라 [8]이 흔들렸다(main에서도 재현)
      await page.waitForTimeout(600)
      const m = await measure(page)
      judge(view, id, '클리어', m)
      if (id === '1-1') {
        const next = m.btns.filter((b: M['btns'][number]) => b.next)
        check(8, `${view.name} 1-1 클리어: 별 보임·Next 1개·elementFromPoint = Next`, m.stars > 0 && next.length === 1 && next[0].self, `별 ${m.stars} · Next ${next.length}(${next.map((b: M['btns'][number]) => `${b.cls} self=${b.self}${b.hitCls ? ` 덮은 것 ${b.hitCls}` : ''}`).join(', ')})`)
      }
      await shot(page, `${view.name}-s${id === '1-1' ? '4' : '5'}-${id}-clear`)
      await ctx.close()
    }
  }
}

// [15] 클리어 연출 — 1-1 dev 해답, 판 등장 순간부터 50ms 걸음으로 별 찍힘을 잰다. reduced-motion 따로
async function clearMoment(view: View, reduced: boolean) {
  const { name: _n, board: _b, ...ctxOpt } = view
  const ctx = await browser.newContext({ ...ctxOpt, reducedMotion: reduced ? 'reduce' : 'no-preference' })
  await ctx.route(BLOCK, (r: { abort(): Promise<void> }) => r.abort())
  await ctx.addInitScript({ content: 'window.__name = (f) => f' })
  await ctx.addInitScript(() => { try { localStorage.setItem('spill.v1.sound', '0') } catch {} })
  const page = await ctx.newPage()
  await fixClock(page)
  await page.goto(BASE + '/play/1-1', { waitUntil: 'load' })
  await page.waitForSelector('.sl-spill[data-ready] [data-spill-board]')
  await tick(page, 3000)
  await playDev(page, level('1-1'))
  await page.locator('[data-spill-run]').click()
  const appeared = await until(page, `!!document.querySelector('.sl-rs')`, 48, 90_000)
  const snap = () => page.evaluate(() => {
    const plate = document.querySelector('.sl-rs-plate')
    const stage = document.querySelector('.sl-sp-stage') as HTMLElement | null
    const glass = document.querySelector('.sl-sp-glass') as HTMLElement | null
    const before = stage ? getComputedStyle(stage, '::before') : null
    const dur = (v: string) => Math.max(0, ...v.split(',').map((x) => parseFloat(x) * (x.trim().endsWith('ms') ? 1 : 1000)))
    const anims = document.getAnimations().filter((a) => { const t = (a.effect as KeyframeEffect | null)?.target as Element | null; return !!t && !!(t.closest?.('.sl-rs, .sl-sp-stage') || t === stage) })
    return {
      stars: document.querySelectorAll('.sl-rs-socket svg').length,
      done: !!plate?.hasAttribute('data-done'),
      rays: before?.animationName ?? 'none',
      raysMs: before ? dur(before.animationDuration) + dur(before.animationDelay) : 0,
      stageT: stage ? getComputedStyle(stage).transform : 'none',
      glassT: glass ? getComputedStyle(glass).transform : 'none',
      anims: anims.length,
    }
  })
  const a0 = await snap()
  await page.clock.runFor(REWARD_MS)
  const a1 = await snap()
  const tag = `${view.name} 1-1 클리어${reduced ? ' reduced-motion' : ''}`
  if (!appeared) check(15, `${tag} 결과 판 등장`, false)
  else if (reduced) {
    check(15, `${tag}: 판 등장 즉시 별 3·완료, 애니메이션 0`, a0.stars === 3 && a0.done && a0.anims === 0, `별 ${a0.stars} done ${a0.done} 애니메이션 ${a0.anims} 햇살 ${a0.rays}`)
  } else {
    check(15, `${tag}: 판 등장 때 별 ${a0.stars} < 3(하나씩) → +${REWARD_MS}ms 별 ${a1.stars}·완료 ${a1.done}`, a0.stars < 3 && !a0.done && a1.stars === 3 && a1.done)
    if (view.name !== '390') {
      check(15, `${tag}: 액자 뒤 햇살 '${a0.rays}' ${a0.raysMs}ms ≤ ${REWARD_MS}`, a0.rays === 'sl-sp-rays' && a0.raysMs > 0 && a0.raysMs <= REWARD_MS)
      check(15, `${tag}: 보드 조상 transform none(stage ${a0.stageT} · glass ${a0.glassT})`, a0.stageT === 'none' && a0.glassT === 'none' && a1.stageT === 'none' && a1.glassT === 'none')
    }
  }
  await ctx.close()
}
for (const view of VIEWS) {
  await clearMoment(view, false)
  await clearMoment(view, true)
}

// [16][17] PR3b 노트 아래 배치
if (BELOW) {
  for (const view of VIEWS.slice(1)) await scrollRisk(view)
  if (REF) await diff390()
  else console.log('skip  [16] 390 스크린숏 diff — --ref 없음')
}

// [13] 390 실패 — 도구 2개 판(1-5·2-8; 이 빌드에 없는 판은 건너뜀)
for (const id of ['1-5', '2-8']) {
  if (QUICK || !(LEVELS as LevelDef[]).some((l) => l.id === id)) {
    if (!QUICK) console.log(`skip  [13] 390 ${id} — 이 빌드에 없는 판`)
    continue
  }
  const { ctx, page } = await open(VIEWS[0], `/play/${id}`)
  await page.locator('[data-spill-run]').click()
  const failed = await until(page, `${runLabel} === 'Retry'`, 500, 90_000)
  if (!failed) check('13', `390 ${id} 수 없이 Run → 실패 도달`, false)
  await tick(page, 600)
  checkInView(`390 ${id} 실패`, await measure(page))
  await ctx.close()
}

await browser.close()
srv.close()

const summary = ASSERTIONS.map((a) => {
  const rs = results.filter((r) => r.n === a.n)
  const ok = rs.filter((r) => r.ok).length
  return { ...a, ok, total: rs.length }
})
console.log('\n단언 요약(#227 수락 기준):')
for (const s of summary)
  console.log(`  [${s.n}] ${s.state.padEnd(9)} ${s.total ? `${s.ok}/${s.total}` : '-'.padStart(3)}  ${s.title}${s.pr ? ` (${s.pr})` : ''}${s.where ? ` — ${s.where}` : ''}`)
if (xpass.size) console.log(`XPASS(통과했는데 xfail): ${[...xpass].map((n) => `[${n}]`).join(' ')} — 모든 행이 통과면 그 PR에서 on으로 켠다`)
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ base: BASE, out: OUT, mutate: MUTATE, summary, results, raw }, null, 1))
const on = results.filter((r) => r.state === 'on')
console.log(`\n켜진 단언 ${on.length - fails.length}/${on.length} OK · xfail 기록 ${results.filter((r) => r.state === 'xfail').length}행`)
if (fails.length) {
  console.log('실패:\n' + fails.map((f) => '  - ' + f).join('\n'))
  process.exit(1)
}
