/**
 * 리디자인 토큰 대비 검사(S2·S1 보완) — src/ui-next/tokens.css의 --sl-* 값을 직접 읽어 WCAG 2.x 대비를 잰다.
 * 기준 미달이면 exit 1. 토큰을 바꾸면 `pnpm check:contrast`.
 *
 * - 본문 글자 4.5:1, 큰 글자·아이콘·비텍스트 윤곽 3:1(WCAG 1.4.3·1.4.11).
 * - 반투명 색(rgba)은 배경 위에 합성한 뒤 잰다(예: 시험관 윤곽 .58 over bone).
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const TOKENS_CSS = fileURLToPath(new URL('../src/ui-next/tokens.css', import.meta.url))

/** [전경, 배경, 최소 대비, 용도]. 전경·배경은 토큰 이름(--sl- 생략) 또는 #hex */
export const PAIRS = [
  ['ink', 'bone', 4.5, '본문'],
  ['ink', 'bone-2', 4.5, '카드 위 본문'],
  ['ink-2', 'bone', 4.5, '보조 텍스트'],
  ['ink-2', 'bone-2', 4.5, '카드·도크 위 보조 텍스트'],
  ['on-ember', 'ember', 4.5, '주 행동 버튼 글자(S2)'],
  ['ember-text', 'bone', 4.5, '링크·강조 텍스트'],
  // ember-text / bone-2 = 4.43:1로 미달(P1 실측) → ember-text는 bone 위에서만. 카드(bone-2) 위 링크는 ink + 밑줄.
  ['tube-line', 'bone', 3, '시험관 윤곽(비텍스트, S1 ≥ .58)'],
  ['ok', 'bone', 3, '상태 아이콘(성공)'],
  ['warn', 'bone', 3, '상태 아이콘(실패)'],
  ['on-kiln', 'kiln', 4.5, '어두운 면 글자'],
  ['on-kiln-2', 'kiln', 4.5, '어두운 면 보조 글자'],
  ['on-kiln', 'kiln-2', 4.5, '어두운 패널 글자'],
  ['ink', 'ad', 4.5, '광고 안내판 라벨'],
  // /play 메시지 판(#215, D-1203-03) — 종이 판 --sp-paper(spill.css)의 가장 어두운 단 #f4eddd. 언덕(#dbbd7f) 위 ink-2는 4.30이라 판을 깐다
  ['ink', '#f4eddd', 4.5, '메시지 판 L1(목표·실패)'],
  ['ink-2', '#f4eddd', 4.5, '메시지 판 L2(동사·힌트) — opacity 없이 색으로 흐림'],
  ['warn', '#f4eddd', 3, '메시지 판 실패 아이콘(비텍스트)'],
  // 비텍스트 3:1(WCAG 1.4.11) — 회귀 방지
  ['ember', 'bone', 3, '주 행동 버튼 면 경계'],
  ['ember', 'bone-2', 3, '도크 위 주 행동 버튼 면'],
  ['ok', 'bone-2', 3, '카드 위 상태 아이콘(성공)'],
  ['warn', 'bone-2', 3, '카드 위 상태 아이콘(실패)'],
  ['tube-line', 'bone-2', 3, '카드 위 시험관 윤곽'],
  ['on-kiln-2', 'kiln-2', 4.5, '어두운 패널 보조 글자'],
  // /play 크롬 정리(카드 #227, D-1203-07) — 상태 글자·별·버튼 2종. 실패 문장 글자는 warn-text만(warn은 bone-2 위 글자 미달)
  ['ok-text', 'bone', 4.5, '성공 글자(결과 판 기록 칸 ✓)'],
  ['ok-text', 'bone-2', 4.5, '카드 위 성공 글자'],
  ['warn-text', 'bone', 4.5, '실패 문장 글자'],
  ['warn-text', 'bone-2', 4.5, '카드·결과 판 위 실패 문장'],
  ['warn-text', '#f4eddd', 4.5, '메시지 판 위 실패 문장'],
  ['ok-text', '#f4eddd', 4.5, '메시지 판 위 성공 글자'],
  ['star', 'ink', 3, '별 채움 / ink 윤곽(비텍스트 — 채움은 윤곽 안에서만)'],
  ['ink', 'bone-2', 3, '별 ink 윤곽 / 카드(비텍스트)'],
  ['ember-edge', 'bone', 3, '주 pill 그림자 턱 --sl-lift-ember(비텍스트)'],
  ['ink', 'stone', 4.5, '보조 원형 아이콘·글자'],
  // Think 배지 글줄(#212, D-1217-01) — 잠긴 월드 선반·Think path 판의 가장 어두운 단
  ['ink-2', '#e4d4b5', 4.5, 'Think 배지 글줄(선반·Think path 판 위)'],
  ['ink-2', 'stone', 4.5, '비활성 주 pill 글자(stone 면)'],
  ['stone-line', 'bone', 3, '보조 원형 1px 선 / 바탕(비텍스트)'],
  ['stone-line', 'bone-2', 3, '보조 원형 1px 선 / 카드(비텍스트)'],
  ['stone-line', 'stone', 3, '보조 원형 1px 선 / 자기 면(비텍스트)'],
  // Spill 보드 목표 = 셀 영역(카드 #139, render/canvas.ts bakeBackdrop) — 물 표시색 윤곽 #3C93F5, 15% 틴트 #0F1E30, 빈 셀 #07090D.
  // 보드 표시색이 바뀌면 여기 hex도 같이 바뀐다(backdrop.test.ts·material.test.ts가 일치를 확인).
  ['#3C93F5', '#0F1E30', 3, '보드 목표 윤곽 / 목표 틴트(비텍스트)'],
  ['#3C93F5', '#07090D', 3, '보드 목표 윤곽 / 빈 보드(비텍스트)'],
  // Spill 보드 재료 × 빈 보드(카드 #151, render/canvas.ts BOARD_COLOR) — 노이즈 가장 어두운 단(×0.937) 기준.
  ['#56647C', '#07090D', 3, '보드 wall / 빈 보드(비텍스트)'],
  ['#E3A370', '#07090D', 3, '보드 흙 / 빈 보드(비텍스트)'],
  ['#388AE6', '#07090D', 3, '보드 물 / 빈 보드(비텍스트)'],
  // 보드 v1(카드 #183, render/board.ts BOARD_COLOR_V1) — v1 노이즈 가장 어두운 단(정적 ×0.972·물 ×0.965) × 빈 배경 가장 밝은 셀(backdropExtremes, board-v1.test.ts가 일치 확인)
  ['#67738C', '#31231E', 3, '보드 v1 wall / 빈 배경(비텍스트)'],
  ['#F8BA77', '#31231E', 3, '보드 v1 흙 / 빈 배경(비텍스트)'],
  ['#4594E6', '#31231E', 3, '보드 v1 물 / 빈 배경(비텍스트)'],
  // 보드 v2(카드 #184·#198 배경 세로 명도, render/terrain.ts) — 같은 표시색 × v2 지형 배경 가장 밝은 픽셀(1-1~1-3 첫 프레임, 냄비 빛 포함 — board-v2.test.ts가 일치 확인)
  ['#67738C', '#39251C', 3, '보드 v2 wall / 지형 배경(비텍스트)'],
  ['#F8BA77', '#39251C', 3, '보드 v2 흙 / 지형 배경(비텍스트)'],
  ['#4594E6', '#39251C', 3, '보드 v2 물 / 지형 배경(비텍스트)'],
  // /play 데스크톱 ㉰ 무대 채움(#227 PR3b, D-1203-13) — 헤더 글자 뒤 무대 면 가장 어두운 실측 #b38a64, 레벨 카드 사암 종이 가장 어두운 단 #dfc9a0
  ['ink', '#b38a64', 4.5, '㉰ 무대 위 헤더 눈썹·h1'],
  ['ink', '#dfc9a0', 4.5, '㉰ 레벨 카드 본문'],
  ['ink-2', '#dfc9a0', 4.5, '㉰ 레벨 카드 L2·조건 글자'],
  ['warn-text', '#dfc9a0', 4.5, '㉰ 레벨 카드 실패 원인 문장'],
  ['ok-text', '#dfc9a0', 3, '㉰ 레벨 카드 달성 수치(title 24 굵게 — 큰 글자)'],
]

