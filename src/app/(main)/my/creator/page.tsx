'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Button, EmptyState, Skeleton, Tag } from '@/components/ui'
import { EarningsCard, TopSellerCard, SalesChart, PayoutRequestModal } from '@/components/marketplace'
import { MIN_PAYOUT } from '@/components/marketplace/PayoutRequestModal'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { useCreatorEarnings, formatCurrency } from '@/hooks/useCreatorEarnings'
import { useUser } from '@/hooks/useUser'
import { formatTimeAgo } from '@/lib/utils/editorUtils'
import type { PayoutRequest } from '@/stores/marketplaceStore'

const STATUS: Record<PayoutRequest['status'], { label: string; variant: 'new' | 'premium' | 'outline' | 'gray' }> = {
  completed: { label: '완료', variant: 'new' },
  pending: { label: '대기', variant: 'premium' },
  processing: { label: '처리 중', variant: 'outline' },
  rejected: { label: '거절', variant: 'gray' },
}

const card = 'rounded-[20px] border border-line bg-card shadow-paper'

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${card} p-5 md:p-6`}>
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

/** 왼쪽 글 · 오른쪽 금액(오른쪽 정렬, 같은 숫자 폭) 한 줄 */
function MoneyRow({ main, sub, amount, amountSub }: { main: ReactNode; sub: ReactNode; amount: string; amountSub?: string }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3">
      <div className="min-w-0">
        <div className="truncate font-semibold text-ink">{main}</div>
        <p className="mt-0.5 truncate text-xs text-ink-faint">{sub}</p>
      </div>
      <div className="text-right tabular-nums">
        <p className="font-bold text-ink">{amount}</p>
        {amountSub && <p className="mt-0.5 text-xs text-ink-faint">{amountSub}</p>}
      </div>
    </li>
  )
}

const uploadAction = (
  <Button asChild size="sm">
    <Link href="/templates/new">틀 올리기</Link>
  </Button>
)

export default function CreatorDashboardPage() {
  const { isCreator } = useUser()
  const { stats, monthlyData, recentSales, payoutRequests, requestPayout, isLoading } = useCreatorEarnings()
  const [showPayoutModal, setShowPayoutModal] = useState(false)

  if (!isCreator) {
    return (
      <>
        <MyPageHeader title="수익" />
        <EmptyState variant="templates" title="올린 틀이 없어요" actionLabel="틀 올리기" actionHref="/templates/new" />
      </>
    )
  }

  if (isLoading) {
    return (
      <>
        <MyPageHeader title="수익" action={uploadAction} />
        <div className="space-y-4 md:space-y-6" aria-hidden="true">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 rounded-[20px]" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-[20px]" />
        </div>
      </>
    )
  }

  const hasSales = stats.totalSales > 0

  return (
    <>
      <MyPageHeader title="수익" action={uploadAction} />

      <div className="space-y-4 md:space-y-6">
        <EarningsCard stats={stats} />

        <div className={hasSales ? 'grid gap-4 md:gap-6 lg:grid-cols-2' : undefined}>
          <section className={`${card} flex flex-wrap items-end justify-between gap-4 p-5`}>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ink-soft">정산 예정</h2>
              <p className="mt-1 text-[28px] font-extrabold leading-tight tabular-nums text-ink">
                {formatCurrency(stats.pendingPayout)}
              </p>
              <p className="mt-1 text-xs tabular-nums text-ink-faint">매월 15일 · {formatCurrency(MIN_PAYOUT)}부터</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={stats.pendingPayout < MIN_PAYOUT}
              onClick={() => setShowPayoutModal(true)}
            >
              정산 신청
            </Button>
          </section>
          <TopSellerCard template={stats.topSellingTemplate} />
        </div>

        {hasSales ? (
          <>
            <SalesChart data={monthlyData} />
            <Panel title="최근 판매">
              <ul className="divide-y divide-line">
                {recentSales.slice(0, 5).map((sale) => (
                  <MoneyRow
                    key={sale.id}
                    main={sale.templateTitle}
                    sub={`${sale.buyerName} · ${formatTimeAgo(sale.soldAt)}`}
                    amount={formatCurrency(sale.netAmount)}
                    amountSub={`수수료 −${formatCurrency(sale.commission)}`}
                  />
                ))}
              </ul>
            </Panel>
          </>
        ) : (
          <section className={card}>
            <EmptyState compact hideIllustration title="판매 내역이 없어요" />
          </section>
        )}

        <Panel title="정산 내역">
          {payoutRequests.length === 0 ? (
            <p className="py-3 text-sm text-ink-soft">정산 내역이 없어요</p>
          ) : (
            <ul className="divide-y divide-line">
              {payoutRequests.map((payout) => {
                const status = STATUS[payout.status]
                return (
                  <MoneyRow
                    key={payout.id}
                    main={<Tag variant={status.variant}>{status.label}</Tag>}
                    sub={formatTimeAgo(payout.requestedAt)}
                    amount={formatCurrency(payout.amount)}
                  />
                )
              })}
            </ul>
          )}
        </Panel>
      </div>

      <PayoutRequestModal
        isOpen={showPayoutModal}
        onClose={() => setShowPayoutModal(false)}
        availableAmount={stats.pendingPayout}
        onSubmit={requestPayout}
      />
    </>
  )
}
