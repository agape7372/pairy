'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'
import { PageHeader, pageColumn } from '@/components/ui/page-header'
import { StepBar } from '@/components/ui/step-bar'

interface StepShellProps {
  title: string
  /** 단계 이름표(번호는 순서대로 붙는다) */
  steps: string[]
  /** 지금 단계(0부터) */
  current: number
  /** 지나온 단계를 누르면 돌아간다 */
  onStepClick?: (index: number) => void
  /** 왼쪽 미리 보기. 없으면 폼이 한 줄로 선다 */
  preview?: ReactNode
  /** 오른쪽 폼 */
  children: ReactNode
  /** 아래 「이전」 「다음」 */
  footer: ReactNode
}

/**
 * 올리기 화면 공용 틀: 페이지 머리 + 단계 알약 + (미리 보기) 폼 + 아래 「이전」 「다음」.
 * 머리 · 단계 · 카드 · 아래 줄이 모두 같은 880 단에 선다(단계가 바뀌어도 폭이 그대로).
 */
export function StepShell({ title, steps, current, onStepClick, preview, children, footer }: StepShellProps) {
  return (
    <div>
      <PageHeader title={title} width="mid" />
      <div className={cn(pageColumn('mid'), 'pb-12 pt-6 md:pb-16 md:pt-8')}>
        <StepBar steps={steps} current={current} onStepClick={onStepClick} />

        {/* 단계가 바뀌면 제자리에서 불투명도만 */}
        <div
          key={current}
          className={cn(
            'mt-6 animate-paper-in',
            preview && 'grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_340px] md:gap-6'
          )}
        >
          {preview && (
            <section
              aria-label="미리 보기"
              className="min-w-0 rounded-[28px] border-[1.5px] border-line bg-paper-sunk p-3 md:sticky md:top-24 md:p-5"
            >
              {preview}
            </section>
          )}
          <div className="min-w-0 space-y-6 rounded-[28px] border-[1.5px] border-line bg-card p-5 shadow-paper md:p-6">
            {children}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">{footer}</div>
      </div>
    </div>
  )
}
