import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '프리미엄',
  description: '워터마크 없음 · 무제한 내보내기 · 고해상도',
  keywords: ['페어리 프리미엄', '구독', '워터마크 제거', '고해상도'],
  openGraph: {
    title: '프리미엄 | pairy',
    description: '워터마크 없음 · 무제한 내보내기 · 고해상도',
  },
}

export default function PremiumLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
