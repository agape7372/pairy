import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

/** 본문 단 폭: wide = 1056 · mid = 880 · read = 680 (좌우 여백 모바일 16 · 데스크톱 32) */
export type PageWidth = 'wide' | 'mid' | 'read'

const WIDTH: Record<PageWidth, string> = {
  wide: 'max-w-[1120px]',
  mid: 'max-w-[944px]',
  read: 'max-w-[744px]',
}

/** 머리와 본문이 같은 왼쪽 끝에 서게 하는 단 — 본문 래퍼에도 이걸 쓴다 */
export function pageColumn(width: PageWidth = 'wide') {
  return cn('mx-auto w-full px-4 md:px-8', WIDTH[width])
}

export interface PageHeaderProps {
  /** 화면 제목(제목 글꼴 · 사용자 글 금지) */
  title: ReactNode
  /** 제목 아래 이름표 한 줄 */
  sub?: ReactNode
  /** 제목 오른쪽(단추 등). 바닥선을 제목과 맞춘다 */
  action?: ReactNode
  width?: PageWidth
  /** h1 id — section aria-labelledby 용 */
  id?: string
  /** 띠 맨 아래에 붙는 줄(탭 등). 주면 띠 아래 여백을 이 줄이 맡는다 */
  children?: ReactNode
  className?: string
}

/**
 * 페이지 머리 하나: 점 모눈 띠 + 제목(한 크기) + 이름표 + 오른쪽 단추.
 * 제목 왼쪽 끝 = 그 화면 본문 단의 왼쪽 끝(`pageColumn(width)`).
 */
export function PageHeader({ title, sub, action, width = 'wide', id = 'page-title', children, className }: PageHeaderProps) {
  return (
    <header aria-labelledby={id} className={cn('border-b border-line bg-dots', className)}>
      <div className={cn(pageColumn(width), 'pt-8 md:pt-12', children ? '' : 'pb-7 md:pb-10')}>
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 id={id} className="font-display text-[34px] leading-[1.1] text-ink md:text-[44px]">
              {title}
            </h1>
            {sub && <p className="mt-2 text-[15px] font-medium text-ink-soft md:text-base">{sub}</p>}
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </div>
        {children}
      </div>
    </header>
  )
}
