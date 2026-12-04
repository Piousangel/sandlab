import { describe, it, expect } from 'vitest'
import { SpillController, TICK_MS, MAX_FRAME_MS, CAP_SAMPLE_TICKS, FIRST_PROGRESS_BOOST_TICKS, QUIET_BOOST_TICKS, type Phase, type PlayEvent } from './controller'
import { BAD_LEVEL, GATE_LEVEL, POT_LEVEL } from './fixtures'
import { asParsed, devActions, simulate, type PlayAction } from './attempt'
import { LEVELS } from '../levels'
import type { LevelDef } from '../level/define'
import { M } from '../sim/materials'
import { W } from '../sim/grid'

const DIG = { verb: 'dig' as const, tx: 18, ty: 15, tx2: 18, ty2: 17 }
const DIG2 = { verb: 'dig' as const, tx: 10, ty: 15, tx2: 10, ty2: 17 }
const TRIG = { verb: 'trigger' as const, tx: 0, ty: 0, tx2: 0, ty2: 0, arg: 'g1' }

function ctl(level: LevelDef = POT_LEVEL, opts: ConstructorParameters<typeof SpillController>[1] = {}) {
  return new SpillController(level, { now: () => 0, ...opts })
}

function finish(c: SpillController, max = 3000) {
  let n = 0
  while ((c.phase === 'run') && n < max) n += c.advance(1)
  return n
}

function inPhase(p: Phase): SpillController {
  const c = ctl()
  if (p === 'setup') return c
  if (p === 'cleared') c.act(DIG)
  c.run()
  if (p === 'paused') c.pause()
  if (p === 'failed' || p === 'cleared') finish(c)
  expect(c.phase).toBe(p)
  return c
}

function freshHash(level: LevelDef, setup: object[] = []) {
  const c = ctl(level)
  for (const a of setup) c.act(a as typeof DIG)
  return c.sim.hash()
}

describe('SpillController state machine', () => {
  const cmds: Record<string, (c: SpillController) => void> = {
    run: (c) => c.run(),
    pause: (c) => c.pause(),
    resume: (c) => c.resume(),
    retry: (c) => c.retry(),
    undo: (c) => c.undo(),
    clearAll: (c) => c.clearAll(),
    dig: (c) => c.act(DIG2),
  }
  const table: Record<Phase, Record<string, Phase>> = {
    setup: { run: 'run', pause: 'setup', resume: 'setup', retry: 'setup', undo: 'setup', clearAll: 'setup', dig: 'setup' },
    run: { run: 'run', pause: 'paused', resume: 'run', retry: 'setup', undo: 'run', clearAll: 'setup', dig: 'run' },
    paused: { run: 'paused', pause: 'paused', resume: 'run', retry: 'setup', undo: 'paused', clearAll: 'setup', dig: 'paused' },
    failed: { run: 'failed', pause: 'failed', resume: 'failed', retry: 'setup', undo: 'failed', clearAll: 'setup', dig: 'failed' },
    cleared: { run: 'cleared', pause: 'cleared', resume: 'cleared', retry: 'setup', undo: 'cleared', clearAll: 'setup', dig: 'cleared' },
  }
  for (const [from, row] of Object.entries(table) as [Phase, Record<string, Phase>][])
    for (const [cmd, to] of Object.entries(row))
      it(`${from} --${cmd}--> ${to}`, () => {
        const c = inPhase(from)
        cmds[cmd](c)
        expect(c.phase).toBe(to)
        expect(c.getState().phase).toBe(to)
      })

  it('starts in setup with zero moves at tick 0', () => {
    const s = ctl().getState()
    expect(s).toMatchObject({ phase: 'setup', tick: 0, moves: 0, attempt: 1, fails: 0, canUndo: false })
  })
})

