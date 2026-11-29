'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { BookmarkX, ExternalLink } from 'lucide-react'
import { EmptyState, Skeleton, useToast } from '@/components/ui'
import type { BookmarkedTemplate } from '@/hooks/useBookmarks'
import { PaperThumb } from './PaperThumb'
import { CardMenu } from './CardMenu'
import { CARD_GRID } from './field'

/** 북마크한 틀 격자(서재 · 북마크가 같이 쓴다). 불러오는 중 · 오류 · 빈 상태까지 */
export function SavedTemplates({
  bookmarks,
  isLoading,
  error,
  onRetry,
  onRemove,
}: {
  bookmarks: BookmarkedTemplate[]
  isLoading: boolean
  error: Error | null
  onRetry: () => void
  onRemove: (templateId: string) => Promise<boolean>
}) {
  const router = useRouter()
  const toast = useToast()

  if (isLoading) {
    return (
      <ul className={CARD_GRID} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <li key={i}>
            <Skeleton className="aspect-[4/5] h-auto rounded-[20px]" />
            <Skeleton className="mx-1 mt-3 h-4 w-2/3" />
          </li>
        ))}
      </ul>
    )
  }

  if (error && bookmarks.length === 0) {
    return <EmptyState title="불러오지 못했어요" actionLabel="다시 시도" onAction={onRetry} />
  }

  if (bookmarks.length === 0) {
    return (
      <div className="rounded-[20px] border-[1.5px] border-dashed border-line bg-card">
        <EmptyState variant="bookmarks" title="북마크한 틀이 없어요" actionLabel="틀 둘러보기" actionHref="/templates" />
      </div>
    )
  }

  return (
    <ul className={CARD_GRID}>
      {bookmarks.map((t) => {
        const href = `/templates/${t.id}`
        return (
          <li key={t.id} className="group min-w-0">
            <Link href={href} tabIndex={-1} aria-hidden="true" className="block rounded-[20px]">
              <PaperThumb src={t.preview_url} className="group-hover:border-outline" />
            </Link>
            <div className="mt-3 flex items-start gap-1 pl-1">
              <div className="min-w-0 flex-1">
                <Link href={href} className="block truncate text-[15px] font-bold leading-snug text-ink">
                  {t.title}
                </Link>
                <p className="mt-0.5 truncate text-[13px] leading-snug text-ink-soft">
                  {t.creator?.display_name || ' '}
                </p>
              </div>
              <CardMenu
                label={`${t.title} 메뉴`}
                items={[
                  { label: '열기', icon: ExternalLink, onSelect: () => router.push(href) },
                  {
                    label: '북마크 빼기',
                    icon: BookmarkX,
                    danger: true,
                    onSelect: async () => {
                      if (!(await onRemove(t.id))) toast.error('북마크를 빼지 못했어요')
                    },
                  },
                ]}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
