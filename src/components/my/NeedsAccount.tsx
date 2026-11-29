'use client'

import { usePathname } from 'next/navigation'
import { KeyRound, Link2 } from 'lucide-react'
import { EmptyState } from '@/components/ui/empty-state'

/**
 * 계정이 있어야 쓰는 칸의 안내 한 칸.
 * login = 계정 없음(브라우저 모드 포함) · link = 둘러보기(익명) 계정 → 계정 연결
 */
export function NeedsAccount({ mode = 'login' }: { mode?: 'login' | 'link' }) {
  const pathname = usePathname()
  const link = mode === 'link'

  return (
    <div className="rounded-[20px] border-[1.5px] border-dashed border-line bg-card">
      <EmptyState
        icon={link ? Link2 : KeyRound}
        title={link ? '계정 연결이 필요해요' : '로그인이 필요해요'}
        actionLabel={link ? '계정 연결' : '로그인'}
        actionHref={link ? '/my/settings#account' : `/login?redirectTo=${encodeURIComponent(pathname)}`}
      />
    </div>
  )
}
