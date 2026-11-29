'use client'

/**
 * Sprint 32+: 협업 오버레이 컴포넌트
 * - 원격 커서 표시
 * - 영역 분리 시각화 (A = 분홍 · B = 민트)
 * - 충돌 알림
 */

import { useEffect, useState } from 'react'
import { AlertCircle, X } from 'lucide-react'
import { useCollabOptional, type UserEditingState, type EditConflict, type EditingZone } from '@/lib/collab'

/** 칸 색이 곧 사람 색. 칸이 없으면 버터 */
function zoneColor(zone: EditingZone | undefined): string {
  if (zone === 'A') return 'var(--sticker-pink)'
  if (zone === 'B') return 'var(--sticker-mint)'
  return 'var(--sticker-butter)'
}

interface CollabOverlayProps {
  canvasWidth: number
  canvasHeight: number
  slots: Array<{
    id: string
    zone?: EditingZone
    transform: { x: number; y: number; width: number; height: number }
  }>
}

export function CollabOverlay({ canvasWidth, canvasHeight, slots }: CollabOverlayProps) {
  const collab = useCollabOptional()

  if (!collab || !collab.isConnected) {
    return null
  }

  return (
    <div
      className="pointer-events-none absolute left-0 top-0 z-40"
      style={{ width: canvasWidth, height: canvasHeight }}
    >
      {/* 원격 커서들 */}
      {Array.from(collab.remoteUsers.entries()).map(([userId, state]) => (
        <RemoteCursor key={userId} state={state} />
      ))}

      {/* 영역 분리 표시 */}
      {slots.map((slot) => {
        const owner = slot.zone ? collab.getZoneOwner(slot.zone) : null
        const isRemoteOwned = owner && owner !== collab.localUser?.id

        if (!isRemoteOwned) return null

        return (
          <ZoneIndicator
            key={slot.id}
            slot={slot}
            ownerName={getRemoteUserName(collab.remoteUsers, owner)}
            zone={slot.zone}
          />
        )
      })}

      {/* 충돌 알림 */}
      {collab.currentConflict && (
        <ConflictNotification
          conflict={collab.currentConflict}
          onDismiss={collab.dismissConflict}
        />
      )}
    </div>
  )
}

// ============================================
// 원격 커서 컴포넌트
// ============================================

function RemoteCursor({ state }: { state: UserEditingState }) {
  const [isStale, setIsStale] = useState(false)

  // 3초 이상 업데이트 없으면 stale 처리
  useEffect(() => {
    const checkStale = () => {
      setIsStale(Date.now() - state.lastActivity > 3000)
    }
    checkStale()
    const interval = setInterval(checkStale, 1000)
    return () => clearInterval(interval)
  }, [state.lastActivity])

  if (!state.cursor) return null

  const color = zoneColor(state.zone)
  const name = state.userName ?? '손님'

  return (
    <div
      className="absolute left-0 top-0 transition-[transform,opacity] duration-100 ease-out"
      style={{
        transform: `translate(${state.cursor.x - 2}px, ${state.cursor.y - 2}px)`,
        opacity: isStale ? 0.4 : 1,
        willChange: 'transform',
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 0 1 .35-.15h6.87c.46 0 .68-.54.35-.85L6.35 2.86a.5.5 0 0 0-.85.35z"
          fill={color}
          stroke="var(--outline)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>

      <div
        className="absolute left-5 top-5 whitespace-nowrap rounded-full border-[1.5px] border-outline px-2 py-0.5 text-[12px] font-bold text-on-sticker"
        style={{ backgroundColor: color }}
      >
        {name}
        {(state.selectedSlotId || state.selectedTextId) && ' · 고치는 중'}
      </div>
    </div>
  )
}

// ============================================
// 영역 표시 컴포넌트
// ============================================

interface ZoneIndicatorProps {
  slot: {
    id: string
    transform: { x: number; y: number; width: number; height: number }
  }
  ownerName: string
  zone?: EditingZone
}

function ZoneIndicator({ slot, ownerName, zone }: ZoneIndicatorProps) {
  const color = zoneColor(zone)

  return (
    <div
      className="pointer-events-none absolute rounded-[12px] border-2 border-dashed animate-paper-in"
      style={{
        left: slot.transform.x,
        top: slot.transform.y,
        width: slot.transform.width,
        height: slot.transform.height,
        borderColor: 'var(--outline)',
        backgroundColor: `color-mix(in srgb, ${color} 22%, transparent)`,
      }}
    >
      <div
        className="absolute -top-8 left-2 whitespace-nowrap rounded-full border-[1.5px] border-outline px-3 py-1 text-[12px] font-bold text-on-sticker"
        style={{ backgroundColor: color }}
      >
        {zone}칸 · {ownerName}
      </div>
    </div>
  )
}

// ============================================
// 충돌 알림 컴포넌트
// ============================================

interface ConflictNotificationProps {
  conflict: EditConflict
  onDismiss: () => void
}

function ConflictNotification({ conflict, onDismiss }: ConflictNotificationProps) {
  let target = '칸'
  if (conflict.slotId) target = '그림 칸'
  else if (conflict.textId) target = '글'

  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4" role="alert">
      <div className="pointer-events-auto flex min-h-12 items-center gap-3 rounded-[16px] border-[1.5px] border-outline bg-card py-1.5 pl-4 pr-1.5 shadow-paper animate-paper-in">
        <AlertCircle className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
        <p className="text-[14px] font-bold text-ink">
          {conflict.userName}님도 같은 {target}을 고치는 중
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunk hover:text-ink"
          aria-label="알림 닫기"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

// ============================================
// 유틸리티
// ============================================

function getRemoteUserName(users: Map<string, UserEditingState>, userId: string | null): string {
  if (!userId) return '손님'
  for (const user of users.values()) {
    if (user.userId === userId) return user.userName ?? '손님'
  }
  return users.get(userId)?.userName ?? '손님'
}
