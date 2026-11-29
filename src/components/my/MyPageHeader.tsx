import type { ReactNode } from 'react'

export interface MyPageHeaderProps {
  title: string
  /** 제목 옆 개수(실제 값만) */
  count?: number
  /** 오른쪽 단추 하나 */
  action?: ReactNode
}

/** 내 서랍 화면 머리: 제목 + 오른쪽 단추 하나가 한 바닥선에 선다 */
export function MyPageHeader({ title, count, action }: MyPageHeaderProps) {
  return (
    <div className="mb-6 flex min-h-11 items-end justify-between gap-4 md:mb-8">
      <h1 className="flex min-w-0 items-baseline gap-2 font-display text-[26px] leading-[1.15] text-ink md:text-[32px]">
        <span className="truncate">{title}</span>
        {count !== undefined && count > 0 && (
          <span className="font-sans text-base font-bold tabular-nums text-ink-faint">{count}</span>
        )}
      </h1>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
