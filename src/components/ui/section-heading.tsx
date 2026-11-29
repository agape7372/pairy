import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

export interface SectionHeadingProps {
  /** 구역 제목(제목 글꼴) */
  title: ReactNode
  /** 제목 위 테이프 이름표 같은 작은 머리 */
  eyebrow?: ReactNode
  /** 오른쪽 위 링크(예: 「전체 보기」) */
  action?: { href: string; label: string }
  /** h2 id — section 의 aria-labelledby 에 쓴다 */
  id?: string
  as?: 'h1' | 'h2' | 'h3'
  className?: string
}

/** 구역 머리: 왼쪽 제목 · 오른쪽 링크가 한 바닥선에 선다 */
export function SectionHeading({ title, eyebrow, action, id, as: H = 'h2', className }: SectionHeadingProps) {
  return (
    <div className={cn('flex items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <H id={id} className="font-display text-[26px] leading-[1.15] text-ink md:text-[32px]">
          {title}
        </H>
      </div>
      {action && (
        <Link
          href={action.href}
          className="group -mr-2 inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-2 text-sm font-bold text-ink-soft transition-colors hover:text-ink"
        >
          {action.label}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
