'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// 가격 유형
export type PricingType = 'free' | 'credit' | 'paid'

// 구매 상태
export type PurchaseStatus = 'pending' | 'completed' | 'failed' | 'refunded' | 'cancelled'

// 구매 기록
export interface Purchase {
  id: string
  templateId: string
  templateTitle: string
  templatePreview: string
  creatorId: string
  creatorName: string
  amount: number
  pricingType: PricingType
  status: PurchaseStatus
  purchasedAt: string
}

// 판매 기록 (크리에이터용)
export interface Sale {
  id: string
  templateId: string
  templateTitle: string
  buyerId: string
  buyerName: string
  amount: number
  commission: number // 플랫폼 수수료 (20%)
  netAmount: number // 실수령액
  soldAt: string
}

// 정산 요청
export interface PayoutRequest {
  id: string
  amount: number
  status: 'pending' | 'processing' | 'completed' | 'rejected'
  requestedAt: string
  processedAt: string | null
  bankInfo: {
    bankName: string
    accountNumber: string
    accountHolder: string
  }
}

// 크리에이터 수익 요약
export interface EarningsSummary {
  totalEarnings: number
  pendingPayout: number
  thisMonthEarnings: number
  totalSales: number
  thisMonthSales: number
}

// 스토어 상태
interface MarketplaceState {
  // 구매 내역
  purchases: Purchase[]

  // 판매 내역 (크리에이터)
  sales: Sale[]

  // 정산 요청 내역
  payoutRequests: PayoutRequest[]

  // 수익 요약
  earnings: EarningsSummary

  // 액션 - 구매
  purchaseTemplate: (template: {
    id: string
    title: string
    preview: string
    creatorId: string
    creatorName: string
    price: number
    pricingType: PricingType
  }) => Purchase
  hasPurchased: (templateId: string) => boolean
  getPurchasesByTemplate: (templateId: string) => Purchase | undefined

  // 액션 - 판매 (크리에이터)
  getSalesByTemplate: (templateId: string) => Sale[]

  // 액션 - 정산
  requestPayout: (amount: number, bankInfo: PayoutRequest['bankInfo']) => PayoutRequest

  // 액션 - 통계
  getEarningsSummary: () => EarningsSummary
  getMonthlySalesData: () => { month: string; sales: number; earnings: number }[]

  // 초기화
  reset: () => void
}

// 플랫폼 수수료율 (20%)
export const COMMISSION_RATE = 0.2

// 초기 상태
const initialState = {
  purchases: [] as Purchase[],
  sales: [] as Sale[],
  payoutRequests: [] as PayoutRequest[],
  earnings: {
    totalEarnings: 0,
    pendingPayout: 0,
    thisMonthEarnings: 0,
    totalSales: 0,
    thisMonthSales: 0,
  },
}

export const useMarketplaceStore = create<MarketplaceState>()(
  persist(
    (set, get) => ({
      ...initialState,
      sales: [],

      purchaseTemplate: (template) => {
        const purchase: Purchase = {
          id: `purchase-${Date.now()}`,
          templateId: template.id,
          templateTitle: template.title,
          templatePreview: template.preview,
          creatorId: template.creatorId,
          creatorName: template.creatorName,
          amount: template.price,
          pricingType: template.pricingType,
          status: 'completed', // 데모에서는 바로 완료
          purchasedAt: new Date().toISOString(),
        }

        set((state) => ({
          purchases: [purchase, ...state.purchases],
        }))

        return purchase
      },

      hasPurchased: (templateId) => {
        const { purchases } = get()
        return purchases.some(
          (p) => p.templateId === templateId && p.status === 'completed'
        )
      },

      getPurchasesByTemplate: (templateId) => {
        const { purchases } = get()
        return purchases.find(
          (p) => p.templateId === templateId && p.status === 'completed'
        )
      },

      // recordSale 은 dead code 로 제거(2026-07-18) — 실판매 기록은 서버 원장(purchases)이 정본.

      getSalesByTemplate: (templateId) => {
        const { sales } = get()
        return sales.filter((s) => s.templateId === templateId)
      },

      requestPayout: (amount, bankInfo) => {
        const request: PayoutRequest = {
          id: `payout-${Date.now()}`,
          amount,
          status: 'pending',
          requestedAt: new Date().toISOString(),
          processedAt: null,
          bankInfo,
        }

        set((state) => ({
          payoutRequests: [request, ...state.payoutRequests],
          earnings: {
            ...state.earnings,
            pendingPayout: Math.max(0, state.earnings.pendingPayout - amount),
          },
        }))

        return request
      },

      getEarningsSummary: () => {
        const { sales } = get()
        const now = new Date()
        const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

        const thisMonthSales = sales.filter((s) => s.soldAt.startsWith(thisMonth))
        const thisMonthEarnings = thisMonthSales.reduce((sum, s) => sum + s.netAmount, 0)
        const totalEarnings = sales.reduce((sum, s) => sum + s.netAmount, 0)

        return {
          totalEarnings,
          pendingPayout: totalEarnings,
          thisMonthEarnings,
          totalSales: sales.length,
          thisMonthSales: thisMonthSales.length,
        }
      },

      getMonthlySalesData: () => {
        const { sales } = get()
        const now = new Date()
        const monthlyData: Record<string, { sales: number; earnings: number }> = {}

        // 최근 6개월 초기화
        for (let i = 0; i < 6; i++) {
          const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
          const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
          monthlyData[key] = { sales: 0, earnings: 0 }
        }

        // 판매 데이터 집계
        sales.forEach((sale) => {
          const month = sale.soldAt.slice(0, 7)
          if (monthlyData[month]) {
            monthlyData[month].sales += 1
            monthlyData[month].earnings += sale.netAmount
          }
        })

        // 배열로 변환 (오래된 순)
        return Object.entries(monthlyData)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, data]) => ({
            month,
            ...data,
          }))
      },

      reset: () => {
        set(initialState)
      },
    }),
    {
      name: 'pairy-marketplace',
      // TOP50 #15 · 스키마 변경 시 여기서 버전 올리고 migrate 로 변환 (v0=버전 표기 이전 데이터)
      version: 1,
      migrate: (persistedState) => persistedState,
      // 보안: 민감한 계좌 정보(bankInfo)는 저장하지 않음
      partialize: (state) => ({
        purchases: state.purchases,
        sales: state.sales,
        // payoutRequests에서 bankInfo 제거하여 저장
        payoutRequests: state.payoutRequests.map(req => ({
          ...req,
          bankInfo: { bankName: '', accountNumber: '', accountHolder: '' }, // 마스킹 처리
        })),
      }),
      // 예전 판이 지어 넣은 판매(demo-sale-*)는 걷어 낸다. 지어낸 매출은 만들지 않는다(C-4).
      onRehydrateStorage: () => (state) => {
        if (state) state.sales = state.sales.filter((s) => !s.id.startsWith('demo-sale-'))
      },
    }
  )
)

// 편의 훅들
export function usePurchases() {
  return useMarketplaceStore((state) => state.purchases)
}

export function useHasPurchased(templateId: string) {
  return useMarketplaceStore((state) => state.hasPurchased(templateId))
}

export function useSales() {
  return useMarketplaceStore((state) => state.sales)
}

export function useEarnings() {
  return useMarketplaceStore((state) => state.getEarningsSummary())
}

export function useMonthlySales() {
  return useMarketplaceStore((state) => state.getMonthlySalesData())
}
