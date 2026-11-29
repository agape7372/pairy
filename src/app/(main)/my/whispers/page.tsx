'use client'

/**
 * 위스퍼 — 받은 · 보낸 목록, 상세(중앙 팝업), 새 위스퍼 작성.
 * 계정이 있을 때만 그려진다(MyShell 이 계정 안내를 맡는다).
 */

import { useState, useCallback, useMemo } from 'react'
import { Gift } from 'lucide-react'
import { useWhisper, useWhisperCreator } from '@/hooks/useWhisper'
import { useUser } from '@/hooks/useUser'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Modal } from '@/components/ui/modal'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Tag } from '@/components/ui/tag'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { WhisperCard } from '@/components/whisper/WhisperCard'
import { WhisperComposer } from '@/components/whisper/WhisperComposer'
import { WhisperNotification } from '@/components/whisper/WhisperNotification'
import type { Whisper } from '@/types/whisper'
import { getWhisperTypeLabel, hasGift } from '@/types/whisper'

type TabType = 'received' | 'sent'
type FilterType = 'all' | 'unread' | 'gift'

const TABS: { id: TabType; label: string }[] = [
  { id: 'received', label: '받은' },
  { id: 'sent', label: '보낸' },
]

const FILTERS: { id: FilterType; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'unread', label: '안 읽음' },
  { id: 'gift', label: '선물' },
]

const EMPTY_TITLE: Record<TabType, string> = {
  received: '받은 위스퍼가 없어요',
  sent: '보낸 위스퍼가 없어요',
}

function timeAgo(whisper: Whisper): string {
  const date = new Date(whisper.sentAt ?? whisper.createdAt)
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간 전`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}일 전`
  return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

function statusTag(whisper: Whisper, tab: TabType) {
  switch (whisper.status) {
    case 'PENDING':
      return <Tag variant="outline">예약됨</Tag>
    case 'SENT':
      // 받은 쪽은 왼쪽 분홍 점으로만 알린다
      return tab === 'sent' ? <Tag variant="gray">안 읽음</Tag> : null
    case 'READ':
      return hasGift(whisper) && tab === 'received' ? <Tag variant="premium">선물 대기</Tag> : null
    case 'CLAIMED':
      return <Tag variant="gray">받음</Tag>
    case 'EXPIRED':
      return <Tag variant="gray">만료</Tag>
    default:
      return null
  }
}

function WhisperRow({ whisper, tab, onClick }: { whisper: Whisper; tab: TabType; onClick: () => void }) {
  const isUnread = tab === 'received' && whisper.status === 'SENT'
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full flex-col gap-2 rounded-[20px] border-[1.5px] border-line bg-card p-4 text-left transition-[transform,border-color] duration-[80ms] ease-press hover:border-ink-faint active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-outline"
    >
      <span className="flex h-6 min-w-0 items-center gap-2">
        {isUnread && (
          <span className="size-2 shrink-0 rounded-full border border-outline bg-sticker-pink">
            <span className="sr-only">안 읽음</span>
          </span>
        )}
        <span className="truncate text-[13px] font-bold text-ink">{getWhisperTypeLabel(whisper.whisperType)}</span>
        {hasGift(whisper) && <Gift className="size-3.5 shrink-0 text-ink-soft" aria-label="선물 있음" />}
        {statusTag(whisper, tab)}
        <span className="ml-auto shrink-0 text-xs tabular-nums text-ink-faint">{timeAgo(whisper)}</span>
      </span>
      <span className="line-clamp-2 h-[44px] break-words text-sm leading-[22px] text-ink-soft">
        {whisper.payload.message}
      </span>
    </button>
  )
}

function ListSkeleton() {
  return (
    <ul className="space-y-3" aria-busy="true" aria-label="불러오는 중">
      {[0, 1, 2].map((i) => (
        <li key={i} className="space-y-2 rounded-[20px] border-[1.5px] border-line bg-card p-4">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-[18px] w-full" />
          <Skeleton className="h-[18px] w-2/3" />
        </li>
      ))}
    </ul>
  )
}

