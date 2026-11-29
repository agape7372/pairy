'use client'

import { useState } from 'react'
import { Heart } from 'lucide-react'
import { useToast } from '@/components/ui'
import { useLikes } from '@/hooks/useLikes'
import { cn } from '@/lib/utils/cn'
import { PopIcon } from './PopIcon'

interface LikeButtonProps {
  templateId: string
  initialLikeCount?: number
  showCount?: boolean
  className?: string
  onLikeChange?: (isLiked: boolean, count: number) => void
}

/** 좋아요 알약: 하트 + 수. 누르면 하트만 한 번 톡 */
export function LikeButton({ templateId, initialLikeCount, showCount = true, className, onLikeChange }: LikeButtonProps) {
  const { isLiked, likeCount, isLoading, toggle } = useLikes(templateId, initialLikeCount)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const handleClick = async () => {
    if (busy) return
    setBusy(true)
    const ok = await toggle()
    setBusy(false)
    if (ok) onLikeChange?.(!isLiked, isLiked ? likeCount - 1 : likeCount + 1)
    else toast.error('로그인이 필요해요')
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isLoading || busy}
      aria-pressed={isLiked}
      aria-label={isLiked ? '좋아요 취소' : '좋아요'}
      className={cn(
        'inline-flex h-11 items-center justify-center gap-2 rounded-full border-[1.5px] px-4 text-sm font-bold text-ink',
        'transition-[background-color,border-color,transform] duration-[80ms] ease-press active:translate-y-px',
        'disabled:cursor-default',
        isLiked ? 'border-outline bg-card' : 'border-line bg-card hover:border-ink-faint',
        className
      )}
    >
      <PopIcon on={isLiked}>
        <Heart
          className={cn('size-[18px]', isLiked ? 'fill-sticker-pink text-outline' : 'text-ink-soft')}
          strokeWidth={isLiked ? 2 : 1.75}
          aria-hidden="true"
        />
      </PopIcon>
      {showCount && <span className="tabular-nums">{isLoading ? '–' : likeCount.toLocaleString('ko-KR')}</span>}
    </button>
  )
}
