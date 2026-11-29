import { cn } from '@/lib/utils/cn'

export interface PairDotsProps {
  size?: 'sm' | 'md' | 'lg'
  /** 읽어 주는 이름(기본 「불러오는 중」) */
  label?: string
  className?: string
}

const dotSize = { sm: 'size-2', md: 'size-3', lg: 'size-4' }

/** 로딩 표시: 분홍 · 민트 두 점이 번갈아 커진다(꺼짐 · 점멸 없음). 줄이기 설정이면 멈춘 두 점 */
export function PairDots({ size = 'md', label = '불러오는 중', className }: PairDotsProps) {
  const dot = cn(
    'pair-dot inline-block rounded-full border border-outline',
    'animate-[pair-dot_900ms_ease-in-out_infinite]',
    dotSize[size]
  )
  return (
    <span role="status" aria-label={label} className={cn('inline-flex items-center gap-1', className)}>
      <span className={cn(dot, 'bg-sticker-pink')} aria-hidden="true" />
      <span className={cn(dot, 'bg-sticker-mint [animation-delay:-450ms]')} aria-hidden="true" />
    </span>
  )
}
