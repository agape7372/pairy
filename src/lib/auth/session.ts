/**
 * 계정 시작 · 덧붙이기 (종이톡 방식 — 둘러보기(익명)로 먼저 시작, 나중에 소셜 · 이메일을 덧붙인다)
 * 본보기 = 종이톡 src/features/auth/auth.ts. 판단부는 sessionCore.ts(순수).
 * 같은 이메일이라고 계정을 자동으로 합치는 길은 두지 않는다.
 */

import { isAuthRetryableFetchError, type Session } from '@supabase/supabase-js'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { getFullUrl } from '@/lib/utils/url'
import { logError } from '@/lib/utils/error'
import type { OAuthProvider } from '@/lib/auth/identity'
import { sessionStep, oauthStep } from './sessionCore'

let pending: Promise<Session | null> | null = null

async function startSession(): Promise<Session | null> {
  const supabase = createClient()
  // getSession 은 저장 세션 복원 · 토큰 갱신이 끝날 때까지 기다린다 — 복원 중인 계정을 익명이 덮지 않게.
  const { data, error } = await supabase.auth.getSession()
  const step = sessionStep({
    configured: true,
    hasSession: Boolean(data.session),
    retryableError: isAuthRetryableFetchError(error),
  })
  if (step !== 'anonymous') return data.session

  const { data: anon, error: anonError } = await supabase.auth.signInAnonymously()
  if (anonError) {
    logError('ensureSession', anonError)
    return null
  }
  return anon.session
}

/**
 * 세션이 없을 때만 익명 계정을 하나 만든다. 동시에 여러 곳에서 불러도 진행 중인 promise 하나를 나눠
 * 계정이 하나만 생긴다. 끝난 뒤 다시 부르면 저장 세션을 보고 그대로 돌려준다.
 * 설정이 없으면(브라우저 모드) null. 실패해도 null — 호출부가 로그인 화면으로 보낸다.
 */
export function ensureSession(): Promise<Session | null> {
  if (!isSupabaseConfigured()) return Promise.resolve(null)
  if (!pending) {
    pending = startSession()
      .catch((err) => {
        logError('ensureSession', err)
        return null
      })
      .finally(() => {
        pending = null
      })
  }
  return pending
}

/**
 * Google · X 단추. 익명 계정이면 지금 계정에 덧붙이고(linkIdentity — uid 그대로라 작업이 남는다),
 * 아니면 로그인(signInWithOAuth). 복귀는 /auth/callback. 성공하면 브라우저가 떠나므로 돌아오는 건 오류뿐.
 * linkIdentity 는 대시보드 Auth 「Allow manual linking」이 켜져 있어야 한다.
 */
export async function linkProvider(
  provider: OAuthProvider,
  redirectTo = '/'
): Promise<{ error?: string }> {
  if (!isSupabaseConfigured()) return { error: '지금은 이 브라우저 안에서만 쓸 수 있어요.' }
  try {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    const step = oauthStep(session?.user)
    const type = step === 'link' ? 'type=link&' : ''
    const options = {
      redirectTo: getFullUrl(`/auth/callback?${type}redirectTo=${encodeURIComponent(redirectTo)}`),
    }
    const { error } =
      step === 'link'
        ? await supabase.auth.linkIdentity({ provider, options })
        : await supabase.auth.signInWithOAuth({ provider, options })
    if (error) throw error
    return {}
  } catch (err) {
    logError('linkProvider', err)
    return { error: '연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }
  }
}

/**
 * 익명 계정에 이메일 · 비밀번호를 덧붙인다(updateUser). 이메일은 확인 메일을 눌러야 붙는다.
 * Supabase 는 익명 계정의 비밀번호를 이메일 확인 뒤에만 받을 수 있어서(확인 메일을 끈 프로젝트는 바로 받음)
 * 비밀번호가 안 붙으면 passwordPending — 화면은 「메일을 확인한 뒤 비밀번호를 정해 주세요」로 안내한다.
 * 이미 가입된 이메일이면 합치지 않고 오류로 돌려준다.
 */
export async function attachEmail(
  email: string,
  password: string,
  redirectTo = '/'
): Promise<{ error?: string; passwordPending?: boolean }> {
  if (!isSupabaseConfigured()) return { error: '지금은 이 브라우저 안에서만 쓸 수 있어요.' }
  const supabase = createClient()
  const { error } = await supabase.auth.updateUser(
    { email },
    {
      emailRedirectTo: getFullUrl(
        `/auth/callback?type=link&redirectTo=${encodeURIComponent(redirectTo)}`
      ),
    }
  )
  if (error) {
    logError('attachEmail', error)
    if (error.code === 'email_exists' || /already been registered/i.test(error.message)) {
      return { error: '이미 가입된 이메일이에요. 그 계정으로 로그인해 주세요.' }
    }
    return { error: '이메일을 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }
  }
  const { error: passwordError } = await supabase.auth.updateUser({ password })
  return passwordError ? { passwordPending: true } : {}
}

/** 결제 Route Handler 용 — 브라우저 세션은 localStorage 라 쿠키로 안 간다. 토큰을 헤더로 보낸다. */
export async function authHeaders(): Promise<Record<string, string>> {
  if (!isSupabaseConfigured()) return {}
  const { data: { session } } = await createClient().auth.getSession()
  return session ? { Authorization: `Bearer ${session.access_token}` } : {}
}
