// PR4 글자 선검사(#355, D-1210-08) — 판정 픽스처 테스트. 기대값을 먼저 정했다. 합성 픽셀·합성 글자 rect만 쓴다(브라우저 0).
// 브라우저에서 실제 CSS(clip·opacity·뷰 밖·가림·말줄임·11px·대비 4.4)를 그려 보는 쪽은 selftest.mts다.
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../../../src/lib/spill/levels'
import type { LevelDef } from '../../../src/lib/spill/level/define'
import { answerKey, contrast, inkOf, judge, keyHash, pickBest, SEAL, SCENES, type Box, type Probe, type Rgb, type Shots } from './judge'

const W = 120
const H = 64
const WHITE: Rgb = [255, 255, 255]
const gray = (v: number): Rgb => [v, v, v]

/** 배경 한 색 이미지 */
function img(bg: Rgb) {
  const data = new Uint8Array(W * H * 4)
  for (let i = 0; i < W * H; i++) data.set([...bg, 255], i * 4)
  return { width: W, height: H, data }
}
/** 글자 몸통 흉내: box 안 가운데 세로 획(2px 폭)을 색 c로 칠한다 */
function stroke(im: ReturnType<typeof img>, b: Box, c: Rgb, dpr = 1) {
  const x = Math.floor((b.x + b.w / 2) * dpr)
  for (let y = Math.floor(b.y * dpr) + 1; y < Math.ceil((b.y + b.h) * dpr) - 1; y++)
    for (const dx of [0, 1]) im.data.set([...c, 255], (y * W + x + dx) * 4)
}

/** 'Par 4' 한 줄 — 글자 칸 8px 폭, 높이 fontPx */
function probe(fontPx: number, opt: { offscreen?: boolean; hints?: string[] } = {}): Probe {
  const y = opt.offscreen ? -200 : 10
  const word = (text: string, x0: number) => ({
    text,
    fontPx,
    chars: [...text].map((ch, k) => ({ ch, box: { x: x0 + k * 8, y, w: 8, h: Math.min(fontPx, 28) } })),
  })
  return { text: 'Par 4', el: 'span.fixture', words: [word('Par', 4), word('4', 40)], hints: opt.hints ?? [] }
}
/** on = 글자를 color로 그린 장, off = 글자 없는 장(배경만). draw=false면 on도 배경만(clip·opacity 0처럼 안 그려짐) */
function shots(p: Probe, color: Rgb, o: { bg?: Rgb; draw?: boolean | ((k: number) => boolean); dpr?: number } = {}): Shots {
  const dpr = o.dpr ?? 1
  const bg = o.bg ?? WHITE
  const on = img(bg)
  const off = img(bg)
  let k = 0
  for (const w of p.words)
    for (const c of w.chars) {
      const d = typeof o.draw === 'function' ? o.draw(k) : o.draw !== false
      if (d && c.box && c.box.y >= 0) stroke(on, c.box, color, dpr)
      k++
    }
  return { on, off, origin: { x: 0, y: 0 }, dpr }
}
const run = (p: Probe, s: Shots | null) => judge(p, inkOf(p, s))

describe('hud-text 판정 — 실패해야 하는 경우', () => {
  it('숨긴 글자(clip·opacity 0): on·off가 같으면 잉크 0 → FAIL', () => {
    const p = probe(16, { hints: ['clip'] })
    const v = run(p, shots(p, gray(34), { draw: false }))
    expect(v.ok).toBe(false)
    expect(v.why[0]).toMatch(/^안 그려짐 0\/4자\(clip\)/)
  })
  it('화면 밖: 글자 rect가 이미지 밖 → FAIL', () => {
    const p = probe(16, { offscreen: true, hints: ['뷰 밖'] })
    expect(run(p, shots(p, gray(34))).ok).toBe(false)
    expect(run(p, null).ok).toBe(false)
  })
  it('말줄임·일부 가림: 한 글자라도 잉크 0이면 FAIL', () => {
    const p = probe(16)
    const v = run(p, shots(p, gray(34), { draw: (k) => k !== 3 }))
    expect(v.ok).toBe(false)
    expect(v.why[0]).toMatch(/3\/4자/)
  })
  it('11px 글자 → FAIL(크기)', () => {
    const p = probe(11)
    const v = run(p, shots(p, gray(34)))
    expect(v.ok).toBe(false)
    expect(v.why.join(' ')).toMatch(/11px < 12/)
  })
  it('대비 4.4(#787878 on 흰) → FAIL', () => {
    expect(contrast(gray(120), WHITE)).toBeGreaterThan(4.4)
    expect(contrast(gray(120), WHITE)).toBeLessThan(4.45)
    const p = probe(16)
    const v = run(p, shots(p, gray(120)))
    expect(v.ok).toBe(false)
    expect(v.why.join(' ')).toMatch(/대비 4\.4\d? < 4\.5/)
  })
  it('큰 글자(≥24px)도 대비 3.0 미만이면 FAIL', () => {
    const p = probe(24)
    expect(run(p, shots(p, gray(150))).ok).toBe(false) // #969696 on 흰 ≈ 2.96
  })
  it('후보가 없으면(aria 전용) FAIL', () => {
    const v = pickBest([], true)
    expect(v.ok).toBe(false)
    expect(v.why[0]).toMatch(/aria 전용/)
  })
})

