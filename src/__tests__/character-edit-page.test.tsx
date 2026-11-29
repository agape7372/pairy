import React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CharacterEditPageClient from '@/components/pages/CharacterEditPageClient'

const mockPush = jest.fn()
const mockRefetch = jest.fn()
const mockUseCharacters = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}))

jest.mock('@/hooks/useCharacters', () => ({
  useCharacters: () => mockUseCharacters(),
}))

jest.mock('@/components/characters/CharacterEditForm', () => ({
  CharacterEditForm: ({
    character,
    onDelete,
    isDeleting,
  }: {
    character: { name: string }
    onDelete?: () => Promise<boolean>
    isDeleting?: boolean
  }) => (
    <div>
      <span>캐릭터 편집 폼: {character.name}</span>
      <button
        type="button"
        disabled={isDeleting}
        onClick={() => void onDelete?.()}
      >
        {isDeleting ? '삭제 처리 중' : '테스트 삭제'}
      </button>
    </div>
  ),
}))

function createHookState(overrides: Record<string, unknown> = {}) {
  return {
    characters: [],
    isLoading: false,
    isSaving: false,
    error: null,
    operationState: 'idle',
    updateCharacter: jest.fn(),
    deleteCharacter: jest.fn(),
    createCharacter: jest.fn(),
    refetch: mockRefetch,
    ...overrides,
  }
}

describe('CharacterEditPageClient 조회 상태', () => {
  beforeEach(() => {
    mockPush.mockClear()
    mockRefetch.mockClear()
    mockUseCharacters.mockReset()
  })

  it('조회 실패를 404로 가리지 않고 재시도 경로를 제공한다', async () => {
    const user = userEvent.setup()
    mockUseCharacters.mockReturnValue(
      createHookState({ error: '자캐 목록을 불러오지 못했어요.' })
    )

    render(<CharacterEditPageClient characterId="missing-character" />)

    expect(
      screen.getByRole('heading', { name: '오류가 발생했어요' })
    ).toBeInTheDocument()
    expect(
      screen.queryByText('자캐를 찾을 수 없어요')
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it('오류 없이 조회가 끝난 빈 결과만 찾을 수 없음으로 표시한다', () => {
    mockUseCharacters.mockReturnValue(createHookState())

    render(<CharacterEditPageClient characterId="missing-character" />)

    expect(
      screen.getByRole('heading', { name: '자캐를 찾을 수 없어요' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '다시 시도' })
    ).not.toBeInTheDocument()
  })

  it('낙관적 삭제로 목록에서 빠져도 요청 중에는 편집 폼을 유지한다', async () => {
    const user = userEvent.setup()
    let resolveDelete: ((success: boolean) => void) | undefined
    const deleteCharacter = jest.fn(
      () => new Promise<boolean>((resolve) => {
        resolveDelete = resolve
      })
    )
    const character = {
      id: 'character-1',
      name: '나래',
      color: '#FF6B6B',
      description: null,
      avatar_url: null,
      metadata: {},
    }

    mockUseCharacters.mockReturnValue(
      createHookState({ characters: [character], deleteCharacter })
    )
    const { rerender, unmount } = render(
      <CharacterEditPageClient characterId="character-1" />
    )

    await user.click(screen.getByRole('button', { name: '테스트 삭제' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '삭제 처리 중' })).toBeDisabled()
    })

    // useCharacters의 낙관적 업데이트를 모사한다.
    mockUseCharacters.mockReturnValue(
      createHookState({ characters: [], deleteCharacter })
    )
    rerender(<CharacterEditPageClient characterId="character-1" />)

    expect(screen.getByText('캐릭터 편집 폼: 나래')).toBeInTheDocument()
    expect(
      screen.queryByText('자캐를 찾을 수 없어요')
    ).not.toBeInTheDocument()

    await act(async () => {
      resolveDelete?.(true)
    })
    unmount()
  })
})
