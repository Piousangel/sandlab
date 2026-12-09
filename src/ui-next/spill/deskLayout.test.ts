import { describe, expect, it } from 'vitest'
import { DESK_LAYOUT_DEFAULT, deskLayout } from './deskLayout'

describe('deskLayout(#227 PR3b 토글)', () => {
  it('세 값만 받고 나머지는 기본값', () => {
    expect(deskLayout('side')).toBe('side')
    expect(deskLayout('below')).toBe('below')
    expect(deskLayout('fill')).toBe('fill')
    expect(deskLayout(undefined)).toBe(DESK_LAYOUT_DEFAULT)
    expect(deskLayout('SIDE')).toBe(DESK_LAYOUT_DEFAULT)
  })
})
