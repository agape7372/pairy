'use client'

import { Suspense, useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button, PairDots } from '@/components/ui'
import { Input } from '@/components/ui/input'
import { PaperCard, Notice } from '@/components/auth/PaperCard'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { getFullUrl } from '@/lib/utils/url'
import { parseError, logError } from '@/lib/utils/error'
import { isValidEmail } from '@/lib/utils/validation'

type UIState = 'idle' | 'loading' | 'success' | 'error'

function ResetPasswordContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const configured = isSupabaseConfigured()
  const initialEmail = searchParams.get('email') || ''

  const [email, setEmail] = useState(initialEmail)
  const [state, setState] = useState<UIState>('idle')
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email.trim()) {
      setState('error')
      setMessage('이메일을 입력해 주세요.')
      return
    }
    if (!isValidEmail(email)) {
      setState('error')
      setMessage('올바른 이메일 형식을 입력해 주세요.')
      return
    }

    setState('loading')

    try {
      const supabase = createClient()
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getFullUrl('/update-password'),
      })
      if (error) throw error
      setState('success')
      setMessage(null)
    } catch (err) {
      logError('ResetPassword', err)
      setState('error')
      setMessage(parseError(err).message)
    }
  }, [email])

  // 브라우저 모드: 계정이 없으니 재설정할 것도 없다 — 로그인 화면으로 보낸다(내용을 복사해 보이지 않는다)
  useEffect(() => {
    if (!configured) router.replace('/login')
  }, [configured, router])
  if (!configured) return <ResetPasswordFallback />

  if (state === 'success') {
    return (
      <PaperCard title="메일을 보냈어요">
        <p className="break-all text-center text-[15px] font-medium text-ink-soft">{email}</p>
        <div className="mt-6 space-y-2">
          <Button asChild size="lg" className="w-full">
            <Link href="/login">로그인</Link>
          </Button>
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setState('idle')
              setMessage(null)
            }}
          >
            다른 이메일
          </Button>
        </div>
      </PaperCard>
    )
  }

  const isLoading = state === 'loading'

  return (
    <PaperCard title="비밀번호 찾기">
      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        {state === 'error' && message && <Notice tone="error">{message}</Notice>}
        <label htmlFor="reset-email" className="sr-only">이메일</label>
        <Input
          id="reset-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="가입한 이메일"
          required
          autoComplete="email"
          disabled={isLoading}
        />
        <Button type="submit" size="lg" className="w-full" isLoading={isLoading}>
          재설정 링크 받기
        </Button>
        <Button variant="ghost" className="w-full" asChild>
          <Link href="/login">로그인으로</Link>
        </Button>
      </form>
    </PaperCard>
  )
}

function ResetPasswordFallback() {
  return (
    <PaperCard>
      <div className="flex justify-center py-10">
        <PairDots size="lg" />
      </div>
    </PaperCard>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordFallback />}>
      <ResetPasswordContent />
    </Suspense>
  )
}
