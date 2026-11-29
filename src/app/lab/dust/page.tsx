import type { Metadata } from 'next'
import { DustHome } from '@/components/lab/dust/DustHome'

export const metadata: Metadata = {
  title: '시안 · 요정 가루',
  robots: { index: false, follow: false },
}

export default function DustLabPage() {
  return <DustHome />
}
