'use client'

/**
 * 참여자 아바타 바 컴포넌트
 * 에디터 왼쪽 하단에 가로로 표시되는 참여자 목록
 *
 * 향후 프로필 사진/캐릭터 토큰 지원 예정
 */

import { useEffect, useState } from 'react'
import { Crown } from 'lucide-react'
import {
  useUserActivity,
  getActivityStatusColor,
  getActivityStatusLabel,
  type ActivityStatus,
} from '@/hooks/useUserActivity'
import type { EditingZone, CollabUser, UserEditingState } from '@/lib/collab/types'
import { cn } from '@/lib/utils/cn'
import { PairDots } from '@/components/ui'

interface ParticipantAvatarsProps {
  sessionId: string | null
  user: CollabUser | null
  remoteUsers?: Map<string, UserEditingState>
  isHost?: boolean
  myZone?: EditingZone
  className?: string
  maxVisible?: number // 최대 표시 개수
}

export function ParticipantAvatars({
  sessionId,
  user,
  remoteUsers,
  isHost,
  myZone,
  className = '',
  maxVisible = 5,
}: ParticipantAvatarsProps) {
  const [currentTime, setCurrentTime] = useState<number | null>(null)

  // 로컬 사용자 활동 상태 추적
  const { status: activityStatus } = useUserActivity({
    enabled: !!sessionId,
  })

  const isConnected = !!sessionId && !!user
  const participants = remoteUsers ? Array.from(remoteUsers.entries()) : []

  // 원격 사용자의 활동 표시가 입력 이벤트 없이도 만료되도록 시계를 갱신한다.
  useEffect(() => {
    if (!sessionId || participants.length === 0) return

    const updateCurrentTime = () => setCurrentTime(Date.now())
    const initialTimer = window.setTimeout(updateCurrentTime, 0)
    const interval = window.setInterval(updateCurrentTime, 1000)

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(interval)
    }
  }, [sessionId, participants.length])

  // 세션이 없으면 렌더링하지 않음
  if (!sessionId) return null

  // 모든 참여자 목록 (로컬 + 원격)
  const allParticipants: Array<{
    id: string
    name: string
    avatar?: string
    isLocal: boolean
    isHost: boolean
    zone: EditingZone
    activityStatus?: ActivityStatus
    isActive: boolean
  }> = []

  // 로컬 사용자 추가 (맨 앞)
  if (isConnected && user) {
    allParticipants.push({
      id: user.id,
      name: user.name,
      avatar: user.avatar,
      isLocal: true,
      isHost: !!isHost,
      zone: myZone ?? null,
      activityStatus,
      isActive: true,
    })
  }

  // 원격 사용자들 추가
  participants.forEach(([participantId, participant]) => {
    allParticipants.push({
      id: participantId,
      name: participant.userName ?? '손님',
      isLocal: false,
      isHost: false,
      zone: participant.zone,
      isActive: currentTime === null || currentTime - participant.lastActivity < 5000,
    })
  })

  const visibleParticipants = allParticipants.slice(0, maxVisible)
  const hiddenCount = allParticipants.length - maxVisible

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <ul aria-label="지금 함께하는 사람" className="flex items-center -space-x-1.5">
        {visibleParticipants.map((participant) => {
          const statusLabel = participant.isLocal && participant.activityStatus
            ? getActivityStatusLabel(participant.activityStatus)
            : participant.isActive ? '활동 중' : '자리비움'

          return (
            <li
              key={participant.id}
              className="group relative animate-paper-in"
              title={`${participant.name}${participant.isLocal ? ' (나)' : ''}${participant.zone ? ` · ${participant.zone}칸` : ''}`}
            >
              <span className="sr-only">
                {participant.name}
                {participant.isLocal ? ', 나' : ''}
                {participant.isHost ? ', 호스트' : ''}
                {`, ${statusLabel}`}
                {participant.zone ? `, ${participant.zone}칸 고치는 중` : ''}
              </span>
              <Avatar
                name={participant.name}
                avatar={participant.avatar}
                isLocal={participant.isLocal}
                isHost={participant.isHost}
                isActive={participant.isActive}
                activityStatus={participant.activityStatus}
                zone={participant.zone}
              />
            </li>
          )
        })}

        {/* 더보기 표시 */}
        {hiddenCount > 0 && (
          <li className="flex size-10 items-center justify-center rounded-full border-[1.5px] border-outline bg-paper-sunk text-[12px] font-bold text-ink">
            <span className="sr-only">추가 참여자 {hiddenCount}명</span>
            <span aria-hidden="true">+{hiddenCount}</span>
          </li>
        )}
      </ul>

      {/* 연결 중 표시 */}
      {!isConnected && (
        <div
          role="status"
          className="flex h-10 items-center gap-2 rounded-full border-[1.5px] border-line bg-card px-3"
        >
          <PairDots size="sm" label="연결 중" />
          <span className="text-[12px] font-bold text-ink-soft" aria-hidden="true">연결 중</span>
        </div>
      )}
    </div>
  )
}

// ============================================
// 아바타 컴포넌트
// ============================================

interface AvatarProps {
  name: string
  avatar?: string
  isLocal?: boolean
  isHost?: boolean
  isActive?: boolean
  activityStatus?: ActivityStatus
  zone?: EditingZone
}

/** 칸 색이 곧 사람 색: A = 분홍 · B = 민트 · 칸 없음 = 종이 */
function Avatar({
  name,
  avatar,
  isLocal,
  isHost,
  isActive = true,
  activityStatus,
  zone,
}: AvatarProps) {
  const statusColor = isLocal && activityStatus
    ? getActivityStatusColor(activityStatus)
    : isActive ? 'var(--success)' : 'var(--ink-faint)'

  return (
    <div className="relative" aria-hidden="true">
      <div
        className={cn(
          'flex size-10 items-center justify-center rounded-full border-[1.5px] border-outline bg-cover bg-center text-[14px] font-extrabold text-on-sticker',
          zone === 'A' ? 'bg-sticker-pink' : zone === 'B' ? 'bg-sticker-mint' : 'bg-sticker-paper',
          isLocal && 'ring-2 ring-sticker-butter ring-offset-1 ring-offset-paper'
        )}
        style={avatar ? { backgroundImage: `url(${avatar})` } : undefined}
      >
        {!avatar && (name[0]?.toUpperCase() || '?')}
      </div>

      {/* 상태 표시 */}
      <span
        className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card"
        style={{ backgroundColor: statusColor }}
      />

      {/* 호스트 */}
      {isHost && (
        <Crown
          className="absolute -right-1 -top-1.5 size-4 text-outline"
          fill="var(--sticker-butter)"
          strokeWidth={2}
        />
      )}
    </div>
  )
}

export default ParticipantAvatars
