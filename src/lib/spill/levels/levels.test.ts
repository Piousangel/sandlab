import { describe, expect, it } from 'vitest'
import { parseLevel } from '../level/parse'
import { levelHash } from '../level/hash'
import { devActions, simulate } from '../play/attempt'
import { parTicks } from '../play/score'
import { WAIT_WINDOW } from '../play/failure'
import { LEVELS } from '.'
import { W1 } from './w1'

const W1_MATS = new Set(['empty', 'wall', 'dirt', 'sand', 'water', 'gate', 'spout'])

describe('W1 Flow levels', () => {
  it('has the eight §5 levels in order, then the 1-9 and 1-10 bonus levels', () => {
    expect(W1.map((l) => `${l.id} ${l.name}`)).toEqual([
      '1-1 First Drop', '1-2 Detour', '1-3 Two Pots', '1-4 Hourglass', '1-5 Gatekeeper', '1-6 Displacement', '1-7 Two Taps', '1-8 Cascade', '1-9 Overflow', '1-10 Twin Cups',
    ])
    expect(LEVELS.slice(0, 10)).toEqual(W1)
    expect(LEVELS.slice(10).map((l) => `${l.id} ${l.name}`)).toEqual(['2-1 Wooden Door', '2-2 Fuse', '2-3 Plank Bridge', '2-4 Oil Film', '2-5 Cold Plug', '2-6 Acid Test', '2-7 Dry Well', '2-8 Rain Check', '2-9 Low Door', '2-10 Sand Scale', '2-11 Stone Skin'])
  })

  it('ids, salts and hashes are unique', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length)
    expect(new Set(LEVELS.map((l) => l.salt)).size).toBe(LEVELS.length)
    expect(new Set(LEVELS.map((l) => levelHash(l))).size).toBe(LEVELS.length)
  })

  for (const l of W1) {
    describe(`${l.id} ${l.name}`, () => {
      it('uses only W1 materials and verbs, and has hint, par and a dev solution', () => {
        const p = parseLevel(l)
        for (const spec of Object.values(l.legend)) expect(W1_MATS.has(spec.split(':')[0])).toBe(true)
        for (const s of Object.values(l.spouts ?? {})) expect(['water', 'sand']).toContain(s.mat)
        expect(l.world).toBe(1)
        expect(l.verbs?.drop ?? null).toBeNull()
        expect(l.verbs?.line ?? null).toBeNull()
        expect(l.hint).toBeTruthy()
        expect(l.par).toBeTruthy()
        expect(l.dev?.length).toBe(l.par!.moves)
        expect(Number.isInteger(l.par!.secs * 10)).toBe(true)
        expect(p.targets.some((t) => t.kind !== 'bad')).toBe(true)
        for (const a of l.dev!) expect(['dig', 'trigger']).toContain(a[1])
      })

      it('dev solution clears within 12 s and within par', () => {
        const r = simulate(l, devActions(l))
        expect(r.outcome).toBe('cleared')
        expect(r.ticks).toBeLessThanOrEqual(720)
        expect(r.moves).toBeLessThanOrEqual(l.par!.moves)
        expect(r.ticks).toBeLessThanOrEqual(parTicks(l.par!.secs))
      })

      it('doing nothing fails', () => {
        expect(simulate(l, []).outcome).toBe('failed')
      })
    })
  }

  describe('gate levels wait for the first tap (C1)', () => {
    const tr = (tick: number, arg: string) => ({ tick, verb: 'trigger' as const, tx: 0, ty: 0, tx2: 0, ty2: 0, arg })
    const byId = (id: string) => W1.find((l) => l.id === id)!
    it('1-7 clears when the player takes 3 s to find the first gate', () => {
      expect(simulate(byId('1-7'), [tr(180, 'g1'), tr(220, 'g2')]).outcome).toBe('cleared')
    })
    it('1-8 clears with slow taps after the setup digs', () => {
      const digs = devActions(byId('1-8')).filter((a) => a.verb === 'dig')
      expect(simulate(byId('1-8'), [...digs, tr(120, 'g2'), tr(160, 'g1')]).outcome).toBe('cleared')
    })
    it('doing nothing on a gate-only start still fails, after WAIT_WINDOW', () => {
      const r = simulate(byId('1-7'), [])
      expect(r.reason).toBe('stalled')
      expect(r.ticks).toBe(WAIT_WINDOW)
    })
  })

  describe('2-1 Wooden Door (spark reach)', () => {
    const w2 = LEVELS.find((l) => l.id === '2-1')!
    const spark = (tx: number, ty: number) => [{ tick: 0, verb: 'drop' as const, tx, ty, tx2: tx, ty2: ty, arg: 'spark' }]
    it('dev solution clears within par; doing nothing stalls, and the fire counts as progress', () => {
      const r = simulate(w2, devActions(w2))
      expect(r.outcome).toBe('cleared')
      expect(r.ticks).toBeLessThanOrEqual(parTicks(w2.par!.secs))
      expect(simulate(w2, []).reason).toBe('stalled')
    })
    it('a spark just under the plug clears; one seven tiles below fizzles', () => {
      expect(simulate(w2, spark(9, 15)).outcome).toBe('cleared')
      expect(simulate(w2, spark(9, 21)).outcome).toBe('failed')
    })
  })
  describe('2-2 Fuse (fire travels along a fuse)', () => {
    const l = LEVELS.find((x) => x.id === '2-2')!
    const spark = (tx: number, ty: number) => ({ tick: 0, verb: 'drop' as const, tx, ty, tx2: tx, ty2: ty, arg: 'spark' })
    const fuse = (tx: number, ty: number, tx2: number, ty2: number) => ({ tick: 0, verb: 'line' as const, tx, ty, tx2, ty2, arg: 'fuse' })
    it('dev solution clears within par; doing nothing stalls', () => {
      const r = simulate(l, devActions(l))
      expect(r.outcome).toBe('cleared')
      expect(r.ticks).toBeLessThanOrEqual(parTicks(l.par!.secs))
      expect(simulate(l, []).reason).toBe('stalled')
    })
    it('a spark alone opens only one door; a fuse that reaches one door is not enough', () => {
      expect(simulate(l, [spark(13, 14)]).outcome).toBe('failed')
      expect(simulate(l, [fuse(14, 14, 20, 14), spark(19, 15)]).outcome).toBe('failed')
      expect(simulate(l, [fuse(14, 14, 25, 14)]).outcome).toBe('failed')
    })
    it('a fuse spanning both doors clears from any corridor row', () => {
      expect(simulate(l, [fuse(14, 15, 25, 15), spark(19, 16)]).outcome).toBe('cleared')
      expect(simulate(l, [fuse(14, 16, 25, 16), spark(19, 15)]).outcome).toBe('cleared')
    })
  })
  describe('2-3 Plank Bridge (a plank is solid ground)', () => {
    const l = LEVELS.find((x) => x.id === '2-3')!
    const plank = (tx: number, ty: number, tx2: number, ty2: number) => ({ tick: 0, verb: 'line' as const, tx, ty, tx2, ty2, arg: 'plank' })
    it('dev solution clears within par; doing nothing stalls', () => {
      const r = simulate(l, devActions(l))
      expect(r.outcome).toBe('cleared')
      expect(r.ticks).toBeLessThanOrEqual(parTicks(l.par!.secs))
      expect(simulate(l, []).reason).toBe('stalled')
    })
    it('a slope or a bridge too deep in the pit fails; a gap at the ledge leaks and misses par', () => {
      expect(simulate(l, [plank(17, 18, 24, 25)]).outcome).toBe('failed')
      expect(simulate(l, [plank(17, 25, 24, 18)]).outcome).toBe('failed')
      expect(simulate(l, [plank(17, 36, 24, 36)]).outcome).toBe('failed')
      const gap = simulate(l, [plank(18, 20, 24, 20)])
      expect(gap.ticks).toBeGreaterThan(parTicks(l.par!.secs))
    })
    it('a level wall-to-wall bridge clears from several rows, slower when deeper', () => {
      const hi = simulate(l, [plank(17, 20, 24, 20)])
      const lo = simulate(l, [plank(17, 26, 24, 26)])
      expect(hi.outcome).toBe('cleared')
      expect(lo.outcome).toBe('cleared')
      expect(lo.ticks).toBeGreaterThan(hi.ticks)
    })
  })
  describe('2-4 Oil Film (fire runs along oil only under a roof)', () => {
    const l = LEVELS.find((x) => x.id === '2-4')!
    const spark = (tx: number, ty: number) => ({ tick: 0, verb: 'drop' as const, tx, ty, tx2: tx, ty2: ty, arg: 'spark' })
    it('dev solution (air pocket under the lid) clears within par; doing nothing stalls', () => {
      const r = simulate(l, devActions(l))
      expect(r.outcome).toBe('cleared')
      expect(r.ticks).toBeLessThanOrEqual(parTicks(l.par!.secs))
      expect(simulate(l, []).reason).toBe('stalled')
    })
    it('a spark on the open oil cup or the sky never clears', () => {
      for (const [x, y] of [[15, 9], [19, 9], [24, 9], [19, 7], [19, 3], [8, 4]]) expect(simulate(l, [spark(x, y)]).outcome, `${x},${y}`).toBe('failed')
    })
    it('the oil carries the fire: one door lit from its shaft fills both pots, but not without oil', () => {
      expect(simulate(l, [spark(3, 14)]).outcome).toBe('cleared')
      const dry = { ...l, legend: { ...l.legend, o: 'water' } }
      expect(simulate(dry, [spark(3, 14)]).outcome).toBe('failed')
      expect(simulate(dry, devActions(l)).outcome).toBe('failed')
    })
  })
  describe('2-5 Cold Plug (plug the low drain so the water rises to the high outlet)', () => {
    const l = LEVELS.find((x) => x.id === '2-5')!
    const drop = (tx: number, ty: number, arg = 'ice') => ({ tick: 0, verb: 'drop' as const, tx, ty, tx2: tx, ty2: ty, arg })
    it('dev solution (ice inside the drain) clears within par; doing nothing pours into the skull pot', () => {
      const r = simulate(l, devActions(l))
      expect(r.outcome).toBe('cleared')
      expect(r.ticks).toBeLessThanOrEqual(parTicks(l.par!.secs))
      expect(simulate(l, []).reason).toBe('bad')
    })
    it('every spot down the drain clears; ice on top of the hole, in the dead-end pit or the outlet fails', () => {
      for (let y = 22; y <= 28; y++) expect(simulate(l, [drop(11, y)]).outcome, `11,${y}`).toBe('cleared')
      for (const [x, y] of [[11, 21], [10, 21], [12, 21], [26, 22], [26, 23], [26, 27], [30, 19], [32, 22], [19, 12]]) expect(simulate(l, [drop(x, y)]).reason, `${x},${y}`).toBe('bad')
    })
    it('the plug is the cause: a spark in the same drain spot still floods the skull pot', () => {
      const sparkOnly = { ...l, verbs: { drop: { kind: 'spark' as const, charges: 1 } } }
      for (const [x, y] of [[11, 22], [11, 23], [12, 24]]) expect(simulate(sparkOnly, [drop(x, y, 'spark')]).reason, `${x},${y}`).toBe('bad')
    })
  })
  describe('2-6 Acid Test (acid eats the stone plug, never the dirt ones)', () => {
    const l = LEVELS.find((x) => x.id === '2-6')!
    const drop = (tx: number, ty: number, arg = 'acid') => ({ tick: 0, verb: 'drop' as const, tx, ty, tx2: tx, ty2: ty, arg })
    const DIRT_WELLS = [5, 9, 14, 18, 22, 26, 30, 33]
    it('dev solution (acid over the stone plug) clears within par; doing nothing stalls', () => {
      const r = simulate(l, devActions(l))
      expect(r.outcome).toBe('cleared')
      expect(r.ticks).toBeLessThanOrEqual(parTicks(l.par!.secs))
      expect(simulate(l, []).reason).toBe('stalled')
    })
    it('acid in or over the stone well clears; every dirt well (the one under the tap included) and the far sky fail', () => {
      for (const [x, y] of [[24, 26], [24, 25], [24, 24], [23, 25]]) expect(simulate(l, [drop(x, y)]).outcome, `${x},${y}`).toBe('cleared')
      for (const x of DIRT_WELLS) for (const y of [25, 26]) expect(simulate(l, [drop(x, y)]).outcome, `${x},${y}`).toBe('failed')
      for (const [x, y] of [[6, 20], [32, 20], [24, 38]]) expect(simulate(l, [drop(x, y)]).outcome, `${x},${y}`).toBe('failed')
    })
    it('the plug material is the cause: stone→dirt fails, dirt→stone opens the tap well, ice or a spark cannot open it', () => {
      expect(simulate({ ...l, legend: { ...l.legend, k: 'dirt' } }, devActions(l)).outcome).toBe('failed')
      expect(simulate({ ...l, legend: { ...l.legend, d: 'stone' } }, [drop(14, 26)]).outcome).toBe('cleared')
      expect(simulate({ ...l, verbs: { drop: { kind: 'ice' as const, charges: 1 } } }, [drop(24, 24, 'ice')]).outcome).toBe('failed')
      expect(simulate({ ...l, verbs: { drop: { kind: 'spark' as const, charges: 1 } } }, [drop(24, 25, 'spark')]).outcome).toBe('failed')
    })
  })
  describe('2-7 Dry Well (water kills acid — open the well the water reaches last)', () => {
    const l = LEVELS.find((x) => x.id === '2-7')!
    const drop = (tx: number, ty: number, arg = 'acid') => ({ tick: 0, verb: 'drop' as const, tx, ty, tx2: tx, ty2: ty, arg })
    /** 맵 문자열(문자 1개 = 2×2셀)의 타일 사각형을 ch로 덮는다 — 변형 레벨용 */
    const paint = (map: string, tx: number, ty: number, tw: number, th: number, ch: string) => {
      const rows = map.split('\n').map((r) => r.split(''))
      for (let y = ty * 2; y < (ty + th) * 2; y++) for (let x = tx * 2; x < (tx + tw) * 2; x++) rows[y][x] = ch
      return rows.map((r) => r.join('')).join('\n')
    }
    const WET_WELLS = [22, 25, 28, 31, 34]
    it('dev solution (acid in the dry well at the end of the low tunnel) clears within par; doing nothing stalls', () => {
      const r = simulate(l, devActions(l))
      expect(r.outcome).toBe('cleared')
      expect(r.ticks).toBeLessThanOrEqual(parTicks(l.par!.secs))
      expect(simulate(l, []).reason).toBe('stalled')
    })
    it('acid in or over the dry well clears; every well near the tap (the one right under it included) and the drain fail', () => {
      for (const [x, y] of [[8, 26], [8, 25], [8, 24], [5, 25], [11, 25]]) expect(simulate(l, [drop(x, y)]).outcome, `${x},${y}`).toBe('cleared')
      for (const x of WET_WELLS) for (const y of [25, 26]) expect(simulate(l, [drop(x, y)]).outcome, `${x},${y}`).toBe('failed')
      for (const [x, y] of [[28, 20], [33, 22], [8, 38], [8, 32]]) expect(simulate(l, [drop(x, y)]).outcome, `${x},${y}`).toBe('failed')
    })
    it('water timing is the cause: move the tap over the tunnel and the dry well fails while a well now far from water opens; ice, a spark or dirt plugs cannot open it', () => {
      const tapMoved = { ...l, map: paint(paint(l.map, 27, 18, 4, 1, '#'), 6, 23, 4, 1, 'S') }
      expect(simulate(tapMoved, devActions(l)).outcome).toBe('failed')
      expect(simulate(tapMoved, [drop(25, 25)]).outcome).toBe('cleared')
      expect(simulate({ ...l, verbs: { drop: { kind: 'ice' as const, charges: 1 } } }, [drop(8, 24, 'ice')]).outcome).toBe('failed')
      expect(simulate({ ...l, verbs: { drop: { kind: 'spark' as const, charges: 1 } } }, [drop(8, 25, 'spark')]).outcome).toBe('failed')
      expect(simulate({ ...l, legend: { ...l.legend, k: 'dirt' } }, devActions(l)).outcome).toBe('failed')
    })
  })
})
