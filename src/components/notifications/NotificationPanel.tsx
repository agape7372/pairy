'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Bell, Crown, Heart, MessageCircle, Sparkles, UserPlus, X } from 'lucide-react'
import { useNotifications, type NotificationItem } from '@/hooks/useNotifications'
import { formatTimeAgo } from '@/lib/utils/editorUtils'
import { cn } from '@/lib/utils/cn'

// 알림 타입
export type NotificationType = 'like' | 'comment' | 'use' | 'follow' | 'system' | 'premium'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message: string
  createdAt: string
  read: boolean
  link?: string
}

const ICONS: Record<NotificationType, typeof Heart> = {
  like: Heart,
  comment: MessageCircle,
  use: Sparkles,
  follow: UserPlus,
  system: Bell,
  premium: Crown,
}

/** 알림 한 줄(종 아래 판 · 알림 화면이 같이 쓴다). 링크가 있으면 링크, 없으면 단추 */
export function NotificationRow({
  item,
  onOpen,
  onRemove,
}: {
  item: NotificationItem
  onOpen: () => void
  onRemove?: () => void
}) {
  const Icon = ICONS[item.type] ?? Bell
  const body = (
    <>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-paper-sunk text-ink-soft">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-xs font-bold text-ink-soft">{item.title}</span>
          {!item.read && (
            <span className="size-2 shrink-0 rounded-full border border-outline bg-sticker-pink">
              <span className="sr-only">안 읽음</span>
            </span>
          )}
        </span>
        <span className="mt-0.5 line-clamp-2 text-sm text-ink">{item.message}</span>
        <span className="mt-1 block text-xs text-ink-faint">{formatTimeAgo(item.createdAt)}</span>
      </span>
    </>
  )
  const rowClass = cn(
    'flex w-full gap-3 px-4 py-3.5 text-left transition-colors hover:bg-paper-sunk',
    onRemove && 'pr-12',
    !item.read && 'bg-paper'
  )

  return (
    <li className="relative">
      {item.link ? (
        <Link href={item.link} onClick={onOpen} className={rowClass}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onOpen} className={rowClass}>
          {body}
        </button>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="알림 지우기"
          className="absolute right-2 top-2.5 flex size-9 items-center justify-center rounded-full text-ink-faint hover:bg-line hover:text-ink"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </li>
  )
}

interface NotificationPanelProps {
  isOpen: boolean
  onClose: () => void
}

/** 종 아래 작은 판(제자리 불투명도) */
function NotificationPanel({ isOpen, onClose }: NotificationPanelProps) {
  const { notifications, unreadCount, markAsRead, markAllAsRead, removeNotification } = useNotifications()

  if (!isOpen) return null

  return (
    <div
      role="dialog"
      aria-label="알림"
      className="absolute right-0 top-full z-50 mt-2 w-[min(360px,calc(100vw-32px))] animate-paper-in overflow-hidden rounded-[20px] border-[1.5px] border-outline bg-card shadow-paper"
    >
      <div className="flex h-12 items-center justify-between border-b border-line px-4">
        <p className="flex items-center gap-2 text-[15px] font-bold text-ink">
          알림
          {unreadCount > 0 && <span className="text-sm tabular-nums text-ink-faint">{unreadCount}</span>}
        </p>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void markAllAsRead()}
            className="-mr-2 h-9 rounded-full px-2 text-sm font-bold text-ink-soft hover:text-ink"
          >
            모두 읽음
          </button>
        )}
      </div>

      {notifications.length > 0 ? (
        <ul className="max-h-[400px] divide-y divide-line overflow-y-auto">
          {notifications.map((n) => (
            <NotificationRow
              key={n.id}
              item={n}
              onOpen={() => {
                void markAsRead(n.id)
                if (n.link) onClose()
              }}
              onRemove={() => void removeNotification(n.id)}
            />
          ))}
        </ul>
      ) : (
        <p className="py-12 text-center text-sm text-ink-soft">알림이 없어요</p>
      )}

      {notifications.length > 0 && (
        <Link
          href="/my/notifications"
          onClick={onClose}
          className="flex h-11 items-center justify-center border-t border-line text-sm font-bold text-ink-soft hover:text-ink"
        >
          모든 알림
        </Link>
      )}
    </div>
  )
}

interface NotificationBellProps {
  className?: string
}

/** 머리의 종 + 안 읽은 수 배지(분홍 스티커 · 먹 글자) */
export function NotificationBell({ className }: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { unreadCount } = useNotifications()
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false)
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setIsOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [isOpen])

  return (
    <div ref={boxRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="알림"
        aria-expanded={isOpen}
        className={cn(
          'relative flex size-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunk hover:text-ink',
          isOpen && 'bg-paper-sunk text-ink'
        )}
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-[1.5px] border-outline bg-sticker-pink px-1 text-[11px] font-bold leading-none tabular-nums text-on-sticker">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <NotificationPanel isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </div>
  )
}
