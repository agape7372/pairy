'use client'

/**
 * 자캐 고치기 화면 — 상태(불러오는 중 · 오류 · 없음)를 가른 뒤 폼을 띄운다
 */

import { useState, useCallback } from 'react'
import { PairDots } from '@/components/ui/pair-dots'
import { EmptyState } from '@/components/ui/empty-state'
import { CharacterEditForm } from '@/components/characters/CharacterEditForm'
import { useCharacters, type UpdateCharacterInput, type CreateCharacterInput } from '@/hooks/useCharacters'
import type { Character } from '@/types/database.types'

interface CharacterEditPageClientProps {
  characterId: string
}

export default function CharacterEditPageClient({ characterId }: CharacterEditPageClientProps) {
  const {
    characters,
    isLoading,
    isSaving,
    error,
    operationState,
    updateCharacter,
    deleteCharacter,
    createCharacter,
    refetch,
  } = useCharacters()

  const [isDeleting, setIsDeleting] = useState(false)
  const [deletingCharacter, setDeletingCharacter] = useState<Character | null>(null)

  // 낙관적 삭제 중에는 이동이 끝날 때까지 삭제 대상 스냅샷을 유지해 폼이 「없음」으로 깜빡이지 않게 한다.
  const character =
    characters.find((candidate) => candidate.id === characterId) ??
    (isDeleting && deletingCharacter?.id === characterId ? deletingCharacter : null)

  const handleSave = useCallback(
    async (data: UpdateCharacterInput | CreateCharacterInput) => {
      if (!character) return null
      return updateCharacter(character.id, data as UpdateCharacterInput)
    },
    [character, updateCharacter]
  )

  const handleDelete = useCallback(async () => {
    if (!character) return false
    setDeletingCharacter(character)
    setIsDeleting(true)
    const success = await deleteCharacter(character.id)
    if (!success) {
      setDeletingCharacter(null)
      setIsDeleting(false)
    }
    return success
  }, [character, deleteCharacter])

  const handleDuplicate = useCallback(async () => {
    if (!character) return null
    return createCharacter({
      name: `${character.name} (복사본)`,
      color: character.color,
      description: character.description,
      avatar_url: character.avatar_url,
      metadata: character.metadata as CreateCharacterInput['metadata'],
    })
  }, [character, createCharacter])

  if (isLoading) {
    return (
      <div className="flex justify-center py-24">
        <PairDots />
      </div>
    )
  }

  // 조회 오류는 빈 목록과 구분해 다시 시도할 수 있게 한다
  if (error && !character) {
    return <EmptyState title="오류가 발생했어요" actionLabel="다시 시도" onAction={() => void refetch()} />
  }

  if (!character) {
    return <EmptyState variant="search" title="자캐를 찾을 수 없어요" actionLabel="자캐 목록" actionHref="/my/characters" />
  }

  return (
    <CharacterEditForm
      character={character}
      onSave={handleSave}
      onDelete={handleDelete}
      onDuplicate={handleDuplicate}
      isSaving={isSaving}
      isDeleting={isDeleting}
      validationError={operationState === 'error' ? error : null}
    />
  )
}
