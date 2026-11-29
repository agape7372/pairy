'use client'

/** 자캐 추가 — /my/characters/new */

import { useCallback } from 'react'
import { EmptyState } from '@/components/ui/empty-state'
import { CharacterEditForm } from '@/components/characters/CharacterEditForm'
import { useCharacters, type CreateCharacterInput, type UpdateCharacterInput } from '@/hooks/useCharacters'

export default function NewCharacterPage() {
  const { isSaving, error, operationState, createCharacter, canCreateMore } = useCharacters()

  const handleSave = useCallback(
    (data: CreateCharacterInput | UpdateCharacterInput) => createCharacter(data as CreateCharacterInput),
    [createCharacter]
  )

  if (!canCreateMore()) {
    return <EmptyState title="자캐를 더 만들 수 없어요" actionLabel="프리미엄" actionHref="/premium" />
  }

  return (
    <CharacterEditForm
      character={null}
      onSave={handleSave}
      isSaving={isSaving}
      validationError={operationState === 'error' ? error : null}
    />
  )
}
