import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '틀',
  description: '커플틀 · 친구틀 · OC 프로필 등 페어틀 모음',
  keywords: ['페어틀', '커플틀', '친구틀', '관계도', 'OC 프로필', '자캐 틀'],
  openGraph: {
    title: '틀 | pairy',
    description: '커플틀 · 친구틀 · OC 프로필 등 페어틀 모음',
  },
}

export default function TemplatesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
