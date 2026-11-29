import type { Metadata } from 'next'
import { CreamHome } from '@/components/lab/cream/CreamHome'
import { READY_GATE } from '@/components/lab/cream/font'

export const metadata: Metadata = {
  title: '딸기 크림 요정 시안',
  robots: { index: false, follow: false },
}

export default function CreamLabPage() {
  return (
    <>
      <CreamHome />
      <script dangerouslySetInnerHTML={{ __html: READY_GATE }} />
    </>
  )
}
