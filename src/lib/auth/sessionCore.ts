/**
 * 계정 판단부 (순수 — Supabase · React import 0, sessionCore.test.ts 가 덮는다)
 * 본보기 = 종이톡 features/auth/authCore.ts.
 */

interface UserLike {
  is_anonymous?: boolean
  email?: string | null
}

/**
 * 세션 확보 단계. signInAnonymously 는 기존 세션 위에서 부르면 **새 익명 계정으로 갈아치운다** —
 * 세션이 있거나(익명 포함) 저장 세션 복원이 망 오류로 막혔으면 절대 부르지 않는다.
 */
export function sessionStep(state: {
  configured: boolean
  hasSession: boolean
  retryableError: boolean
}): 'none' | 'keep' | 'anonymous' {
  if (!state.configured) return 'none'
  if (state.hasSession || state.retryableError) return 'keep'
  return 'anonymous'
}

/** 익명 계정이면 지금 계정에 덧붙이고(link), 아니면 로그인(sign-in)한다. */
export function oauthStep(user: UserLike | null | undefined): 'link' | 'sign-in' {
  return user?.is_anonymous === true ? 'link' : 'sign-in'
}

export function isAnonymousUser(user: UserLike | null | undefined): boolean {
  return user?.is_anonymous === true
}

/** 화면에 보일 이름. 계정이 없거나 익명이면 「손님」. */
export function displayNameOf(
  user: UserLike | null | undefined,
  profileName?: string | null
): string {
  if (profileName) return profileName
  if (!user || isAnonymousUser(user)) return '손님'
  return user.email?.split('@')[0] || '사용자'
}

/**
 * 소셜 복귀(/auth/callback) 오류 → 안내 문구. null 이면 기존 일반 문구를 쓴다.
 * - 익명 계정 연결엔 검증된 이메일이 필요하다 → 이메일 제공 동의가 없으면 email_address_invalid
 *   (가입 쪽은 error_code 없이 아래 문장으로 온다 — 종이톡 2026-11-23 실측)
 * - 그 소셜이 이미 다른 페어리 계정에 붙어 있으면 identity_already_exists. 자동으로 합치지 않는다.
 */
export function oauthFailureMessage(params: {
  error_code?: string | null
  error_description?: string | null
}): string | null {
  if (
    params.error_code === 'email_address_invalid' ||
    params.error_description === 'Error getting user email from external provider'
  ) {
    return '이메일 제공 동의가 필요해요. 동의를 켜고 다시 시도해 주세요.'
  }
  if (params.error_code === 'identity_already_exists') {
    return '이미 다른 계정에 연결된 로그인이에요.'
  }
  return null
}
