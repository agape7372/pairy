'use client'

/**
 * 자캐 고르기 — 칸(A · B)마다 하나. 고르면 그 칸의 이름 · 그림 · 칸 색이 들어간다(채우기는 EditorSidebar 의 onPick).
 * 자캐가 없으면 「자캐 만들기」를 새 탭으로 연다(에디터 작업이 그대로 남는다). 목록은 펼칠 때마다 다시 읽는다.
 */

import { useState } from 'react'
import { User, ChevronDown, Check, Plus } from 'lucide-react'
import { PairDots } from '@/components/ui/pair-dots'
import { cn } from '@/lib/utils/cn'
import { useCharacters } from '@/hooks/useCharacters'
import type { Character } from '@/types/database.types'

interface CharacterPickSlot {
  zone: 'A' | 'B'
  /** 그 칸 이름 칸에 지금 든 글(같은 이름의 자캐를 고른 것으로 본다) */
  pickedName?: string
}

function Avatar({ character }: { character: Character }) {
  return (
    <span
      className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-line"
      style={{ backgroundColor: character.color || undefined }}
      aria-hidden="true"
    >
      {character.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element -- 자캐 그림(data/blob URL 포함)
        <img src={character.avatar_url} alt="" className="size-full object-cover" />
      ) : (
        <User className="size-4 text-on-sticker/60" />
      )}
    </span>
  )
}

export function CharacterSection({
  slots,
  onPick,
  className,
}: {
  slots: CharacterPickSlot[]
  onPick: (slotIndex: number, character: Character) => void
  className?: string
}) {
  const { characters, isLoading, refetch } = useCharacters()
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const toggle = (index: number) => {
    const next = openIndex === index ? null : index
    setOpenIndex(next)
    // 다른 탭에서 막 만든 자캐도 보이게
    if (next !== null) void refetch()
  }

  return (
    <div className={cn('space-y-2', className)}>
      {slots.map(({ zone, pickedName }, index) => {
        const picked = pickedName ? characters.find((c) => c.name === pickedName) : undefined
        const isOpen = openIndex === index
        return (
          <div key={zone + index} className="overflow-hidden rounded-[14px] border-[1.5px] border-line bg-card">
            <button
              type="button"
              onClick={() => toggle(index)}
              aria-expanded={isOpen}
              className="flex h-12 w-full items-center gap-2.5 px-3 text-left transition-colors hover:bg-paper-sunk"
            >
              <span
                className={cn(
                  'flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-outline text-[11px] font-extrabold text-on-sticker',
                  zone === 'A' ? 'bg-sticker-pink' : 'bg-sticker-mint'
                )}
                aria-hidden="true"
              >
                {zone}
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-ink">
                {picked ? picked.name : <span className="text-ink-soft">{zone}칸 자캐 고르기</span>}
              </span>
              <ChevronDown
                className={cn('size-4 text-ink-faint transition-transform duration-150', !isOpen && '-rotate-90')}
                aria-hidden="true"
              />
            </button>

            {isOpen && (
              <div className="border-t border-line" role="listbox" aria-label={`${zone}칸 자캐`}>
                {isLoading && characters.length === 0 ? (
                  <div className="py-6 text-center">
                    <PairDots label="자캐 불러오는 중" />
                  </div>
                ) : characters.length === 0 ? (
                  <div className="flex items-center justify-between gap-2 py-2 pl-4 pr-2">
                    <p className="text-[14px] text-ink-soft">자캐가 없어요</p>
                    <a
                      href="/my/characters/new"
                      target="_blank"
                      rel="noopener"
                      className="flex h-11 items-center gap-1 rounded-full border-[1.5px] border-outline bg-card px-3.5 text-[13px] font-bold text-ink transition-colors hover:bg-paper-sunk"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      자캐 만들기
                    </a>
                  </div>
                ) : (
                  <ul className="max-h-64 overflow-y-auto py-1">
                    {characters.map((character) => {
                      const isSelected = picked?.id === character.id
                      return (
                        <li key={character.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onPick(index, character)
                              setOpenIndex(null)
                            }}
                            role="option"
                            aria-selected={isSelected}
                            className={cn(
                              'flex min-h-11 w-full items-center gap-3 px-3 py-1.5 text-left transition-colors hover:bg-paper-sunk',
                              isSelected && 'bg-paper-sunk'
                            )}
                          >
                            <Avatar character={character} />
                            <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-ink">{character.name}</span>
                            {isSelected && <Check className="size-4 text-ink-soft" aria-hidden="true" />}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
