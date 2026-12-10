/**
 * /api/track 본문 검증 — 화이트리스트 이벤트만, AE 카디널리티·남용을 원천 차단.
 * 챌린지 이벤트는 레벨 id(ref)와 잉크(value)만 싣는다. 계정·IP·UA 같은 식별자는 받지 않는다.
 * S1 계측: gpu_unsupported·puzzle_land는 UA 분류(kakao|insta|other)만, share_click은 공유 지점만 ref로 받는다.
 * 북극성 계측(11-20): `d` = 브라우저가 만든 무작위 기기 id(src/lib/sand/measure.ts). 형식이 틀리면 버리고 이벤트만 센다.
 *   `first_stroke`(ref 'home')은 홈 첫 붓기, landing value 1 = 홈 진입(첫 붓기율 분모).
 */
import { UA_CLASSES, SHARE_SURFACES } from '../src/lib/sand/ua'
import { LANDING_REFS } from '../src/lib/sand/landing'
import { DEVICE_RE } from '../src/lib/sand/measure'
import { isBotUA } from '../src/lib/visitors'

// challenge_fail·hint_open·guide_open = 막힘 계측(#185, src/lib/spill/client/stuck.ts) — ref 레벨 id, value 실패 사유 코드·힌트 단계
// challenge_fail은 #199부터 x = [attemptNo, 첫 수 클러스터, 원인 코드] → AE double3~5
// play_first_move(#215) = /play 첫 수까지 ms(ref 레벨 id, value ms) — 관찰용, 경보 분모는 puzzle_land
// hint_shown·watch_start(#301, D-1209-05) = 자동 힌트 노출·Watch 시작(ref 레벨 id). challenge_clear는 #301부터 x = [moves, par] → AE double3~4
const CHALLENGE = new Set(['challenge_start', 'challenge_clear', 'challenge_reset', 'daily_start', 'daily_clear', 'challenge_fail', 'hint_open', 'guide_open', 'play_first_move', 'hint_shown', 'watch_start'])
/** 덧붙임 `x`를 받는 이벤트와 정수 개수 — 그 밖의 이벤트는 x를 버린다. */
const EXTRA_LEN: Record<string, number> = { challenge_fail: 3, challenge_clear: 2 }
const PLAIN = new Set(['kofi_click'])
const BY_UA = new Set(['gpu_unsupported', 'puzzle_land'])
const UA_REFS = new Set<string>(UA_CLASSES)
const SHARE_REFS = new Set<string>(SHARE_SURFACES)
const LANDING = new Set<string>(LANDING_REFS)
const REF = /^[a-z0-9-]{1,40}$/

/** 본문의 익명 기기 id(`d`). 형식이 틀리거나 없거나 봇 UA면 '' — 이벤트는 그대로 받고 blob5만 비운다. */
export function parseDevice(body: unknown, ua?: string | null): string {
  if (ua !== undefined && isBotUA(ua)) return '' // 워커는 항상 UA(없으면 null = 봇)를 넘긴다. JS를 돌리는 크롤러는 렌더마다 새 id를 만든다 — 북극성에서 뺀다(이벤트 수는 그대로)
  const d = body && typeof body === 'object' ? (body as { d?: unknown }).d : undefined
  return typeof d === 'string' && DEVICE_RE.test(d) ? d : ''
}

/**
 * 덧붙임 `x` — 작은 정수 n개만, 아니면 버린다(이벤트는 받는다).
 * challenge_fail(#199): [attemptNo, 첫 수 클러스터, 원인 코드] · challenge_clear(#301): [moves, par]
 */
function parseExtra(x: unknown, n: number): number[] | undefined {
  if (!Array.isArray(x) || x.length !== n) return undefined
  return x.every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 9999) ? (x as number[]) : undefined
}

export function parseTrack(body: unknown): { event: string; ref: string; value: number; extra?: number[] } | null {
  if (!body || typeof body !== 'object') return null
  const b = body as { event?: unknown; ref?: unknown; value?: unknown; x?: unknown }
  if (typeof b.event !== 'string') return null
  const v = b.value
  const value = typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1e7 ? v : 0
  const ref = typeof b.ref === 'string' ? b.ref : null
  if (PLAIN.has(b.event)) return { event: b.event, ref: '', value: 0 }
  if (CHALLENGE.has(b.event)) {
    if (ref === null || !REF.test(ref)) return null
    const n = EXTRA_LEN[b.event]
    const extra = n ? parseExtra(b.x, n) : undefined
    return extra ? { event: b.event, ref, value, extra } : { event: b.event, ref, value }
  }
  if (BY_UA.has(b.event)) {
    if (ref === null || !UA_REFS.has(ref)) return null
    // value = 화면 코드. gpu_unsupported: 0=홈 샌드박스, 1=퍼즐. puzzle_land: 0만. 없는 화면을 만들지 않게 거부한다.
    const raw = b.value === undefined ? 0 : b.value
    const allowed = b.event === 'gpu_unsupported' ? [0, 1] : [0]
    return allowed.includes(raw as number) ? { event: b.event, ref, value: raw as number } : null
  }
  if (b.event === 'landing') {
    if (ref === null || !LANDING.has(ref)) return null
    return { event: b.event, ref, value: b.value === 1 ? 1 : 0 } // 1 = 홈(/) 진입, 그 밖은 0
  }
  if (b.event === 'first_stroke') return ref === 'home' ? { event: b.event, ref, value: b.value === 1 ? 1 : 0 } : null // 1 = 홈 landing 세션
  if (b.event === 'share_click') return ref !== null && SHARE_REFS.has(ref) ? { event: b.event, ref, value: 0 } : null
  return null
}
