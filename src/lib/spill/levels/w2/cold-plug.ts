import { defineLevel } from '../../level/define'
import { W2_LEGEND, frame } from '../draw'

// 불 없음. 물은 가장 낮은 출구로 먼저 빠진다 — 바닥 구멍(해골 냄비행)을 얼음으로 막아야
// 수위가 올라 옆벽의 높은 출구로 넘친다. 얼음은 놓은 자리에 떠 있는 고체이고 물에 녹지 않는다.
export default defineLevel({
  id: '2-5', v: 1, world: 2, name: 'Cold Plug', salt: 0x2a05,
  legend: W2_LEGEND,
  map: frame((c) => {
    c.tile(1, 1, 38, 58, '#')
    c.tile(10, 3, 20, 20, '.')
    c.tile(11, 3, 18, 6, 'w')
    c.tile(11, 23, 2, 6, '.')
    c.tile(26, 23, 2, 6, '.')
    c.tile(8, 29, 8, 5, '.')
    c.tile(30, 19, 4, 2, '.')
    c.tile(32, 21, 2, 10, '.')
    c.tile(28, 31, 10, 6, '.')
  }),
  targets: [
    { id: 'pot', kind: 'fill', rect: [28, 33, 10, 4], mat: 'water', need: 250 },
    { id: 'skull', kind: 'bad', rect: [8, 31, 8, 3], mat: 'water', need: 16 },
  ],
  gems: [],
  verbs: { drop: { kind: 'ice', charges: 1 } },
  legalTiles: 'auto',
  par: { moves: 1, secs: 5.1 },
  dev: [[0, 'drop', 11, 23, 11, 23, 'ice']],
  hint: 'Water leaves by the lowest door first.',
})
