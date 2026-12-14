/**
 * #297 ㉮′ 2회차 — D-1209-09 '① 사양 확인'(셀 해상도, 오프라인, src 변경 0).
 *
 * 질문: 떨어지는 물 칸을 **하나도 지우지 않고**(빈 칸에 덧칠만) 액체 층의 연결 성분을 현행의 ≤½로 만들 수 있나?
 * 그때 줄기 가로 폭 중앙값은 +0인가, 덧칠 칸은 얼마나 되나?
 *
 * 현행(V0) = 실제 `paintCellsV2`(겹침 모드)의 액체 층 — 받쳐지지 않은 물 + 잇기 표 ≥ STREAM_BRIDGE_MIN(3).
 * 후보는 이 스크립트 안에서만 만든다(src는 import만):
 *   T2   = 잇기 표 문턱 3 → 2 (README ㉮′ ① 문구 그대로)
 *   Gg   = 같은 열 세로 틈 ≤ g칸 메우기(위·아래가 모두 층에 있는 빈 칸만, g = 1·2·3)
 *   T2Gg = 둘 다
 * 픽셀 단계: 후보 층을 실제 `gooUpscale`(390 dpr2 = 셀당 4px)에 넣어 화면에 보이는 물 픽셀(알파 >128) 8-연결 성분도 센다.
 * 패리티: 스크립트의 표 재구현(문턱 3)이 실제 액체 층과 셀마다 같아야 한다 — 다르면 exit 1.
 *
 * 장면은 board-read 격자(#337)와 같다: 1-1·1-2 틱 60/90/120 + 1-3 틱 192, dev 설치 수.
 *   npx tsx scripts/qa/board-next/stream-joint.mts [--json out.json]
 */
import { writeFileSync } from 'node:fs'
import { GRID_SCENES, devMoves, levelDef, type LevelId } from '../board-read/grid'
import { components, medianRun } from '../board-read/metrics'
import { SpillController } from '../../../src/lib/spill/play/controller'
import { paintCellsV2 } from '../../../src/lib/spill/render/cells2'
import { Terrain } from '../../../src/lib/spill/render/terrain'
import { potsOf } from '../../../src/lib/spill/render/canvas'
import { gooUpscale } from '../../../src/lib/spill/render/goo'
import { H, W } from '../../../src/lib/spill/sim/grid'
import { M, MOVE, MV_GAS, MV_LIQUID } from '../../../src/lib/spill/sim/materials'

const N = W * H
/** 390 dpr2 보드 640×960 = 셀당 4 기기 px */
const PX = 4
const isLiq = (m: number) => MOVE[m] === MV_LIQUID
const isAir = (m: number) => m === 0 || MOVE[m] === MV_GAS

function scene(id: LevelId, tick: number) {
  const c = new SpillController(levelDef(id), { now: () => 0 })
  for (const m of devMoves(id)) if (!c.act(m).ok) throw new Error(`${id} 수 거부`)
  c.run()
  c.advance(tick)
  const t = new Terrain(1, potsOf(c.level.targets))
  t.bake(c.sim.grid.mat)
  const out = new Uint32Array(N), liq = new Uint32Array(N)
  paintCellsV2(c.sim.grid, out, c.sim.tick, t, null, liq)
  return { mat: c.sim.grid.mat.slice(), liq }
}

