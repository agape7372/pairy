'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { StatusBlock } from '@/components/docs/StatusBlock'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Error boundary caught:', error)
  }, [error])

  return (
    <StatusBlock
      title="문제가 생겼어요"
      action={
        <>
          <Button size="lg" onClick={reset}>
            다시 시도
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">홈으로</Link>
          </Button>
        </>
      }
    />
  )
}
