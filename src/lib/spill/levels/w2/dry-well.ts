import { defineLevel } from '../../level/define'
import { W2_LEGEND, frame } from '../draw'

// 산과 물이 만나면 둘 다 증기가 된다(반응표 acid+water). 돌 마개 두 칸을 녹이는 동안 물이 닿으면 산이 먼저 죽는다 —
// 수도꼭지 둘레 우물 5개는 물이 금방 덮쳐 못 열고, 낮은 통로 끝에 있어 물이 늦게 오는 왼쪽 마른 우물만 열린다.
// 마개 재료(돌)·두께(2칸)는 여섯 우물이 전부 같다 — 2-6(재료 읽기)과 달리 '언제 물이 오나'를 읽는다.
export default defineLevel({
  id: '2-7', v: 1, world: 2, name: 'Dry Well', salt: 0x2a07,
  legend: { ...W2_LEGEND, k: 'stone' },
  map: frame((c) => {
    c.tile(1, 1, 38, 58, '#')
    c.tile(19, 19, 16, 7, '.')
    // 꼭지 쪽 분지에서 왼쪽으로 낮은 통로(높이 2칸) — 물이 마른 우물까지 오는 데 약 1.6초
    c.tile(5, 24, 14, 2, '.')
    c.tile(27, 18, 4, 1, 'S')
    // 바닥에 우물 6개: 입구 1칸 + 돌 마개 2칸 + 아래 배수로. 마른 우물은 통로 끝 x8 하나.
    for (const x of [8, 22, 25, 28, 31, 34]) c.tile(x, 26, 1, 11, '.').tile(x, 27, 1, 2, 'k')
    c.tile(3, 37, 32, 2, '.')
    c.tile(3, 39, 13, 4, '.')
  }),
  spouts: { s1: { mat: 'water', rate: 16, total: 1400 } },
  targets: [{ id: 'pot', kind: 'fill', rect: [3, 39, 13, 4], mat: 'water', need: 250 }],
  gems: [],
  verbs: { drop: { kind: 'acid', charges: 1 } },
  legalTiles: 'auto',
  par: { moves: 1, secs: 8.8 },
  dev: [[0, 'drop', 8, 25, 8, 25, 'acid']],
  hint: 'Acid and water cancel out. Strike where the water is late.',
})
