'use client'

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '@/lib/utils/cn'
import { PairDots } from './pair-dots'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = 분홍 면 · accent = 민트 면 · secondary = 종이 면 · outline = 면 없음 + 외곽선 · ghost = 외곽선 없음 */
  variant?: 'primary' | 'secondary' | 'accent' | 'ghost' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
  asChild?: boolean
}

// 면 단추 문법: 고정 토큰 면 + 먹 글자 + 얇은 선(1.5px). 그림자 · 굵은 외곽선 없음.
// 올리면 면이 한 톤 짙어지고, 누르면 살짝 줄어든다.
const face =
  'border-[1.5px] text-on-sticker enabled:active:scale-[.97] [&:not(button):active]:scale-[.97] ' +
  'not-disabled:hover:bg-[color-mix(in_srgb,var(--face)_90%,var(--on-sticker))]'

const variants = {
  primary: cn(face, '[--face:var(--sticker-pink)] border-sticker-pink-line bg-sticker-pink'),
  accent: cn(face, '[--face:var(--sticker-mint)] border-sticker-mint-line bg-sticker-mint'),
  // 종이 면은 선 안쪽까지만 칠한다(어두운 판에서 흰 면이 선 밖으로 비치지 않게)
  secondary: cn(face, '[--face:var(--sticker-paper)] border-on-sticker bg-sticker-paper bg-clip-padding'),
  outline:
    'border-[1.5px] border-outline bg-transparent text-ink hover:bg-paper-sunk enabled:active:translate-y-px [&:not(button):active]:translate-y-px',
  ghost:
    'border-[1.5px] border-transparent bg-transparent text-ink hover:bg-paper-sunk enabled:active:translate-y-px [&:not(button):active]:translate-y-px',
}

const sizes = {
  sm: 'h-9 px-4 text-sm gap-1.5',
  md: 'h-11 px-5 text-[15px] gap-2',
  lg: 'h-[52px] px-7 text-base gap-2',
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading,
      asChild = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : 'button'

    return (
      <Comp
        ref={ref}
        className={cn(
          'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-bold',
          // Tailwind v4 의 scale-* · translate-* 는 transform 이 아니라 제 속성을 쓴다
          'transition-[scale,translate,background-color] duration-150 ease-out',
          'disabled:cursor-not-allowed disabled:opacity-50',
          variants[variant],
          sizes[size],
          className
        )}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {isLoading && <PairDots size="sm" label="처리 중" />}
            {children}
          </>
        )}
      </Comp>
    )
  }
)

Button.displayName = 'Button'

export { Button }
