import { cn } from '@/lib/utils/cn'

interface TagProps {
  children: React.ReactNode
  variant?: 'primary' | 'accent' | 'outline' | 'gray' | 'new' | 'premium'
  className?: string
  /** 옛 props(호환용). 움직임 없이 누름 커서만 */
  interactive?: boolean
}

const variants = {
  primary: 'bg-primary-100 text-primary-700',
  accent: 'bg-accent-100 text-accent-700',
  outline: 'border border-line bg-card text-ink-soft',
  gray: 'bg-paper-sunk text-ink-soft',
  // 스티커 꼬리표: 고정 면 + 먹 외곽선
  new: 'border-[1.5px] border-outline bg-sticker-mint text-on-sticker',
  premium: 'border-[1.5px] border-outline bg-sticker-butter text-on-sticker',
}

export function Tag({ children, variant = 'primary', className, interactive = false }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-semibold',
        variants[variant],
        interactive && 'cursor-pointer',
        className
      )}
    >
      {children}
    </span>
  )
}
