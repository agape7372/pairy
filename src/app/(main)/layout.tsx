import { Header, Footer, BottomTabs } from '@/components/layout'

// 메인 레이아웃 — 머리 · 본문 · 꼬리 + 모바일 아래 탭(DESIGN §4 전역)
export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-full focus:border-2 focus:border-outline focus:bg-sticker-butter focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-on-sticker"
      >
        본문으로 건너뛰기
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer />
      {/* 아래 탭(64px)이 꼬리를 가리지 않게 같은 높이만큼 비워 둔다 */}
      <div aria-hidden="true" className="h-[calc(64px+env(safe-area-inset-bottom))] md:hidden" />
      <BottomTabs />
    </>
  )
}
