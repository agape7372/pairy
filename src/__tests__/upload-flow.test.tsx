import { render, screen, fireEvent } from '@testing-library/react'
import { StepShell } from '@/components/upload/StepShell'
import { defaultLayerIds } from '@/components/editor/psd/PSDLayerList'
import type { ParsedLayer } from '@/lib/utils/agPsdParser'

const layer = (id: string, w: number, h: number, extra: Partial<ParsedLayer> = {}): ParsedLayer => ({
  id,
  name: id,
  type: 'image',
  bounds: { left: 0, top: 0, right: w, bottom: h, width: w, height: h },
  opacity: 1,
  visible: true,
  ...extra,
})

describe('올리기 · 처음 골라 둘 레이어', () => {
  it('바탕(문서 90% 이상) · 그룹 · 숨김 레이어는 빼고 고른다', () => {
    const ids = defaultLayerIds({
      width: 800,
      height: 500,
      layers: [
        layer('bg', 800, 500),
        layer('A', 300, 380),
        layer('name', 160, 30, { type: 'text' }),
        layer('group', 400, 400, { type: 'group' }),
        layer('hidden', 100, 100, { visible: false }),
      ],
    })
    expect([...ids].sort()).toEqual(['A', 'name'])
  })
})

describe('올리기 · 단계 틀', () => {
  it('지금 단계에 aria-current, 지나온 단계만 눌러 돌아간다', () => {
    const onStepClick = jest.fn()
    render(
      <StepShell title="틀 올리기" steps={['파일', '정보', '확인']} current={1} onStepClick={onStepClick} footer={null}>
        <p>폼</p>
      </StepShell>
    )
    expect(screen.getByText('정보').closest('li')).toHaveAttribute('aria-current', 'step')
    fireEvent.click(screen.getByRole('button', { name: /파일/ }))
    expect(onStepClick).toHaveBeenCalledWith(0)
    expect(screen.queryByRole('button', { name: /확인/ })).toBeNull()
  })
})