describe('Setup: actions, unlimited undo, legality', () => {
  it('each legal action is one move and applies immediately', () => {
    const c = ctl()
    expect(c.act(DIG).ok).toBe(true)
    expect(c.getState().moves).toBe(1)
    expect(c.sim.grid.mat[64 * W + 72]).toBe(M.empty)
  })

  it('illegal input costs zero moves and emits a reject', () => {
    const c = ctl()
    const ev: PlayEvent[] = []
    c.onEvent((e) => ev.push(e))
    const r = c.act({ verb: 'dig', tx: 18, ty: 40, tx2: 18, ty2: 41 })
    expect(r).toEqual({ ok: false, reason: 'illegal' })
    expect(c.getState().moves).toBe(0)
    expect(ev).toEqual([{ type: 'reject', reason: 'illegal' }])
  })

  it('trigger is not allowed in setup', () => {
    const c = ctl(GATE_LEVEL)
    expect(c.act(TRIG)).toEqual({ ok: false, reason: 'phase' })
  })

  it('undo is unlimited in setup and restores the exact grid', () => {
    const c = ctl()
    const h0 = c.sim.hash()
    const digs = [DIG, DIG2, { ...DIG, tx: 30, tx2: 30 }, { ...DIG, tx: 5, tx2: 5 }, { ...DIG, tx: 25, tx2: 25 }]
    for (const d of digs) expect(c.act(d).ok).toBe(true)
    expect(c.getState().moves).toBe(5)
    const h3 = freshHash(POT_LEVEL, digs.slice(0, 3))
    c.undo()
    c.undo()
    expect(c.sim.hash()).toBe(h3)
    for (let k = 0; k < 3; k++) expect(c.undo()).toBe(true)
    expect(c.undo()).toBe(false)
    expect(c.getState()).toMatchObject({ moves: 0, canUndo: false })
    expect(c.sim.hash()).toBe(h0)
  })

  it('undo does nothing outside setup', () => {
    const c = ctl()
    c.act(DIG)
    c.run()
    expect(c.undo()).toBe(false)
    expect(c.getState().moves).toBe(1)
  })
})

describe('Run: move counting §4.1, run-phase actions, trigger while paused', () => {
  it('moves = setup actions + run actions; illegal run input costs nothing', () => {
    const c = ctl(GATE_LEVEL)
    c.act(DIG2)
    c.run()
    c.advance(3)
    expect(c.getState().moves).toBe(1)
    expect(c.act(TRIG).ok).toBe(true)
    expect(c.act(TRIG).ok).toBe(false)
    expect(c.act(DIG).ok).toBe(false)
    expect(c.getState().moves).toBe(2)
    expect(c.getState().run).toEqual([{ tick: 3, ...TRIG }])
  })

  it('trigger while paused is recorded at the next tick boundary, drops FF to 1x, costs one move', () => {
    const c = ctl(GATE_LEVEL)
    c.run()
    c.setSpeed(4)
    c.advance(12)
    c.pause()
    const gates = c.sim.count(M.gate)
    expect(c.act(TRIG).ok).toBe(true)
    expect(c.sim.count(M.gate)).toBeLessThan(gates)
    const s = c.getState()
    expect(s.phase).toBe('paused')
    expect(s.speed).toBe(1)
    expect(s.moves).toBe(1)
    expect(s.run).toEqual([{ tick: 12, ...TRIG }])
    expect(s.triggered).toEqual(['g1'])
    expect(c.act(TRIG)).toEqual({ ok: false, reason: 'gate' })
    c.resume()
    finish(c)
    expect(c.phase).toBe('cleared')
  })

  it('paused does not tick', () => {
    const c = ctl()
    c.run()
    c.advance(5)
    c.pause()
    expect(c.frame(500)).toBe(0)
    expect(c.advance(10)).toBe(0)
    expect(c.getState().tick).toBe(5)
  })

  it('clears on the latch tick with result, latch event first, then stops ticking', () => {
    const c = ctl()
    const ev: PlayEvent[] = []
    c.onEvent((e) => ev.push(e))
    c.act(DIG)
    c.run()
    finish(c)
    const r = c.getState().result!
    expect(r.outcome).toBe('cleared')
    expect(r.moves).toBe(1)
    expect(r.gems).toBe(1)
    const types = ev.map((e) => e.type)
    expect(types.indexOf('latch')).toBeLessThan(types.indexOf('clear'))
    const latch = ev.find((e) => e.type === 'latch') as Extract<PlayEvent, { type: 'latch' }>
    expect(latch.tick).toBe(r.ticks)
    expect(ev.some((e) => e.type === 'gem')).toBe(true)
    expect(c.advance(10)).toBe(0)
    expect(c.getState().tick).toBe(r.ticks)
  })

  it('idle run fails, counts fails, reports targets left', () => {
    const c = ctl()
    const ev: PlayEvent[] = []
    c.onEvent((e) => ev.push(e))
    c.run()
    finish(c)
    const s = c.getState()
    expect(s.phase).toBe('failed')
    expect(s.fails).toBe(1)
    expect(s.targetsLeft).toBe(1)
    expect(['stalled', 'sourcesStopped']).toContain(s.failReason)
    expect(ev.filter((e) => e.type === 'fail')).toHaveLength(1)
  })

  it('bad target fails instantly with reason bad', () => {
    const c = ctl(BAD_LEVEL)
    c.act(DIG)
    c.run()
    finish(c)
    expect(c.getState().failReason).toBe('bad')
  })
})

