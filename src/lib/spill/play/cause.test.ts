/**
 * #199·#216 오답 검사 — 일부러 낸 실패의 원인(코드·L1 사실)이 실제 원인과 맞는가.
 * 판정은 시뮬 밖 관찰자(재료 수·probe best·targetsLeft·spout 잔량)라 시뮬·해시는 그대로다(golden·spill:verify가 따로 본다).
 * 2-8은 아직 main에 없다 — PR #218 v9 정의를 픽스처로 복사해 쓴다(client/fixtures, 레벨 목록·id와 무관).
 */
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../levels'
import type { ActionTuple, LevelDef, Verb } from '../level/define'
import { SpillController } from './controller'
import { tupleActions } from '../difficulty/measure'
import { observeFail, type CauseLine } from '../client/cause'
import { dockRows } from '../client/dock'
import rainCheck from '../client/fixtures/rain-check-v9'

type Move = [Verb, number, number, number, number, string?]
const by = (id: string) => LEVELS.find((l) => l.id === id)!

function failRun(id: string, moves: Move[]) {
  const def = by(id)
  const c = new SpillController(def)
  for (const [verb, tx, ty, tx2, ty2, arg] of moves) expect(c.act({ verb, tx, ty, tx2, ty2, arg }).ok).toBe(true)
  c.run()
  c.advance(3000)
  expect(c.getState().phase).toBe('failed')
  return observeFail(c, def)
}

/** 계획(설치 + 실행 중 탭)을 컨트롤러로 돌리고, **'fail' 이벤트 안에서** 원인을 잰다(SpillPlayer와 같은 자리) */
function planRun(def: LevelDef, plan: readonly ActionTuple[]): { inEvent: CauseLine | null; after: CauseLine | null; ctl: SpillController } {
  const c = new SpillController(def, { now: () => 0 })
  let inEvent: CauseLine | null = null
  c.onEvent((e) => {
    if (e.type === 'fail') inEvent = observeFail(c, def)
  })
  const later = []
  for (const a of tupleActions(plan)) {
    if (a.tick === 0 && a.verb !== 'trigger') expect(c.act(a).ok).toBe(true)
    else later.push(a)
  }
  c.schedule(later)
  c.run()
  c.advance(3000)
  return { inEvent, after: c.getState().phase === 'failed' ? observeFail(c, def) : null, ctl: c }
}

describe('실패 원인 — 사유가 실제 원인과 맞는가', () => {
  it('1-3 왼쪽 마개만 판다 → 왼쪽 냄비가 다 가져갔다(dry-split, 위치 명사 = 칩 이름)', () => {
    const r = failRun('1-3', [['dig', 9, 9, 9, 12]])
    expect(r.cause).toBe('dry-split')
    expect(r.text).toBe('The left pot took it all')
    expect(r.watch).toBe('Watch where the stream splits')
    expect(r.dry).toEqual([1])
  })
  it('1-3 아무것도 안 판다 → 두 냄비 다 비었다', () => {
    const r = failRun('1-3', [])
    expect(r.cause).toBe('dry')
    expect(r.text).toBe('Both pots got nothing')
    expect(r.dry).toEqual([0, 1])
  })
  it('2-2 불꽃만 왼쪽 문 밑에 → 왼쪽만 타서 왼쪽 냄비가 다 가져감(불꽃 탓 문구가 아니다)', () => {
    const r = failRun('2-2', [['drop', 13, 15, 13, 15, 'spark']])
    expect(r.cause).toBe('dry-split')
    expect(r.text).toBe('The left pot took it all')
    expect(r.dry).toEqual([1])
  })
  it('2-2 도화선만(불꽃 없음) → 나무가 안 탔다', () => {
    const r = failRun('2-2', [['line', 14, 14, 25, 14, 'fuse']])
    expect(r.cause).toBe('spark')
    expect(r.text).toBe('The wood never caught fire')
    expect(r.dry).toEqual([0, 1])
  })
  it('2-7 물이 먼저 오는 우물(x22)·x31에 산 → 산이 물을 만나 증기로(acid-water)', () => {
    for (const x of [22, 31]) {
      const r = failRun('2-7', [['drop', x, 25, x, 25, 'acid']])
      expect(r.cause, `x${x}`).toBe('acid-water')
      expect(r.text).toBe('The acid washed away')
      expect(r.dry).toEqual([0])
    }
  })
  it('2-7 산을 안 쓴다 → 산 탓이 아니라 마름(dry), 두 L1이 다르다', () => {
    const r = failRun('2-7', [])
    expect(r.cause).toBe('dry')
    expect(r.text).toBe('The pot got nothing')
    expect(r.text).not.toBe(failRun('2-7', [['drop', 31, 25, 31, 25, 'acid']]).text)
  })
  it('1-4 모래 길 하나만 → 냄비는 찼지만 모자람(short)', () => {
    const r = failRun('1-4', [['dig', 10, 11, 10, 14]])
    expect(r.cause).toBe('short')
    expect(r.text).toBe('The pot got only 57%')
    expect(r.dry).toEqual([])
  })
})

