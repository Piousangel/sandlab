/**
 * #199 오답 검사 — 일부러 낸 실패의 '원인 한 줄'이 실제 원인과 맞는가(1-3·2-2·2-7, 짧음은 1-4).
 * 판정은 시뮬 밖 관찰자(재료 수·probe best·targetsLeft)라 시뮬·해시는 그대로다(golden·spill:verify가 따로 본다).
 */
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../levels'
import type { Verb } from '../level/define'
import { SpillController } from './controller'
import { observeFail } from '../client/cause'

type Move = [Verb, number, number, number, number, string?]
function failRun(id: string, moves: Move[]) {
  const def = LEVELS.find((l) => l.id === id)!
  const c = new SpillController(def)
  for (const [verb, tx, ty, tx2, ty2, arg] of moves) expect(c.act({ verb, tx, ty, tx2, ty2, arg }).ok).toBe(true)
  c.run()
  c.advance(3000)
  expect(c.getState().phase).toBe('failed')
  return observeFail(c, def)
}

describe('실패 원인 한 줄 — 사유가 실제 원인과 맞는가', () => {
  it('1-3 왼쪽 마개만 판다 → 오른쪽 냄비(the right pot — 칩과 같은 위치 명사, #215)가 말랐다', () => {
    const r = failRun('1-3', [['dig', 9, 9, 9, 12]])
    expect(r.cause).toBe('dry')
    expect(r.text).toBe('Almost no water reached the right pot') // 튄 물 4/300 — 'No'라고 하면 칩 숫자와 어긋난다
    expect(r.dry).toEqual([1])
  })
  it('1-3 아무것도 안 판다 → 두 냄비 다 말랐다', () => {
    const r = failRun('1-3', [])
    expect(r.cause).toBe('dry')
    expect(r.text).toBe('No water reached either pot')
    expect(r.dry).toEqual([0, 1])
  })
  it('2-2 불꽃만 왼쪽 문 밑에 → 왼쪽만 타고 오른쪽 냄비는 마름(불꽃 탓 문구가 아니다)', () => {
    const r = failRun('2-2', [['drop', 13, 15, 13, 15, 'spark']])
    expect(r.cause).toBe('dry')
    expect(r.text).toBe('Almost no water reached the right pot')
    expect(r.dry).toEqual([1])
  })
  it('2-2 도화선만(불꽃 없음) → 나무가 안 탔다', () => {
    const r = failRun('2-2', [['line', 14, 14, 25, 14, 'fuse']])
    expect(r.cause).toBe('spark')
    expect(r.text).toBe('The wood never caught fire')
    expect(r.dry).toEqual([0, 1])
  })
  it('2-7 물이 먼저 오는 우물(x22)에 산 → 산 소멸', () => {
    const r = failRun('2-7', [['drop', 22, 25, 22, 25, 'acid']])
    expect(r.cause).toBe('acid')
    expect(r.text).toBe('The acid vanished before it broke through')
    expect(r.dry).toEqual([0])
  })
  it('2-7 산을 안 쓴다 → 산 소멸이 아니라 물 미도달', () => {
    const r = failRun('2-7', [])
    expect(r.cause).toBe('dry')
    expect(r.text).toBe('No water reached the pot')
  })
  it('1-4 모래 길 하나만 → 냄비는 찼지만 모자람(목표 미충족)', () => {
    const r = failRun('1-4', [['dig', 10, 11, 10, 14]])
    expect(r.cause).toBe('short')
    expect(r.text).toBe('The pot only got 57% of its sand')
    expect(r.dry).toEqual([])
  })
})