/** 일부러 금지한 조합 — 미달이어야 정상(규칙이 문서와 함께 유지되게). 통과하게 바뀌면 규칙을 풀어도 된다는 뜻 */
export const FORBIDDEN = [
  ['ember-text', 'bone-2', 4.5, 'ember-text는 bone 위에서만 — 카드 위 링크는 ink + 밑줄'],
  // 카드 #227: 별 채움은 bone 위 2.50:1 — 채움만으로 상태를 표시하지 않고 ink 윤곽을 반드시 함께 그린다
  ['star', 'bone', 3, 'star 채움은 ink 윤곽과 함께만 — 채움 단독 표시 금지'],
  // 카드 #227: warn은 bone-2 위 글자 3.89:1 — 실패 문장 글자는 warn-text
  ['warn', 'bone-2', 4.5, 'warn은 아이콘 전용 — 카드 위 실패 문장 글자는 warn-text'],
]

/** CSS 텍스트에서 :root의 --sl-* 선언을 읽는다(첫 선언 우선 — reduced-motion 재정의는 색이 아니라 무관). */
/** @param {string} css @returns {Record<string, string>} */
export function parseTokens(css) {
  /** @type {Record<string, string>} */
  const out = {}
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const m of body.matchAll(/--sl-([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    if (!(m[1] in out)) out[m[1]] = m[2].trim()
  }
  return out
}

/** '#RGB' '#RRGGBB' 'rgb(a)(…)' → {r,g,b,a} (0~255, a 0~1). 색이 아니면 null */
export function parseColor(v) {
  const s = String(v).trim()
  let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 }
  }
  m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i)
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] }
  return null
}