describe('Retry keeps placements', () => {
  it('returns to setup synchronously (0 ticks) with setup kept, run actions turned into ghosts', () => {
    const c = ctl(GATE_LEVEL)
    c.act(DIG2)
    c.run()
    c.advance(4)
    c.act(TRIG)
    finish(c)
    c.retry()
    const s = c.getState()
    expect(s.phase).toBe('setup')
    expect(s.tick).toBe(0)
    expect(s.setup).toEqual([{ tick: 0, ...DIG2 }])
    expect(s.run).toEqual([])
    expect(s.ghosts).toEqual([{ tick: 4, ...TRIG }])
    expect(s.moves).toBe(1)
    expect(s.attempt).toBe(2)
    expect(s.result).toBeNull()
    expect(c.sim.hash()).toBe(freshHash(GATE_LEVEL, [DIG2]))
  })

  it('retry mid-run restores the setup grid and allows undo again', () => {
    const c = ctl()
    c.act(DIG)
    c.run()
    c.advance(40)
    c.retry()
    expect(c.sim.hash()).toBe(freshHash(POT_LEVEL, [DIG]))
    expect(c.undo()).toBe(true)
    expect(c.getState().moves).toBe(0)
  })

  it('clearAll (long press) wipes placements and ghosts', () => {
    const c = ctl(GATE_LEVEL)
    c.act(DIG)
    c.run()
    c.advance(2)
    c.act(TRIG)
    c.clearAll()
    const s = c.getState()
    expect(s).toMatchObject({ phase: 'setup', moves: 0, setup: [], ghosts: [] })
    expect(c.sim.hash()).toBe(freshHash(GATE_LEVEL))
  })

  it('retry drops pending scheduled actions', () => {
    const c = ctl(GATE_LEVEL)
    c.schedule([{ tick: 5, ...TRIG }])
    c.run()
    c.advance(2)
    c.retry()
    c.run()
    c.advance(10)
    expect(c.getState().run).toEqual([])
  })

  it('a retried attempt replays identically', () => {
    const c = ctl()
    c.act(DIG)
    c.run()
    finish(c)
    const a = c.getState().result
    c.retry()
    c.run()
    finish(c)
    expect(c.getState().result).toEqual(a)
  })
})

describe('Fixed-step accumulator and FF (§7.3)', () => {
  it('one 60 Hz frame = 1/2/4 ticks at 1x/2x/4x', () => {
    for (const sp of [1, 2, 4] as const) {
      const c = ctl()
      c.run()
      c.setSpeed(sp)
      expect(c.frame(TICK_MS)).toBe(sp)
      expect(c.frame(TICK_MS)).toBe(sp)
    }
  })

  it('accumulates sub-tick frames and clamps long gaps', () => {
    const c = ctl()
    c.run()
    expect(c.frame(TICK_MS / 2)).toBe(0)
    expect(c.frame(TICK_MS / 2)).toBe(1)
    expect(c.frame(50)).toBe(3)
    expect(c.frame(10_000)).toBe(Math.floor((MAX_FRAME_MS * 60) / 1000))
  })

  it('frames do nothing outside run', () => {
    const c = ctl()
    expect(c.frame(100)).toBe(0)
    expect(c.getState().tick).toBe(0)
  })

  it('over the 12 ms frame budget the sim slows down instead of skipping ticks', () => {
    let n = 0
    const c = ctl(POT_LEVEL, { now: () => (n++) * 5 })
    c.run()
    c.setSpeed(4)
    const ticks = c.frame(TICK_MS)
    expect(ticks).toBeGreaterThanOrEqual(1)
    expect(ticks).toBeLessThan(4)
    expect(c.getState().tick).toBe(ticks)
    expect(c.frame(0)).toBe(0)
  })

  it.each([[1, 4], [2, 4], [3, 2], [4, 2], [5, 1]])('auto cap: %i ms/tick → %ix', (ms, cap) => {
    let n = 0
    const c = ctl(POT_LEVEL, { now: () => (n++) * ms })
    c.act(DIG)
    c.run()
    c.setSpeed(4)
    expect(c.getState().capMeasured).toBe(false)
    c.advance(CAP_SAMPLE_TICKS)
    const s = c.getState()
    expect(s.capMeasured).toBe(true)
    expect(s.speedCap).toBe(cap)
    expect(s.speed).toBe(cap)
    expect(c.setSpeed(4)).toBe(cap)
  })

  it('the measured cap survives retry', () => {
    let n = 0
    const c = ctl(POT_LEVEL, { now: () => (n++) * 5 })
    c.act(DIG)
    c.run()
    c.advance(CAP_SAMPLE_TICKS)
    c.retry()
    expect(c.getState()).toMatchObject({ speedCap: 1, capMeasured: true })
  })
})

