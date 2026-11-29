'use client'

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils/cn'

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 골라진 칩: 분홍 스티커 면 + 먹 외곽선 */
  selected?: boolean
  size?: 'sm' | 'md'
}

/** 고르기 칩(종류 · 정렬 · 꼬리표). 누르면 aria-pressed 로 상태를 알린다 */
export const Chip = forwardRef<HTMLButtonElement, ChipProps>(
  ({ selected = false, size = 'md', className, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] font-semibold',
        'transition-[background-color,border-color,color,transform] duration-[80ms] ease-press active:translate-y-px',
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm',
        selected
          ? 'border-outline bg-sticker-pink text-on-sticker'
          : 'border-line bg-card text-ink-soft hover:border-ink-faint hover:text-ink',
        className
      )}
      {...props}
    />
  )
)
Chip.displayName = 'Chip'
