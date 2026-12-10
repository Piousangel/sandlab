/**
 * 스타일 인자 가드(카드 #363, D-1210-09) — 새 BoardStyle 값(#297 ㉮′ 2회차 ② 시안 'v2r2')이 조용히 다른 경로로 떨어지지 않는다.
 * 15회차 회의가 찾은 함정 세 가지를 하나씩 잡는다:
 *   ① 모르는 플래그 값을 조용히 v2로 바꾸던 것 → throw, 플래그 값 = BOARD_STYLE = boardStyle()
 *   ② `layered = style === 'v2'` → 새 값이 단일 캔버스 경로로 떨어짐 → 겹침 스타일은 isLayeredStyle 하나로
 *   ③ 배경 캐시 키가 scale뿐 → 스타일을 바꿔도 앞 스타일 배경이 나옴 → 키 = (scale, 스타일)
 * 기존 render 5파일(board-v2·board-v3·legibility·material·backdrop)은 vitest.config.ts `render-v2r2` 프로젝트가
 * NEXT_PUBLIC_BOARD_STYLE=v2r2로 그대로 다시 돈다(새 기준 없음). 이 파일도 두 프로젝트에서 돈다.
 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { BOARD_STYLE, BOARD_STYLES, boardStyle, isLayeredStyle, parseBoardStyle, plainBackdrop, setBoardStyle, SpillRenderer } from './canvas'
import { backdropBase } from './terrain'

afterAll(() => setBoardStyle(BOARD_STYLE))

const sha = (a: Uint32Array) => createHash('sha256').update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest('hex').slice(0, 16)

describe('함정 ① 플래그 값 — 모르는 값은 throw, 조용한 v2 대체 없음', () => {
  it('알려진 값은 그대로, 비어 있으면 기본 v2', () => {
    for (const s of BOARD_STYLES) expect(parseBoardStyle(s)).toBe(s)
    expect(parseBoardStyle(undefined)).toBe('v2')
    expect(parseBoardStyle('')).toBe('v2')
  })
  it.each(['v3', 'V2', 'v2 ', ' classic', 'v2-r2', 'true'])('모르는 값 %j → throw', (v) => {
    expect(() => parseBoardStyle(v)).toThrow(/NEXT_PUBLIC_BOARD_STYLE/)
  })
  it('플래그 값 = BOARD_STYLE = 로드 직후 boardStyle()', () => {
    const env = process.env.NEXT_PUBLIC_BOARD_STYLE
    expect(BOARD_STYLE).toBe(env ? env : 'v2')
    expect(boardStyle()).toBe(BOARD_STYLE)
  })
  it('setBoardStyle도 모르는 값을 거절한다', () => {
    expect(() => setBoardStyle('v3' as never)).toThrow(/NEXT_PUBLIC_BOARD_STYLE/)
    expect(boardStyle()).toBe(BOARD_STYLE)
  })
})

describe('함정 ② 새 값도 겹침(layered) 경로', () => {
  const fakeCanvas = () => ({
    width: 0, height: 0, style: {} as Record<string, string>,
    getContext: () => ({ createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) }),
  }) as unknown as HTMLCanvasElement
  it.each([['v2', true], ['v2r2', true], ['v1', false], ['classic', false]] as const)('%s → layered %s', (s, want) => {
    vi.stubGlobal('document', { createElement: fakeCanvas })
    try {
      setBoardStyle(s)
      expect(isLayeredStyle()).toBe(want)
      expect(new SpillRenderer(fakeCanvas(), fakeCanvas(), null).layered).toBe(want)
    } finally {
      vi.unstubAllGlobals()
      setBoardStyle(BOARD_STYLE)
    }
  })
  it("렌더·화면 코드에 'v2' 문자열 비교가 남아 있지 않다(겹침 여부는 isLayeredStyle 하나)", () => {
    const roots = ['src/lib/spill/render', 'src/components/spill', 'src/ui-next']
    const bad: string[] = []
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = join(d, f)
        if (statSync(p).isDirectory()) { walk(p); continue }
        if (!/\.(ts|tsx)$/.test(f) || /\.test\.tsx?$/.test(f) || f === 'style.ts') continue
        const src = readFileSync(p, 'utf8')
        if (/(boardStyle\(\)|\bstyle)\s*[!=]==\s*'v2'/.test(src)) bad.push(p)
      }
    }
    for (const r of roots) walk(r)
    expect(bad).toEqual([])
  })
})

describe('함정 ③ 배경 캐시 키 = (scale, 스타일)', () => {
  it('v2 ↔ v2r2를 오가도 각자 배경이 나온다(같은 스타일은 같은 객체 = 캐시)', () => {
    try {
      setBoardStyle('v2')
      const a1 = backdropBase(1), a3 = backdropBase(3)
      setBoardStyle('v2r2')
      const b1 = backdropBase(1), b3 = backdropBase(3)
      expect(sha(b1)).not.toBe(sha(a1))
      expect(sha(b3)).not.toBe(sha(a3))
      expect(plainBackdrop()).toBe(b1)
      setBoardStyle('v2')
      expect(backdropBase(1)).toBe(a1)
      expect(backdropBase(3)).toBe(a3)
      expect(plainBackdrop()).toBe(a1)
    } finally { setBoardStyle(BOARD_STYLE) }
  })
  it('기본값 변경 0: v2·v1·classic 배경 픽셀은 카드 #363 전과 같다(sha256 앞 16자)', () => {
    try {
      for (const s of ['v2', 'v1', 'classic'] as const) {
        setBoardStyle(s)
        expect(sha(backdropBase(1))).toBe('579726c5d2253e7f')
        expect(sha(backdropBase(4))).toBe('6d33db299cb6ca33')
      }
    } finally { setBoardStyle(BOARD_STYLE) }
  })
})
