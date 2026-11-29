'use client'

import { useState } from 'react'
import { Chip } from '@/components/ui/chip'
import { cn } from '@/lib/utils/cn'
import { formatCurrency, type MonthlyData } from '@/hooks/useCreatorEarnings'

interface SalesChartProps {
  data: MonthlyData[]
  className?: string
}

type ViewMode = 'earnings' | 'sales'

const short = (v: number) => (v >= 10000 ? `${Math.round(v / 1000) / 10}만` : v.toLocaleString('ko-KR'))

/** 최근 6개월 막대. 이번 달만 분홍 스티커 면 */
export function SalesChart({ data, className }: SalesChartProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('earnings')
  const pick = (d: MonthlyData) => (viewMode === 'earnings' ? d.earnings : d.sales)
  const maxValue = Math.max(...data.map(pick), 1)
  const total = data.reduce((sum, d) => sum + pick(d), 0)

  return (
    <div className={cn('rounded-[20px] border border-line bg-card p-5 shadow-paper md:p-6', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">월별</h2>
        <div className="flex gap-1.5">
          <Chip size="sm" selected={viewMode === 'earnings'} onClick={() => setViewMode('earnings')}>
            수익
          </Chip>
          <Chip size="sm" selected={viewMode === 'sales'} onClick={() => setViewMode('sales')}>
            판매 수
          </Chip>
        </div>
      </div>

      <div className="mt-5 flex h-44 items-end gap-2 sm:gap-3">
        {data.map((item, index) => {
          const value = pick(item)
          const current = index === data.length - 1
          return (
            <div key={item.month} className="flex h-full min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="text-[11px] font-semibold tabular-nums text-ink-faint">
                {value > 0 ? (viewMode === 'earnings' ? short(value) : value) : '-'}
              </span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className={cn(
                    'w-full rounded-t-[10px] border-[1.5px] border-b-0',
                    current ? 'border-outline bg-sticker-pink' : 'border-line bg-paper-sunk'
                  )}
                  style={{ height: `${Math.max((value / maxValue) * 100, 4)}%` }}
                />
              </div>
              <span className={cn('text-xs', current ? 'font-bold text-ink' : 'text-ink-faint')}>{item.label}</span>
            </div>
          )
        })}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
        <span className="text-ink-soft">6개월 합계</span>
        <span className="font-bold tabular-nums text-ink">
          {viewMode === 'earnings' ? formatCurrency(total) : `${total.toLocaleString('ko-KR')}건`}
        </span>
      </div>
    </div>
  )
}
