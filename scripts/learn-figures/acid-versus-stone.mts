// /learn/acid-versus-stone 도식·수치. npx tsx scripts/learn-figures/acid-versus-stone.mts
import { BLUE, EMBER, INK2, barChart, lineChart, load, panels, save, scene } from './lib.mts'
import { M } from '../../src/lib/spill/sim/materials.ts'
import { W } from '../../src/lib/spill/sim/grid.ts'
import { applyAction } from '../../src/lib/spill/sim/actions.ts'
import type { Sim } from '../../src/lib/spill/sim/sim.ts'

const SLUG = 'acid-versus-stone'
const N = 32
const stat = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return { min: b[0], med: b[b.length >> 1], max: b[b.length - 1], mean: +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(1) } }

/** 돌판(행 120부터 th셀)을 위에서 본다. well = 폭 4셀(1타일) 우물 벽(행 100..119). 산 1타일을 행 88(타일 22)에 놓는다. */
function trial(th: number, salt: number, well: boolean, keep?: (s: Sim, t: number) => void) {
  const s = load(scene((c) => {
    c.rect(1, 60, 78, Math.ceil(th / 2), 'k')
    if (th % 2) c.rect(1, 60 + Math.floor(th / 2), 78, 1, '.') // 홀수 두께는 쓰지 않는다
    if (well) { c.rect(1, 50, 37, 10, '#'); c.rect(40, 50, 39, 10, '#') } // 우물 = 문자 38..39 = 셀 76..79(산 타일 19와 같은 열)
  }, { salt }))
  applyAction(s.grid, { verb: 'drop', tx: 19, ty: 22, tx2: 19, ty2: 22, arg: 'acid' }, [])
  const st0 = s.count(M.stone)
  let through = -1, last = -1, same = 0, t = 0
  for (t = 1; t <= 3600; t++) {
    s.step()
    keep?.(s, t)
    if (through < 0 && t % 5 === 0) {
      for (let x = 2; x < 158 && through < 0; x++) { let open = true; for (let y = 120; y < 120 + th; y++) if (s.grid.mat[y * W + x] === M.stone) { open = false; break } if (open) through = t }
    }
    if (t % 30 === 0) { const a = s.count(M.acid); if (a === 0) break; same = a === last ? same + 30 : 0; last = a; if (same >= 300) break }
  }
  return { eaten: st0 - s.count(M.stone), through, end: t, mat: s.grid.mat.slice(), acidLeft: s.count(M.acid) }
}

// 1) 두꺼운 돌(관통 불가)에서 산 1타일(16셀)이 먹는 돌 셀 수
{
  const thick = Array.from({ length: N }, (_, k) => trial(40, k + 1, true))
  const open = Array.from({ length: N }, (_, k) => trial(40, k + 1, false))
  console.log('thick well eaten', stat(thick.map((r) => r.eaten)), 'end', stat(thick.map((r) => r.end)), 'acid left', stat(thick.map((r) => r.acidLeft)))
  console.log('thick open eaten', stat(open.map((r) => r.eaten)), 'end', stat(open.map((r) => r.end)), 'acid left', stat(open.map((r) => r.acidLeft)))
}
// 2) 두께별 관통 확률: 우물 vs 열린 바닥
{
  const ths = [2, 4, 6, 8, 10, 12, 16]
  const series: { label: string; color: string; points: [number, number][] }[] = []
  for (const [well, label, color] of [[true, 'in a 1-tile well', EMBER], [false, 'on an open floor', BLUE]] as const) {
    const pts: [number, number][] = []
    for (const th of ths) {
      const r = Array.from({ length: N }, (_, k) => trial(th, k + 101, well))
      const ok = r.filter((x) => x.through > 0)
      pts.push([th, Math.round((100 * ok.length) / N)])
      console.log(label, 'thickness', th, 'through', ok.length, '/', N, ok.length ? `time med ${stat(ok.map((x) => x.through)).med}` : '', 'eaten', stat(r.map((x) => x.eaten)))
    }
    series.push({ label, color, points: pts })
  }
  save(SLUG, 'through-by-thickness', lineChart({
    title: 'Chance that one acid drop bores through a stone slab', xLabel: 'slab thickness (cells)', yLabel: 'runs that opened a hole (%)',
    xTicks: [0, 4, 8, 12, 16], yTicks: [0, 25, 50, 75, 100], series, w: 640, h: 300,
  }))
}
// 3) 장면: 두께 8셀. 32 salt 중 우물은 대부분 뚫고 바닥은 대부분 못 뚫는다 — 그 전형(우물 관통·바닥 미관통)인 첫 salt를 쓴다
{
  let salt = 101
  for (; salt < 133; salt++) { const a = trial(8, salt, true), b = trial(8, salt, false); if (a.through > 0 && b.through < 0) break }
  const frames: { mat: Uint8Array; label: string }[] = []
  for (const well of [true, false]) {
    const r = trial(8, salt, well)
    frames.push({ mat: r.mat, label: `${well ? 'in a 1-tile well' : 'open floor'}: ${r.eaten} stone eaten${r.through > 0 ? `, hole at tick ${r.through}` : ', no hole'}` })
  }
  console.log('panel salt', salt)
  save(SLUG, 'well-vs-floor', panels('Acid on an 8-cell stone slab, in a well and on an open floor', frames, { x: 40, y: 80, w: 80, h: 56 }, 4, [M.stone, M.wall], 2))
}
// 4) 산을 물웅덩이에
{
  const r = Array.from({ length: N }, (_, k) => {
    const s = load(scene((c) => { c.rect(1, 90, 78, 29, 'w') }, { salt: k + 1 }))
    applyAction(s.grid, { verb: 'drop', tx: 19, ty: 40, tx2: 19, ty2: 40, arg: 'acid' }, [])
    const w0 = s.count(M.water)
    let t
    for (t = 1; t < 2000; t++) { s.step(); if (s.count(M.acid) === 0) break }
    return { t, water: w0 - s.count(M.water) }
  })
  console.log('acid into pool: ticks to vanish', stat(r.map((x) => x.t)), 'water lost', stat(r.map((x) => x.water)))
}
