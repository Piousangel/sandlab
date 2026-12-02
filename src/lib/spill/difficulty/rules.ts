/**
 * 난도 등급 기준 — D-1202-03(12-02 팀 결정 회의) 수치 **그대로**, 이 파일 한 곳에만 둔다.
 * 문서: docs/team/specs/2026-12-02-difficulty-tiers.md. 측정은 measure.ts(`pnpm spill:difficulty`), 판정은 judge.ts.
 * 기준을 바꾸려면 결정(DECISIONS) 먼저 — 레벨을 통과시키려고 여기 숫자를 낮추지 않는다(D-1202-03 출시 규칙).
 */
export const TIERS = ['intro', 'mid', 'hard', 'finale'] as const
export type Tier = (typeof TIERS)[number]

export interface TierRule {
  /** par 수 하한 */
  parMin: number
  /** 무작위 par수 계획의 클리어율 상한(null = 기준 없음) */
  randomMax: number | null
  /** 계획 표본(knower — 원리는 알지만 조합은 모르는 사람의 후보 조합) 클리어율 상한(null = 기준 없음) */
  knowerMax: number | null
  /** 이 등급 판 중 '첫 직관 수 함정(decoy)'을 가진 판의 비율 하한(판 묶음 기준) */
  decoyShare: number
  /** Gem 필수 */
  gemRequired: boolean
  /** 해 클러스터 수 범위(null = 기준 없음) */
  clusters: readonly [number, number] | null
}

export const TIER_RULES: Record<Tier, TierRule> = {
  intro: { parMin: 1, randomMax: null, knowerMax: null, decoyShare: 0, gemRequired: false, clusters: null },
  mid: { parMin: 2, randomMax: 0.05, knowerMax: 0.15, decoyShare: 0.4, gemRequired: false, clusters: null },
  hard: { parMin: 3, randomMax: 0.02, knowerMax: 0.08, decoyShare: 0.6, gemRequired: true, clusters: [1, 3] },
  // 피날레는 hard의 끝: hard 기준 + par ≥4 + 함정 100%
  finale: { parMin: 4, randomMax: 0.02, knowerMax: 0.08, decoyShare: 1, gemRequired: true, clusters: [1, 3] },
}

/** 새 판(legacy 밖) 공통 기준 — 등급과 무관하게 모두 적용 */
export const NEW_LEVEL_RULES = {
  /** par보다 1수 이상 적은 해로 클리어 0, 표본이 아니라 전수 */
  shorterExhaustive: true,
  /** 정답(dev) 놓기 1칸 이웃 클리어율 하한 — 손은 쉽게, 머리는 어렵게 */
  neighborMin: 0.7,
  /** 한 판 안에서 3별(클리어·Gem·Par) 가능 */
  threeStar: true,
  /** dev 해에서 수 하나를 빼면 실패(ablation) */
  ablation: true,
} as const

/** 계획 표본 최소 크기 — 너무 작으면 비율이 의미 없다 */
export const KNOWER_MIN = 10
/** M2 무작위 표본 크기(seed = def.salt) */
export const RANDOM_SAMPLES = 1000
/** M1 par−1 이하 탐색 예산(시뮬 수). 넘으면 표본 → 새 판은 FAIL(전수 필요) */
export const SHORTER_BUDGET = 6000
/** M4 decoy 고정 후 나머지 수 탐색 예산(decoy 하나당) */
export const DECOY_BUDGET = 3000
/** 후보 격자: 탭 tick 간격·상한(spill:verify 솔버와 같다) */
export const TRIGGER_STEP = 6
export const TRIGGER_MAX = 720
/** M5 해 클러스터: 같은 수끼리 타일 거리 ≤ 이 값, 탭 tick 차 ≤ CLUSTER_TICKS면 한 묶음 */
export const CLUSTER_TILES = 2
export const CLUSTER_TICKS = 30

/**
 * 리포트 키의 시뮬 버전. 엔진(sim/)·재료·판정(play/) 동작이 바뀌어 같은 레벨의 결과가 달라질 수 있으면 올리고
 * `pnpm spill:difficulty --force`로 리포트를 다시 만든다.
 */
export const SIM_VERSION = 1

/**
 * 기존 17판 = intro(legacy). 정의 파일에 tier를 적으면 lh(레벨 해시)가 바뀌어 서버 기록·공유 리플레이가 깨지므로
 * 여기 목록으로 선언한다. **줄이기만** 한다(리메이크 v2로 옮겨 갈 때 빼는 용도) — 새 판은 정의에 tier를 적는다.
 */
export const LEGACY_INTRO = [
  '1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10',
  '2-1', '2-2', '2-3', '2-4', '2-5', '2-6', '2-7',
] as const