describe('subscribe / getState', () => {
  it('keeps a stable snapshot between changes and notifies on change', () => {
    const c = ctl()
    let calls = 0
    const off = c.subscribe(() => calls++)
    const a = c.getState()
    expect(c.getState()).toBe(a)
    c.act(DIG)
    expect(calls).toBe(1)
    expect(c.getState()).not.toBe(a)
    c.run()
    c.frame(TICK_MS * 3)
    expect(calls).toBe(3)
    off()
    c.frame(TICK_MS)
    expect(calls).toBe(3)
  })

  it('exposes targets and gem flags for the HUD', () => {
    const c = ctl()
    const s = c.getState()
    expect(s.targets).toEqual([{ id: 'pot', kind: 'fill', latched: false, progress: 0, need: 400, rect: { x: 60, y: 192, w: 24, h: 44 }, best: 0 }])
    expect(s.gems).toEqual([false])
    expect(s.par).toEqual({ moves: 1, secs: 6 })
  })

  it('legal mask follows the current grid', () => {
    const c = ctl()
    expect(c.legalMask('dig')[15 * 40 + 18]).toBe(1)
    c.act(DIG)
    expect(c.legalMask('dig')[15 * 40 + 18]).toBe(0)
  })
})

describe('#190: Retry 사이 배속 유지(D-1202-06, M7 대체)', () => {
  it('retry·clear-all 뒤에도 고른 배속이 남는다(cap 이내)', () => {
    const c = new SpillController(GATE_LEVEL, { now: () => 0 })
    c.run()
    c.setSpeed(4)
    expect(c.getState().speed).toBe(4)
    c.retry()
    expect(c.getState().speed).toBe(4)
    c.run()
    c.setSpeed(2)
    c.clearAll()
    expect(c.getState().speed).toBe(2)
  })

  it('cap이 1로 재어진 기기에서는 retry 뒤에도 1x', () => {
    let n = 0
    const c = ctl(POT_LEVEL, { now: () => (n++) * 5 })
    c.act(DIG)
    c.run()
    c.setSpeed(4)
    c.advance(CAP_SAMPLE_TICKS)
    c.retry()
    expect(c.getState()).toMatchObject({ speed: 1, speedCap: 1 })
  })

  it('게이트 탭은 여전히 1x로 떨어뜨린다(문 타이밍을 1배속으로 보게)', () => {
    const c = new SpillController(GATE_LEVEL, { now: () => 0 })
    c.run()
    c.setSpeed(4)
    c.act(TRIG)
    expect(c.getState().speed).toBe(1)
  })
})

