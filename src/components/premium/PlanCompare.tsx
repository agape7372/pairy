'use client'

import type { ReactNode } from 'react'
import { PRICING, TIER_LIMITS } from '@/stores/subscriptionStore'
import { cn } from '@/lib/utils/cn'

const count = (n: number, unit: string) => (n === Infinity ? '무제한' : `${n}${unit}`)
const yes = (b: boolean) => (b ? '가능' : '안 됨')

type Tier = 'free' | 'premium'

// 종이를 붙든 테이프(양 끝 톱니) — 로그인 카드 · 홈 시연과 같은 꼴
const TORN =
  'polygon(0 0,100% 0,calc(100% - 4px) 25%,100% 50%,calc(100% - 4px) 75%,100% 100%,0 100%,4px 75%,0 50%,4px 25%)'

/** 비교 줄 — 값은 모두 스토어 정본(TIER_LIMITS · PRICING)에서 */
const PLAN_ROWS: { label: string; value: (t: Tier) => string }[] = [
  { label: '내보내기', value: (t) => count(TIER_LIMITS[t].exportsPerMonth, '회/월') },
  { label: '자료 내려받기', value: (t) => count(TIER_LIMITS[t].downloadsPerMonth, '회/월') },
  { label: '워터마크', value: (t) => (TIER_LIMITS[t].hasWatermark ? '있음' : '없음') },
  { label: '고해상도 저장', value: (t) => yes(TIER_LIMITS[t].canExportHighRes) },
]

const PREMIUM_PRICE = PRICING.premium.monthly

/** 원 단위 가격 글 */
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`

export interface PlanCardProps {
  tier: Tier
  /** 맨 아래 단추 자리(두 칸이 같은 바닥선에 선다) */
  action: ReactNode
  /** 모달용 축약판: 줄 수를 줄인다 */
  rows?: number
  className?: string
}

/**
 * 요금 한 칸. 두 칸을 나란히 두면 줄 구성 · 높이가 같아 값이 같은 줄에 선다.
 * 프리미엄 칸이 주인공: 먹 외곽선 + 스티커 턱 + 테이프 한 조각. 색 면은 깔지 않는다(파스텔 위 글씨 없음).
 */
export function PlanCard({ tier, action, rows = PLAN_ROWS.length, className }: PlanCardProps) {
  const premium = tier === 'premium'
  return (
    <div
      className={cn(
        'relative flex h-full min-w-0 flex-col rounded-[20px] border-2 bg-card p-4 md:p-6',
        premium ? 'border-outline shadow-sticker' : 'border-line',
        className
      )}
    >
      {premium && (
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-[-11px] h-5 w-[68px] -translate-x-1/2"
          style={{ background: 'color-mix(in srgb, var(--sticker-butter) 85%, transparent)', clipPath: TORN }}
        />
      )}
      <h3 className="flex items-center gap-2 text-[15px] font-bold text-ink">
        <span
          aria-hidden="true"
          className={cn('size-2.5 shrink-0 rounded-full border border-outline', premium ? 'bg-sticker-pink' : 'bg-paper-sunk')}
        />
        {premium ? '프리미엄' : '무료'}
      </h3>
      {/* 「/월」은 숫자와 같은 바닥선(items-baseline) */}
      <p className={cn('mt-2 flex h-8 items-baseline gap-1 text-ink', rows === PLAN_ROWS.length && 'md:h-10')}>
        <span
          className={cn(
            'font-display leading-none tracking-[-0.01em]',
            // 모달 축약판은 칸이 좁아 한 단계 작게(360px 에서 넘치지 않게)
            rows === PLAN_ROWS.length ? 'text-[26px] md:text-[34px]' : 'text-[22px] sm:text-[26px]'
          )}
        >
          {premium ? won(PREMIUM_PRICE) : '0원'}
        </span>
        {premium && <span className="text-sm font-bold leading-none text-ink-soft">/월</span>}
      </p>
      <dl className="mt-4 flex-1 divide-y divide-line border-t border-line">
        {PLAN_ROWS.slice(0, rows).map((row) => (
          <div key={row.label} className="flex flex-col gap-0.5 py-2.5 md:flex-row md:items-center md:justify-between md:gap-3">
            <dt className="text-xs font-medium text-ink-faint md:text-sm">{row.label}</dt>
            <dd className="text-sm font-bold text-ink md:text-[15px]">{row.value(tier)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">{action}</div>
    </div>
  )
}
