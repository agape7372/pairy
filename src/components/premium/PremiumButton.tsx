'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { useUser } from '@/hooks/useUser'
import { useSubscriptionStore } from '@/stores/subscriptionStore'
import { useSubscriptionCheckout } from '@/hooks/useSubscriptionCheckout'

/**
 * 프리미엄 칸 단추 하나(채운 분홍 「프리미엄 시작」): 계정 없음 · 둘러보기 계정 → 로그인 뒤 /premium 으로 돌아옴,
 * 이미 프리미엄 → 「쓰는 중」, 그 밖 → 결제(Toss).
 * 결제 시작이 실패하면 반드시 토스트로 알린다(「눌렀는데 무반응」 방지, 2026-07-19 실사고).
 */
export function PremiumButton({ onStart, className }: { onStart?: () => void; className?: string }) {
  const { user, isAnonymous, isLoading } = useUser()
  const tier = useSubscriptionStore((s) => s.subscription.tier)
  const { startCheckout, isStarting } = useSubscriptionCheckout()
  const toast = useToast()
  const router = useRouter()

  if (isLoading) {
    return <Button variant="primary" className={className} isLoading disabled>{' '}</Button>
  }

  if (!user || isAnonymous) {
    return (
      <Button asChild variant="primary" className={className}>
        <Link href="/login?redirectTo=%2Fpremium">프리미엄 시작</Link>
      </Button>
    )
  }

  if (tier === 'premium') {
    return (
      <Button variant="secondary" className={className} disabled>
        쓰는 중
      </Button>
    )
  }

  const start = async () => {
    onStart?.()
    const failMessage = await startCheckout()
    if (!failMessage) return
    if (failMessage.includes('로그인')) router.push('/login?redirectTo=%2Fpremium')
    else toast.error(failMessage)
  }

  return (
    <Button variant="primary" className={className} isLoading={isStarting} onClick={() => void start()}>
      프리미엄 시작
    </Button>
  )
}