describe('#190: 목표 진전 없음 120틱 → 실패 확정까지 표시만 4배', () => {
  const lvl = (id: string) => LEVELS.find((l) => l.id === id)!
  /** 60Hz 프레임으로 실패·클리어까지 돌려 벽시계(초)를 잰다. */
  function wall(c: SpillController, max = 5000) {
    let frames = 0
    while (c.phase === 'run' && frames < max) { c.frame(TICK_MS); frames++ }
    return frames * TICK_MS / 1000
  }

  it('1-3 왼쪽 마개만: Run→실패 벽시계 ≤9초(기준선 16.2초), 판정 틱·이유·해시는 그대로', () => {
    const ref = simulate(lvl('1-3'), [{ tick: 0, verb: 'dig', tx: 9, ty: 9, tx2: 9, ty2: 12 }], { salt: lvl('1-3').salt })
    const c = new SpillController(lvl('1-3'), { now: () => 0, salt: lvl('1-3').salt })
    expect(c.act({ verb: 'dig', tx: 9, ty: 9, tx2: 9, ty2: 12 }).ok).toBe(true)
    c.run()
    const secs = wall(c)
    expect(c.phase).toBe('failed')
    expect(c.getState().result).toMatchObject({ ticks: ref.ticks, reason: ref.reason, hash: ref.hash })
    expect(ref.ticks / 60).toBeGreaterThan(16)
    expect(secs).toBeLessThanOrEqual(9)
  })

  it('진전이 있는 동안은 부스트 없음 — 클리어 런은 1x 틱 = 프레임', () => {
    const c = ctl()
    c.act(DIG)
    c.run()
    let frames = 0
    while (c.phase === 'run' && frames < 3000) {
      expect(c.getState().boost).toBe(false)
      c.frame(TICK_MS)
      frames++
    }
    expect(c.phase).toBe('cleared')
    expect(c.getState().tick).toBe(frames)
  })

  it('부스트는 표시 상태(boost)로만 보이고 사용자 배속(speed)은 그대로', () => {
    const c = new SpillController(lvl('1-3'), { now: () => 0, salt: lvl('1-3').salt })
    c.act({ verb: 'dig', tx: 9, ty: 9, tx2: 9, ty2: 12 })
    c.run()
    let saw = false
    while (c.phase === 'run') {
      c.frame(TICK_MS)
      const s = c.getState()
      if (s.boost) { saw = true; expect(s.speed).toBe(1) }
    }
    expect(saw).toBe(true)
    c.retry()
    expect(c.getState()).toMatchObject({ boost: false, speed: 1 })
  })

  it('닫힌 게이트가 남아 있으면 부스트하지 않는다(탭 시간을 줄이지 않게)', () => {
    const c = new SpillController(GATE_LEVEL, { now: () => 0 })
    c.run()
    while (c.phase === 'run') {
      expect(c.getState().boost).toBe(false)
      c.frame(TICK_MS)
    }
  })

  it('cap이 1인 기기에서는 부스트도 1x(프레임 예산 보호)', () => {
    let n = 0
    const c = new SpillController(lvl('1-3'), { now: () => (n++) * 5, salt: lvl('1-3').salt })
    c.act({ verb: 'dig', tx: 9, ty: 9, tx2: 9, ty2: 12 })
    c.run()
    c.advance(CAP_SAMPLE_TICKS)
    expect(c.getState().speedCap).toBe(1)
    while (c.phase === 'run') {
      const t = c.getState().tick
      c.frame(TICK_MS)
      expect(c.getState().tick - t).toBeLessThanOrEqual(1)
    }
  })
})


describe('D-1202-05: 실행 중에는 설치형 수(dig·drop·line) 잠금, 게이트 탭만', () => {
  const TOOLS: LevelDef = { ...POT_LEVEL, id: 't-tools', verbs: { dig: { maxLen: 6 }, drop: { kind: 'ice', charges: 3 }, line: { mat: 'plank', maxLen: 8, charges: 2 }, trigger: null } }
  const DROP = { verb: 'drop' as const, tx: 30, ty: 40, tx2: 30, ty2: 40 }
  const LINE = { verb: 'line' as const, tx: 4, ty: 40, tx2: 8, ty2: 40 }

  it('준비 단계에서는 dig·drop·line 모두 놓인다(대조군)', () => {
    for (const a of [DIG, DROP, LINE]) expect(ctl(TOOLS).act(a).ok).toBe(true)
  })

  for (const p of ['run', 'paused'] as const)
    for (const a of [DIG, DROP, LINE])
      it(`${p} 중 ${a.verb}는 reason 'phase'로 거부되고 수·격자 변화 0`, () => {
        const c = ctl(TOOLS)
        c.run()
        c.advance(3)
        if (p === 'paused') c.pause()
        const hash = c.sim.hash()
        const events: PlayEvent[] = []
        c.onEvent((e) => events.push(e))
        expect(c.act(a)).toEqual({ ok: false, reason: 'phase' })
        expect(events).toEqual([{ type: 'reject', reason: 'phase' }])
        expect(c.getState().moves).toBe(0)
        expect(c.getState().run).toEqual([])
        expect(c.sim.hash()).toBe(hash)
      })

  it('실행 중·일시정지 중 게이트 탭은 그대로 허용된다', () => {
    const c = ctl(GATE_LEVEL)
    c.run()
    c.advance(5)
    expect(c.act(TRIG).ok).toBe(true)
    expect(c.act({ ...TRIG, arg: 'g2' }).ok).toBe(true)
    expect(c.getState().moves).toBe(2)
  })

  it('예약 재생(Watch·자동 재생) 경로는 잠금과 무관하게 기록을 그대로 재생한다', () => {
    const c = ctl()
    c.schedule([{ tick: 4, ...DIG }])
    c.run()
    c.advance(10)
    expect(c.getState().run).toEqual([{ tick: 4, ...DIG }])
    expect(c.getState().moves).toBe(1)
  })
})

