'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ensureSession } from '@/lib/auth/session'
import { getGuestIdentity } from '@/lib/auth/guest'
import { Button, PairDots } from '@/components/ui'
import { TemplateMini } from '@/components/editor/entry/TemplateMini'
import { useCollabSession } from '@/hooks/useCollabSession'
import { useUser } from '@/hooks/useUser'
import { IS_DEMO_MODE } from '@/lib/supabase/client'
import { getCatalogTemplate } from '@/lib/templates/catalog'
import type { CollabUser } from '@/lib/collab/types'

interface CollabJoinClientProps {
  code: string
}

const shell = 'bg-dots flex min-h-[calc(100dvh-8rem)] items-center justify-center px-4 py-12'
const card = 'w-full max-w-sm rounded-[28px] border-[1.5px] border-outline bg-card p-6 text-center shadow-paper md:p-8'

export default function CollabJoinClient({ code }: CollabJoinClientProps) {
  const router = useRouter()
  const upperCode = code.toUpperCase()
  const { user, profile, displayName, isLoading: isUserLoading } = useUser()

  const {
    session,
    isJoining,
    error,
    joinSession,
  } = useCollabSession()

  const [joining, setJoining] = useState(false)
  const [joined, setJoined] = useState(false)

  useEffect(() => {
    // 세션이 활성화되면 에디터로 이동
    if (session && session.status === 'active' && joined) {
      const targetTemplateId = session.templateId || 'couple-magazine'
      router.push(
        `/canvas-editor/${encodeURIComponent(targetTemplateId)}?session=${encodeURIComponent(session.id)}`
      )
    }
  }, [session, joined, router])

  const handleJoin = async () => {
    setJoining(true)

    // 가입 없이 참가: 서버가 있으면 둘러보기 계정부터, 없으면(브라우저 모드) 이 탭의 손님으로.
    if (!IS_DEMO_MODE && !user && !(await ensureSession())) {
      setJoining(false)
      router.push(
        `/login?redirectTo=${encodeURIComponent(`/collab/${upperCode}`)}`
      )
      return
    }

    const guest = getGuestIdentity()
    const guestUser: CollabUser =
      IS_DEMO_MODE && guest
        ? guest
        : {
            id: user?.id || '', // 서버 길은 RPC 가 auth.uid() 로 신원을 정한다
            name: displayName,
            color: '#4ECDC4',
            avatar: profile?.avatar_url || undefined,
          }

    const success = await joinSession(upperCode, guestUser)
    if (success) {
      setJoined(true)
    }
    setJoining(false)
  }

  // 로딩 상태
  if (isJoining && !error) {
    return (
      <div className={shell}>
        <PairDots size="lg" label="초대 확인 중" />
      </div>
    )
  }

  // 에러 상태
  if (error) {
    return (
      <div className={shell}>
        <div className={card} role="alert">
          <h1 className="text-[18px] font-bold text-ink">참가할 수 없어요</h1>
          <p className="mt-2 text-[14px] text-ink-soft">{error}</p>
          <div className="mt-6 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => router.push('/')}>
              홈으로
            </Button>
            <Button onClick={handleJoin}>다시 시도</Button>
          </div>
        </div>
      </div>
    )
  }

  // 같은 브라우저에 이미 있는 세션이면(브라우저 모드) 초대한 사람 · 틀을 미리 보인다
  const invite = session?.inviteCode === upperCode ? session : null
  const template = invite?.templateId ? getCatalogTemplate(invite.templateId) : undefined
  const busy = joining || isUserLoading

  return (
    <div className={shell}>
      <div className={card}>
        <TemplateMini templateId={invite?.templateId} className="mx-auto w-32" />

        <h1 className="mt-5 font-display text-[26px] leading-tight text-ink">같이 채우기</h1>
        {(invite?.hostName || template) && (
          <p className="mt-2 truncate text-[14px] text-ink-soft">
            {[invite?.hostName && `${invite.hostName}의 초대`, template?.title].filter(Boolean).join(' · ')}
          </p>
        )}

        <p
          className="mx-auto mt-5 w-fit rounded-[14px] border-[1.5px] border-dashed border-line px-5 py-2 font-mono text-[24px] font-bold tracking-[0.3em] text-ink"
          aria-label={`초대 코드 ${upperCode}`}
        >
          {upperCode}
        </p>

        <Button size="lg" variant="accent" className="mt-6 w-full" onClick={handleJoin} isLoading={busy}>
          {busy ? '참가하는 중' : '참가'}
        </Button>
      </div>
    </div>
  )
}
