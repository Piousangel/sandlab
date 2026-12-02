import { defineLevel } from '../../level/define'
import { W2_LEGEND, frame } from '../draw'

// W2 첫 mid(D-1202-03·08·10, 카드 #186). 배운 원리 둘을 조합해야만 깬다:
//   2-5 '얼음은 물을 막는다'(물은 가장 낮은 문으로 먼저 나간다) × 2-7 '물이 닿으면 산이 사라진다'(늦게 오는 곳에서 친다).
// 꼭지 바로 아래 짧은 물길 A는 약 1.5초 만에 우물에 닿는다 — 산이 돌 마개 5칸을 뚫기(약 3초)도 전에 씻어 버린다.
// 저수지 오른쪽 위 넘침 구멍 B로 돌아가면 약 4.7초. 그래서 얼음은 '물을 막는 마개'가 아니라 A를 막아 물을 B로 돌리는 시계다.
// 함정(T2): 산을 지키려고 얼음으로 우물 입구를 막는다 → 산은 마개를 뚫지만 물이 영영 못 들어간다.
export default defineLevel({
  id: '2-8', v: 1, world: 2, name: 'Rain Check', salt: 0x2a08,
  legend: { ...W2_LEGEND, k: 'stone', a: 'acid' },
  map: frame((c) => {
    c.tile(1, 1, 38, 58, '#')
    // 꼭지 아래 저수지. 바닥 한가운데 구멍이 물길 A, 오른쪽 위 넘침 구멍이 물길 B
    c.tile(13, 4, 12, 8, '.')
    c.tile(18, 3, 4, 1, 'S')
    // 물길 A: 꼭지 바로 아래 2칸 수직갱 → 합류실
    c.tile(19, 12, 2, 10, '.')
    // 물길 B: 넘침 구멍 → 오른쪽 벽 따라 내려가 → 합류실 오른쪽 끝
    c.tile(25, 5, 9, 2, '.')
    c.tile(32, 7, 2, 17, '.')
    c.tile(29, 22, 3, 2, '.')
    // 합류실
    c.tile(17, 22, 12, 2, '.')
    // 우물: 입구 2×2 → 산이 옆에서 들어오는 방(게이트 g1 뒤 산 저수조) → 돌 마개 5칸 → 배수로 → 냄비
    c.tile(23, 24, 2, 4, '.')
    c.tile(25, 26, 1, 2, 'G').tile(26, 26, 3, 2, 'a')
    c.tile(23, 28, 2, 5, 'k')
    c.tile(23, 33, 2, 3, '.')
    c.tile(16, 36, 14, 6, '.')
  }),
  spouts: { s1: { mat: 'water', rate: 16, total: 2000 } },
  targets: [{ id: 'pot', kind: 'fill', rect: [16, 38, 14, 4], mat: 'water', need: 250 }],
  gems: [],
  verbs: { drop: { kind: 'ice', charges: 1 }, trigger: ['g1'] },
  legalTiles: 'auto',
  tier: 'mid',
  par: { moves: 2, secs: 9.9 },
  dev: [[0, 'drop', 19, 16, 19, 16, 'ice'], [40, 'trigger', 0, 0, 0, 0, 'g1']],
  // 힌트 1단은 원리만(2-7 'Strike where the water is late'와 겹치지 않게), 2단은 구역만 — 동작·정답 칸은 말하지 않는다
  hint: 'Ice is not only a wall. It can be a clock.',
  hintZone: 'Look up near the spout, not down at the well.',
  // 계획 표본: 설계자가 아닌 세션이 지도·규칙만 보고 작성(12-02, 15개)
  knower: [
    [[0, 'trigger', 0, 0, 0, 0, 'g1']],
    [[300, 'trigger', 0, 0, 0, 0, 'g1']],
    [[720, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 19, 12, 19, 12, 'ice'], [0, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 19, 12, 19, 12, 'ice'], [60, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 19, 12, 19, 12, 'ice'], [180, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 25, 5, 25, 5, 'ice'], [0, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 32, 7, 32, 7, 'ice'], [120, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 23, 22, 23, 22, 'ice'], [0, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 23, 24, 23, 24, 'ice'], [0, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 19, 4, 19, 4, 'ice'], [0, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 32, 22, 32, 22, 'ice'], [0, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 21, 22, 21, 22, 'ice'], [60, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 19, 22, 19, 22, 'ice'], [0, 'trigger', 0, 0, 0, 0, 'g1']],
    [[0, 'drop', 19, 12, 19, 12, 'ice']],
  ],
  // T2(주 함정): 얼음으로 우물 입구를 막는다. T3(후보): 얼음으로 긴 물길 B를 막는다.
  decoys: [[[0, 'drop', 23, 24, 23, 24, 'ice']], [[0, 'drop', 32, 14, 32, 14, 'ice']]],
})
