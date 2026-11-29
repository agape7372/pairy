'use client'

/** 구독: 지금 상태 + 이번 달 사용량 + /premium 단추. 가격 · 혜택 표는 /premium 이 맡는다 */

import Link from 'next/link'
import { Button } from '@/components/ui'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { PAPER_CARD } from '@/components/my/field'
import { useSubscriptionStore, TIER_LIMITS, type SubscriptionTier } from '@/stores/subscriptionStore'

const TIER_NAME: Record<SubscriptionTier, string> = {
  free: '무료',
  premium: '프리미엄',
  duo: '듀오',
  creator: '작가',
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function SubscriptionPage() {
  const { subscription, usage } = useSubscriptionStore()
  const limits = TIER_LIMITS[subscription.tier]
  const paid = subscription.tier !== 'free'

  const meters = [
    { label: '내보내기', used: usage.exportsThisMonth, max: limits.exportsPerMonth },
    { label: '자료 내려받기', used: usage.downloadsThisMonth, max: limits.downloadsPerMonth },
  ]

  return (
    <div className="max-w-[720px]">
      <MyPageHeader title="구독" />

      <section className={PAPER_CARD} aria-label="지금 구독">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink-soft">지금</p>
            <p className="mt-1 font-display text-[28px] leading-tight text-ink">{TIER_NAME[subscription.tier]}</p>
          </div>
          <Button asChild size="sm" variant={paid ? 'secondary' : 'primary'}>
            <Link href="/premium">{paid ? '연장' : '프리미엄 보기'}</Link>
          </Button>
        </div>
        {paid && (
          <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-line pt-4 text-sm">
            <dt className="text-ink-soft">{subscription.isTrialActive ? '체험 끝나는 날' : '이용 끝나는 날'}</dt>
            <dd className="text-right font-semibold tabular-nums text-ink">
              {formatDate(subscription.isTrialActive ? subscription.trialEndDate : subscription.endDate)}
            </dd>
            <dt className="text-ink-soft">자동 결제</dt>
            <dd className="text-right font-semibold text-ink">없음</dd>
          </dl>
        )}
      </section>

      <h2 className="mb-3 mt-8 text-sm font-bold text-ink-soft">이번 달</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {meters.map((m) => {
          const unlimited = m.max === Infinity
          const ratio = unlimited ? 0 : Math.min(1, m.used / m.max)
          return (
            <li key={m.label} className="rounded-[20px] border border-line bg-card p-4">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-bold text-ink">{m.label}</span>
                <span className="text-sm font-semibold tabular-nums text-ink-soft">
                  {unlimited ? '무제한' : `${m.used} / ${m.max}`}
                </span>
              </div>
              <div
                className="mt-3 h-2.5 overflow-hidden rounded-full border border-line bg-paper-sunk"
                role="meter"
                aria-label={m.label}
                aria-valuemin={0}
                aria-valuemax={unlimited ? 1 : m.max}
                aria-valuenow={unlimited ? 0 : m.used}
              >
                {!unlimited && (
                  <div
                    className={ratio >= 1 ? 'h-full bg-error' : 'h-full bg-sticker-pink'}
                    style={{ width: `${ratio * 100}%` }}
                  />
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
