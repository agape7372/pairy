'use client'

/**
 * 자캐 목록: 카드 격자 + 「자캐 추가」. 고치기는 /my/characters/edit?id=…
 */

import { useState, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, Search } from 'lucide-react'
import { Button, Chip, EmptyState, Input, Skeleton } from '@/components/ui'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { ConfirmDialog } from '@/components/my/ConfirmDialog'
import { CARD_GRID } from '@/components/my/field'
import { CharacterCard } from './CharacterCard'
import { useCharacters } from '@/hooks/useCharacters'
import type { Character } from '@/types/database.types'

type SortOption = 'created_desc' | 'name_asc' | 'updated_desc'

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'created_desc', label: '최신순' },
  { value: 'name_asc', label: '이름순' },
  { value: 'updated_desc', label: '최근 고침' },
]

const time = (s: string) => new Date(s).getTime()

export function CharacterManager() {
  const router = useRouter()
  const { characters, isLoading, isSaving, error, deleteCharacter, canCreateMore, refetch, clearError } =
    useCharacters()

  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortOption>('created_desc')
  const [deleteTarget, setDeleteTarget] = useState<Character | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    const result = q
      ? characters.filter((c) => c.name.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q))
      : [...characters]
    if (sort === 'name_asc') result.sort((a, b) => a.name.localeCompare(b.name, 'ko'))
    else if (sort === 'updated_desc') result.sort((a, b) => time(b.updated_at) - time(a.updated_at))
    else result.sort((a, b) => time(b.created_at) - time(a.created_at))
    return result
  }, [characters, query, sort])

  const handleEdit = useCallback(
    (character: Character) => router.push(`/my/characters/edit?id=${character.id}`),
    [router]
  )

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return
    setDeletingId(deleteTarget.id)
    const success = await deleteCharacter(deleteTarget.id)
    setDeletingId(null)
    if (success) setDeleteTarget(null)
  }, [deleteTarget, deleteCharacter])

  const full = !canCreateMore()

  return (
    <div>
      <MyPageHeader
        title="자캐"
        count={characters.length}
        action={
          characters.length === 0 ? null : full ? (
            <Button asChild size="sm" variant="secondary">
              <Link href="/premium">프리미엄</Link>
            </Button>
          ) : (
            <Button asChild size="sm">
              <Link href="/my/characters/new">
                <Plus className="size-4" aria-hidden="true" />
                자캐 추가
              </Link>
            </Button>
          )
        }
      />

      {isLoading ? (
        <ul className={CARD_GRID} aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <li key={i}>
              <Skeleton className="aspect-square h-auto rounded-[20px]" />
              <Skeleton className="mx-1 mt-3 h-4 w-1/2" />
            </li>
          ))}
        </ul>
      ) : error ? (
        <EmptyState
          title="오류가 발생했어요"
          actionLabel="다시 시도"
          onAction={() => {
            clearError()
            void refetch()
          }}
        />
      ) : characters.length === 0 ? (
        <div className="rounded-[20px] border-[1.5px] border-dashed border-line bg-card">
          <EmptyState icon={Plus} title="아직 자캐가 없어요" actionLabel="자캐 추가" actionHref="/my/characters/new" />
        </div>
      ) : (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-64">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="자캐 찾기"
                aria-label="자캐 찾기"
                className="pl-10"
              />
            </div>
            <div className="flex gap-2" role="group" aria-label="정렬">
              {SORT_OPTIONS.map((o) => (
                <Chip key={o.value} size="sm" selected={sort === o.value} onClick={() => setSort(o.value)}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>

          {shown.length === 0 ? (
            <EmptyState variant="search" title="찾는 자캐가 없어요" compact />
          ) : (
            <ul className={CARD_GRID}>
              {shown.map((character) => (
                <CharacterCard
                  key={character.id}
                  character={character}
                  onEdit={handleEdit}
                  onDelete={setDeleteTarget}
                  isDeleting={deletingId === character.id}
                />
              ))}
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="자캐를 지울까요?"
        detail={deleteTarget?.name}
        confirmLabel="지우기"
        danger
        isLoading={isSaving}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}

export default CharacterManager
