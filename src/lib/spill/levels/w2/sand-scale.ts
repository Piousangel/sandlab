import type { ActionTuple } from '../../level/define'
import { defineLevel } from '../../level/define'
import { W2_LEGEND, frame } from '../draw'

// W2 셋째 mid(카드 #439, #281 r3, D-1214-01). 지형·함정은 #281 r3 정의 그대로(지형 지문 a5bc0442, salt 포함 변경 0).
const BX = (i: number) => 8 + 5 * i
const s = (i: number): ActionTuple => [0, 'drop', BX(i) + 1, 16, BX(i) + 1, 16, 'spark']
const pairs: ActionTuple[][] = []
for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) pairs.push([s(i), s(j)])

export default defineLevel({
  id: '2-10', v: 1, world: 2, name: 'Sand Scale', salt: 0x2b08,
  legend: { ...W2_LEGEND, f: 'fuse' },
  map: frame((c) => {
    c.tile(1, 1, 38, 58, '#')
    c.tile(8, 3, 3, 12, '.').tile(8, 14, 3, 1, 's').tile(8, 15, 3, 1, 'f')
    c.tile(13, 3, 3, 12, '.').tile(13, 13, 3, 2, 's').tile(13, 15, 3, 1, 'f')
    c.tile(18, 3, 3, 12, '.').tile(18, 9, 3, 6, 's').tile(18, 15, 3, 1, 'f')
    c.tile(23, 3, 3, 12, '.').tile(23, 6, 3, 9, 's').tile(23, 15, 3, 1, 'f')
    c.tile(28, 3, 4, 12, '.').tile(28, 3, 4, 12, 's').tile(28, 15, 4, 1, 'f')
    c.tile(8, 16, 24, 20, '.')
    c.tile(8, 20, 24, 16, 'w')
    c.tile(4, 19, 4, 2, '.').tile(4, 19, 2, 25, '.').tile(3, 44, 14, 6, '.')
    c.tile(32, 16, 4, 1, '.').tile(34, 16, 2, 28, '.').tile(23, 44, 14, 6, '.')
  }),
  targets: [{ id: 'pot', kind: 'fill', rect: [3, 46, 14, 4], mat: 'water', need: 440 }, { id: 'skull', kind: 'bad', rect: [23, 46, 14, 4], mat: 'water', need: 16 }],
  verbs: { drop: { kind: 'spark', charges: 2 } },
  legalTiles: 'auto',
  tier: 'mid',
  par: { moves: 2, secs: 10.8 }, // spill:verify 규칙(최고 기록 562틱 → 10.8). r3 정의는 14였다 — 지형·dev·함정 변경 0
  dev: [s(2), s(3)],
  // 힌트 1단은 원리만, 2단은 구역만 — 동작·정답 칸·함정 이름은 말하지 않는다(D-1203-09)
  hint: 'Count the sand before you burn.',
  hintZone: 'Look at how much each shelf holds.',
  decoys: [[s(4)], [s(0)]],
  knower: pairs,
})
