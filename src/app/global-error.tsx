'use client'

import { useEffect } from 'react'
import './globals.css'
import { Button } from '@/components/ui/button'
import { StatusBlock } from '@/components/docs/StatusBlock'

// 루트 레이아웃까지 깨졌을 때 — 레이아웃을 대신하므로 html · body · 전역 CSS 를 스스로 갖는다
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Global error boundary caught:', error)
  }, [error])

  return (
    <html lang="ko">
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        <StatusBlock
          title="문제가 생겼어요"
          action={
            <Button size="lg" onClick={reset}>
              다시 시도
            </Button>
          }
        />
      </body>
    </html>
  )
}
