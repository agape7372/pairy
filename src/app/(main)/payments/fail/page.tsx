import { PaymentProblem } from '@/components/premium/PaymentProblem'

// 결제창이 보낸 원인 문구(?message=)는 붙이지 않는다 — 제목 한 줄 + 「다시 시도」
export default function PaymentFailPage() {
  return <PaymentProblem title="결제가 완료되지 않았어요" />
}
