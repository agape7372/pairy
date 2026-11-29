'use client'

import { Suspense, useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, PairDots, Sparkle } from '@/components/ui'
import { PaperCard, Notice } from '@/components/auth/PaperCard'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { parseError, logError } from '@/lib/utils/error'
import { cn } from '@/lib/utils/cn'

type UIState = 'checking' | 'ready' | 'loading' | 'success' | 'invalid'

type PasswordStrength = 'weak' | 'medium' | 'strong'

const STRENGTH = {
  weak: { label: '약함', bars: 1, cls: 'bg-error' },
  medium: { label: '보통', bars: 2, cls: 'bg-warning' },
  strong: { label: '강함', bars: 3, cls: 'bg-success' },
} as const

function getPasswordStrength(password: string): PasswordStrength {
  if (password.length < 8) return 'weak'
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password)) score++
  if (/[a-z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  if (score >= 5) return 'strong'
  if (score >= 3) return 'medium'
  return 'weak'
}

function UpdatePasswordContent() {
  const router = useRouter()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [state, setState] = useState<UIState>('checking')
  const [error, setError] = useState<string | null>(null)

  // 세션 확인 (비밀번호 재설정 링크에서 온 경우)
  useEffect(() => {
    const checkSession = async () => {
      if (!isSupabaseConfigured()) {
        setState('invalid')
        return
      }

      try {
        const supabase = createClient()

        // URL의 hash fragment에서 access_token 확인 (Supabase가 리다이렉트할 때 포함)
        const hashParams = new URLSearchParams(window.location.hash.replace('#', ''))
        const accessToken = hashParams.get('access_token')
        const refreshToken = hashParams.get('refresh_token')

        if (accessToken && refreshToken) {
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          })
          if (sessionError) {
            logError('UpdatePassword:setSession', sessionError)
            setState('invalid')
            return
          }
        }

        const { data: { session } } = await supabase.auth.getSession()
        setState(session ? 'ready' : 'invalid')
      } catch (err) {
        logError('UpdatePassword:checkSession', err)
        setState('invalid')
      }
    }

    checkSession()
  }, [])

  const passwordStrength = getPasswordStrength(password)
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError('비밀번호는 8자 이상이어야 해요.')
      return
    }
    if (password !== confirmPassword) {
      setError('비밀번호가 일치하지 않아요.')
      return
    }
    if (passwordStrength === 'weak') {
      setError('더 강한 비밀번호를 정해 주세요.')
      return
    }

    setState('loading')

    try {
      const supabase = createClient()
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError

      setState('success')
      // 3초 후 로그인 페이지로 이동
      setTimeout(() => {
        router.push('/login')
      }, 3000)
    } catch (err) {
      logError('UpdatePassword', err)
      setState('ready')
      setError(parseError(err).message)
    }
  }, [password, confirmPassword, passwordStrength, router])

  if (state === 'checking') return <UpdatePasswordFallback />

  if (state === 'invalid') {
    return (
      <PaperCard title="링크가 만료됐어요">
        <div className="space-y-2">
          <Button asChild size="lg" className="w-full">
            <Link href="/reset-password">새 링크 받기</Link>
          </Button>
          <Button variant="ghost" className="w-full" asChild>
            <Link href="/login">로그인으로</Link>
          </Button>
        </div>
      </PaperCard>
    )
  }

  if (state === 'success') {
    return (
      <PaperCard>
        <div className="flex flex-col items-center text-center">
          <Sparkle size={40} />
          <h1 className="mt-4 font-display text-[26px] leading-tight text-ink">비밀번호를 바꿨어요</h1>
        </div>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link href="/login">로그인</Link>
        </Button>
      </PaperCard>
    )
  }

  const isLoading = state === 'loading'
  const strength = STRENGTH[passwordStrength]

  return (
    <PaperCard title="새 비밀번호">
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {error && <Notice tone="error">{error}</Notice>}

        <label htmlFor="new-password" className="sr-only">새 비밀번호</label>
        <PasswordInput
          id="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="새 비밀번호"
          required
          minLength={8}
          autoComplete="new-password"
          disabled={isLoading}
        />

        {password.length > 0 && (
          <div className="flex items-center gap-2 px-1">
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span key={n} className={cn('h-1.5 flex-1 rounded-full', n <= strength.bars ? strength.cls : 'bg-paper-sunk')} />
              ))}
            </div>
            <span className="min-w-[36px] text-right text-xs font-bold text-ink-soft">{strength.label}</span>
          </div>
        )}

        <label htmlFor="confirm-password" className="sr-only">비밀번호 확인</label>
        <PasswordInput
          id="confirm-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="비밀번호 확인"
          required
          minLength={8}
          autoComplete="new-password"
          disabled={isLoading}
          error={mismatch}
        />
        {mismatch && <p className="px-1 text-xs font-bold text-error-dark">비밀번호가 일치하지 않아요</p>}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          isLoading={isLoading}
          disabled={password.length < 8 || password !== confirmPassword}
        >
          비밀번호 바꾸기
        </Button>
      </form>
    </PaperCard>
  )
}

function UpdatePasswordFallback() {
  return (
    <PaperCard>
      <div className="flex justify-center py-10">
        <PairDots size="lg" />
      </div>
    </PaperCard>
  )
}

export default function UpdatePasswordPage() {
  return (
    <Suspense fallback={<UpdatePasswordFallback />}>
      <UpdatePasswordContent />
    </Suspense>
  )
}
