/**
 * Route Handler 에서 요청한 사용자 읽기.
 * 브라우저 세션은 localStorage 라 쿠키로 오지 않는다 → `Authorization: Bearer <access_token>` 을 먼저 보고,
 * 없으면 쿠키 세션(옛 길)으로 읽는다. getUser(token) 은 인증 서버가 토큰을 검증한다.
 */

import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

export async function getRequestUser(req: Request): Promise<User | null> {
  const token = req.headers?.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
  const supabase = await createClient()
  const { data } = token
    ? await supabase.auth.getUser(token)
    : await supabase.auth.getUser()
  return data?.user ?? null
}
