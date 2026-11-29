import { pickShelf } from '@/components/home/TemplateShelf'
import { toInviteCode } from '@/components/home/JoinAndUpload'

describe('홈 · 바로 쓰는 틀 줄 맞춤', () => {
  const n = (k: number) => Array.from({ length: k }, (_, i) => i)
  it('4개 미만이면 그대로', () => expect(pickShelf(n(3))).toHaveLength(3))
  it('4의 배수로 잘라 끝 줄이 짧지 않다', () => {
    expect(pickShelf(n(5))).toHaveLength(4)
    expect(pickShelf(n(7))).toHaveLength(4)
    expect(pickShelf(n(8))).toHaveLength(8)
  })
  it('최대 8개', () => expect(pickShelf(n(13))).toHaveLength(8))
})

describe('홈 · 초대 코드', () => {
  it('코드 그대로', () => expect(toInviteCode('  ab12cd ')).toBe('ab12cd'))
  it('붙여 넣은 주소에서 코드만', () => {
    expect(toInviteCode('https://pairy.app/collab/ab12cd/')).toBe('ab12cd')
    expect(toInviteCode('https://pairy.app/collab/ab12cd?x=1')).toBe('ab12cd')
  })
  it('빈 값', () => expect(toInviteCode('   ')).toBe(''))
})
