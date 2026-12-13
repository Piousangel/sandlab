import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseTrack } from '../../../../worker/track'
import { clearEvent, hintShownEvent, watchStartEvent } from './exposure'
import type { LevelDef } from '../level/define'

const root = fileURLToPath(new URL('../../../../', import.meta.url))
const lv = (p: Partial<LevelDef>) => ({ id: '1-3', ...p }) as LevelDef

describe('힌트·Watch 노출·Par 달성 계측(#301 클라이언트)', () => {
  it('challenge_clear: value = ticks 그대로, x = [moves, par 수] — 워커가 받는 모양', () => {
    const e = clearEvent(lv({ par: { moves: 3, secs: 20 } }), { moves: 2, ticks: 812 })
    expect(e).toEqual({ event: 'challenge_clear', ref: '1-3', value: 812, x: [2, 3] })
    expect(parseTrack(e)).toEqual({ event: 'challenge_clear', ref: '1-3', value: 812, extra: [2, 3] })
  })
  it('par 없는 판은 par 0, 큰 값은 워커 상한 9999로 자른다(이벤트를 잃지 않게)', () => {
    expect(clearEvent(lv({}), { moves: 4, ticks: 10 }).x).toEqual([4, 0])
    expect(clearEvent(lv({ par: { moves: 2, secs: 1 } }), { moves: 12345, ticks: 1 }).x).toEqual([9999, 2])
    expect(parseTrack(clearEvent(lv({}), { moves: 12345, ticks: 1 }))?.extra).toEqual([9999, 0])
  })
  it('hint_shown: 자동 힌트(intro)가 처음 보일 때 페이지당 1회, value = 실패 수', () => {
    const seen = { current: false }
    expect(hintShownEvent(lv({}), { pull: false, hintText: null }, 0, seen)).toBeNull()
    expect(hintShownEvent(lv({}), { pull: false, hintText: 'Dig low' }, 1, seen)).toEqual({ event: 'hint_shown', ref: '1-3', value: 1 })
    expect(hintShownEvent(lv({}), { pull: false, hintText: 'Dig low' }, 2, seen)).toBeNull()
    expect(parseTrack({ event: 'hint_shown', ref: '1-3', value: 1 })).toEqual({ event: 'hint_shown', ref: '1-3', value: 1 })
  })
  it('pull 판의 힌트는 hint_open이 이미 센다 — hint_shown 0(이중 집계 0)', () => {
    const seen = { current: false }
    expect(hintShownEvent(lv({}), { pull: true, hintText: 'Dig low' }, 2, seen)).toBeNull()
    expect(seen.current).toBe(false)
  })
  it('watch_start: value = 그때까지 실패 수', () => {
    expect(watchStartEvent(lv({}), 3)).toEqual({ event: 'watch_start', ref: '1-3', value: 3 })
    expect(parseTrack(watchStartEvent(lv({}), 3))).toEqual({ event: 'watch_start', ref: '1-3', value: 3 })
  })
  it('SpillPlayer가 세 이벤트를 실제로 보낸다(플레이 모드 클리어·자동 힌트·Watch)', () => {
    const src = readFileSync(`${root}src/components/spill/SpillPlayer.tsx`, 'utf8')
    expect(src).toMatch(/clearEvent\(level, r\)/)
    expect(src).not.toMatch(/trackEvent\('challenge_clear', level\.id, r\.ticks\)/)
    expect(src).toMatch(/hintShownEvent\(/)
    expect(src).toMatch(/watchStartEvent\(/)
  })
})
