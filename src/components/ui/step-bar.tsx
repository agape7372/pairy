'use client'

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

export interface StepBarProps {
  /** 단계 이름표(번호는 순서대로 붙는다) */
  steps: string[]
  /** 지금 단계(0부터) */
  current: number
  /** 주면 지나온 단계를 눌러 돌아갈 수 있다 */
  onStepClick?: (index: number) => void
  className?: string
}

/**
 * 단계 표시: 가운데 작은 알약 줄(에디터 「채우기 시작」과 같은 꼴).
 * 지금 = 버터 면 · 지난 = 먹 외곽선 · 남은 = 가는 선. 모바일에서는 지금 단계만 이름을 보인다.
 */
export function StepBar({ steps, current, onStepClick, className }: StepBarProps) {
  return (
    <ol className={cn('mx-auto flex w-fit max-w-full items-center gap-2', className)} aria-label="단계">
      {steps.map((label, i) => {
        const active = i === current
        const done = i < current
        const pill = (
          <>
            <span
              aria-hidden="true"
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] tabular-nums',
                active || done ? 'bg-card text-ink' : 'bg-paper-sunk'
              )}
            >
              {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn('truncate', !active && 'sr-only md:not-sr-only')}>
              <span className="sr-only">{i + 1}단계 </span>
              {label}
            </span>
          </>
        )
        const pillCls = cn(
          'flex h-8 min-w-0 items-center gap-1.5 rounded-full border-[1.5px] pl-1 text-[13px] font-bold',
          active ? 'pr-3' : 'pr-1 md:pr-3',
          active
            ? 'border-outline bg-sticker-butter text-on-sticker'
            : done
              ? 'border-outline bg-card text-ink'
              : 'border-line text-ink-faint'
        )
        return (
          <li key={label} className={cn('flex items-center gap-2', active && 'min-w-0')} aria-current={active ? 'step' : undefined}>
            {i > 0 && <span className="h-px w-4 shrink-0 bg-line md:w-8" aria-hidden="true" />}
            {done && onStepClick ? (
              <button
                type="button"
                onClick={() => onStepClick(i)}
                // 알약은 32px — 누름 칸은 위아래로 늘려 44px
                className={cn(pillCls, 'relative transition-colors duration-150 hover:bg-paper-sunk before:absolute before:inset-x-0 before:-inset-y-1.5')}
              >
                {pill}
              </button>
            ) : (
              <span className={pillCls}>{pill}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
