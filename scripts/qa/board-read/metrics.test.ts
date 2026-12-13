/**
 * 보드 판독 지표(#337, D-1210-01) — 합성 격자·합성 이미지로 지표 함수를 검사한다. 브라우저·시뮬 없이 CI unit에서 돈다.
 *
 * 구조: `spec(impl)`이 기대값 묶음(경계값 포함)을 돌려 틀린 항목 이름을 돌려준다.
 * - 진짜 구현(metrics.ts)은 0건이어야 한다.
 * - 오답 검사: 지표 로직을 한 군데만 바꾼 변형(MUTANTS)은 각각 1건 이상 틀려야 한다(빨강). 변형이 통과하면 기대값이 그 오류를 못 잡는다는 뜻이다.
 */
import { describe, expect, it } from 'vitest'
import * as real from './metrics'
import type { Rgba } from '../board-crop/png'

type Impl = typeof real
const near = (a: number, b: number, eps: number) => Math.abs(a - b) <= eps

// ---------- 합성 장면 ----------

/** w×h 격자(0 = 빈 칸). cells: [x, y, 재료] */
function grid(w: number, h: number, cells: [number, number, number][]): Uint8Array {
  const g = new Uint8Array(w * h)
  for (const [x, y, m] of cells) g[y * w + x] = m
  return g
}
const mask = (w: number, h: number, on: [number, number][]) => grid(w, h, on.map(([x, y]) => [x, y, 1]))

/** 셀 하나 = s×s 기기 픽셀. color(x, y) → [r, g, b] */
function image(gw: number, gh: number, s: number, color: (cx: number, cy: number) => [number, number, number]): Rgba {
  const width = gw * s, height = gh * s
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const [r, g, b] = color(Math.floor(x / s), Math.floor(y / s))
    const o = (y * width + x) * 4
    data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = 255
  }
  return { width, height, data }
}
/** 기기 픽셀 단위로 그리는 이미지 */
function imagePx(width: number, height: number, color: (x: number, y: number) => [number, number, number]): Rgba {
  return image(width, height, 1, color)
}

const WATER = 2, EMPTY = 0, WALL = 1, DIRT = 3
const GRAY: [number, number, number] = [119, 119, 119] // L* ≈ 50
const DARK: [number, number, number] = [40, 30, 26] // 빈 공간(갈색 기)
const RED: [number, number, number] = [220, 40, 40]
const BLUE: [number, number, number] = [60, 150, 240] // 물 규칙에 맞음

// ---------- 기대값 묶음 ----------

