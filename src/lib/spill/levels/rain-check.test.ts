/**
 * 카드 #186 — 2-8 Rain Check(W2 첫 mid) 오답 검사. main에는 2-8이 없어 이 파일 전체가 실패한다.
 * ① 난도 관문: 리포트(difficulty.json) 판정 mid PASS — par ≥2, 무작위 ≤5%, 계획 표본(knower, 설계자 아닌 세션 작성) ≤15%
 * ② 함정: 첫 직관 수(A 입구만 봉인)·우물 입구 봉인은 '탭 없음'·'탭 0' 모두 실패, 그리고 Run→실패 ≤540틱(D-1202-08 루프, D-1203-01)
 * ③ LEVEL_NOTES 판별 노트가 있다(D-1202-09)
 * ④ 판독 관문(D-1202-11 예외): 시작 화면과 실행 프레임에서 시뮬 산 셀 ≥90%가 셀 층에 또렷이 찍힌다
 */
import { describe, expect, it } from 'vitest'
import { LEVELS } from '.'
import report from './difficulty.json'
import { judgeLevel, type Report } from '../difficulty/judge'
import { TIER_RULES } from '../difficulty/rules'
import { tupleActions } from '../difficulty/measure'
import { simulate, devActions } from '../play/attempt'
import { LEVEL_NOTES } from '../../../content/level-notes'
import { SpillController } from '../play/controller'
import { startAutoplay } from '../play/autoplay'
import { Terrain } from '../render/terrain'
import { paintCellsV2 } from '../render/cells2'
import { potsOf } from '../render/canvas'
import { H, W } from '../sim/grid'
import { M } from '../sim/materials'
import type { ActionTuple } from '../level/define'

const def = LEVELS.find((l) => l.id === '2-8')!
const R = report as unknown as Report
const tap0: ActionTuple = [0, 'trigger', 0, 0, 0, 0, 'g1']

describe('2-8 Rain Check', () => {
  it('W2 마지막에 새 id로 더해졌다(기존 17판 순서 불변), tier mid', () => {
    expect(def).toBeDefined()
    expect(LEVELS.findIndex((l) => l.id === '2-8')).toBe(LEVELS.findIndex((l) => l.id === '2-7') + 1)
    expect(def.tier).toBe('mid')
  })

  it('① 난도 관문 mid PASS(par·무작위·계획 표본 수치까지)', () => {
    const m = R.levels['2-8']
    const v = judgeLevel(m)
    expect(v.checks.filter((c) => !c.pass).map((c) => c.detail)).toEqual([])
    expect(m.par).toBeGreaterThanOrEqual(2)
    expect(m.random.clears / m.random.n).toBeLessThanOrEqual(TIER_RULES.mid.randomMax!)
    expect(m.knower!.n).toBeGreaterThanOrEqual(10)
    expect(m.knower!.clears / m.knower!.n).toBeLessThanOrEqual(TIER_RULES.mid.knowerMax!)
    expect(m.shorter.exhaustive).toBe(true)
  })

  it('② 등록 함정은 탭 없음·탭 0 모두 실패하고, Run에서 실패 판정까지 ≤540틱', () => {
    expect(def.decoys?.length).toBeGreaterThanOrEqual(3)
    for (const d of def.decoys!) {
      for (const plan of [d, [...d, tap0]]) {
        const r = simulate(def, tupleActions(plan))
        expect(r.outcome, JSON.stringify(plan)).toBe('failed')
        expect(r.ticks, JSON.stringify(plan)).toBeLessThanOrEqual(540)
      }
    }
  })

  it('② 탭만(얼음 없이) 두면 실패, dev 해는 par 안에 클리어', () => {
    expect(simulate(def, tupleActions([tap0])).outcome).toBe('failed')
    const r = simulate(def, devActions(def))
    expect(r.outcome).toBe('cleared')
    expect(r.ticks).toBeLessThanOrEqual(720)
  })

  it('③ 판별 노트가 있다', () => {
    const n = LEVEL_NOTES['2-8']
    expect(n).toBeDefined()
    expect(n.stuck.length).toBeGreaterThanOrEqual(2)
  })

  it('④ 산 판독: 시작 화면과 실행 프레임에서 시뮬 산 셀 ≥90%가 셀 층에 불투명(끈적 필터 밖)', () => {
    const ctl = new SpillController(def, { now: () => 0 })
    const t = new Terrain(1, potsOf(ctl.level.targets))
    const ratio = () => {
      const g = ctl.sim.grid
      t.bake(g.mat)
      const out = new Uint32Array(W * H), liq = new Uint32Array(W * H)
      paintCellsV2(g, out, ctl.sim.tick, t, null, liq)
      let acid = 0, crisp = 0
      for (let i = 0; i < W * H; i++) if (g.mat[i] === M.acid) { acid++; if (out[i] >>> 24 === 255 && liq[i] === 0) crisp++ }
      return { acid, r: acid ? crisp / acid : 1 }
    }
    const first = ratio()
    expect(first.acid).toBeGreaterThan(0)
    expect(first.r).toBeGreaterThanOrEqual(0.9)
    startAutoplay(ctl)
    let frames = 0
    for (let k = 0; k < 60 && frames < 6; k++) {
      ctl.advance(10)
      const f = ratio()
      if (f.acid < 5) continue
      frames++
      expect(f.r).toBeGreaterThanOrEqual(0.9)
    }
    expect(frames).toBeGreaterThan(0)
  })
})
