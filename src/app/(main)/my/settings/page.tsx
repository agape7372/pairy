'use client'

/**
 * 설정: 화면 밝기 · 계정 연결(익명이면 Google · 이메일 덧붙이기) · 알림 · 공개 · 로그아웃 · 탈퇴
 * 화면 밝기는 계정 없이도 바뀐다. 나머지는 계정 상태에 따라.
 */

import { useState, useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, LogOut, Unlink } from 'lucide-react'
import { Button, Input, Modal, useToast } from '@/components/ui'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import Link from 'next/link'
import { useAccountState } from '@/components/my/useAccountState'
import { FIELD_LABEL, PAPER_CARD } from '@/components/my/field'
import { useUser } from '@/hooks/useUser'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import { cn } from '@/lib/utils/cn'
import { logError, parseError } from '@/lib/utils/error'
import { deleteProfile } from '@/lib/auth/profile'
import { attachEmail, linkProvider } from '@/lib/auth/session'
import {
  getLinkedAccounts,
  linkAccount,
  unlinkAccount,
  hasPasswordAuth,
  type LinkedAccount,
  type OAuthProvider,
} from '@/lib/auth/identity'

// DL-0002: 새로 잇는 소셜은 Google 만. 이미 이어진 X 는 목록에 남아 끊을 수 있다
const LINKABLE: OAuthProvider[] = ['google']
const PROVIDER_NAME: Record<OAuthProvider, string> = {
  google: 'Google',
  twitter: 'X',
}
const DELETE_PHRASE = '탈퇴'

type Message = { tone: 'error' | 'ok'; text: string }

// 설정 키 → 기본값(profiles.settings)
const SETTING_DEFAULTS: Record<string, boolean> = {
  'email-notifications': true,
  'marketing-notifications': false,
  'profile-public': true,
  'work-public': false,
}

export default function MySettingsPage() {
  const state = useAccountState()
  const hasUser = state === 'account' || state === 'anonymous'

  return (
    <div className="space-y-4">
      <MyPageHeader title="설정" />

      <section className={PAPER_CARD} aria-labelledby="set-theme">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="set-theme" className="text-[15px] font-bold text-ink">
            화면
          </h2>
          <ThemeToggle />
        </div>
      </section>

      <section id="account" className={cn(PAPER_CARD, 'scroll-mt-24')} aria-labelledby="set-account">
        <h2 id="set-account" className="text-[15px] font-bold text-ink">
          계정
        </h2>
        <div className="mt-4">
          {state === 'loading' ? null : state === 'anonymous' ? (
            <LinkAccount />
          ) : state === 'account' ? (
            <LinkedAccounts />
          ) : (
            <Button asChild size="sm">
              <Link href="/login?redirectTo=/my/settings">로그인</Link>
            </Button>
          )}
        </div>
      </section>

      {state === 'account' && <Preferences />}
      {hasUser && <AccountActions canDelete={state === 'account'} />}
    </div>
  )
}

// ============================================
// 둘러보기(익명) 계정 → 소셜 · 이메일 덧붙이기
// ============================================

function LinkAccount() {
  const [busy, setBusy] = useState<OAuthProvider | 'email' | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const onProvider = async (provider: OAuthProvider) => {
    setBusy(provider)
    setMessage(null)
    const { error } = await linkProvider(provider, '/my/settings')
    // 성공이면 브라우저가 떠난다 — 돌아오는 건 오류뿐
    if (error) setMessage({ tone: 'error', text: error })
    setBusy(null)
  }

  const onEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy('email')
    setMessage(null)
    const { error, passwordPending } = await attachEmail(email.trim(), password, '/my/settings')
    setBusy(null)
    if (error) setMessage({ tone: 'error', text: error })
    else if (passwordPending) setMessage({ tone: 'ok', text: '메일 확인 뒤 비밀번호를 정해 주세요' })
    else setMessage({ tone: 'ok', text: '확인 메일을 보냈어요' })
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {LINKABLE.map((p) => (
          <Button
            key={p}
            variant="secondary"
            onClick={() => void onProvider(p)}
            isLoading={busy === p}
            disabled={busy !== null}
          >
            {busy !== p && <ProviderIcon provider={p} />}
            {PROVIDER_NAME[p]} 연결
          </Button>
        ))}
      </div>

      <form onSubmit={onEmail} className="space-y-3 border-t border-line pt-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="link-email" className={FIELD_LABEL}>
              이메일
            </label>
            <Input
              id="link-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="link-password" className={FIELD_LABEL}>
              비밀번호
            </label>
            <Input
              id="link-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
        </div>
        <Button
          type="submit"
          variant="outline"
          isLoading={busy === 'email'}
          disabled={busy !== null || !email.trim() || password.length < 8}
        >
          이메일 연결
        </Button>
      </form>

      {message && <Notice tone={message.tone}>{message.text}</Notice>}
    </div>
  )
}

