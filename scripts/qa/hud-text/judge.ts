/**
 * PR4 글자 선검사(#355, D-1210-08) — 판정만 하는 순수 함수. 브라우저 없이 vitest(unit)에서 돈다.
 *
 * '그려진 글자'는 DOM이 아니라 픽셀로 정한다. 같은 영역을 두 번 찍는다 — on(그대로)·off(그 요소 글자만 투명).
 * 글자 칸(Range 한 글자 rect) 안에서 두 장이 다른 픽셀이 '잉크'다. clip·opacity 0·visibility·뷰 밖·다른 요소에 가림·말줄임으로
 * 안 그려진 글자는 두 장이 같아 잉크 0이 된다(innerText·checkVisibility는 clip 글자를 '보임'으로 낸다 — 아트 실측).
 * 대비는 잉크 픽셀의 on 색 대 off 색(바로 그 자리 배경)이다. 낱말마다 가장 진한 픽셀(글자 몸통)을 쓰고, 칸 값은 낱말 중 최저다.
 *
 * 정답표는 레벨 데이터(describe.ts goalText·par)로 만들고 sha256으로 봉인한다(SEAL). 데이터가 바뀌면 judge.test가 빨강이다.
 */
import { createHash } from 'node:crypto'
import type { LevelDef } from '../../../src/lib/spill/level/define'
import { goalText } from '../../../src/lib/spill/client/describe'

export const MIN_PX = 12
export const MIN_CONTRAST = 4.5
/** 큰 글자(≥24px)는 3.0(카드 #355) */
export const LARGE_PX = 24
export const LARGE_CONTRAST = 3
/** 잉크 = on·off 중 한 채널이라도 이만큼 다른 픽셀(압축·감마 흔들림보다 크게, 4.5 대비 글자 몸통보다 훨씬 작게) */
export const INK_DELTA = 24

export type Rgb = [number, number, number]
export interface Box { x: number; y: number; w: number; h: number }
export interface Rgba { width: number; height: number; data: Uint8Array }

