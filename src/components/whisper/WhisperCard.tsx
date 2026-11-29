'use client'

/**
 * 위스퍼 카드 — Modal 안에 놓이는 종이 한 장의 내용.
 * 머리(종류 이름표 + 날짜) · 본문 · 선물 칸(「선물 받기」) · 「닫기」.
 */

import { useCallback, useState, memo } from 'react'
import { Gift } from 'lucide-react'
import { playClaimSound } from '@/lib/utils/whisperSound'
import { Button } from '@/components/ui/button'
import { Tag } from '@/components/ui/tag'
import type { Whisper } from '@/types/whisper'
import { getWhisperTypeLabel, getGiftTypeLabel, isLimited, isSoldOut } from '@/types/whisper'

interface WhisperCardProps {
  whisper: Whisper
  /** 선물 받기. 없으면 선물 칸만 보이고 단추는 없다(보낸 위스퍼) */
  onClaim?: (whisper: Whisper) => Promise<void>
  onClose?: () => void
}

function giftName(whisper: Whisper): string {
  const gift = whisper.payload.gift
  if (!gift) return ''
  switch (gift.type) {
    case 'STICKER':
      return gift.stickerName
    case 'TEMPLATE':
      return gift.templateName
    case 'COUPON':
      return gift.couponCode
    case 'EXCLUSIVE_CONTENT':
      return gift.contentTitle
  }
}

export const WhisperCard = memo(function WhisperCard({
  whisper,
  onClaim,
  onClose,
}: WhisperCardProps) {
  const [isClaiming, setIsClaiming] = useState(false)
  const [claimed, setClaimed] = useState(whisper.status === 'CLAIMED')
  const [claimError, setClaimError] = useState(false)

  const handleClaim = useCallback(async () => {
    if (!onClaim || isClaiming || claimed) return
    setIsClaiming(true)
    setClaimError(false)
    try {
      await onClaim(whisper)
      setClaimed(true)
      playClaimSound()
    } catch (error) {
      console.error('[WhisperCard] Claim failed:', error)
      setClaimError(true)
    } finally {
      setIsClaiming(false)
    }
  }, [whisper, onClaim, isClaiming, claimed])

  const gift = whisper.payload.gift
  const soldOut = isSoldOut(whisper)
  const date = whisper.sentAt ?? whisper.scheduledAt

  return (
    <div className="text-ink">
      <div className="flex items-center gap-2">
        <Tag variant="outline">{getWhisperTypeLabel(whisper.whisperType)}</Tag>
        {whisper.payload.ephemeral && <Tag variant="gray">사라지는 위스퍼</Tag>}
        {date && (
          <span className="ml-auto shrink-0 text-xs tabular-nums text-ink-faint">
            {new Date(date).toLocaleDateString('ko-KR', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        )}
      </div>

      <p className="mt-4 min-h-[72px] whitespace-pre-wrap break-words text-base leading-relaxed">
        {whisper.payload.message}
      </p>

      {gift && (
        <div className="mt-5 rounded-[20px] border-[1.5px] border-line bg-paper-sunk p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-outline bg-sticker-butter text-on-sticker">
              <Gift className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold">{getGiftTypeLabel(gift.type)}</p>
              <p className="truncate text-sm text-ink-soft">{giftName(whisper)}</p>
            </div>
          </div>

          {isLimited(whisper) && (
            <p className="mt-3 text-xs tabular-nums text-ink-soft">
              선착순 {whisper.payload.limitedQuantity}명
              {!!whisper.payload.claimedCount && ` · ${whisper.payload.claimedCount}명 받음`}
            </p>
          )}

          {onClaim && (
            <Button
              className="mt-3 w-full"
              size="md"
              onClick={handleClaim}
              isLoading={isClaiming}
              disabled={claimed || soldOut}
            >
              {claimed ? '받았어요' : soldOut ? '마감됐어요' : '선물 받기'}
            </Button>
          )}
          {claimError && (
            <p className="mt-2 text-center text-xs text-error-dark" role="alert">
              받지 못했어요
            </p>
          )}
        </div>
      )}

      {onClose && (
        <Button variant="outline" className="mt-5 w-full" onClick={onClose}>
          닫기
        </Button>
      )}
    </div>
  )
})

export default WhisperCard
