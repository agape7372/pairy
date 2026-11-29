'use client'

import { useState } from 'react'
import { ShoppingCart, Download, Check } from 'lucide-react'
import { Button } from '@/components/ui'
import { usePurchase, formatPrice } from '@/hooks/usePurchase'
import { IS_DEMO_MODE } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/cn'
import type { PricingType } from '@/stores/marketplaceStore'

interface PurchaseButtonProps {
  template: {
    id: string
    title: string
    preview: string
    creatorId: string
    creatorName: string
    price: number
    pricingType: PricingType
  }
  onPurchaseComplete?: () => void
  onUseTemplate?: () => void
  size?: 'sm' | 'md' | 'lg'
  className?: string
  fullWidth?: boolean
}

export function PurchaseButton({
  template,
  onPurchaseComplete,
  onUseTemplate,
  size = 'md',
  className,
  fullWidth = false,
}: PurchaseButtonProps) {
  const { isPurchasing, hasPurchased, purchaseTemplate, error } = usePurchase(template)
  const [showSuccess, setShowSuccess] = useState(false)

  const handlePurchase = async () => {
    const result = await purchaseTemplate()
    if (result) {
      setShowSuccess(true)
      onPurchaseComplete?.()
      setTimeout(() => setShowSuccess(false), 2000)
    }
  }

  const handleUse = () => {
    onUseTemplate?.()
  }

  const wrap = cn('flex flex-col gap-2', fullWidth && 'w-full', className)
  const btn = cn(fullWidth && 'w-full')

  if (hasPurchased) {
    return (
      <div className={wrap}>
        <Button onClick={handleUse} size={size} className={btn}>
          <Download className="size-4" aria-hidden="true" />
          이 틀 사용하기
        </Button>
        <span className="flex items-center justify-center gap-1 text-xs text-ink-soft">
          <Check className="size-3.5 text-success-dark" aria-hidden="true" />
          구매 완료
        </span>
      </div>
    )
  }

  if (template.pricingType === 'free') {
    return (
      <Button onClick={handleUse} size={size} className={cn(btn, className)}>
        <Download className="size-4" aria-hidden="true" />
        무료로 사용하기
      </Button>
    )
  }

  if (showSuccess) {
    return (
      <Button variant="accent" size={size} className={cn(btn, className)} disabled>
        <Check className="size-4" aria-hidden="true" />
        구매 완료
      </Button>
    )
  }

  return (
    <div className={wrap}>
      <Button onClick={handlePurchase} size={size} isLoading={isPurchasing} className={btn}>
        {isPurchasing ? (
          '구매 중'
        ) : (
          <>
            <ShoppingCart className="size-4" aria-hidden="true" />
            <span className="tabular-nums">{formatPrice(template.price, template.pricingType)}에 구매하기</span>
          </>
        )}
      </Button>
      {error && <span className="text-center text-xs text-error-dark">{error}</span>}
      {IS_DEMO_MODE && <span className="text-center text-xs text-ink-faint">이 브라우저에만 저장돼요</span>}
    </div>
  )
}
