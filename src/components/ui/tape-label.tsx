import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

export interface TapeLabelProps {
  children: ReactNode
  /** 테이프 색(기본 버터) */
  tone?: 'butter' | 'pink' | 'mint'
  className?: string
  as?: 'span' | 'p' | 'div'
}

const tones = {
  butter: 'var(--sticker-butter)',
  pink: 'var(--sticker-pink)',
  mint: 'var(--sticker-mint)',
}

// 양 끝을 톱니로 자른 테이프
const TORN =
  'polygon(0 0,100% 0,calc(100% - 4px) 25%,100% 50%,calc(100% - 4px) 75%,100% 100%,0 100%,4px 75%,0 50%,4px 25%)'

/** 마스킹 테이프 이름표(손글씨). 구역 이름표 · 여백 메모 몇 군데에만 */
export function TapeLabel({ children, tone = 'butter', className, as: Tag = 'span' }: TapeLabelProps) {
  return (
    <Tag
      className={cn(
        'inline-flex h-7 items-center whitespace-nowrap px-3.5 font-hand text-[17px] font-bold leading-none text-on-sticker',
        className
      )}
      style={{
        background: `color-mix(in srgb, ${tones[tone]} 88%, transparent)`,
        clipPath: TORN,
      }}
    >
      {children}
    </Tag>
  )
}