/** cells2.ts 표 재구현 — 받쳐짐(SUP)·깊이·떨어짐·외톨이·표(주위 8칸 + 위 2칸 꼬리, 위 표 2배) */
function votes(mat: Uint8Array) {
  const sup = new Uint8Array(N), depth = new Uint8Array(N), vote = new Uint8Array(N), voteMat = new Uint8Array(N)
  for (let i = N - 1; i >= 0; i--) {
    if (!isLiq(mat[i])) continue
    const b = i + W
    sup[i] = b >= N ? 1 : isLiq(mat[b]) ? sup[b] : isAir(mat[b]) ? 0 : 1
  }
  const fall: number[] = []
  const stream = new Uint8Array(N) // 액체 층의 물 칸(받쳐지지 않은 물, 외톨이 포함)
  for (let i = 0; i < N; i++) {
    const m = mat[i]
    if (!isLiq(m)) continue
    let d = 0
    if (i >= W) { const up = mat[i - W]; if (isLiq(up)) d = Math.min(depth[i - W] + 1, 15); else if (up === M.sand) d = 2 }
    const below = i + W < N ? mat[i + W] : M.wall
    const x = i % W
    if (below === 0 && d < 3) {
      const lone = (i < W || mat[i - W] !== m) && mat[i + W] !== m && (x === 0 || mat[i - 1] !== m) && (x === W - 1 || mat[i + 1] !== m)
        && (i < 2 * W || mat[i - 2 * W] !== m) && (i + 2 * W >= N || mat[i + 2 * W] !== m)
      d = 3
      if (!lone) fall.push(i)
    }
    depth[i] = d
    if (m === M.water && !sup[i]) stream[i] = 1
  }
  for (const i of fall) {
    const x = i % W
    for (let dy = -3; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((dy <= -2 && dx !== 0) || (dx === 0 && dy === 0)) continue
      const xx = x + dx
      if (xx < 0 || xx >= W) continue
      const j = i + dy * W + dx
      if (j < 0 || j >= N || mat[j] !== 0) continue
      if (vote[j] === 0) voteMat[j] = mat[i]
      vote[j] += dx === 0 && dy < 0 ? 2 : 1
    }
  }
  return { stream, vote, voteMat }
}

function layer(mat: Uint8Array, v: ReturnType<typeof votes>, minVote: number, gap: number): Uint8Array {
  const L = v.stream.slice()
  for (let j = 0; j < N; j++) if (v.vote[j] >= minVote && v.voteMat[j] === M.water) L[j] = 1
  if (gap > 0) {
    const add: number[] = []
    for (let x = 0; x < W; x++) {
      let last = -1
      for (let y = 0; y < H; y++) {
        const i = y * W + x
        if (!L[i]) continue
        const g = last < 0 ? 0 : y - last - 1
        if (g > 0 && g <= gap) {
          let ok = true
          for (let yy = last + 1; yy < y; yy++) if (mat[yy * W + x] !== 0) ok = false
          if (ok) for (let yy = last + 1; yy < y; yy++) add.push(yy * W + x)
        }
        last = y
      }
    }
    for (const i of add) L[i] = 1
  }
  return L
}

const lonely = (L: Uint8Array) => {
  let n = 0, lone = 0
  for (let i = 0; i < N; i++) {
    if (!L[i]) continue
    n++
    const x = i % W
    if (!(x > 0 && L[i - 1]) && !(x < W - 1 && L[i + 1]) && !(i >= W && L[i - W]) && !(i + W < N && L[i + W])) lone++
  }
  return n ? lone / n : 0
}

const VARIANTS: [string, number, number][] = [
  ['V0 현행(표≥3)', 3, 0], ['T2 표≥2', 2, 0], ['G1 세로틈≤1', 3, 1], ['G2 세로틈≤2', 3, 2], ['G3 세로틈≤3', 3, 3],
  ['T2G1', 2, 1], ['T2G2', 2, 2], ['T2G3', 2, 3],
]