// ============================================
// 가입 계정 → 연결된 수단 목록 · 더 연결 · 끊기
// ============================================

function LinkedAccounts() {
  const router = useRouter()
  const { user } = useUser()
  const [accounts, setAccounts] = useState<LinkedAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<OAuthProvider | null>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const hasPassword = user ? hasPasswordAuth(user) : false

  useEffect(() => {
    if (!user) return
    let active = true
    getLinkedAccounts(createClient())
      .then(({ accounts }) => active && setAccounts(accounts))
      .catch((err) => logError('LoadLinkedAccounts', err))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [user])

  const onLink = async (provider: OAuthProvider) => {
    setBusy(provider)
    setMessage(null)
    try {
      const { success, error } = await linkAccount(createClient(), provider, '/my/settings')
      if (!success && error) setMessage({ tone: 'error', text: error })
    } catch (err) {
      setMessage({ tone: 'error', text: parseError(err).message })
    }
    setBusy(null)
  }

  const onUnlink = async (provider: OAuthProvider) => {
    setBusy(provider)
    setMessage(null)
    try {
      const { success, error } = await unlinkAccount(createClient(), provider)
      if (success) {
        setAccounts((prev) => prev.filter((a) => a.provider !== provider))
        setMessage({
          tone: 'ok',
          text: `${PROVIDER_NAME[provider]} 연결을 끊었어요`,
        })
      } else if (error) {
        setMessage({ tone: 'error', text: error })
      }
    } catch (err) {
      setMessage({ tone: 'error', text: parseError(err).message })
    }
    setBusy(null)
  }

  if (loading) return <div className="h-16 rounded-[14px] bg-paper-sunk" aria-hidden="true" />

  const available = LINKABLE.filter((p) => !accounts.some((a) => a.provider === p))

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line">
        {accounts.map((a) => (
          <AccountRow
            key={a.provider}
            icon={<ProviderIcon provider={a.provider} />}
            name={PROVIDER_NAME[a.provider]}
            detail={a.email || a.name}
          >
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void onUnlink(a.provider)}
              isLoading={busy === a.provider}
              disabled={busy !== null || accounts.length + (hasPassword ? 1 : 0) <= 1}
              aria-label={`${PROVIDER_NAME[a.provider]} 연결 끊기`}
            >
              {busy !== a.provider && <Unlink className="size-4" aria-hidden="true" />}
            </Button>
          </AccountRow>
        ))}
        {hasPassword && (
          <AccountRow
            icon={<KeyRound className="size-4 text-ink-soft" aria-hidden="true" />}
            name="이메일"
            detail={user?.email}
          >
            <Button variant="ghost" size="sm" onClick={() => router.push('/reset-password')}>
              비밀번호 바꾸기
            </Button>
          </AccountRow>
        )}
      </ul>

      {available.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {available.map((p) => (
            <Button
              key={p}
              variant="secondary"
              onClick={() => void onLink(p)}
              isLoading={busy === p}
              disabled={busy !== null}
            >
              {busy !== p && <ProviderIcon provider={p} />}
              {PROVIDER_NAME[p]} 연결
            </Button>
          ))}
        </div>
      )}

      {message && <Notice tone={message.tone}>{message.text}</Notice>}
    </div>
  )
}

function AccountRow({
  icon,
  name,
  detail,
  children,
}: {
  icon: ReactNode
  name: string
  detail?: string
  children: ReactNode
}) {
  return (
    <li className="flex min-h-16 items-center gap-3 bg-card px-4 py-2">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-paper-sunk">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-ink">{name}</span>
        {detail && <span className="block truncate text-xs text-ink-soft">{detail}</span>}
      </span>
      {children}
    </li>
  )
}

// ============================================
// 알림 · 공개(profiles.settings)
// ============================================

