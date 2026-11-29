'use client'

import type { ReactNode } from 'react'
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { Tag } from '@/components/ui/tag'
import { cn } from '@/lib/utils/cn'
import { formatCurrency, calculateGrowth, type CreatorStats } from '@/hooks/useCreatorEarnings'

const card = 'rounded-[20px] border border-line bg-card shadow-paper'

/** 숫자 칸 하나: 이름표 · 큰 숫자 · 꼬리 한 줄이 칸마다 같은 자리에 선다 */
function StatCell({ label, value, foot }: { label: string; value: string; foot: ReactNode }) {
  return (
    <div className={cn(card, 'flex min-w-0 flex-col p-4 md:p-5')}>
      <span className="text-sm font-semibold text-ink-soft">{label}</span>
      <span className="mt-2 truncate text-lg font-extrabold leading-tight tabular-nums text-ink sm:text-[22px] md:text-2xl">
        {value}
      </span>
      <span className="mt-auto truncate pt-1.5 text-xs tabular-nums text-ink-faint">{foot}</span>
    </div>
  )
}

function Growth({ value }: { value: number }) {
  if (value === 0) return <>지난달과 같아요</>
  const up = value > 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={cn('inline-flex items-center gap-0.5 font-semibold', up ? 'text-success-dark' : 'text-error-dark')}>
      <Icon className="size-3.5" aria-hidden="true" />
      지난달보다 {up ? '+' : ''}
      {value}%
    </span>
  )
}

interface EarningsCardProps {
  stats: CreatorStats
  className?: string
}

/** 숫자 요약 넷: 모바일 2열 · 데스크톱 4열, 같은 칸 높이 */
export function EarningsCard({ stats, className }: EarningsCardProps) {
  const growth = calculateGrowth(stats.thisMonthEarnings, stats.lastMonthEarnings)

  return (
    <div className={cn('grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4', className)}>
      <StatCell label="총 수익" value={formatCurrency(stats.totalEarnings)} foot="수수료 20% 뺀 값" />
      <StatCell label="이번 달" value={formatCurrency(stats.thisMonthEarnings)} foot={<Growth value={growth} />} />
      <StatCell label="정산 대기" value={formatCurrency(stats.pendingPayout)} foot="매월 15일 정산" />
      <StatCell
        label="총 판매"
        value={`${stats.totalSales.toLocaleString('ko-KR')}건`}
        foot={`이번 달 ${stats.thisMonthSales.toLocaleString('ko-KR')}건`}
      />
    </div>
  )
}

interface TopSellerCardProps {
  template: {
    id: string
    title: string
    sales: number
  } | null
  className?: string
}

/** 가장 많이 팔린 틀. 판매가 없으면 그리지 않는다 */
export function TopSellerCard({ template, className }: TopSellerCardProps) {
  if (!template) return null

  return (
    <div className={cn(card, 'flex min-w-0 flex-col p-5', className)}>
      <Tag variant="premium" className="self-start">베스트</Tag>
      <p className="mt-3 truncate text-lg font-bold text-ink">{template.title}</p>
      <p className="mt-auto pt-1 text-sm tabular-nums text-ink-soft">
        {template.sales.toLocaleString('ko-KR')}건 판매
      </p>
    </div>
  )
}