/** 반투명 전경을 불투명 배경 위에 합성 */
export function composite(fg, bg) {
  const a = fg.a
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 }
}

function channel(c) {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

export function luminance({ r, g, b }) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrast(fg, bg) {
  if (bg.a !== 1) throw new Error('배경은 불투명이어야 한다')
  const f = fg.a === 1 ? fg : composite(fg, bg)
  const [l1, l2] = [luminance(f), luminance(bg)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

function resolve(tokens, ref) {
  const raw = ref.startsWith('#') ? ref : tokens[ref]
  if (raw === undefined) throw new Error(`토큰 --sl-${ref} 없음`)
  const c = parseColor(raw)
  if (!c) throw new Error(`--sl-${ref}: 색이 아님(${raw})`)
  return c
}

/** 모든 쌍을 재고 결과 배열을 돌려준다 */
export function checkPairs(tokens, pairs = PAIRS) {
  return pairs.map(([fg, bg, min, use]) => {
    const ratio = contrast(resolve(tokens, fg), resolve(tokens, bg))
    return { fg, bg, min, use, ratio, ok: ratio >= min }
  })
}

function main() {
  const tokens = parseTokens(readFileSync(TOKENS_CSS, 'utf8'))
  const rows = checkPairs(tokens)
  for (const r of rows) {
    const mark = r.ok ? 'OK  ' : 'FAIL'
    console.log(`${mark} ${r.ratio.toFixed(2).padStart(5)}:1 (≥${r.min})  ${r.fg} / ${r.bg}  — ${r.use}`)
  }
  const bad = rows.filter((r) => !r.ok)
  if (bad.length) {
    console.error(`\n대비 미달 ${bad.length}건`)
    process.exit(1)
  }
  console.log(`\n대비 ${rows.length}쌍 전부 통과`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
