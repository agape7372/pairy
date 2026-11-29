import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PaperCard } from '@/components/auth/PaperCard'

/** 결제 실패 · 확정 실패가 함께 쓰는 카드: 한 줄 + 「다시 시도」 */
export function PaymentProblem({ title, message }: { title: string; message?: string }) {
  return (
    <PaperCard>
      <div className="flex flex-col items-center text-center">
        <AlertCircle className="size-10 text-error-dark" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-bold text-ink">{title}</h1>
        {message && <p className="mt-1 text-sm text-ink-soft">{message}</p>}
      </div>
      <Button asChild size="lg" className="mt-6 w-full">
        <Link href="/premium">다시 시도</Link>
      </Button>
    </PaperCard>
  )
}