describe('#276: 표시 부스트는 실패 꼬리에만 — 해답 재생 0, 정지한 실패 런 ≥1', () => {
  /** 준비 수는 바로 두고 나머지는 예약 → Run. 60Hz 프레임으로 끝까지 돌리며 부스트 프레임을 센다. */
  function play(def: LevelDef, actions: readonly PlayAction[]) {
    const c = new SpillController(def, { now: () => 0, salt: def.salt })
    const later: PlayAction[] = []
    for (const a of actions) {
      if (a.tick === 0 && a.verb !== 'trigger') expect(c.act(a).ok).toBe(true)
      else later.push(a)
    }
    c.schedule(later)
    c.run()
    let boost = 0
    let frames = 0
    while (c.phase === 'run' && frames < 5000) {
      if (c.getState().boost) boost++
      c.frame(TICK_MS)
      frames++
    }
    return { c, boost, frames }
  }

  for (const def of LEVELS)
    it(`${def.id} 해답 재생: 부스트 프레임 0, 1x 틱 = 프레임, 결과는 simulate와 같다`, () => {
      const dev = devActions(asParsed(def))
      const { c, boost, frames } = play(def, dev)
      expect(c.phase).toBe('cleared')
      expect(boost).toBe(0)
      expect(c.getState().tick).toBe(frames)
      const ref = simulate(def, dev, { salt: def.salt })
      expect(c.getState().result).toMatchObject({ ticks: ref.ticks, reason: ref.reason, hash: ref.hash })
    })

  it('해답에서 수 하나를 뺀 실패 런: 게이트가 다 열린 채 정지로 실패하면 꼬리 부스트 ≥1, 판정은 simulate와 같다', () => {
    let checked = 0
    for (const def of LEVELS) {
      const dev = devActions(asParsed(def))
      for (let i = 0; i < dev.length; i++) {
        const plan = dev.filter((_, j) => j !== i)
        const { c, boost } = play(def, plan)
        const s = c.getState()
        const ref = simulate(def, plan, { salt: def.salt })
        expect(s.result, `${def.id} -${i}`).toMatchObject({ ticks: ref.ticks, reason: ref.reason, hash: ref.hash })
        if (c.phase !== 'failed' || s.failReason !== 'stalled' || s.gatesClosed > 0 || s.tick < QUIET_BOOST_TICKS) continue
        expect(boost, `${def.id} -${i}`).toBeGreaterThan(0)
        checked++
      }
    }
    expect(checked).toBeGreaterThanOrEqual(15)
  })

  it('첫 진전 없이 오래 흐르는 런(2-3 빈 실행)도 FIRST_PROGRESS_BOOST_TICKS부터 부스트 — 꼬리 단축 유지', () => {
    const def = LEVELS.find((l) => l.id === '2-3')!
    const { c, boost, frames } = play(def, [])
    expect(c.phase).toBe('failed')
    const ticks = c.getState().tick
    expect(ticks).toBeGreaterThan(FIRST_PROGRESS_BOOST_TICKS + 120)
    expect(boost).toBeGreaterThan(0)
    expect(frames).toBeLessThan(ticks - 200)
  })
})
