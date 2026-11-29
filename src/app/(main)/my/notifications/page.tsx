'use client'

/** 알림 전체 목록 — 최근 50건 + 모두 읽음 */

import { Bell } from 'lucide-react'
import { Button, EmptyState, Skeleton } from '@/components/ui'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { NotificationRow } from '@/components/notifications/NotificationPanel'
import { useNotifications } from '@/hooks/useNotifications'

export default function MyNotificationsPage() {
  const { notifications, unreadCount, isLoading, markAsRead, markAllAsRead, removeNotification } =
    useNotifications(50)

  return (
    <div className="max-w-[720px]">
      <MyPageHeader
        title="알림"
        count={unreadCount}
        action={
          unreadCount > 0 && (
            <Button size="sm" variant="outline" onClick={() => void markAllAsRead()}>
              모두 읽음
            </Button>
          )
        }
      />

      {isLoading ? (
        <div className="space-y-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[76px] rounded-[20px]" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-[20px] border-[1.5px] border-dashed border-line bg-card">
          <EmptyState icon={Bell} title="알림이 없어요" />
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-card shadow-paper">
          {notifications.map((n) => (
            <NotificationRow
              key={n.id}
              item={n}
              onOpen={() => void markAsRead(n.id)}
              onRemove={() => void removeNotification(n.id)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
