import Link from 'next/link'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { PageHeader, pageColumn } from '@/components/ui/page-header'
import { TwoCellsArt, TogetherArt, UploadArt } from '@/components/docs/AboutArt'

export const metadata = {
  title: '소개',
  description: '자캐 페어틀을 같이 채우는 곳',
}

const PARTS: { label: string; sub: string; art: ReactNode }[] = [
  { label: '두 칸', sub: 'A칸 · B칸에 자캐 하나씩', art: <TwoCellsArt /> },
  { label: '같이 채우기', sub: '초대 코드 하나로 한 장을', art: <TogetherArt /> },
  { label: '틀 올리기', sub: '만든 틀을 올려 나누기', art: <UploadArt /> },
]

/** 소개 — 콘셉트 세 칸. 칸 꼴은 홈 「쓰는 순서」와 같다(떨어진 옅은 선 카드 + 버터 번호) */
export default function AboutPage() {
  return (
    <div className="animate-paper-in">
      <PageHeader id="about-title" title="페어리" sub="자캐 페어틀을 둘이 같이 채워요" />

      <section aria-label="페어리 한 장" className={`${pageColumn('wide')} py-10 md:py-14`}>
        <ol className="grid gap-3 md:grid-cols-3 md:gap-6">
          {PARTS.map((p, i) => (
            <li
              key={p.label}
              className="flex items-center gap-4 rounded-[20px] border border-line bg-card p-3 shadow-paper md:flex-col md:items-stretch md:gap-0 md:p-4"
            >
              <div className="h-[72px] w-[116px] shrink-0 rounded-[14px] bg-paper-sunk md:h-36 md:w-full">{p.art}</div>
              <div className="flex min-w-0 items-center gap-3 md:mt-4 md:px-1">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-outline bg-sticker-butter font-display text-base leading-none text-on-sticker"
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-bold leading-snug text-ink md:text-base">{p.label}</span>
                  <span className="block text-[13px] leading-snug text-ink-soft">{p.sub}</span>
                </span>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex justify-center">
          <Button asChild size="lg">
            <Link href="/editor/new">틀 채우기</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