describe('#216 ① 원인 문장 낡은 상태 — fail 이벤트 안에서 읽어도 끝난 뒤와 같다', () => {
  it('1-5 파기만·탭 없음 → 이벤트 안에서도 gates(main: 이벤트 시점 dry, 끝난 뒤 gates)', () => {
    const r = planRun(by('1-5'), (by('1-5').dev ?? []).filter((a) => a[1] !== 'trigger'))
    expect(r.after?.cause).toBe('gates')
    expect(r.inEvent?.cause).toBe('gates')
    expect(r.inEvent?.text).toBe('The gate stayed shut')
  })
  it('화면처럼(구독 + 매 프레임 getState) 돌려도 fail 이벤트 안의 상태·원인이 끝난 뒤와 같다(main: failReason null · dry)', () => {
    const def = by('1-5')
    const c = new SpillController(def, { now: () => 0 })
    c.subscribe(() => {}) // useHud처럼 구독 — 변경마다 상태를 만들어 캐시한다
    expect(c.act({ verb: 'dig', tx: 25, ty: 36, tx2: 25, ty2: 39 }).ok).toBe(true)
    let seen: { reason: string | null; cause: string } | null = null
    c.onEvent((e) => {
      if (e.type === 'fail') seen = { reason: c.getState().failReason, cause: observeFail(c, def).cause }
    })
    c.run()
    for (let f = 0; f < 2000 && c.phase === 'run'; f++) {
      c.getState() // SpillPlayer rAF 루프가 프레임마다 읽는다
      c.frame(16.7)
    }
    expect(c.phase).toBe('failed')
    expect(seen).toEqual({ reason: 'stalled', cause: 'gates' })
  })
})

describe('#216 ③ 2-8(v9 픽스처) 함정마다 다른 원인 코드', () => {
  const tap0: ActionTuple = [0, 'trigger', 0, 0, 0, 0, 'g1']
  const [t2, t3, ta] = rainCheck.decoys!
  const code = (plan: readonly ActionTuple[]) => planRun(rainCheck, plan).inEvent?.cause
  it('T2 우물 입구 얼음(탭 없음·탭 0) → bad(gates 아님 — 게이트 옆에 물이 없다)', () => {
    expect(code(t2)).toBe('bad')
    expect(code([...t2, tap0])).toBe('bad')
  })
  it('T3·TA 탭 없음 → bad-gate(닫힌 게이트에 물이 막힘), 탭 0 → bad-acid(산이 먼저 사라짐)', () => {
    expect(code(t3)).toBe('bad-gate')
    expect(code(ta)).toBe('bad-gate')
    expect(code([...t3, tap0])).toBe('bad-acid')
    expect(code([...ta, tap0])).toBe('bad-acid')
  })
  it('등록 함정 6런의 L1이 최소 3가지로 갈린다(bad·bad-gate·bad-acid), 모두 other 아님', () => {
    const runs = [t2, t3, ta].flatMap((d) => [d, [...d, tap0]]).map((p) => planRun(rainCheck, p).inEvent!)
    expect(runs.every((r) => r.cause !== 'other')).toBe(true)
    expect(new Set(runs.map((r) => r.text)).size).toBe(3)
  })
  it('산 소멸 두 갈래: 우물 위 얼음 + 탭 0 → 돌에서 닳음, 탭 300 → 물을 만남', () => {
    const ice: ActionTuple = [0, 'drop', 34, 28, 34, 28, 'ice']
    expect(code([ice, tap0])).toBe('acid-stone')
    expect(code([ice, [300, 'trigger', 0, 0, 0, 0, 'g1']])).toBe('acid-water')
  })
})

