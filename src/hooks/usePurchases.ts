'use client'

/**
 * 내 구매 내역 — purchases(buyer_id = 나, 끝난 결제) + 틀 제목 · 미리보기 · 작가 이름.
 * Supabase 설정이 없으면(브라우저 모드) 빈 배열.
 */

import { useEffect, useState } from 'react'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { useUser } from '@/hooks/useUser'
import type { PricingType } from '@/stores/marketplaceStore'

export interface MyPurchase {
  id: string
  templateId: string
  templateTitle: string
  templatePreview: string | null
  creatorName: string | null
  amount: number
  pricingType: PricingType
  purchasedAt: string
}

interface PurchaseRow {
  id: string
  template_id: string
  amount: number
  created_at: string
  template: {
    title: string
    preview_url: string | null
    pricing_type: PricingType
    creator: { display_name: string | null } | null
  } | null
}

export function usePurchases() {
  const { user, isLoading: userLoading } = useUser()
  const userId = user?.id ?? null
  const [purchases, setPurchases] = useState<MyPurchase[]>([])
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured())
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    if (!isSupabaseConfigured()) return
    if (userLoading) return
    let cancelled = false
    ;(async () => {
      if (!userId) {
        setPurchases([])
        setIsLoading(false)
        return
      }
      setIsLoading(true)
      const { data, error: fetchError } = await createClient()
        .from('purchases')
        .select(
          'id, template_id, amount, created_at, template:templates(title, preview_url, pricing_type, creator:profiles!templates_creator_id_fkey(display_name))'
        )
        .eq('buyer_id', userId)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
      if (cancelled) return
      if (fetchError) {
        setError(fetchError as unknown as Error)
      } else {
        setError(null)
        setPurchases(
          ((data || []) as unknown as PurchaseRow[])
            .filter((row) => row.template && row.template_id)
            .map((row) => ({
              id: row.id,
              templateId: row.template_id,
              templateTitle: row.template!.title,
              templatePreview: row.template!.preview_url,
              creatorName: row.template!.creator?.display_name ?? null,
              amount: row.amount,
              pricingType: row.template!.pricing_type,
              purchasedAt: row.created_at,
            }))
        )
      }
      setIsLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [userId, userLoading])

  return { purchases, isLoading, error }
}
