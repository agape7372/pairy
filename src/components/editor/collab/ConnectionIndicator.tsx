'use client'

/**
 * 연결 상태 표시 컴포넌트
 * useReconnect 훅을 사용한 재연결 상태 관리
 */

import { useMemo } from 'react'
import { Wifi, WifiOff, CloudOff, Users, RefreshCw } from 'lucide-react'
import { PairDots } from '@/components/ui'
import { useReconnect, type ConnectionStatus } from '@/hooks/useReconnect'

// 변경 이유: 기본 재연결 함수를 모듈 레벨에서 정의하여 참조 안정성 확보
const defaultReconnect = async () => false

interface ConnectionIndicatorProps {
  sessionId: string | null
  isConnected: boolean
  participantCount?: number
  onReconnect?: () => Promise<boolean>
  onDisconnect?: () => void
  className?: string
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function ConnectionIndicator({
  sessionId,
  isConnected: externalIsConnected,
  participantCount: externalParticipantCount = 0,
  onReconnect,
  onDisconnect,
  className = '',
  showLabel = true,
  size = 'md',
}: ConnectionIndicatorProps) {
  // 변경 이유: useMemo로 옵션 객체 안정화하여 불필요한 훅 재실행 방지
  const reconnectOptions = useMemo(() => ({
    onReconnect: onReconnect || defaultReconnect,
    onDisconnect,
    autoReconnect: !!sessionId,
  }), [onReconnect, onDisconnect, sessionId])

  // useReconnect 훅 사용 (재연결 로직 위임 시)
  const reconnect = useReconnect(reconnectOptions)

  // 외부 상태와 재연결 상태 통합
  const getStatus = (): ConnectionStatus => {
    if (!sessionId) return 'offline'
    if (externalIsConnected) return 'connected'
    if (reconnect.status === 'reconnecting') return 'reconnecting'
    if (reconnect.status === 'connecting') return 'connecting'
    if (!reconnect.isOnline) return 'offline'
    return 'disconnected'
  }

  const status = getStatus()
  const participantCount = externalParticipantCount

  const sizeClasses = {
    sm: 'text-[12px] gap-1',
    md: 'text-[13px] gap-1.5',
    lg: 'text-[14px] gap-2',
  }

  const iconSizes = {
    sm: 'size-3.5',
    md: 'size-4',
    lg: 'size-5',
  }

  // 상태 아이콘은 제자리에서 바뀌기만 한다(맥박 · 회전 없음)
  let label = '오프라인'
  if (status === 'connected') label = '연결됨'
  else if (status === 'connecting') label = '연결 중'
  else if (status === 'reconnecting') {
    label = reconnect.retryIn
      ? `${reconnect.retryIn}초 뒤 다시 연결`
      : `다시 연결 중 (${reconnect.retryCount + 1}/5)`
  } else if (status === 'disconnected') label = '연결 끊김'

  return (
    <div className={`flex items-center font-bold ${sizeClasses[size]} ${className}`}>
      <span className="flex items-center gap-1">
        {status === 'connected' && <Wifi className={`${iconSizes[size]} text-success`} aria-hidden="true" />}
        {(status === 'connecting' || status === 'reconnecting') && (
          <PairDots size="sm" label={label} />
        )}
        {status === 'disconnected' && <WifiOff className={`${iconSizes[size]} text-error-dark`} aria-hidden="true" />}
        {status === 'offline' && <CloudOff className={`${iconSizes[size]} text-ink-faint`} aria-hidden="true" />}
        {showLabel && <span className="text-ink-soft">{label}</span>}
      </span>

      {/* 참여자 수 */}
      {status === 'connected' && participantCount > 1 && (
        <span className="ml-1.5 flex items-center gap-0.5 rounded-full bg-paper-sunk px-2 py-0.5 text-ink">
          <Users className={iconSizes[size]} aria-hidden="true" />
          {participantCount}
        </span>
      )}
    </div>
  )
}

// ============================================
// 연결 상태 배너 (하단 표시용)
// ============================================

interface ConnectionBannerProps {
  sessionId: string | null
  isConnected: boolean
  isReconnecting?: boolean
  retryIn?: number | null
  lastError?: string | null
  onReconnect?: () => void
}

export function ConnectionBanner({
  sessionId,
  isConnected,
  isReconnecting,
  retryIn,
  lastError,
  onReconnect,
}: ConnectionBannerProps) {
  // 연결 안됨 + 세션 있을 때만 표시
  if (!sessionId || isConnected) return null

  let message = '연결이 끊겼어요'
  if (isReconnecting) message = retryIn ? `${retryIn}초 뒤 다시 연결` : '다시 연결 중'

  // 위쪽 가운데 종이 쪽지 하나 — 미끄러짐 없이 제자리에 나타난다
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4" role="alert">
      <div className="pointer-events-auto flex min-h-12 items-center gap-3 rounded-[16px] border-[1.5px] border-outline bg-card py-1.5 pl-4 pr-1.5 shadow-paper animate-paper-in">
        {isReconnecting ? (
          <RefreshCw className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
        ) : (
          <WifiOff className="size-5 shrink-0 text-error-dark" aria-hidden="true" />
        )}
        <div className="flex min-w-0 flex-col py-1">
          <span className="text-[14px] font-bold text-ink">
            {message}
          </span>
          {lastError && (
            <span className="truncate text-[12px] text-ink-soft">{lastError}</span>
          )}
        </div>
        {onReconnect && !isReconnecting && (
          <button
            type="button"
            onClick={onReconnect}
            className="h-10 shrink-0 rounded-full border-[1.5px] border-outline bg-sticker-butter px-4 text-[13px] font-bold text-on-sticker transition-transform duration-[80ms] ease-press active:translate-y-px"
          >
            재연결
          </button>
        )}
      </div>
    </div>
  )
}

export default ConnectionIndicator
