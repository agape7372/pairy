'use client'

/**
 * 자캐 카드: 1:1 그림 칸(사진 또는 대표색 위 실루엣) + 이름 + 세 색 점 + 메뉴
 */

import { memo } from 'react'
import Link from 'next/link'
import { Pencil, Trash2 } from 'lucide-react'
import type { Character, CharacterMetadata } from '@/types/database.types'
import { Silhouette } from '@/components/ui/silhouette'
import { CardMenu } from '@/components/my/CardMenu'
import { cn } from '@/lib/utils/cn'

interface CharacterCardProps {
  character: Character
  onEdit: (character: Character) => void
  onDelete: (character: Character) => void
  isDeleting?: boolean
  className?: string
}

export function characterColors(character: Pick<Character, 'color' | 'metadata'>) {
  const metadata = character.metadata as CharacterMetadata | null
  return {
    hair: metadata?.hairColor || character.color || '#4A3728',
    eye: metadata?.eyeColor || '#4A3728',
    main: metadata?.mainColor || character.color || '#FF9FB1',
  }
}

export const CharacterCard = memo(function CharacterCard({
  character,
  onEdit,
  onDelete,
  isDeleting = false,
  className,
}: CharacterCardProps) {
  const colors = characterColors(character)
  const href = `/my/characters/edit?id=${character.id}`

  return (
    <li className={cn('group min-w-0', isDeleting && 'pointer-events-none opacity-50', className)}>
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="relative block aspect-square overflow-hidden rounded-[20px] border-[1.5px] border-line transition-[border-color,transform] duration-[80ms] ease-press group-hover:border-outline active:translate-y-px"
        style={{ backgroundColor: character.avatar_url ? undefined : colors.main }}
      >
        {character.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- 사용자 그림
          <img src={character.avatar_url} alt="" className="size-full object-cover" />
        ) : (
          <Silhouette className="absolute inset-x-[18%] bottom-0 text-[rgb(46_34_38/0.22)]" />
        )}
      </Link>
      <div className="mt-3 flex items-start gap-1 pl-1">
        <div className="min-w-0 flex-1">
          <Link href={href} className="block truncate text-[15px] font-bold leading-snug text-ink">
            {character.name}
          </Link>
          <div className="mt-1.5 flex gap-1" aria-label="머리색 · 눈색 · 대표색">
            {[colors.hair, colors.eye, colors.main].map((c, i) => (
              <span key={i} className="size-3.5 rounded-full border border-outline/40" style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
        <CardMenu
          label={`${character.name} 메뉴`}
          items={[
            { label: '고치기', icon: Pencil, onSelect: () => onEdit(character) },
            { label: '지우기', icon: Trash2, onSelect: () => onDelete(character), danger: true },
          ]}
        />
      </div>
    </li>
  )
})

export default CharacterCard
