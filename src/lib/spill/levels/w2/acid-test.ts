import { defineLevel } from '../../level/define'
import { W2_LEGEND, frame } from '../draw'

// 산은 돌을 녹이지만 흙은 못 녹인다(반응표에 흙이 없다) — W1에서 내내 파던 흙 마개가 아니라
// 옆의 돌 마개에 산을 떨어뜨려야 물길이 열린다. 수도꼭지 바로 밑 흙 우물은 미끼.
export default defineLevel({
  id: '2-6', v: 1, world: 2, name: 'Acid Test', salt: 0x2a06,
  legend: { ...W2_LEGEND, k: 'stone' },
  map: frame((c) => {
    c.tile(1, 1, 38, 58, '#')
    c.tile(3, 19, 32, 7, '.')
    c.tile(13, 18, 4, 1, 'S')
    // 바닥에 우물 9개: 입구 1칸 + 마개 2셀 + 아래 배수로. 돌 마개는 x24 하나, 나머지는 흙.
    for (const x of [5, 9, 14, 18, 22, 24, 26, 30, 33]) c.tile(x, 26, 1, 1, '.').chars(x * 2, 54, 2, 2, x === 24 ? 'k' : 'd').chars(x * 2, 56, 2, 18, '.')
    c.tile(3, 37, 32, 2, '.')
    c.tile(22, 39, 13, 4, '.')
  }),
  spouts: { s1: { mat: 'water', rate: 16, total: 1400 } },
  targets: [{ id: 'pot', kind: 'fill', rect: [22, 39, 13, 4], mat: 'water', need: 250 }],
  gems: [],
  verbs: { drop: { kind: 'acid', charges: 1 } },
  legalTiles: 'auto',
  par: { moves: 1, secs: 4.8 },
  dev: [[0, 'drop', 24, 25, 24, 25, 'acid']],
  hint: 'Acid bites rock. Dirt only gets wet.',
})
