'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import { PairDots, Sparkle } from '@/components/ui'
import { PaperCard } from '@/components/auth/PaperCard'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { validateRedirectUrl, getFullUrl } from '@/lib/utils/url'
import { logError } from '@/lib/utils/error'
import { ensureProfile } from '@/lib/auth/profile'
import { oauthFailureMessage } from '@/lib/auth/sessionCore'
import type { User } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import type { SupabaseClient } from '@supabase/supabase-js'

type CallbackStatus = 'loading' | 'success' | 'error'
type CallbackType = 'login' | 'link' | 'signup'

interface CallbackState {
  status: CallbackStatus
  message: string
}

function AuthCallbackContent() {
  const searchParams = useSearchParams()
  const [state, setState] = useState<CallbackState>({
    status: 'loading',
    message: '로그인 중',
  })

  useEffect(() => {
    handleAuthCallback()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleAuthCallback = async () => {
    // URL 파라미터 안전하게 처리 (Open Redirect 방지)
    const redirectTo = validateRedirectUrl(searchParams.get('redirectTo'))
    const callbackType = (searchParams.get('type') || 'login') as CallbackType
    const error = searchParams.get('error')
    const errorDescription = searchParams.get('error_description')
    const code = searchParams.get('code')

    // Hash fragment에서도 파라미터 파싱
    const hashParams = new URLSearchParams(window.location.hash.replace('#', ''))
    const hashAccessToken = hashParams.get('access_token')
    const hashRefreshToken = hashParams.get('refresh_token')
    const hashError = hashParams.get('error')
    const hashErrorDescription = hashParams.get('error_description')

    // URL에 에러가 있는 경우
    const authError = error || hashError
    const authErrorDescription = errorDescription || hashErrorDescription

    if (authError) {
      logError('AuthCallback', new Error(authErrorDescription || authError))
      handleError(
        oauthFailureMessage({
          error_code: searchParams.get('error_code') || hashParams.get('error_code'),
          error_description: authErrorDescription,
        }) ?? getLocalizedErrorMessage(authError)
      )
      return
    }

    if (!isSupabaseConfigured()) {
      redirectToDestination('/', callbackType)
      return
    }

    const supabase = createClient()

    try {
      // Case 1: Hash fragment에 토큰이 있는 경우
      if (hashAccessToken && hashRefreshToken) {
        await handleHashTokens(supabase, hashAccessToken, hashRefreshToken, redirectTo, callbackType)
        return
      }

      // Case 2: Query params에 code가 있는 경우 (PKCE flow)
      if (code) {
        await handleCodeExchange(supabase, code, redirectTo, callbackType)
        return
      }

      // Case 3: 이미 세션이 있는지 확인
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        await handleExistingSession(supabase, session.user, redirectTo, callbackType)
        return
      }

      // 아무것도 없는 경우
      handleError(LOGIN_FAILED)
    } catch (err) {
      logError('AuthCallback', err)
      handleError(LOGIN_FAILED)
    }
  }

  // Hash fragment 토큰 처리
  const handleHashTokens = async (
    supabase: SupabaseClient<Database>,
    accessToken: string,
    refreshToken: string,
    redirectTo: string,
    callbackType: CallbackType
  ) => {
    const { data, error: setSessionError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })

    if (setSessionError) {
      throw setSessionError
    }

    if (data.session) {
      await ensureProfile(supabase, data.session.user)
      redirectToDestination(redirectTo, callbackType)
    } else {
      throw new Error('no session after setSession')
    }
  }

  // PKCE 코드 교환 처리
  const handleCodeExchange = async (
    supabase: SupabaseClient<Database>,
    code: string,
    redirectTo: string,
    callbackType: CallbackType
  ) => {
    const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

    if (exchangeError) {
      // 이미 교환된 코드일 수 있음 - 세션 확인
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        redirectToDestination(redirectTo, callbackType)
        return
      }
      throw exchangeError
    }

    if (!data.session) {
      throw new Error('no session after code exchange')
    }

    await ensureProfile(supabase, data.session.user)
    redirectToDestination(redirectTo, callbackType)
  }

  // 기존 세션 처리
  const handleExistingSession = async (
    supabase: SupabaseClient<Database>,
    user: User,
    redirectTo: string,
    callbackType: CallbackType
  ) => {
    await ensureProfile(supabase, user)
    redirectToDestination(redirectTo, callbackType)
  }

  // 에러 처리
  const handleError = (message: string) => {
    setState({ status: 'error', message })
    setTimeout(() => {
      window.location.href = getFullUrl('/login?error=auth_failed')
    }, 2500)
  }

  // 리다이렉트 실행
  const redirectToDestination = (redirectTo: string, callbackType: CallbackType) => {
    let message = '로그인했어요'
    if (callbackType === 'link') {
      message = '계정을 연결했어요'
    } else if (callbackType === 'signup') {
      message = '가입했어요'
    }

    setState({
      status: 'success',
      message,
    })

    // 안전한 리다이렉트 URL 생성
    const finalUrl = getFullUrl(redirectTo)

    setTimeout(() => {
      window.location.href = finalUrl
    }, 800)
  }

  return (
    <PaperCard>
      <div className="flex flex-col items-center py-4 text-center" aria-live="polite">
        {state.status === 'loading' && <PairDots size="lg" label={state.message} />}
        {state.status === 'success' && <Sparkle size={40} />}
        {state.status === 'error' && <AlertCircle className="size-10 text-error-dark" aria-hidden="true" />}
        <h1 className={state.status === 'error' ? 'mt-5 text-lg font-bold text-error-dark' : 'mt-5 text-lg font-bold text-ink'}>
          {state.message}
        </h1>
      </div>
    </PaperCard>
  )
}

// 오류 코드는 한 줄로 합친다 — 동의가 필요한 경우만 따로
const LOGIN_FAILED = '로그인하지 못했어요. 다시 시도해 주세요'

function getLocalizedErrorMessage(errorCode: string): string {
  return errorCode === 'consent_required' ? '동의가 필요해요' : LOGIN_FAILED
}

function LoadingFallback() {
  return (
    <PaperCard>
      <div className="flex justify-center py-10">
        <PairDots size="lg" />
      </div>
    </PaperCard>
  )
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AuthCallbackContent />
    </Suspense>
  )
}