const rows: Record<string, Record<string, number>>[] = []
let parityFail = 0
const report: Record<string, unknown> = {}
for (const { id, ticks } of GRID_SCENES) for (const t of ticks) {
  const s = scene(id, t)
  const v = votes(s.mat)
  const real = Uint8Array.from(s.liq, (c) => (c >>> 24 ? 1 : 0))
  const mine = layer(s.mat, v, 3, 0)
  let diff = 0
  for (let i = 0; i < N; i++) if (real[i] !== mine[i]) diff++
  if (diff) parityFail++
  const streamCells = v.stream.reduce((a, b) => a + b, 0)
  const key = `${id}@${t}`
  const r: Record<string, Record<string, number>> = {}
  let base = 0, pxBase = 0
  for (const [name, mv, gap] of VARIANTS) {
    const L = layer(s.mat, v, mv, gap)
    // 지우지 않음: 물 칸은 모두 층에 남는다
    for (let i = 0; i < N; i++) if (v.stream[i] && !L[i]) throw new Error(`${key} ${name}: 물 칸을 지웠다`)
    const cells = L.reduce((a, b) => a + b, 0)
    const c4 = components(L, W, H, 4), c8 = components(L, W, H, 8)
    if (name.startsWith('V0')) base = c4.length
    // 덧칠 칸은 실제 잇기 색(불투명 몸통색)으로 — 아무 불투명 줄기 칸의 색을 빌린다
    const fill = s.liq.find((c) => c >>> 24 === 255 && c !== 0) ?? 0xff000000
    const lq = s.liq.slice()
    for (let i = 0; i < N; i++) if (L[i] && !lq[i]) lq[i] = fill
    const goo = gooUpscale(lq, PX)
    const pm = Uint8Array.from(goo, (c) => (c >>> 24 > 128 ? 1 : 0))
    const pc = components(pm, W * PX, H * PX, 8)
    if (name.startsWith('V0')) pxBase = pc.length
    r[name] = {
      comps4: c4.length, comps8: c8.length, ratio4: +(c4.length / base).toFixed(3), small4: c4.filter((n) => n <= 2).length,
      px8: pc.length, pxRatio: +(pc.length / pxBase).toFixed(3), cells, addedOverWater: +((cells - streamCells) / Math.max(1, streamCells)).toFixed(3), medianRun: medianRun(L, W, H), lonely: +lonely(L).toFixed(3),
    }
  }
  report[key] = { parityDiffCells: diff, streamCells, variants: r }
  rows.push(r)
  console.log(`\n### ${key} — 물(층) ${streamCells}셀, 패리티 차 ${diff}셀`)
  console.log('| 안 | 성분4 | ÷현행 | ≤2셀 | 성분8 | 픽셀 성분 | ÷현행 | 층 셀 | 덧칠÷물 | 폭 중앙값 | 외톨이 |')
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
  for (const [name] of VARIANTS) { const x = r[name]; console.log(`| ${name} | ${x.comps4} | ${x.ratio4} | ${x.small4} | ${x.comps8} | ${x.px8} | ${x.pxRatio} | ${x.cells} | ${x.addedOverWater} | ${x.medianRun} | ${x.lonely} |`) }
}

console.log('\n### 판정(모든 장면): 성분4 ≤ ½ · 폭 중앙값 = 현행 · 물 칸 지움 0')
const verdict: Record<string, boolean> = {}
for (const [name] of VARIANTS.slice(1)) {
  const ok = rows.every((r) => r[name].ratio4 <= 0.5 && r[name].medianRun <= r['V0 현행(표≥3)'].medianRun)
  const worst = Math.max(...rows.map((r) => r[name].ratio4))
  verdict[name] = ok
  const pxWorst = Math.max(...rows.map((r) => r[name].pxRatio))
  console.log(`- ${name}: ${ok ? 'PASS' : 'FAIL'} (셀 최악 ÷현행 ${worst} · 픽셀 최악 ÷현행 ${pxWorst} · 덧칠÷물 최대 ${Math.max(...rows.map((r) => r[name].addedOverWater))})`)
}
const jsonAt = process.argv.indexOf('--json')
if (jsonAt > 0) writeFileSync(process.argv[jsonAt + 1], JSON.stringify({ parityFail, verdict, scenes: report }, null, 1) + '\n')
if (parityFail) { console.error(`패리티 실패 ${parityFail}장면 — 재구현이 실제 액체 층과 다르다`); process.exit(1) }