function spec(m: Impl): string[] {
  const bad: string[] = []
  const ok = (name: string, cond: boolean) => { if (!cond) bad.push(name) }

  // 1. 연결 성분: 대각선 두 칸은 4-연결이면 2개, 8-연결이면 1개
  {
    const diag = mask(3, 3, [[0, 0], [1, 1]])
    ok('components 4-연결 대각선 = 2개', JSON.stringify(m.components(diag, 3, 3, 4)) === '[1,1]')
    ok('components 8-연결 대각선 = 1개', JSON.stringify(m.components(diag, 3, 3, 8)) === '[2]')
    // 가로 경계: 왼쪽 끝과 윗줄 오른쪽 끝은 이웃이 아니다(행 넘김 금지)
    const wrap = mask(3, 2, [[2, 0], [0, 1]])
    ok('components 행 넘김 없음', m.components(wrap, 3, 2, 4).length === 2 && m.components(wrap, 3, 2, 8).length === 2)
    ok('components 크기 내림차순', JSON.stringify(m.components(mask(5, 1, [[0, 0], [2, 0], [3, 0], [4, 0]]), 5, 1, 4)) === '[3,1]')
  }

  // 2. 조각남: 크기 1·2·3 성분 → 2셀 이하 2개(경계 2 포함, 3 제외), 최대 성분 3/6
  {
    const w = 9, h = 1
    const g = mask(w, h, [[0, 0], [2, 0], [3, 0], [5, 0], [6, 0], [7, 0]])
    const f = m.fragmentation(g, w, h, { conn: 4, smallMax: 2 })
    ok('fragmentation cells', f.cells === 6)
    ok('fragmentation comps', f.comps === 3)
    ok('fragmentation small(≤2 경계 포함)', f.small === 2)
    ok('fragmentation smallShare', near(f.smallShare, 2 / 3, 1e-9))
    ok('fragmentation largestShare = 최대/전체 셀', near(f.largestShare, 0.5, 1e-9))
    const z = m.fragmentation(new Uint8Array(4), 2, 2, { conn: 4, smallMax: 2 })
    ok('fragmentation 빈 마스크 = 0(NaN 아님)', z.cells === 0 && z.comps === 0 && z.smallShare === 0 && z.largestShare === 0)
    // 4-연결 대각선 사슬(셀 격자 기준): 1셀 성분 3개 → 전부 외톨이
    const chain = mask(3, 3, [[0, 0], [1, 1], [2, 2]])
    ok('fragmentation 4-연결 대각선 사슬 = 외톨이 3', m.fragmentation(chain, 3, 3, { conn: 4, smallMax: 2 }).small === 3)
  }

  // 3. 떨어지는 물 = 아래로 물만 이어지다 빈 칸을 만나는 물 셀(세로 줄기 전체)
  {
    const w = 5, h = 4
    const g = grid(w, h, [
      [0, 0, WATER], // 아래 빈 칸 → 떨어짐
      [1, 0, WATER], [1, 1, WATER], // 세로 2칸 줄기, 아래 빈 칸 → 둘 다 떨어짐
      [2, 1, WATER], [2, 2, WALL], // 아래가 벽 → 아님
      [3, 1, WATER], [3, 2, WATER], [3, 3, WALL], // 벽 위에 쌓인 물 → 둘 다 아님
      [4, 3, WATER], // 맨 아랫줄 → 아님(받쳐짐)
    ])
    const f = m.fallingMask(g, w, h, WATER, EMPTY)
    ok('fallingMask 아래 빈 칸', f[0] === 1)
    ok('fallingMask 세로 줄기 전체', f[1] === 1 && f[1 * w + 1] === 1)
    ok('fallingMask 아래 벽이면 제외', f[1 * w + 2] === 0)
    ok('fallingMask 받쳐진 물기둥 제외', f[1 * w + 3] === 0 && f[2 * w + 3] === 0)
    ok('fallingMask 맨 아랫줄 제외', f[3 * w + 4] === 0)
    ok('fallingMask 합계', f.reduce((a, b) => a + b, 0) === 3)
    // 4-연결 성분: (0,0)·(1,0)·(1,1)이 한 성분 3칸. '바로 아래 빈 칸만' 정의면 (0,0)·(1,1) 대각선 외톨이 2개가 된다
    ok('fallingMask → 세로 줄기가 한 성분', JSON.stringify(m.components(f, w, h, 4)) === '[3]')
  }

  // 4. 줄기 가로 폭 중앙값(행마다 가로 연속 구간) — 1, 1, 3 → 1 / 짝수 개면 두 가운데 평균
  {
    const w = 5, h = 3
    ok('medianRun 홀수', m.medianRun(mask(w, h, [[0, 0], [2, 1], [1, 2], [2, 2], [3, 2]]), w, h) === 1)
    ok('medianRun 짝수 = 가운데 둘 평균', m.medianRun(mask(w, h, [[0, 0], [1, 1], [2, 1], [3, 1], [4, 1]]), w, h) === 2.5)
    ok('medianRun 행 끝에서 구간 닫힘', m.medianRun(mask(2, 2, [[1, 0], [0, 1]]), 2, 2) === 1)
    ok('medianRun 빈 마스크 0', m.medianRun(new Uint8Array(4), 2, 2) === 0)
  }

  // 5. 재료 비율
  ok('cellShare', near(m.cellShare(grid(4, 1, [[0, 0, DIRT], [1, 0, DIRT], [2, 0, WALL]]), [DIRT]), 0.5, 1e-9))
  ok('cellShare 여러 재료', near(m.cellShare(grid(4, 1, [[0, 0, DIRT], [2, 0, WALL]]), [DIRT, WALL]), 0.5, 1e-9))

  // 6. 색: CIELAB(D65)
  {
    const white = m.srgbToLab(255, 255, 255), black = m.srgbToLab(0, 0, 0), gray = m.srgbToLab(...GRAY)
    ok('lab 흰색 L*=100', near(white[0], 100, 0.05) && near(white[1], 0, 0.05) && near(white[2], 0, 0.05))
    ok('lab 검정 L*=0', near(black[0], 0, 0.01))
    ok('lab #777777 L*≈50', near(gray[0], 50.03, 0.1))
    ok('deltaE76', near(m.deltaE76([50, 0, 0], [53, 4, 0]), 5, 1e-9))
    ok('median 홀수', m.median([5, 1, 3]) === 3)
    ok('median 짝수 = 가운데 둘 평균', m.median([1, 2, 10, 20]) === 6)
    ok('median 빈 배열 = NaN 아님(0)', m.median([]) === 0)
  }

  // 7. 픽셀 분류(회의 규칙): 갈색 = r>g>b, Rec.709 luma < 70, r−b > 8 / 물 = b>r+60, b>g+15, b>120
  {
    ok('brown 빈 공간색', m.isBrownPx(51, 36, 28))
    ok('brown 아님: 벽 회청', !m.isBrownPx(106, 118, 144))
    ok('brown 아님: 밝은 흙(luma ≥ 70)', !m.isBrownPx(255, 191, 122))
    ok('brown 경계 r−b = 8은 제외', !m.isBrownPx(40, 36, 32) && m.isBrownPx(41, 36, 32))
    ok('brown 경계 luma 70(69.5 포함·71.4 제외·80.6 제외)', m.isBrownPx(98, 64, 40) && !m.isBrownPx(100, 66, 40) && !m.isBrownPx(110, 75, 50))
    ok('water 파랑', m.isWaterPx(...BLUE))
    ok('water 경계 b = 120 제외', !m.isWaterPx(20, 40, 120) && m.isWaterPx(20, 40, 121))
    ok('water 아님: 하늘빛 회색', !m.isWaterPx(150, 170, 200))
  }

  // 8. 셀 중심 표본(안쪽 셀만): 4×4 격자, 셀 3px, 가운데 2×2만 흙 → 흙 안쪽 셀 0개(모두 가장자리), 빈 칸 안쪽은 테두리 제외
  {
    const gw = 6, gh = 6, s = 3
    const cells: [number, number, number][] = []
    for (let y = 1; y < 5; y++) for (let x = 1; x < 5; x++) cells.push([x, y, DIRT])
    const g = grid(gw, gh, cells)
    const img = image(gw, gh, s, (x, y) => (g[y * gw + x] === DIRT ? [250, 190, 120] : DARK))
    const dirtIn = m.cellSamples(img, g, gw, gh, DIRT, true)
    const dirtAll = m.cellSamples(img, g, gw, gh, DIRT, false)
    ok('cellSamples 안쪽 = 4-이웃 같은 재료(4×4 덩어리 → 2×2)', dirtIn.length === 4)
    ok('cellSamples 전체', dirtAll.length === 16)
    ok('cellSamples 색', dirtIn.every((l) => near(l[0], m.srgbToLab(250, 190, 120)[0], 1e-6)))
    // 셀 중심 픽셀을 집는다: 셀 경계 픽셀만 다른 색이어도 중심은 원래 색
    const edged = image(gw * s, gh * s, 1, (x, y) => (x % s === 0 || y % s === 0 ? RED : g[Math.floor(y / s) * gw + Math.floor(x / s)] === DIRT ? [250, 190, 120] : DARK))
    ok('cellSamples 셀 중심 픽셀', m.cellSamples(edged, g, gw, gh, DIRT, false).every((l) => near(l[0], m.srgbToLab(250, 190, 120)[0], 1e-6)))
  }

  // 9. 위험 표식 대비: 회색 바깥 + 어두운 안쪽 + 2px 빨강 윤곽(상자 경계 위)
  {
    const W = 60, H = 40, rect = { x0: 20, y0: 10, x1: 40, y1: 30 }
    const color = (outline: [number, number, number]) => imagePx(W, H, (x, y) => {
      const inside = x >= rect.x0 && x < rect.x1 && y >= rect.y0 && y < rect.y1
      const onEdge = inside && (x < rect.x0 + 2 || x >= rect.x1 - 2 || y < rect.y0 + 2 || y >= rect.y1 - 2)
      return onEdge ? outline : inside ? DARK : GRAY
    })
    const r = m.markerContrast(color(RED), rect, { band: 3, ring: 6, deMin: 12, dpr: 2 })
    const Lred = m.srgbToLab(...RED)[0], Lgray = m.srgbToLab(...GRAY)[0], Ldark = m.srgbToLab(...DARK)[0]
    ok('marker dLOut = |L*(윤곽) − L*(바깥)|', near(r.dLOut, Math.abs(Lred - Lgray), 0.01))
    ok('marker dLIn = |L*(윤곽) − L*(안쪽)|', near(r.dLIn, Math.abs(Lred - Ldark), 0.01))
    ok('marker 픽셀 수 = 윤곽 2px 띠', r.px === 20 * 20 - 16 * 16)
    ok('marker CSS 크기 = 기기 px ÷ dpr', r.cssW === 10 && r.cssH === 10)
    ok('marker dE ≥ dLOut(색상 차 포함)', r.dE >= r.dLOut)
    // 경계: 윤곽이 바깥과 같은 색이면 표식 픽셀 0 → 대비 0
    const none = m.markerContrast(color(GRAY), rect, { band: 3, ring: 6, deMin: 12, dpr: 2 })
    ok('marker 윤곽 없음 → px 0·dLOut 0', none.px === 0 && none.dLOut === 0 && none.cssW === 0)
    // 같은 명도·다른 색상(hue만) → dLOut ≈ 0, dE 큼(회의 ①: '색상으로만 구분')
    const iso = m.srgbToLab(...GRAY)[0]
    const isoRed: [number, number, number] = [175, 95, 95]
    const hueOnly = m.markerContrast(color(isoRed), rect, { band: 3, ring: 6, deMin: 12, dpr: 2 })
    ok('marker hue만 다름 → dLOut < 3, dE > 15', near(m.srgbToLab(...isoRed)[0], iso, 3) && hueOnly.dLOut < 3 && hueOnly.dE > 15)
  }

  // 10. 물 픽셀 판정 vs 격자(recall·precision)·끝 프레임 흔적(준비 화면 대비)
  {
    const gw = 4, gh = 2, s = 2
    const g = grid(gw, gh, [[0, 0, WATER], [1, 0, WATER], [2, 0, WATER], [3, 0, WATER]])
    // 픽셀은 물 4칸 중 3칸 + 빈 칸 2개를 물로 칠함 → recall 3/4, precision 3/5
    const img = image(gw, gh, s, (x, y) => ((y === 0 && x < 3) || (y === 1 && x < 2) ? BLUE : DARK))
    const a = m.waterAgreement(img, g, gw, gh, WATER)
    ok('waterAgreement recall = 3/4', near(a.recall, 0.75, 1e-9))
    ok('waterAgreement precision = 3/5', near(a.precision, 0.6, 1e-9))
    const empty = m.waterAgreement(image(gw, gh, s, () => DARK), new Uint8Array(gw * gh), gw, gh, WATER)
    ok('waterAgreement 물 없음 → 1·1(NaN 아님)', empty.recall === 1 && empty.precision === 1)
    ok('pxShare 사각형 안 물 비율(기기 px)', near(m.pxShare(img, { x0: 0, y0: 0, x1: 8, y1: 4 }, m.isWaterPx), 5 / 8, 1e-9))
    ok('pxShare 일부 사각형', near(m.pxShare(img, { x0: 6, y0: 0, x1: 8, y1: 4 }, m.isWaterPx), 0, 1e-9))
    // 흔적: 준비 = 전부 DARK. 끝 = 경로(아랫줄 4칸) 중 2칸에 자국(BLUE), 경로 밖 1칸에도 자국 → 2/4
    const ready = image(gw, gh, s, () => DARK)
    const end = image(gw, gh, s, (x, y) => ((y === 1 && x < 2) || (y === 0 && x === 3) ? BLUE : DARK))
    const path = mask(gw, gh, [[0, 1], [1, 1], [2, 1], [3, 1]])
    ok('trace = 경로 셀 중 준비 화면과 달라 보이는 비율', near(m.trace(end, ready, path, gw, gh, 12), 0.5, 1e-9))
    ok('trace 같은 그림 = 0', m.trace(ready, ready, path, gw, gh, 12) === 0)
    ok('trace 빈 경로 = 0', m.trace(end, ready, new Uint8Array(gw * gh), gw, gh, 12) === 0)
    // 경계: ΔE가 정확히 deMin이면 세지 않는다(> deMin)
    const de = m.deltaE76(m.srgbToLab(...BLUE), m.srgbToLab(...DARK))
    ok('trace ΔE = deMin 경계 제외', m.trace(end, ready, path, gw, gh, de) === 0 && near(m.trace(end, ready, path, gw, gh, de - 1e-6), 0.5, 1e-9))
  }

  // 11. 반복 흔들림(같은 SHA 3회 ≤5%): 상대 폭 = (최대 − 최소) ÷ |평균|, 모두 0이면 0
  {
    ok('spread 5% 경계', near(m.spread([0.95, 1, 1.05]), 0.1, 1e-9) && near(m.spread([1, 1.025, 0.975]), 0.05, 1e-9))
    ok('spread 전부 0', m.spread([0, 0, 0]) === 0)
    ok('spread 같은 값', m.spread([7, 7, 7]) === 0)
  }
  return bad
}