describe('#208 2-9 Low Door 함정 — 산이 구덩이에 고였다(bad-pool)', () => {
  const def = by('2-9')
  const tap0: ActionTuple = [0, 'trigger', 0, 0, 0, 0, 'g1']
  const [tw, td, tc] = def.decoys!
  const run = (plan: readonly ActionTuple[]) => planRun(def, plan).inEvent!
  it('탭 0만·TW·TD·TC + 탭 0 → bad-pool(산이 살아서 나왔는데 돌 마개를 한 칸도 못 먹었다)', () => {
    for (const p of [[tap0], [...tw, tap0], [...td, tap0], [...tc, tap0]]) {
      const r = run(p)
      expect(r.cause, JSON.stringify(p)).toBe('bad-pool')
      expect(r.text).toBe('Acid pooled · skull pot hit')
      expect(r.watch).toBe('Watch where the acid settles')
    }
  })
  it('탭 없음(아무것도·TW·TD·TC) → bad(산이 게이트 뒤에 그대로, 게이트 옆에 물 없음)', () => {
    for (const p of [[], tw, td, tc]) expect(run(p).cause, JSON.stringify(p)).toBe('bad')
  })
  it('정답 얼음 + 늦은 탭(300): 마개가 닳았으면 고임이 아니다(bad), knower 주안 해골 봉인 + 탭 0 → acid-water', () => {
    expect(run([[0, 'drop', 21, 32, 21, 32, 'ice'], [300, 'trigger', 0, 0, 0, 0, 'g1']]).cause).toBe('bad')
    expect(run([[0, 'drop', 16, 31, 16, 31, 'ice'], tap0]).cause).toBe('acid-water')
  })
  it('등록 함정 6런의 L1이 탭 유무로 2가지로 갈린다(bad·bad-pool), 모두 other 아님', () => {
    const runs = [tw, td, tc].flatMap((d) => [d, [...d, tap0]]).map(run)
    expect(runs.every((r) => r.cause !== 'other')).toBe(true)
    expect(runs.map((r) => r.cause)).toEqual(['bad', 'bad-pool', 'bad', 'bad-pool', 'bad', 'bad-pool'])
  })
  it('회귀: 2-8 실제 판 등록 함정 6런 원인은 bad-pool 도입 전과 같다', () => {
    const d8 = by('2-8')
    const t8: ActionTuple = [0, 'trigger', 0, 0, 0, 0, 'g1']
    const got = d8.decoys!.flatMap((d) => [d, [...d, t8]]).map((p) => planRun(d8, p).inEvent!.cause)
    expect(got).toEqual(['bad', 'bad', 'bad-gate', 'bad-acid', 'bad-gate', 'bad-acid'])
    expect(planRun(d8, []).inEvent!.cause).toBe('bad-gate')
    expect(planRun(d8, [t8]).inEvent!.cause).toBe('bad-acid')
  })
})

describe('#216 ② 해골 칩 = 실패 임계 대비(원인 문장과 일치)', () => {
  it('2-8 정답 클리어: 해골에 물이 튀어도(need 32 미만) hit가 아니라 warn', () => {
    const r = planRun(rainCheck, rainCheck.dev!)
    expect(r.ctl.getState().phase).toBe('cleared')
    const skull = dockRows(r.ctl.getState(), rainCheck).find((x) => x.kind === 'bad')!
    expect(skull.skull).toBe('warn')
    expect(skull.value).toMatch(/^\d+\/32$/)
  })
  it('2-8 해골 실패(bad·bad-gate·bad-acid)면 칩 hit, 그 밖의 실패면 hit 아님', () => {
    const plans: ActionTuple[][] = [...rainCheck.decoys!, [[0, 'drop', 34, 28, 34, 28, 'ice'], [0, 'trigger', 0, 0, 0, 0, 'g1']], [[0, 'drop', 34, 28, 34, 28, 'ice']]]
    for (const p of plans) {
      const r = planRun(rainCheck, p)
      const skull = dockRows(r.ctl.getState(), rainCheck).find((x) => x.kind === 'bad')!
      expect(skull.skull === 'hit', `${JSON.stringify(p)} → ${r.inEvent?.cause}`).toBe(r.inEvent!.cause.startsWith('bad'))
    }
  })
})
