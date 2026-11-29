import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { SectionHeading } from '@/components/ui/section-heading'
import { PageHeader, pageColumn } from '@/components/ui/page-header'
import { PlanCard } from '@/components/premium/PlanCompare'
import { PremiumButton } from '@/components/premium/PremiumButton'

// 묻는 것 — 지금 판의 답을 옮겨 적는다(결제 수단은 코드가 여는 카드 결제창 그대로)
const FAQS = [
  { q: '해지', a: '언제든 해지할 수 있어요. 해지해도 남은 기간은 그대로 써요.' },
  { q: '결제 수단', a: '카드로 결제해요.' },
  { q: '환불', a: '결제 후 7일 안에, 쓰지 않았다면 전액 환불해요.' },
]

/** 프리미엄 — 무료 / 프리미엄 두 칸 비교(같은 높이 · 같은 줄). 제목 · 두 칸 · 묻는 것이 같은 폭의 가운데 단. 값은 스토어 정본에서 */
export default function PremiumPage() {
  return (
    <div className="animate-paper-in">
      <PageHeader id="premium-title" title="프리미엄" width="mid" />

      <section aria-label="요금 비교" className={`${pageColumn('mid')} pb-10 pt-10 md:pb-14 md:pt-14`}>
        <div className="grid grid-cols-2 items-stretch gap-2 sm:gap-4 md:gap-6">
          <PlanCard
            tier="free"
            action={
              <Button asChild variant="outline" className="w-full">
                <Link href="/editor/new">틀 채우기</Link>
              </Button>
            }
          />
          <PlanCard tier="premium" action={<PremiumButton className="w-full" />} />
        </div>
      </section>

      <section aria-labelledby="faq-title" className="border-t border-line bg-paper-sunk">
        <div className={`${pageColumn('mid')} py-10 md:py-14`}>
          <SectionHeading id="faq-title" title="묻는 것" />
          <dl className="mt-6 divide-y divide-line rounded-[20px] border border-line bg-card px-5 shadow-paper md:px-6">
            {FAQS.map((f) => (
              <div key={f.q} className="flex flex-col gap-1 py-4 md:flex-row md:gap-6">
                <dt className="shrink-0 text-[15px] font-bold text-ink md:w-28">{f.q}</dt>
                <dd className="text-[15px] text-ink-soft">{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  )
}