// ---------- 지표 로직을 한 군데씩 바꾼 변형(빨강이어야 한다) ----------

const MUTANTS: Record<string, Partial<Impl>> = {
  '셀 성분 4-연결 → 8-연결': {
    components: (msk, w, h) => real.components(msk, w, h, 8),
    fragmentation: (msk, w, h, o) => real.fragmentation(msk, w, h, { ...o, conn: 8 }),
  },
  '외톨이 ≤2 → <2': {
    fragmentation: (msk, w, h, o) => real.fragmentation(msk, w, h, { ...o, smallMax: o.smallMax - 1 }),
  },
  '최대 성분 비율 분모 = 성분 수': {
    fragmentation: (msk, w, h, o) => { const f = real.fragmentation(msk, w, h, o); return { ...f, largestShare: f.comps ? (f.largestShare * f.cells) / f.comps : 0 } },
  },
  '떨어지는 물: 아래 칸 조건 없음': {
    fallingMask: (mat, w, h, water) => Uint8Array.from(mat, (v, i) => (v === water && i < (h - 1) * w ? 1 : 0)),
  },
  '떨어지는 물: 바로 아래 빈 칸만(초안 정의)': {
    fallingMask: (mat, w, h, water, empty) => Uint8Array.from(mat, (v, i) => (v === water && i < (h - 1) * w && mat[i + w] === empty ? 1 : 0)),
  },
  '떨어지는 물: 아래가 물이면 무조건 셈': {
    fallingMask: (mat, w, h, water, empty) => Uint8Array.from(mat, (v, i) => (v === water && i < (h - 1) * w && (mat[i + w] === empty || mat[i + w] === water) ? 1 : 0)),
  },
  '중앙값 → 평균': {
    median: (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0),
    medianRun: (msk, w, h) => { const r = real.runs(msk, w, h); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0 },
  },
  '갈색 판정 luma 경계 70 → 90': {
    isBrownPx: (r, g, b) => r > g && g > b && 0.2126 * r + 0.7152 * g + 0.0722 * b < 90 && r - b > 8,
  },
  '물 판정 b > 120 → b ≥ 120': {
    isWaterPx: (r, g, b) => b > r + 60 && b > g + 15 && b >= 120,
  },
  '셀 표본: 안쪽 조건 무시': {
    cellSamples: (img, mat, gw, gh, id) => real.cellSamples(img, mat, gw, gh, id, false),
  },
  '표식 대비: 바깥 대신 안쪽과 비교': {
    markerContrast: (img, rect, o) => { const r = real.markerContrast(img, rect, o); return { ...r, dLOut: r.dLIn } },
  },
  '표식 대비: 기기 px를 CSS로 안 나눔': {
    markerContrast: (img, rect, o) => real.markerContrast(img, rect, { ...o, dpr: 1 }),
  },
  '정합: precision 분모 = 격자 물 셀 수': {
    waterAgreement: (img, mat, gw, gh, water) => { const a = real.waterAgreement(img, mat, gw, gh, water); return { ...a, precision: a.recall } },
  },
  'trace 분모 = 전체 셀': {
    trace: (end, ready, cells, gw, gh, d) => (real.trace(end, ready, cells, gw, gh, d) * cells.reduce((a, b) => a + b, 0)) / (gw * gh),
  },
  'trace 경계 > → ≥': {
    trace: (end, ready, cells, gw, gh, d) => real.trace(end, ready, cells, gw, gh, d - 1e-9),
  },
  'trace 준비 대신 물 색 규칙': {
    trace: (end, _ready, cells, gw, gh) => { let n = 0, t = 0; for (let i = 0; i < cells.length; i++) if (cells[i]) { t++; const o = real.centerOffset(end, gw, gh, i % gw, Math.floor(i / gw)); if (real.isWaterPx(end.data[o], end.data[o + 1], end.data[o + 2])) n++ } return t ? n / t : 0 },
  },
  'spread 분모 = 최댓값': {
    spread: (xs) => { const mx = Math.max(...xs), mn = Math.min(...xs); return mx === mn ? 0 : (mx - mn) / Math.abs(mx) },
  },
}

