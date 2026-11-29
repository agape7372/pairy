'use client'

/**
 * EmptyState — 빈 상태 · 오류는 한 꼴: 점선 카드 안에 한 줄 + 단추 하나(DESIGN §5).
 * 카드는 기본으로 그린다(compact 는 기본 끔). 이미 점선 카드 안에 놓이면 겹쳐 그리지 않는다.
 * 옛 props(variant · description · icon · customIllustration · compact …)는 호환용으로 그대로 받는다.
 */

import { ReactNode } from 'react'
import Link from 'next/link'
import {
  Folder,
  Heart,
  Image,
  Search,
  BookOpen,
  Users,
  Palette,
  FileQuestion,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { Button } from './button'

type EmptyStateVariant =
  | 'bookmarks'
  | 'library'
  | 'works'
  | 'search'
  | 'templates'
  | 'followers'
  | 'purchases'
  | 'default'

const variantConfigs: Record<EmptyStateVariant, { icon: LucideIcon; title: string }> = {
  bookmarks: { icon: Heart, title: '저장한 자료가 없어요' },
  library: { icon: Folder, title: '서재가 비어 있어요' },
  works: { icon: Palette, title: '작품이 없어요' },
  search: { icon: Search, title: '찾는 결과가 없어요' },
  templates: { icon: Image, title: '틀이 없어요' },
  followers: { icon: Users, title: '팔로워가 없어요' },
  purchases: { icon: BookOpen, title: '구매 내역이 없어요' },
  default: { icon: FileQuestion, title: '비어 있어요' },
}

export interface EmptyStateProps {
  variant?: EmptyStateVariant
  title?: string
  /** 한 줄 보충(되도록 쓰지 않는다) */
  description?: string
  icon?: LucideIcon
  actionLabel?: string
  onAction?: () => void
  actionHref?: string
  customIllustration?: ReactNode
  hideIllustration?: boolean
  className?: string
  compact?: boolean
  /** 점선 카드 틀. 기본 = compact 가 아니면 켬 */
  framed?: boolean
}

export function EmptyState({
  variant = 'default',
  title,
  description,
  icon,
  actionLabel,
  onAction,
  actionHref,
  customIllustration,
  hideIllustration = false,
  className,
  compact = false,
  framed = !compact,
}: EmptyStateProps) {
  const config = variantConfigs[variant]
  const Icon = icon || config.icon

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'gap-3 px-4 py-8' : 'gap-4 px-6 py-14',
        // 바깥(옛 서랍 래퍼)이 이미 점선 카드면 틀을 겹치지 않는다
        framed &&
          'rounded-[20px] border-[1.5px] border-dashed border-line bg-card in-[.border-dashed]:rounded-none in-[.border-dashed]:border-0 in-[.border-dashed]:bg-transparent',
        className
      )}
      role="status"
      aria-live="polite"
    >
      {!hideIllustration &&
        (customIllustration ?? (
          <span className="flex size-14 items-center justify-center rounded-full border-[1.5px] border-line bg-paper-sunk text-ink-soft">
            <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </span>
        ))}

      <div className="max-w-[280px]">
        <h3 className={cn('font-bold text-ink', compact ? 'text-base' : 'text-lg')}>
          {title || config.title}
        </h3>
        {description && (
          <p className={cn('mt-1 whitespace-pre-line text-ink-soft', compact ? 'text-xs' : 'text-sm')}>
            {description}
          </p>
        )}
      </div>

      {actionLabel && (onAction || actionHref) && (
        actionHref ? (
          <Button variant="primary" size={compact ? 'sm' : 'md'} asChild>
            <Link href={actionHref}>{actionLabel}</Link>
          </Button>
        ) : (
          <Button variant="primary" size={compact ? 'sm' : 'md'} onClick={onAction}>
            {actionLabel}
          </Button>
        )
      )}
    </div>
  )
}

export default EmptyState