const lin = (v: number) => {
  const c = v / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
export const luminance = ([r, g, b]: Rgb) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
export function contrast(a: Rgb, b: Rgb): number {
  const x = luminance(a)
  const y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** 브라우저가 낸 한 글자(공백 제외). box는 CSS px 뷰포트 좌표, null이면 rect 0(display:none 등) */
export interface ProbeChar { ch: string; box: Box | null }
export interface ProbeWord { text: string; chars: ProbeChar[]; fontPx: number }
/** 정답 하나와 맞은 글자 한 벌(후보). hints는 DOM 진단(판정에 쓰지 않는다 — 이유 설명용) */
export interface Probe { text: string; el: string; words: ProbeWord[]; hints: string[] }
/** 같은 영역의 두 장. origin = 이미지 (0,0)의 CSS 좌표, dpr = CSS px당 이미지 px */
export interface Shots { on: Rgba; off: Rgba; origin: { x: number; y: number }; dpr: number }

export interface WordInk { text: string; drawn: number; total: number; contrast: number; fontPx: number }

/** 낱말마다: 잉크가 있는 글자 수, 잉크 픽셀 대비 최대(글자 몸통). shots가 null이면(뷰 밖) 전부 0 */
export function inkOf(p: Probe, shots: Shots | null): WordInk[] {
  return p.words.map((w) => {
    let drawn = 0
    let best = 0
    for (const c of w.chars) {
      const r = shots && c.box ? inkIn(shots, c.box) : { n: 0, best: 0 }
      if (r.n > 0) drawn++
      if (r.best > best) best = r.best
    }
    return { text: w.text, drawn, total: w.chars.length, contrast: Math.round(best * 100) / 100, fontPx: Math.round(w.fontPx * 100) / 100 }
  })
}

function inkIn(s: Shots, b: Box): { n: number; best: number } {
  const { on, off, dpr } = s
  const x0 = Math.max(0, Math.floor((b.x - s.origin.x) * dpr))
  const y0 = Math.max(0, Math.floor((b.y - s.origin.y) * dpr))
  const x1 = Math.min(on.width, Math.ceil((b.x + b.w - s.origin.x) * dpr))
  const y1 = Math.min(on.height, Math.ceil((b.y + b.h - s.origin.y) * dpr))
  let n = 0
  let best = 0
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const i = (y * on.width + x) * 4
      const a: Rgb = [on.data[i], on.data[i + 1], on.data[i + 2]]
      const z: Rgb = [off.data[i], off.data[i + 1], off.data[i + 2]]
      if (Math.max(Math.abs(a[0] - z[0]), Math.abs(a[1] - z[1]), Math.abs(a[2] - z[2])) < INK_DELTA) continue
      n++
      const c = contrast(a, z)
      if (c > best) best = c
    }
  return { n, best }
}

export interface Verdict { ok: boolean; why: string[]; text: string; el: string; words: WordInk[]; hints: string[] }

/** 후보 하나 판정: 모든 글자에 잉크, 낱말마다 ≥12px, 대비 ≥4.5(≥24px는 3.0) */
export function judge(p: Probe, ink: WordInk[]): Verdict {
  const why: string[] = []
  const total = ink.reduce((a, w) => a + w.total, 0)
  const drawn = ink.reduce((a, w) => a + w.drawn, 0)
  if (total === 0 || drawn < total) why.push(`안 그려짐 ${drawn}/${total}자${p.hints.length ? `(${p.hints.join('·')})` : ''}`)
  for (const w of ink) {
    if (w.fontPx < MIN_PX) why.push(`'${w.text}' ${w.fontPx}px < ${MIN_PX}`)
    const need = w.fontPx >= LARGE_PX ? LARGE_CONTRAST : MIN_CONTRAST
    if (w.drawn > 0 && w.contrast < need) why.push(`'${w.text}' 대비 ${w.contrast} < ${need}`)
  }
  return { ok: why.length === 0, why, text: p.text, el: p.el, words: ink, hints: p.hints }
}

/** 정답 하나(예: 수량 150)의 판정: 후보 중 하나라도 PASS면 PASS. 후보 0이면 aria 전용·글자 없음 */
export function pickBest(vs: Verdict[], ariaOnly: boolean): Verdict {
  const pass = vs.find((v) => v.ok)
  if (pass) return pass
  if (!vs.length) return { ok: false, why: [ariaOnly ? 'aria 전용(화면 글자 0)' : '글자 없음'], text: '', el: '', words: [], hints: ariaOnly ? ['aria'] : [] }
  const score = (v: Verdict) => v.words.reduce((a, w) => a + w.drawn, 0) * 1000 - v.why.length
  return [...vs].sort((a, b) => score(b) - score(a))[0]
}

// ---------------------------------------------------------------- 장면·정답표

export const WIDTHS = [390, 900, 1366] as const
/** 판 × 상태(D-1210-08): 1-8 준비 첫 화면 · 1-5 Retry 뒤 · 2-5 Run 결정 틱(page.clock 고정) */
export const SCENES = [
  { id: '1-8', state: 'ready' },
  { id: '1-5', state: 'retry' },
  { id: '2-5', state: 'run' },
] as const
export type CellKey = 'qty' | 'avoid' | 'par'
export const CELLS: CellKey[] = ['qty', 'avoid', 'par']

/** 칸 하나의 정답: 찾을 글자(정규식 원문·플래그). 수량처럼 여러 개면 전부 그려져야 PASS */
export interface Want { label: string; re: string; flags: string }
export interface KeyEntry { id: string; name: string; cells: Record<CellKey, Want[]> }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * 정답표 — 레벨 데이터에서만 만든다(손으로 쓴 값 0).
 *  qty: fill 목표마다 need(goalText 'Fill the pot with N cells')
 *  avoid: bad 목표의 대상 명사(goalText 'Keep … out of the skull pot' → 'skull pot')
 *  par: 'Par N moves in S.Ss'(진행 줄·레벨 카드 꼴, 콜론 있어도 됨)
 */
export function answerKey(levels: LevelDef[]): KeyEntry[] {
  return SCENES.map(({ id }) => {
    const def = levels.find((l) => l.id === id)
    if (!def) throw new Error(`정답표: 판 ${id}이 없다`)
    if (!def.par) throw new Error(`정답표: ${id}에 par가 없다`)
    const qty = def.targets
      .filter((t) => t.kind === 'fill')
      .map((t) => {
        const m = /with (\d+) cells/.exec(goalText(t))
        if (!m) throw new Error(`정답표: ${id} fill 문장에 수량이 없다`)
        return { label: m[1], re: `(?<![\\d.])${m[1]}(?![\\d.])`, flags: '' }
      })
    const avoid = def.targets
      .filter((t) => t.kind === 'bad')
      .map((t) => {
        const m = /out of the (.+)$/.exec(goalText(t))
        if (!m) throw new Error(`정답표: ${id} bad 문장에 대상이 없다`)
        return { label: m[1], re: esc(m[1]), flags: 'i' }
      })
    const { moves, secs } = def.par
    const s = secs.toFixed(1)
    const par = [{ label: `Par ${moves} ${moves === 1 ? 'move' : 'moves'} in ${s}s`, re: `Par:?\\s*${moves}\\s+moves?\\s+in\\s+${esc(s)}s`, flags: '' }]
    if (!qty.length || !avoid.length) throw new Error(`정답표: ${id}에 수량·피할 것이 없다`)
    return { id, name: def.name, cells: { qty, avoid, par } }
  })
}

export const keyHash = (key: KeyEntry[]) => createHash('sha256').update(JSON.stringify(key)).digest('hex')

/** 봉인값(12-10, main 40b0526 레벨 데이터). 사람 판독 전에 이 값을 #355·#316에 적는다. 바꾸려면 회의 결정이 필요하다 */
export const SEAL = '561b299c67ef1957d75578f333576ae6257db21e9f0c685bcfc7df9121e193bf'
