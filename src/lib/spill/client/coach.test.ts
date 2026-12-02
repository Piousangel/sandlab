import { describe, expect, it } from 'vitest'
import { LEVELS } from '../levels'
import { LEGACY_INTRO } from '../difficulty/rules'
import type { LevelDef } from '../level/define'
import { coachView, type CoachInput } from './coach'

const twoPots = LEVELS.find((l) => l.id === '1-3')!
// 가짜 mid 판(정의만 — 레벨 목록·해시와 무관): 1-3 지도에 등급·2단 힌트만 단다
const MID: LevelDef = { ...twoPots, id: 't-mid', tier: 'mid', hint: 'Principle hint', hintZone: 'Zone hint' }
const HARD: LevelDef = { ...MID, id: 't-hard', tier: 'hard' }
const at = (level: LevelDef, fails: number, opened = 0, phase: CoachInput['phase'] = 'setup'): ReturnType<typeof coachView> =>
  coachView({ level, fails, opened, phase, mode: 'play' })

describe('#199 mid·hard — 힌트는 당겨 열고(pull), Watch는 힌트를 다 쓴 뒤', () => {
  it('실패 1회: 힌트 자동 노출 없음·버튼도 없음', () => {
    const v = at(MID, 1)
    expect(v.hintText).toBeNull()
    expect(v.hintButton).toBeNull()
    expect(v.canWatch).toBe(false)
  })
  it('실패 2회: 원리 힌트 버튼만 뜨고, 누르기 전엔 문장이 없다', () => {
    expect(at(MID, 2).hintButton).toEqual({ stage: 1 })
    expect(at(MID, 2).hintText).toBeNull()
    expect(at(MID, 2, 1).hintText).toBe('Principle hint')
    expect(at(MID, 3, 1).hintButton).toBeNull() // 구역은 4회부터
  })
  it('실패 4회: 원리를 연 뒤에만 구역 힌트 버튼', () => {
    expect(at(MID, 4, 0).hintButton).toEqual({ stage: 1 })
    expect(at(MID, 4, 1).hintButton).toEqual({ stage: 2 })
    expect(at(MID, 4, 2).hintText).toBe('Zone hint')
  })
  it('Watch: 실패 3회엔 닫혀 있고, 2단을 다 열고 실패 5회 이상일 때만', () => {
    expect(at(MID, 3).canWatch).toBe(false)
    expect(at(MID, 5, 1).canWatch).toBe(false)
    expect(at(MID, 9, 0).canWatch).toBe(false)
    expect(at(MID, 4, 2).canWatch).toBe(false)
    expect(at(MID, 5, 2).canWatch).toBe(true)
    expect(at(HARD, 3).canWatch).toBe(false)
    expect(at(HARD, 5, 2).canWatch).toBe(true)
  })
  it('실행 중·실패 화면에는 힌트 버튼·Watch가 없다', () => {
    expect(at(MID, 5, 2, 'run').canWatch).toBe(false)
    expect(at(MID, 4, 1, 'failed').hintButton).toBeNull()
  })
  it('구역 힌트가 없는 mid 판: 원리 1단만 열면 Watch 조건이 찬다', () => {
    const one: LevelDef = { ...MID, hintZone: undefined }
    expect(at(one, 4, 1).hintButton).toBeNull()
    expect(at(one, 5, 1).canWatch).toBe(true)
  })
})

describe('#199 intro(기존 17판) — 지금 동작 그대로', () => {
  it('17판 전부: 실패 1회 자동 힌트, 실패 3회 Watch, 버튼 없음', () => {
    for (const id of LEGACY_INTRO) {
      const l = LEVELS.find((x) => x.id === id)!
      expect(at(l, 0).hintText).toBeNull()
      expect(at(l, 1).hintText).toBe(l.hint ?? null)
      expect(at(l, 1).hintButton).toBeNull()
      expect(at(l, 2).canWatch).toBe(false)
      expect(at(l, 3).canWatch).toBe((l.dev?.length ?? 0) > 0)
      expect(at(l, 1, 0, 'failed').hintText).toBeNull()
    }
  })
})
