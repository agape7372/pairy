'use client'

import { MyPageHeader } from '@/components/my/MyPageHeader'
import { SavedTemplates } from '@/components/my/SavedTemplates'
import { useBookmarks } from '@/hooks/useBookmarks'

/** 서재 = 북마크한 틀 격자. 폴더는 담을 칸(DB · 훅)이 없어 화면에 두지 않는다 */
export default function MyLibraryPage() {
  const { bookmarks, isLoading, error, refetch, removeBookmark } = useBookmarks()

  return (
    <div>
      <MyPageHeader title="서재" count={bookmarks.length} />
      <SavedTemplates
        bookmarks={bookmarks}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        onRemove={removeBookmark}
      />
    </div>
  )
}
