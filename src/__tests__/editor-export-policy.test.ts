import { exportPolicy, remainingExports } from '@/components/editor/canvas/exportPolicy'

describe('에디터 내보내기 등급 정책', () => {
  it('무료 = 워터마크 켜짐 · 고해상도 잠김', () => {
    expect(exportPolicy('free')).toMatchObject({ watermark: true, highRes: false })
  })

  it('프리미엄 = 워터마크 꺼짐 · 고해상도 열림', () => {
    expect(exportPolicy('premium')).toMatchObject({ watermark: false, highRes: true })
  })

  it('남은 횟수: 이번 달 사용분만 빼고, 달이 바뀌면 한도 전체 · 프리미엄은 무제한', () => {
    const now = new Date('2026-11-29T12:00:00Z')
    expect(remainingExports('free', { exportsThisMonth: 2, lastResetDate: '2026-11' }, now)).toBe(3)
    expect(remainingExports('free', { exportsThisMonth: 9, lastResetDate: '2026-11' }, now)).toBe(0)
    expect(remainingExports('free', { exportsThisMonth: 5, lastResetDate: '2026-10' }, now)).toBe(5)
    expect(remainingExports('premium', { exportsThisMonth: 99, lastResetDate: '2026-11' }, now)).toBe(Infinity)
  })
})
