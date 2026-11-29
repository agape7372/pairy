import { cn } from '@/lib/utils/cn'
import { SPARKLE_PATH } from './sparkle'

export interface LogoProps {
  /** 그림 높이 px(기본 28). 워드마크는 같은 높이에 맞춘다 */
  size?: number
  /** 워드마크 「pairy」 보이기(기본 true) */
  wordmark?: boolean
  className?: string
}

/**
 * 로고: 겹친 두 둥근 프레임(분홍 = 나 · 민트 = 너) + 겹친 자리의 ✦, 옆에 제목 글꼴 워드마크.
 * 면은 고정 스티커 색, 선은 먹(어두운 판에서는 밝은 먹).
 */
export function Logo({ size = 28, wordmark = true, className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-ink', className)}>
      <svg
        width={(size * 40) / 32}
        height={size}
        viewBox="0 0 40 32"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="7" width="20" height="23" rx="6" fill="var(--sticker-pink)" stroke="var(--outline)" strokeWidth="2" />
        <rect x="16" y="2" width="20" height="23" rx="6" fill="var(--sticker-mint)" stroke="var(--outline)" strokeWidth="2" />
        <g transform="translate(12.76 9.76) scale(0.52)">
          <path d={SPARKLE_PATH} fill="var(--sticker-butter)" stroke="var(--outline)" strokeWidth="3.4" strokeLinejoin="round" />
        </g>
      </svg>
      {wordmark && (
        <span
          className="font-display leading-none tracking-[-0.01em]"
          style={{ fontSize: Math.round(size * 0.86) }}
        >
          pairy
        </span>
      )}
      {!wordmark && <span className="sr-only">pairy</span>}
    </span>
  )
}
