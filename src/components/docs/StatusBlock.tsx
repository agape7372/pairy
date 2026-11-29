import type { ReactNode } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/ui/logo'
import { PaperCard } from '@/components/auth/PaperCard'
import { EmptyPairArt } from './AboutArt'

/**
 * 404 · 오류 화면: 종이 카드(로그인 · 결제 결과와 같은 꼴) 안에 빈 두 칸 그림 + 한 줄 + 단추.
 * 루트에서 그려져 머리 · 꼬리가 없으니 위에 로고(홈 링크)를 둔다.
 */
export function StatusBlock({ title, action, code }: { title: string; action: ReactNode; code?: string }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <div className="mx-auto w-full max-w-[1120px] px-4 py-4 md:px-8">
        <Link href="/" aria-label="홈" className="inline-flex min-h-11 items-center">
          <Logo size={26} />
        </Link>
      </div>
      <PaperCard wrapperClassName="min-h-0 flex-1 pb-20 md:min-h-0">
        <div className="flex flex-col items-center text-center">
          <EmptyPairArt className="h-auto w-[160px] md:w-[180px]" />
          {code && <p className="mt-4 font-display text-lg leading-none text-ink-faint">{code}</p>}
          <h1 className="mt-3 text-xl font-bold text-ink md:text-2xl">{title}</h1>
          <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>
        </div>
      </PaperCard>
    </div>
  )
}
