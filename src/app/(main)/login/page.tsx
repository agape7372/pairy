'use client'

import { Suspense, useState, useCallback, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Check } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { Button, Chip, Logo, PairDots } from '@/components/ui'
import { Input } from '@/components/ui/input'
import { PaperCard, Notice, OrDivider } from '@/components/auth/PaperCard'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { GoogleIcon } from '@/components/auth/BrandIcons'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { validateRedirectUrl, getFullUrl } from '@/lib/utils/url'
import { parseError, logError } from '@/lib/utils/error'
import { ensureProfile } from '@/lib/auth/profile'
import { ensureSession, linkProvider, attachEmail } from '@/lib/auth/session'
import { validatePassword, getPasswordStrengthLabel, isValidEmail } from '@/lib/utils/validation'
import { checkRateLimit, resetRateLimit } from '@/lib/utils/safeStorage'
import { cn } from '@/lib/utils/cn'
import type { OAuthProvider } from '@/lib/auth/identity'

type AuthMode = 'login' | 'signup'

interface FormState {
  email: string
  password: string
}

interface UIState {
  /** 사용자가 고른 칸. 안 골랐으면 계정 상태로 정한다(둘러보기 계정 = 연결) */
  mode: AuthMode | null
  isLoading: OAuthProvider | 'email' | 'browse' | null
  error: string | null
  success: string | null
  /** Rate limit 잠금 해제 시간 */
  lockedUntil?: number
}

// Rate limit 설정
const LOGIN_RATE_LIMIT = {
  maxAttempts: 5,
  windowMs: 5 * 60 * 1000, // 5분
  lockoutMs: 15 * 60 * 1000, // 15분 잠금
}

const STRENGTH_BAR = {
  weak: 'bg-error',
  fair: 'bg-warning',
  good: 'bg-success',
  strong: 'bg-success-dark',
} as const

const PASSWORD_CHECKS = [
  ['minLength', '8자 이상'],
  ['hasUppercase', '대문자'],
  ['hasLowercase', '소문자'],
  ['hasNumber', '숫자'],
] as const

const linkCls = 'font-bold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-outline'