describe('보드 판독 지표 — 합성 격자 검사(#337)', () => {
  it('진짜 구현은 기대값을 모두 맞힌다', () => {
    expect(spec(real)).toEqual([])
  })
  for (const [name, patch] of Object.entries(MUTANTS)) {
    it(`오답 검사: '${name}' 변형은 빨강`, () => {
      const failed = spec({ ...real, ...patch })
      expect(failed.length, `변형이 통과했다 — 기대값이 이 오류를 못 잡는다`).toBeGreaterThan(0)
    })
  }
})

describe('비교 표(--compare)', () => {
  it('같은 키끼리 끔/켬 값과 차이를 만든다, 한쪽에만 있는 키는 빈칸', () => {
    const rows = real.compareRows({ '390/1-3-ready': { brownPxShare: 0.672, dirtCellShare: 0.0075 } }, { '390/1-3-ready': { brownPxShare: 0.5, extra: 1 } })
    expect(rows).toEqual([
      { scene: '390/1-3-ready', metric: 'brownPxShare', off: 0.672, on: 0.5, delta: -0.172 },
      { scene: '390/1-3-ready', metric: 'dirtCellShare', off: 0.0075, on: null, delta: null },
      { scene: '390/1-3-ready', metric: 'extra', off: null, on: 1, delta: null },
    ])
  })
})
