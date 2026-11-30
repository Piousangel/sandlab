import { defineLevel } from '../../level/define'
import { W2_LEGEND, frame } from '../draw'

// 기름은 물 위에 뜬다. 탁 트인 기름 위 불은 위로 달아나 구멍만 내고 꺼지지만,
// 뚜껑 바로 밑에 눌린 기름막에서는 불이 올라갈 곳이 없어 옆으로 번진다 — 막 끝의 판자를 다 태운다.
export default defineLevel({
  id: '2-4', v: 1, world: 2, name: 'Oil Film', salt: 0x2a04,
  legend: { ...W2_LEGEND, o: 'oil' },
  map: frame((c) => {
    c.tile(1, 1, 38, 58, '#')
    c.tile(3, 2, 34, 3, '.')
    c.tile(4, 5, 9, 8, 'w').tile(27, 5, 9, 8, 'w')
    c.tile(8, 13, 5, 1, 'p').tile(27, 13, 5, 1, 'p')
    c.tile(15, 5, 10, 5, '.')
    c.tile(15, 10, 10, 1, 'o').tile(15, 11, 10, 1, 'w')
    c.tile(5, 14, 30, 1, 'o')
    c.tile(5, 15, 30, 2, 'w')
    c.tile(19, 13, 2, 1, '.')
    c.tile(4, 14, 1, 1, 'p').tile(35, 14, 1, 1, 'p')
    c.tile(2, 14, 2, 10, '.').tile(36, 14, 2, 10, '.')
    c.tile(2, 24, 10, 6, '.').tile(28, 24, 10, 6, '.')
  }),
  targets: [
    { id: 'left', kind: 'fill', rect: [2, 26, 10, 4], mat: 'water', need: 250 },
    { id: 'right', kind: 'fill', rect: [28, 26, 10, 4], mat: 'water', need: 250 },
  ],
  gems: [],
  verbs: { drop: { kind: 'spark', charges: 1 } },
  legalTiles: 'auto',
  par: { moves: 1, secs: 8.3 },
  dev: [[0, 'drop', 19, 13, 19, 13, 'spark']],
  hint: 'Fire flees upward. Light the oil where it has nowhere to rise.',
})
