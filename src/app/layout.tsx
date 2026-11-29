import type { Metadata, Viewport } from 'next'
import { Bagel_Fat_One } from 'next/font/google'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './globals.css'
import { Providers } from '@/components/providers/Providers'
import { SITE_URL } from '@/lib/constants'

// 기본 URL — env(NEXT_PUBLIC_SITE_URL) > Vercel 프로덕션 도메인 > 로컬 (constants 단일 규칙)
const siteUrl = SITE_URL

// 제목 글꼴(히어로 · 구역 제목 · 로고). 한글 포함이라 커서 미리 받지 않는다.
const bagel = Bagel_Fat_One({
  weight: '400',
  preload: false,
  display: 'swap',
  variable: '--font-bagel',
})

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFF8F1' },
    { media: '(prefers-color-scheme: dark)', color: '#1F191C' },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'pairy - 자캐 페어틀 같이 채우기',
    template: '%s | pairy',
  },
  description: '자캐 페어틀을 웹에서 같이 채워요',
  keywords: ['페어틀', '자캐', '커플틀', '관계도', '같이 채우기', 'OC', '자작캐릭터', '프로필 카드', '친구틀', '베프틀'],
  authors: [{ name: 'pairy' }],
  creator: 'pairy',
  publisher: 'pairy',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: siteUrl,
    siteName: 'pairy',
    title: 'pairy - 자캐 페어틀 같이 채우기',
    description: '자캐 페어틀을 웹에서 같이 채워요',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'pairy - 자캐 페어틀 같이 채우기',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'pairy - 자캐 페어틀 같이 채우기',
    description: '자캐 페어틀을 웹에서 같이 채워요',
    images: ['/og-image.png'],
    creator: '@pairy_app',
  },
  alternates: {
    canonical: siteUrl,
  },
  category: 'technology',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ko" className={bagel.variable} suppressHydrationWarning>
      <head>
        {/* anti-FOUC: 첫 페인트 전에 저장된/시스템 테마를 <html> 에 적용 (themeStore 와 키/로직 일치) */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var m='system';var raw=localStorage.getItem('pairy-theme');if(raw){var p=JSON.parse(raw);m=(p&&p.state&&p.state.mode)||'system'}var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.setAttribute('data-theme',d?'dark':'light')}catch(e){}})()",
          }}
        />
        {/* Content Security Policy - XSS 방지.
            connect-src 의 blob: · data: 는 에디터가 올린 그림을 저장본으로 바꿀 때 fetch 로 읽어서 필요하다(없으면 저장이 실패한다) */}
        <meta
          httpEquiv="Content-Security-Policy"
          content="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.tosspayments.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' https: data: blob:; connect-src 'self' blob: data: https://*.supabase.co wss://*.supabase.co https://fonts.googleapis.com https://fonts.gstatic.com https://api.tosspayments.com https://*.tosspayments.com; frame-src https://*.tosspayments.com; frame-ancestors 'none';"
        />
        {/* 추가 보안 헤더 (meta tag로 설정 가능한 것들) */}
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />

        {/* Google Fonts - 한글 폰트 */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Nanum+Gothic:wght@400;700&family=Nanum+Myeongjo:wght@400;700&family=Jua&family=Gaegu&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col antialiased font-sans bg-paper text-ink">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
