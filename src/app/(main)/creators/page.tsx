import type { Metadata } from 'next'
import CreatorList from '@/components/templates/CreatorList'
import { PageHeader, pageColumn } from '@/components/ui/page-header'

export const metadata: Metadata = {
  title: '작가',
  description: '페어리에 틀을 올린 작가들',
}

export default function CreatorsPage() {
  return (
    <div>
      <PageHeader title="작가" />
      <div className={`${pageColumn('wide')} pb-16 pt-6 md:pb-20 md:pt-8`}>
        <CreatorList />
      </div>
    </div>
  )
}
