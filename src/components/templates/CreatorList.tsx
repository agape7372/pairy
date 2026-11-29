'use client'

import Link from 'next/link'
import { EmptyState } from '@/components/ui/empty-state'
import { PersonAvatar } from '@/components/social/FollowList'
import { useCreators } from '@/hooks/useCreators'

const GRID = 'grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3'

/** /creators — 공개 틀을 올린 작가 카드(아바타 · 이름 · @아이디 · 틀 수) */
export default function CreatorList() {
  const { creators, isLoading, error } = useCreators()

  if (isLoading) {
    return (
      <ul className={GRID} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="flex h-[88px] items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-card px-4">
            <div className="size-14 shrink-0 rounded-full bg-paper-sunk" />
            <div className="flex-1">
              <div className="h-4 w-1/2 rounded-full bg-paper-sunk" />
              <div className="mt-2 h-3 w-1/3 rounded-full bg-paper-sunk" />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  if (error) {
    return (
      <EmptyState
        variant="followers"
        title="작가 목록을 불러오지 못했어요"
        actionLabel="다시 시도"
        onAction={() => window.location.reload()}
      />
    )
  }

  if (creators.length === 0) {
    return <EmptyState variant="followers" title="작가가 없어요" actionLabel="틀 올리기" actionHref="/templates/new" />
  }

  return (
    <ul className={GRID}>
      {creators.map((c) => (
        <li key={c.id}>
          <Link
            href={`/creator/${encodeURIComponent(c.username)}`}
            className="flex h-[88px] items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-card px-4 transition-[border-color,transform] duration-[80ms] ease-press hover:border-outline active:translate-y-px"
          >
            <PersonAvatar src={c.avatar_url} size={56} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-bold text-ink">{c.display_name || c.username}</span>
              <span className="block truncate text-[13px] text-ink-faint">@{c.username}</span>
            </span>
            <span className="shrink-0 text-right text-[13px] text-ink-soft">
              틀 <span className="font-bold text-ink tabular-nums">{c.template_count}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
