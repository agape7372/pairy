import { cn } from '@/lib/utils/cn'

/** 네 갈래 별 ✦ 경로(24×24). 로고 · 시연이 같이 쓴다 */
export const SPARKLE_PATH =
  'M12 1.5C12.9 7.4 16.6 11.1 22.5 12C16.6 12.9 12.9 16.6 12 22.5C11.1 16.6 7.4 12.9 1.5 12C7.4 11.1 11.1 7.4 12 1.5Z'

export interface SparkleProps {
  /** 한 변 px(기본 20) */
  size?: number
  /** 면 색(기본 버터 스티커) */
  fill?: string
  /** 먹 외곽선 끄기 */
  bare?: boolean
  className?: string
  /** 읽어 줄 이름. 없으면 장식으로 숨긴다 */
  label?: string
}

/** 「둘이 다 채웠다 · 저장됐다 · 내보냈다」 순간에만 쓰는 반짝 하나. 상시 장식으로 깔지 않는다 */
export function Sparkle({ size = 20, fill = 'var(--sticker-butter)', bare = false, className, label }: SparkleProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={cn('shrink-0', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path
        d={SPARKLE_PATH}
        fill={fill}
        stroke={bare ? 'none' : 'var(--outline)'}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  )
}