function Preferences() {
  const { user } = useUser()
  const toast = useToast()
  const [settings, setSettings] = useState<Record<string, boolean>>(SETTING_DEFAULTS)

  useEffect(() => {
    if (!user?.id || !isSupabaseConfigured()) return
    let active = true
    ;(async () => {
      const { data } = await createClient().from('profiles').select('settings').eq('id', user.id).maybeSingle()
      if (active && data?.settings)
        setSettings({
          ...SETTING_DEFAULTS,
          ...(data.settings as Record<string, boolean>),
        })
    })()
    return () => {
      active = false
    }
  }, [user?.id])

  const update = async (key: string, value: boolean) => {
    const previous = settings[key]
    const next = { ...settings, [key]: value }
    setSettings(next) // 낙관적
    if (!user?.id) return
    const { error } = await createClient().from('profiles').update({ settings: next }).eq('id', user.id)
    if (error) {
      setSettings((prev) => ({ ...prev, [key]: previous }))
      toast.error('설정을 저장하지 못했어요')
    }
  }

  const rows = [
    {
      group: '알림',
      items: [
        { key: 'email-notifications', label: '이메일 알림' },
        { key: 'marketing-notifications', label: '소식 메일' },
      ],
    },
    {
      group: '공개',
      items: [
        { key: 'profile-public', label: '프로필 공개' },
        { key: 'work-public', label: '새 작품 공개' },
      ],
    },
  ]

  return (
    <>
      {rows.map(({ group, items }) => (
        <section key={group} className={PAPER_CARD} aria-label={group}>
          <h2 className="text-[15px] font-bold text-ink">{group}</h2>
          <ul className="mt-2 divide-y divide-line">
            {items.map(({ key, label }) => (
              <li key={key} className="flex h-14 items-center justify-between gap-4">
                <label htmlFor={key} className="cursor-pointer text-[15px] text-ink">
                  {label}
                </label>
                <Switch id={key} checked={settings[key]} onChange={(v) => void update(key, v)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}

function Switch({ id, checked, onChange }: { id: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-7 w-12 shrink-0 rounded-full border-[1.5px] border-outline transition-colors duration-150',
        checked ? 'bg-sticker-mint' : 'bg-paper-sunk'
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute top-1/2 size-5 -translate-y-1/2 rounded-full border-[1.5px] border-outline bg-sticker-paper transition-[left] duration-150 ease-out',
          checked ? 'left-[22px]' : 'left-[2px]'
        )}
      />
    </button>
  )
}

// ============================================
// 로그아웃 · 탈퇴
// ============================================

function AccountActions({ canDelete }: { canDelete: boolean }) {
  const router = useRouter()
  const toast = useToast()
  const { user, signOut } = useUser()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [deleteState, setDeleteState] = useState<{
    busy: boolean
    error: string | null
  }>({ busy: false, error: null })

  const handleSignOut = async () => {
    setIsSigningOut(true)
    try {
      await signOut()
      router.push('/')
    } catch (err) {
      logError('SignOut', err)
      toast.error('로그아웃하지 못했어요')
      setIsSigningOut(false)
    }
  }

  const handleDelete = async () => {
    if (!user) return
    setDeleteState({ busy: true, error: null })
    try {
      const supabase = createClient()
      const { success, error } = await deleteProfile(supabase, user.id)
      if (!success) throw new Error(error || '탈퇴하지 못했어요')
      // Auth 사용자 삭제는 Admin API 몫 — 클라이언트는 로그아웃만
      await supabase.auth.signOut()
      router.push('/login?deleted=true')
    } catch (err) {
      logError('DeleteAccount', err)
      setDeleteState({ busy: false, error: parseError(err).message })
    }
  }

  const closeDelete = () => {
    if (deleteState.busy) return
    setDeleteOpen(false)
    setConfirmText('')
    setDeleteState({ busy: false, error: null })
  }

  return (
    <section className={cn(PAPER_CARD, 'flex flex-wrap items-center justify-between gap-3')} aria-label="계정 나가기">
      <Button variant="outline" size="sm" onClick={() => void handleSignOut()} isLoading={isSigningOut}>
        {!isSigningOut && <LogOut className="size-4" aria-hidden="true" />}
        로그아웃
      </Button>
      {canDelete && (
        <Button variant="ghost" size="sm" onClick={() => setDeleteOpen(true)} className="text-error-dark">
          탈퇴
        </Button>
      )}

      <Modal isOpen={deleteOpen} onClose={closeDelete} title="탈퇴할까요?" size="sm">
        <p className="text-[15px] text-ink-soft">작품과 자캐가 모두 지워져요.</p>
        <label htmlFor="delete-confirm" className={cn(FIELD_LABEL, 'mt-5')}>
          「{DELETE_PHRASE}」 입력
        </label>
        <Input
          id="delete-confirm"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          autoComplete="off"
          disabled={deleteState.busy}
        />
        {deleteState.error && <Notice tone="error">{deleteState.error}</Notice>}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={closeDelete} disabled={deleteState.busy}>
            취소
          </Button>
          <Button
            variant="secondary"
            className="bg-error-light text-error-dark"
            onClick={() => void handleDelete()}
            isLoading={deleteState.busy}
            disabled={confirmText !== DELETE_PHRASE}
          >
            탈퇴
          </Button>
        </div>
      </Modal>
    </section>
  )
}

// ============================================
// 작은 부품
// ============================================

function Notice({ tone, children }: { tone: 'error' | 'ok'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'mt-3 rounded-[14px] px-4 py-3 text-sm font-semibold',
        tone === 'error' ? 'bg-error-light text-error-dark' : 'bg-success-light text-success-dark'
      )}
    >
      {children}
    </p>
  )
}

function ProviderIcon({ provider }: { provider: OAuthProvider }) {
  if (provider === 'google') {
    // 브랜드 로고 색(구글 지침)
    return (
      <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
    )
  }
  return (
    <svg className="size-4 text-on-sticker" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}