function LoginContent() {
  const searchParams = useSearchParams()
  const { user, isLoading: isUserLoading, isAnonymous } = useUser()
  // 서버(Supabase) 설정이 없으면 「브라우저 모드」 — 로그인 폼 대신 바로 시작
  const configured = isSupabaseConfigured()

  // URL 파라미터 안전하게 처리 (Open Redirect 방지)
  const redirectTo = validateRedirectUrl(searchParams.get('redirectTo'))
  const urlError = searchParams.get('error')

  // 이미 로그인한 유저가 로그인 페이지에 오면 목적지로 보낸다(다시 로그인창 뜨는 문제 해소).
  // 둘러보기(익명) 계정은 여기서 소셜 · 이메일을 덧붙이러 온 것이라 보내지 않는다.
  useEffect(() => {
    if (!isUserLoading && user && !isAnonymous) {
      window.location.href = getFullUrl(redirectTo)
    }
  }, [user, isUserLoading, isAnonymous, redirectTo])

  const [form, setForm] = useState<FormState>({ email: '', password: '' })
  const [ui, setUI] = useState<UIState>({
    mode: null,
    isLoading: null,
    error: urlError ? decodeErrorParam(urlError) : null,
    success: null,
  })

  // 둘러보기 계정은 「연결」(= 가입 칸에 attachEmail)이 기본이다
  const mode: AuthMode = ui.mode ?? (isAnonymous ? 'signup' : 'login')

  const updateForm = useCallback((updates: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...updates }))
  }, [])

  const updateUI = useCallback((updates: Partial<UIState>) => {
    setUI((prev) => ({ ...prev, ...updates }))
  }, [])

  const clearMessages = useCallback(() => {
    updateUI({ error: null, success: null })
  }, [updateUI])

  // 비밀번호 강도 계산 (가입 · 연결 시)
  const passwordValidation = useMemo(() => {
    if (mode !== 'signup') return null
    return validatePassword(form.password)
  }, [form.password, mode])

  // Rate limit 잠금 시간 포맷
  const lockTimeRemaining = useMemo(() => {
    if (!ui.lockedUntil) return null
    const remaining = ui.lockedUntil - Date.now()
    if (remaining <= 0) return null
    return `${Math.ceil(remaining / 60000)}분`
  }, [ui.lockedUntil])

  // 둘러보기로 시작: 익명 계정 하나를 만들고(이미 있으면 그대로) 원래 가려던 곳으로
  const handleBrowse = useCallback(async () => {
    updateUI({ isLoading: 'browse', error: null, success: null })
    const session = await ensureSession()
    if (!session) {
      updateUI({ isLoading: null, error: '시작하지 못했어요. 잠시 뒤 다시 시도해 주세요.' })
      return
    }
    window.location.href = getFullUrl(redirectTo)
  }, [redirectTo, updateUI])

  // 소셜: 둘러보기 계정이면 지금 계정에 덧붙이고(작업이 남는다), 아니면 로그인
  const handleSocialLogin = useCallback(async (provider: OAuthProvider) => {
    updateUI({ isLoading: provider, error: null, success: null })
    try {
      const { error } = await linkProvider(provider, redirectTo)
      if (error) {
        updateUI({ error, isLoading: null })
        return
      }
      // OAuth 리다이렉트가 진행되므로 로딩 상태 유지
    } catch (err) {
      logError('SocialLogin', err)
      updateUI({ error: parseError(err).message, isLoading: null })
    }
  }, [redirectTo, updateUI])

  const handleEmailAuth = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    clearMessages()

    if (!form.email.trim()) {
      updateUI({ error: '이메일을 입력해 주세요.' })
      return
    }
    if (!isValidEmail(form.email)) {
      updateUI({ error: '올바른 이메일 형식을 입력해 주세요.' })
      return
    }

    // 가입 · 연결 시 비밀번호 복잡성 검증
    if (mode === 'signup') {
      const pwResult = validatePassword(form.password)
      if (!pwResult.isValid) {
        updateUI({ error: pwResult.error || '비밀번호가 요구사항을 충족하지 않아요.' })
        return
      }
    } else if (!form.password) {
      // 로그인은 빈칸만 막는다(길이 기준 8자는 가입 · 연결과 비밀번호 바꾸기에서 건다)
      updateUI({ error: '비밀번호를 입력해 주세요.' })
      return
    }

    // Rate limit 확인 (로그인 시에만)
    if (mode === 'login') {
      const rateLimit = checkRateLimit('login', LOGIN_RATE_LIMIT)
      if (!rateLimit.allowed) {
        updateUI({
          error: '로그인 시도가 너무 많아요. 잠시 뒤 다시 시도해 주세요.',
          lockedUntil: rateLimit.lockedUntil,
        })
        return
      }
    }

    updateUI({ isLoading: 'email' })

    try {
      const supabase = createClient()

      if (mode === 'signup' && isAnonymous) {
        // 둘러보기 계정에 이메일을 덧붙인다(새 계정을 만들지 않는다)
        const { error, passwordPending } = await attachEmail(form.email, form.password, redirectTo)
        if (error) {
          updateUI({ error, isLoading: null })
        } else {
          updateUI({
            success: passwordPending
              ? '메일을 확인해 주세요. 확인한 뒤 비밀번호를 정하면 돼요.'
              : '메일을 확인해 주세요. 확인하면 이 계정에 이메일이 붙어요.',
            isLoading: null,
          })
        }
      } else if (mode === 'signup') {
        const callbackUrl = getFullUrl(`/auth/callback?redirectTo=${encodeURIComponent(redirectTo)}`)
        const { data, error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: { emailRedirectTo: callbackUrl },
        })
        if (error) throw error

        if (data.user && !data.user.confirmed_at) {
          updateUI({ success: '메일을 확인해 주세요. 확인 링크를 보냈어요.', isLoading: null })
        } else if (data.user) {
          // 이메일 인증이 필요 없는 경우 프로필 생성 후 리다이렉트
          await ensureProfile(supabase, data.user)
          window.location.href = getFullUrl(redirectTo)
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.email,
          password: form.password,
        })
        if (error) throw error
        resetRateLimit('login')
        // 전체 새로고침으로 새 페이지의 useUser 가 세션을 깨끗하게 읽게 한다
        window.location.href = getFullUrl(redirectTo)
      }
    } catch (err) {
      logError('EmailAuth', err)
      updateUI({ error: parseError(err).message, isLoading: null })
    }
  }, [form, mode, isAnonymous, redirectTo, clearMessages, updateUI])

  const setMode = useCallback((next: AuthMode) => {
    clearMessages()
    updateUI({ mode: next })
  }, [clearMessages, updateUI])

  // ① 브라우저 모드: 계정 없이 이 브라우저에 저장
  if (!configured) {
    return (
      <PaperCard>
        <h1 className="sr-only">로그인</h1>
        <div className="flex flex-col items-center text-center">
          <Logo size={40} />
          <p className="mt-5 text-[15px] font-medium text-ink-soft">이 브라우저에만 저장돼요</p>
          <Button asChild size="lg" className="mt-6 w-full">
            <Link href="/editor/new">틀 채우기</Link>
          </Button>
        </div>
      </PaperCard>
    )
  }

  if (isUserLoading) {
    return (
      <PaperCard title="로그인">
        <div className="flex justify-center py-10">
          <PairDots size="lg" />
        </div>
      </PaperCard>
    )
  }

  const isDisabled = ui.isLoading !== null
  // ③ 익명 세션이면 같은 카드가 「계정 연결」로
  const linking = isAnonymous
  const modes: { mode: AuthMode; label: string }[] = linking
    ? [{ mode: 'signup', label: '연결' }, { mode: 'login', label: '로그인' }]
    : [{ mode: 'login', label: '로그인' }, { mode: 'signup', label: '가입' }]
  let submitLabel = '가입'
  if (mode === 'login') submitLabel = '로그인'
  else if (linking) submitLabel = '이메일 연결'

  return (
    <PaperCard
      title={linking ? '계정 연결' : '로그인'}
      footer={
        <>
          계속하면 <Link href="/terms" className={linkCls}>이용약관</Link> ·{' '}
          <Link href="/privacy" className={linkCls}>개인정보처리방침</Link>에 동의해요
        </>
      }
    >
      <div className="space-y-3">
        {ui.error && <Notice tone="error">{ui.error}</Notice>}
        {ui.success && <Notice tone="success">{ui.success}</Notice>}
      </div>

      {/* ② 첫 단추: 둘러보기로 시작(익명 계정) */}
      {!linking && (
        <>
          <Button
            size="lg"
            className={cn('w-full', (ui.error || ui.success) && 'mt-4')}
            onClick={handleBrowse}
            isLoading={ui.isLoading === 'browse'}
            disabled={isDisabled}
          >
            둘러보기로 시작
          </Button>
          <OrDivider />
        </>
      )}

      {/* 이메일: 로그인 / 가입(연결) */}
      <div
        role="group"
        aria-label="이메일"
        className={cn('grid grid-cols-2 gap-2', linking && (ui.error || ui.success) && 'mt-4')}
      >
        {modes.map((m) => (
          <Chip
            key={m.mode}
            selected={mode === m.mode}
            onClick={() => setMode(m.mode)}
            disabled={isDisabled}
            className="w-full justify-center"
          >
            {m.label}
          </Chip>
        ))}
      </div>

      <form onSubmit={handleEmailAuth} className="mt-4 space-y-3" noValidate>
        <label htmlFor="email" className="sr-only">이메일</label>
        <Input
          id="email"
          type="email"
          value={form.email}
          onChange={(e) => updateForm({ email: e.target.value })}
          placeholder="이메일"
          required
          autoComplete="email"
          disabled={isDisabled}
        />

        <label htmlFor="password" className="sr-only">비밀번호</label>
        <PasswordInput
          id="password"
          value={form.password}
          onChange={(e) => updateForm({ password: e.target.value })}
          placeholder="비밀번호"
          required
          minLength={mode === 'signup' ? 8 : undefined}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          disabled={isDisabled}
        />

        {/* 비밀번호 조건(가입 · 연결 시) */}
        {passwordValidation && (
          <div className="px-1">
            {form.password && (
              <div className="mb-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-sunk">
                  <div
                    className={cn('h-full rounded-full transition-[width] duration-200 ease-out', STRENGTH_BAR[passwordValidation.level])}
                    style={{ width: `${passwordValidation.strength}%` }}
                  />
                </div>
                <span className="min-w-[36px] text-right text-xs font-bold text-ink-soft">
                  {getPasswordStrengthLabel(passwordValidation.level)}
                </span>
              </div>
            )}
            <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs" aria-label="비밀번호 조건">
              {PASSWORD_CHECKS.map(([key, label]) => {
                const ok = passwordValidation.checks[key]
                return (
                  <li key={key} className={cn('inline-flex items-center gap-1 font-medium', ok ? 'text-success-dark' : 'text-ink-faint')}>
                    <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                    {label}
                    <span className="sr-only">{ok ? ' 충족' : ' 미충족'}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {lockTimeRemaining && <Notice tone="warning">{lockTimeRemaining} 뒤에 다시 시도해 주세요</Notice>}

        {mode === 'login' && (
          <div className="-my-1 flex justify-end">
            <Link
              href={`/reset-password?email=${encodeURIComponent(form.email)}`}
              className="-mr-2 inline-flex h-11 items-center px-2 text-[13px] font-bold text-ink-soft transition-colors hover:text-ink"
            >
              비밀번호 찾기
            </Link>
          </div>
        )}

        <Button type="submit" variant="secondary" size="lg" className="w-full" isLoading={ui.isLoading === 'email'} disabled={isDisabled}>
          {submitLabel}
        </Button>
      </form>

      <OrDivider />

      {/* 소셜: Google 만(DL-0002). 둘러보기 계정이면 덧붙이기 */}
      <Button
        variant="outline"
        onClick={() => handleSocialLogin('google')}
        disabled={isDisabled}
        isLoading={ui.isLoading === 'google'}
        aria-label={linking ? 'Google 계정 연결' : 'Google 계정으로 로그인'}
        className="w-full"
      >
        {ui.isLoading !== 'google' && <GoogleIcon />}
        {linking ? 'Google 연결' : 'Google로 로그인'}
      </Button>
    </PaperCard>
  )
}

function LoginFallback() {
  return (
    <PaperCard>
      <div className="flex justify-center py-10">
        <PairDots size="lg" />
      </div>
    </PaperCard>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginContent />
    </Suspense>
  )
}

/** 주소로 온 오류 코드는 한 줄로 합친다(동의가 필요한 경우만 따로) */
function decodeErrorParam(error: string): string {
  return error === 'consent_required' ? '동의가 필요해요' : '로그인하지 못했어요. 다시 시도해 주세요'
}