describe('hud-text 판정 — 통과해야 하는 경우', () => {
  it('12px·대비 4.54(#767676) → PASS', () => {
    const p = probe(12)
    const v = run(p, shots(p, gray(118)))
    expect(v.why).toEqual([])
    expect(v.ok).toBe(true)
  })
  it('24px·대비 3.0 이상(#949494 ≈ 3.03) → PASS', () => {
    const p = probe(24)
    expect(run(p, shots(p, gray(148))).ok).toBe(true)
  })
  it('어두운 배경 위 밝은 글자도 픽셀 대비로 잰다', () => {
    const p = probe(14)
    const v = run(p, shots(p, gray(240), { bg: gray(20) }))
    expect(v.ok).toBe(true)
    expect(v.words[0].contrast).toBeGreaterThan(14)
  })
  it('DPR 2: 이미지 px = CSS px × 2로 읽는다', () => {
    const p = probe(13)
    expect(run(p, shots(p, gray(30), { dpr: 2 })).ok).toBe(true)
    // 같은 그림을 dpr 1로 읽으면 글자 칸이 어긋나 잉크를 놓친다(배율을 무시한 구현은 여기서 갈린다)
    expect(run(p, { ...shots(p, gray(30), { dpr: 2 }), dpr: 1 }).ok).toBe(false)
  })
  it('후보 여럿이면 PASS 하나로 충분', () => {
    const p = probe(16)
    const bad = run(p, shots(p, gray(34), { draw: false }))
    const good = run(p, shots(p, gray(34)))
    expect(pickBest([bad, good], false).ok).toBe(true)
    expect(pickBest([bad], false).ok).toBe(false)
  })
})

describe('hud-text 정답표(레벨 데이터에서만, sha256 봉인)', () => {
  const key = answerKey(LEVELS as LevelDef[])
  it('장면은 공개 판 1-8·1-5·2-5뿐(2-8·2-9 0)', () => {
    expect(key.map((k) => k.id)).toEqual(SCENES.map((s) => s.id))
    expect(key.some((k) => /^2-[89]$/.test(k.id))).toBe(false)
  })
  it('칸마다 정답이 1개 이상이고, 정답 정규식이 정답 문장에 맞는다', () => {
    for (const k of key)
      for (const c of ['qty', 'avoid', 'par'] as const) {
        expect(k.cells[c].length, `${k.id} ${c}`).toBeGreaterThan(0)
        for (const w of k.cells[c]) expect(new RegExp(w.re, w.flags).test(w.label), `${k.id} ${c} ${w.label}`).toBe(true)
      }
  })
  it('수량 정규식은 다른 수 안의 숫자에 맞지 않는다(150 ≠ 1500·15.0)', () => {
    const w = key[0].cells.qty[0]
    const re = new RegExp(w.re)
    expect(re.test(`0/${w.label}`)).toBe(true)
    expect(re.test(`0/${w.label}0`)).toBe(false)
    expect(re.test(`1.${w.label}`)).toBe(false)
  })
  it('봉인 해시가 지금 레벨 데이터와 같다(정답표가 사람 판독 전에 바뀌지 않았다)', () => {
    expect(keyHash(key)).toBe(SEAL)
  })
})
