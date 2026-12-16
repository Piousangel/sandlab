import { defineLevel } from '../../level/define'
import { W2_LEGEND, frame } from '../draw'

// W2 mid(카드 #440, 설계 묶음 #208, D-1214-01·D-1216-02). 지형·dev·함정·salt는 종이 관문 정의(r3 시도 2, 변형 #1) 그대로 — 설계 메모는 저장소 밖.
const PIT_W = 8
const BASIN_W = 8

export default defineLevel({
  id: '2-11', v: 1, world: 2, name: 'Stone Skin', salt: 0x2b11,
  legend: { ...W2_LEGEND, L: 'lava' },
  map: frame((c) => {
    c.tile(1, 1, 38, 58, '#')
    c.tile(14, 4, 12, 6, '.').tile(18, 4, 4, 1, 'S')
    c.tile(16, 9, 8, 1, '#').tile(18, 8, 4, 1, '#')
    c.tile(14, 10, 2, 1, 'd').tile(24, 10, 2, 1, 'd')
    c.tile(14, 11, 2, 5, '.').tile(14, 16, 3, 2, '.').tile(16 - BASIN_W, 18, BASIN_W, 2, '.').tile(17, 16, 2, 12, '.')
    c.tile(24, 11, 2, 5, '.').tile(23, 16, 3, 2, '.').tile(24, 18, PIT_W, 2, 'L').tile(21, 16, 2, 12, '.')
    c.tile(17, 28, 2, 2, 'd').tile(21, 28, 2, 2, 'd')
    c.tile(4, 30, 32, 6, '.')
  }),
  spouts: { s1: { mat: 'water', rate: 16, total: 500 } },
  targets: [{ id: 'pot', kind: 'fill', rect: [4, 30, 32, 6], mat: 'water', need: 300 }],
  gems: [],
  verbs: { dig: { maxLen: 4 } },
  legalTiles: 'auto',
  tier: 'mid',
  par: { moves: 2, secs: 4.6 }, // spill:verify 규칙(최고 기록 239틱 → 4.6). 종이 관문 정의는 8이었다 — 지형·dev·함정 변경 0
  dev: [[0, 'dig', 23, 10, 26, 10], [0, 'dig', 22, 27, 22, 30]],
  // 힌트 1단은 원리만, 2단은 구역만 — 동작·정답 칸·함정 이름은 말하지 않는다(D-1203-09)
  hint: 'Water turns lava to stone where they touch. How much water does each path keep?',
  hintZone: 'Compare what the empty pit and the lava pit each take from the room.',
  decoys: [[[0, 'dig', 14, 10, 15, 10], [0, 'dig', 17, 28, 17, 29]], [[0, 'dig', 24, 10, 25, 10], [0, 'dig', 17, 28, 17, 29]]],
})
