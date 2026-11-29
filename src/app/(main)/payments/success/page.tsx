'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button, PairDots, Sparkle } from '@/components/ui'
import { PaperCard } from '@/components/auth/PaperCard'
import { PaymentProblem } from '@/components/premium/PaymentProblem'
import { authHeaders } from '@/lib/auth/session'

type State =
  | { kind: 'confirming' }
  | { kind: 'success'; purchase: 'subscription' | 'template'; dest: string }
  | { kind: 'error'; message: string }

function SuccessInner() {
  const params = useSearchParams()
  const router = useRouter()
  const [state, setState] = useState<State>({ kind: 'confirming' })

  useEffect(() => {
    const paymentKey = params.get('paymentKey')
    const orderId = params.get('orderId')
    const amount = params.get('amount')

    let cancelled = false
    ;(async () => {
      if (!paymentKey || !orderId || !amount) {
        setState({ kind: 'error', message: '결제 정보가 올바르지 않아요.' })
        return
      }
      try {
        // 세션은 localStorage 라 쿠키로 안 간다 — 토큰을 헤더로 보내야 401 이 안 난다
        const res = await fetch('/api/payments/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(await authHeaders()) },
          body: JSON.stringify({ paymentKey, orderId, amount: Number(amount) }),
        })
        const data = await res.json().catch(() => ({}))
        if (cancelled) return
        if (res.ok) {
          const purchase: 'subscription' | 'template' =
            data.kind === 'template' ? 'template' : 'subscription'
          // 단건구매는 산 틀로, 구독은 마이페이지로
          const dest = purchase === 'template' && data.templateId
            ? `/templates/${data.templateId}`
            : '/my/subscription'
          setState({ kind: 'success', purchase, dest })
          setTimeout(() => router.replace(dest), 2000)
        } else {
          // 원인 문구(data.error)는 화면에 붙이지 않는다
          setState({ kind: 'error', message: '결제를 완료하지 못했어요' })
        }
      } catch {
        if (!cancelled) setState({ kind: 'error', message: '결제를 완료하지 못했어요' })
      }
    })()

    return () => { cancelled = true }
  }, [params, router])

  if (state.kind === 'confirming') {
    return (
      <PaperCard>
        <div className="flex flex-col items-center py-4 text-center">
          <PairDots size="lg" label="결제 확인 중" />
          <h1 className="mt-5 text-lg font-bold text-ink">결제 확인 중</h1>
        </div>
      </PaperCard>
    )
  }

  if (state.kind === 'success') {
    return (
      <PaperCard>
        <div className="flex flex-col items-center text-center">
          <Sparkle size={44} />
          <h1 className="mt-4 font-display text-[26px] leading-tight text-ink">
            {state.purchase === 'template' ? '구매했어요' : '프리미엄 시작'}
          </h1>
        </div>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href={state.dest}>{state.purchase === 'template' ? '틀 보기' : '내 구독'}</Link>
        </Button>
      </PaperCard>
    )
  }

  return <PaymentProblem title={state.message} />
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaperCard><div className="flex justify-center py-10"><PairDots size="lg" /></div></PaperCard>}>
      <SuccessInner />
    </Suspense>
  )
}
