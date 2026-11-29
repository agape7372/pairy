'use client'

import Link from 'next/link'
import { Button, EmptyState, Skeleton } from '@/components/ui'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { PaperThumb } from '@/components/my/PaperThumb'
import { usePurchases } from '@/hooks/usePurchases'
import { formatPrice } from '@/hooks/usePurchase'
import { formatTimeAgo } from '@/lib/utils/editorUtils'

export default function PurchasesPage() {
  const { purchases, isLoading, error } = usePurchases()

  return (
    <>
      <MyPageHeader title="구매 내역" count={purchases.length} />

      {isLoading ? (
        <div className="space-y-3" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[124px] rounded-[20px]" />
          ))}
        </div>
      ) : error && purchases.length === 0 ? (
        <EmptyState title="불러오지 못했어요" />
      ) : purchases.length === 0 ? (
        <EmptyState variant="purchases" title="구매한 틀이 없어요" actionLabel="틀 둘러보기" actionHref="/templates" />
      ) : (
        <ul className="space-y-3">
          {purchases.map((purchase) => (
            <li
              key={purchase.id}
              className="flex items-center gap-3 rounded-[20px] border border-line bg-card p-3 shadow-paper md:gap-4"
            >
              <PaperThumb src={purchase.templatePreview} className="w-20 shrink-0 rounded-[14px]" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-ink">{purchase.templateTitle}</p>
                <p className="mt-0.5 truncate text-sm text-ink-soft">{purchase.creatorName}</p>
                <p className="mt-0.5 text-xs text-ink-faint">{formatTimeAgo(purchase.purchasedAt)}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <span className="font-bold tabular-nums text-ink">
                  {formatPrice(purchase.amount, purchase.pricingType)}
                </span>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/templates/${purchase.templateId}`}>열기</Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
