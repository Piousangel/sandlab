import { defineLevel } from '../../level/define'
import { W2_LEGEND, frame } from '../draw'

// W2 첫 mid(D-1202-03·08·10·12, 카드 #186). 배운 원리 둘을 조합해야만 깬다:
//   2-5 '얼음은 물을 막는다(물은 가장 낮은 문으로 먼저 나간다)' × 2-7 '물이 닿으면 산이 사라진다'.
// 꼭지 아래 깊은 저수지의 바닥 구멍 A는 합류실을 거쳐 약 2초 만에 우물에 닿는다 — 산이 돌 마개 7칸을 뚫기(4~6초)도 전에 씻어 버린다.
// 오른쪽 위 넘침 구멍 B는 우물 바로 위로 곧장 떨어지는 '지름길'처럼 보이지만, 물이 거기 닿으려면 저수지가 가득 차야 한다(약 6.6초).
// 그래서 얼음은 '물을 막는 마개'가 아니라 A를 막아 저수지를 채우게 하는 시계다. 긴 우회로는 지도에 없다 — 시간은 저수지 부피가 만든다.
// 함정(T2): 산을 지키려고 얼음으로 우물 입구를 막는다 → 산은 마개를 뚫지만 물이 영영 못 들어간다("No water reached the pot").
// 탭만(T1): 물이 A로 먼저 와 산이 사라진다("The acid vanished before it broke through").
export default defineLevel({
  id: '2-8', v: 1, world: 2, name: 'Rain Check', salt: 0x2a08,
  legend: { ...W2_LEGEND, k: 'stone', a: 'acid' },
  map: frame((c) => {
    c.tile(1, 1, 38, 58, '#')
    // 깊은 저수지와 꼭지
    c.tile(20, 4, 12, 17, '.')
    c.tile(22, 3, 4, 1, 'S')
    // 물길 A: 저수지 바닥 구멍 → 4칸 수직갱 → 합류실(오른쪽으로 우물 위 수직갱에 닿는다)
    c.tile(23, 21, 2, 4, '.')
    c.tile(23, 25, 11, 2, '.')
    // 물길 B: 저수지 오른쪽 위 넘침 구멍 → 우물 위로 곧장 떨어지는 수직갱
    c.tile(32, 5, 2, 2, '.')
    c.tile(34, 5, 2, 22, '.')
    // 우물: 입구 2×2 → 산이 왼쪽에서 들어오는 방(게이트 g1 뒤 산 저수조) → 돌 마개 7칸 → 배수로 → 냄비
    c.tile(34, 27, 2, 4, '.')
    c.tile(33, 29, 1, 2, 'G').tile(30, 29, 3, 2, 'a')
    c.tile(34, 31, 2, 7, 'k')
    c.tile(34, 38, 2, 3, '.')
    c.tile(24, 41, 14, 6, '.')
  }),
  spouts: { s1: { mat: 'water', rate: 16, total: 3400 } },
  targets: [{ id: 'pot', kind: 'fill', rect: [24, 43, 14, 4], mat: 'water', need: 250 }],
  gems: [],
  verbs: { drop: { kind: 'ice', charges: 1 }, trigger: ['g1'] },
  legalTiles: 'auto',
  tier: 'mid',
  par: { moves: 2, secs: 11.3 },
  dev: [[0, 'drop', 23, 22, 23, 22, 'ice'], [40, 'trigger', 0, 0, 0, 0, 'g1']],
  // 힌트 1단은 원리만(2-7 'Strike where the water is late'와 겹치지 않게), 2단은 구역만 — 동작·정답 칸은 말하지 않는다
  hint: 'Ice is not only a wall. It can be a clock.',
  hintZone: 'Look up near the spout, not down at the well.',
  // 계획 표본: 설계자가 아닌 새 세션이 지도·규칙만 보고 작성(12-02 재설계 1회차, 15개)
  knower: [
    [[0,  'drop',  23,  21,  23,  21,  'ice'],  [0,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  34,  27,  34,  27,  'ice'],  [0,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'trigger',  0,  0,  0,  0,  'g1']],
    [[300,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  23,  21,  23,  21,  'ice'],  [600,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  34,  5,  34,  5,  'ice'],  [0,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  34,  25,  34,  25,  'ice'],  [0,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  30,  25,  30,  25,  'ice'],  [120,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  34,  38,  34,  38,  'ice'],  [0,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  22,  4,  22,  4,  'ice'],  [60,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  23,  23,  23,  23,  'ice'],  [240,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  23,  21,  23,  21,  'ice']],
    [[0,  'drop',  34,  15,  34,  15,  'ice'],  [180,  'trigger',  0,  0,  0,  0,  'g1']],
    [[0,  'drop',  34,  27,  34,  27,  'ice'],  [360,  'trigger',  0,  0,  0,  0,  'g1']],
    [[720,  'trigger',  0,  0,  0,  0,  'g1']],
  ],
  // T2(주 함정): 얼음으로 우물 입구를 막는다. T3(후보): 얼음으로 넘침 구멍 B를 막는다.
  decoys: [[[0, 'drop', 34, 27, 34, 27, 'ice']], [[0, 'drop', 32, 5, 32, 5, 'ice']]],
})
