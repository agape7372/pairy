'use client'

/**
 * 위스퍼 도착 알림 — 화면 구석 작은 종이 쪽지(불투명도만). 모바일은 아래 탭(64px) 위.
 * 10초 뒤 저절로 닫히고, 나타날 때 한 번 소리를 낸다.
 */

import { useCallback, useEffect, useRef, memo } from 'react'
import { Mail, X } from 'lucide-react'
import { playWhisperSound } from '@/lib/utils/whisperSound'
import type { Whisper } from '@/types/whisper'
import { getWhisperTypeLabel } from '@/types/whisper'

interface WhisperNotificationProps {
  whisper: Whisper | null
  show: boolean
  onClose: () => void
  /** 쪽지를 누르면(상세 보기) */
  onClick: (whisper: Whisper) => void
  playSound?: boolean
}

export const WhisperNotification = memo(function WhisperNotification({
  whisper,
  show,
  onClose,
  onClick,
  playSound = true,
}: WhisperNotificationProps) {
  const hasPlayedRef = useRef(false)
  const prevShowRef = useRef(show)

  // 나타날 때 한 번만 소리
  useEffect(() => {
    if (!prevShowRef.current && show) hasPlayedRef.current = false
    prevShowRef.current = show

    if (show && whisper && playSound && !hasPlayedRef.current) {
      playWhisperSound()
      hasPlayedRef.current = true
    }
  }, [show, whisper, playSound])

  useEffect(() => {
    if (!show) return
    const timer = setTimeout(onClose, 10000)
    return () => clearTimeout(timer)
  }, [show, onClose])

  const handleOpen = useCallback(() => {
    if (!whisper) return
    onClick(whisper)
    onClose()
  }, [whisper, onClick, onClose])

  if (!show || !whisper) return null

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(80px+env(safe-area-inset-bottom))] z-50 flex animate-paper-in items-center gap-1 rounded-2xl border-[1.5px] border-outline bg-card p-2 shadow-paper md:inset-x-auto md:right-6 md:bottom-6 md:w-[320px]"
    >
      <button
        type="button"
        onClick={handleOpen}
        aria-label="위스퍼 알림 열기"
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-paper-sunk active:translate-y-px"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full border-[1.5px] border-outline bg-sticker-pink text-on-sticker">
          <Mail className="size-4" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-ink">위스퍼가 왔어요</span>
          <span className="block truncate text-xs text-ink-soft">
            {getWhisperTypeLabel(whisper.whisperType)}
            {whisper.payload.gift && ' · 선물'}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="알림 닫기"
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunk hover:text-ink"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
})

export default WhisperNotification
