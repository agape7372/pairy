'use client'

import { useUser } from '@/hooks/useUser'
import { isSupabaseConfigured } from '@/lib/supabase/client'

/**
 * 계정 상태 넷(DESIGN §7).
 * browser = 서버 설정 없음(이 브라우저 저장) · guest = 설정은 있으나 세션 없음
 * anonymous = 둘러보기(익명) 계정 · account = 가입 계정
 */
export type AccountState = 'loading' | 'browser' | 'guest' | 'anonymous' | 'account'

export function useAccountState(): AccountState {
  const { user, isLoading, isAnonymous } = useUser()
  if (!isSupabaseConfigured()) return 'browser'
  if (isLoading) return 'loading'
  if (!user) return 'guest'
  return isAnonymous ? 'anonymous' : 'account'
}