export default function WhispersPage() {
  const [activeTab, setActiveTab] = useState<TabType>('received')
  const [filter, setFilter] = useState<FilterType>('all')
  const [selected, setSelected] = useState<{ whisper: Whisper; tab: TabType } | null>(null)
  const [showComposer, setShowComposer] = useState(false)

  const { user } = useUser()
  const userId = user?.id ?? null

  const received = useWhisper(userId)
  const sent = useWhisperCreator(userId)

  const tabState =
    activeTab === 'received'
      ? { list: received.whispers, isLoading: received.isLoading, error: received.error, refresh: received.refresh }
      : { list: sent.sentWhispers, isLoading: sent.isLoading, error: sent.error, refresh: sent.refresh }

  const filtered = useMemo(() => {
    if (filter === 'unread') return tabState.list.filter((w) => w.status === 'SENT')
    if (filter === 'gift') return tabState.list.filter(hasGift)
    return tabState.list
  }, [tabState.list, filter])

  const unreadCount = useMemo(() => tabState.list.filter((w) => w.status === 'SENT').length, [tabState.list])

  const { markAsRead, claimGift } = received

  // 받은 위스퍼만 읽음 처리 · 선물 받기를 한다
  const openWhisper = useCallback(
    (whisper: Whisper, tab: TabType) => {
      setSelected({ whisper, tab })
      if (tab === 'received' && whisper.status === 'SENT') void markAsRead(whisper)
    },
    [markAsRead]
  )

  const openFromNotification = useCallback((whisper: Whisper) => openWhisper(whisper, 'received'), [openWhisper])
  const closeWhisper = useCallback(() => setSelected(null), [])

  return (
    <div>
      <WhisperNotification
        whisper={received.notification.latestWhisper}
        show={received.notification.showNotification}
        onClose={received.dismissNotification}
        onClick={openFromNotification}
      />

      <MyPageHeader
        title="위스퍼"
        action={
          <Button size="sm" onClick={() => setShowComposer(true)}>
            새 위스퍼
          </Button>
        }
      />

      <div className="mb-5 space-y-2.5">
        <div className="flex gap-2" role="group" aria-label="받은 · 보낸">
          {TABS.map((tab) => {
            const count = tab.id === 'received' ? received.whispers.length : sent.sentWhispers.length
            return (
              <Chip key={tab.id} size="sm" selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)}>
                {tab.label}
                {count > 0 && <span className="tabular-nums">{count}</span>}
              </Chip>
            )
          })}
        </div>
        <div className="flex gap-2" role="group" aria-label="거르기">
          {FILTERS.map((f) => (
            <Chip key={f.id} size="sm" selected={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
              {f.id === 'unread' && unreadCount > 0 && <span className="tabular-nums">{unreadCount}</span>}
            </Chip>
          ))}
        </div>
      </div>

      {tabState.isLoading ? (
        <ListSkeleton />
      ) : tabState.error ? (
        <div className="flex flex-col items-center gap-4 py-14 text-center" role="alert">
          <p className="font-bold text-ink">위스퍼를 불러오지 못했어요</p>
          <Button variant="secondary" size="sm" onClick={() => void tabState.refresh()}>
            다시 시도
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          compact
          hideIllustration
          title={tabState.list.length === 0 ? EMPTY_TITLE[activeTab] : '해당하는 위스퍼가 없어요'}
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((whisper) => (
            <li key={whisper.id}>
              <WhisperRow whisper={whisper} tab={activeTab} onClick={() => openWhisper(whisper, activeTab)} />
            </li>
          ))}
        </ul>
      )}

      <Modal isOpen={!!selected} onClose={closeWhisper} ariaLabel="위스퍼" size="sm" showClose={false}>
        {selected && (
          <WhisperCard
            whisper={selected.whisper}
            onClaim={selected.tab === 'received' ? claimGift : undefined}
            onClose={closeWhisper}
          />
        )}
      </Modal>

      <Modal isOpen={showComposer} onClose={() => setShowComposer(false)} title="새 위스퍼">
        <WhisperComposer
          isOpen={showComposer}
          onClose={() => setShowComposer(false)}
          onSend={async (input) => {
            // sendWhisper 는 실패 시 throw — 컴포저가 잡아 오류 한 줄을 보인다
            await sent.sendWhisper(input)
            setShowComposer(false)
            await sent.refresh()
          }}
        />
      </Modal>
    </div>
  )
}
