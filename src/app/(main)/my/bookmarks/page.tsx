import { redirect } from 'next/navigation'

// 서재 = 북마크한 틀. 옛 주소는 서재로 보낸다
export default function MyBookmarksPage() {
  redirect('/my/library')
}
