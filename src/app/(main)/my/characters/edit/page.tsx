'use client'

/** 자캐 고치기 — /my/characters/edit?id=xxx */

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { PairDots } from '@/components/ui/pair-dots'
import { EmptyState } from '@/components/ui/empty-state'
import CharacterEditPageClient from '@/components/pages/CharacterEditPageClient'

function CharacterEditContent() {
  const characterId = useSearchParams().get('id')
  if (!characterId) {
    return <EmptyState variant="search" title="자캐를 찾을 수 없어요" actionLabel="자캐 목록" actionHref="/my/characters" />
  }
  return <CharacterEditPageClient characterId={characterId} />
}

export default function CharacterEditPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-24">
          <PairDots />
        </div>
      }
    >
      <CharacterEditContent />
    </Suspense>
  )
}
