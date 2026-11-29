import type { Metadata } from 'next'
import { Gaegu, Gowun_Batang } from 'next/font/google'
import { StoryHome } from '@/components/lab/story/StoryHome'

// 시안 「요정 그림책」 — 제목은 고운바탕(그림책 활자), 주석은 개구(손글씨)
const batang = Gowun_Batang({ weight: ['400', '700'], preload: false, display: 'swap', variable: '--sb-serif' })
const gaegu = Gaegu({ weight: ['400', '700'], preload: false, display: 'swap', variable: '--sb-hand' })

export const metadata: Metadata = {
  title: '시안 · 요정 그림책',
  robots: { index: false, follow: false },
}

export default function StoryLabPage() {
  return <StoryHome fontClass={`${batang.variable} ${gaegu.variable}`} />
}
