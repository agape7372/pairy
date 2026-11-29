'use client'

/**
 * /share/[shareId] — 종이 위에 작품 한 장 + 만든 사람 + 「나도 이 틀 채우기」.
 */

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Link2, Share } from 'lucide-react'
import { Button, EmptyState, PairDots, useToast } from '@/components/ui'
import { PersonAvatar } from '@/components/social/FollowList'
import { Thumb } from '@/components/ui/template-card'
import { useShareWork } from '@/hooks/useShareWork'
import { createClient } from '@/lib/supabase/client'
import { editorHref } from '@/lib/routes'
import { copyToClipboard } from '@/lib/utils/clipboard'
import type { Work } from '@/types/database.types'

interface SharePageClientProps {
  shareId: string
}

interface Maker {
  name: string
  username: string | null
  avatar: string | null
}

/** 만든 사람(이름 없는 둘러보기 계정 = 「손님」). 못 읽으면 null */
async function fetchMaker(userId: string): Promise<Maker | null> {
  try {
    const { data } = await createClient()
      .from('profiles')
      .select('display_name, username, avatar_url')
      .eq('id', userId)
      .maybeSingle()
    if (!data) return null
    return { name: data.display_name || '손님', username: data.username, avatar: data.avatar_url }
  } catch {
    return null
  }
}

export default function SharePageClient({ shareId }: SharePageClientProps) {
  const shareHook = useShareWork()
  const shareHookRef = useRef(shareHook)
  // 렌더 중 ref 쓰기 금지(react-hooks/refs) — 커밋 후 동기화
  useEffect(() => {
    shareHookRef.current = shareHook
  })

  const [work, setWork] = useState<Work | null>(null)
  const [maker, setMaker] = useState<Maker | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const toast = useToast()

  useEffect(() => {
    let mounted = true
    ;(async () => {
      setIsLoading(true)
      const { getSharedWork, incrementViewCount } = shareHookRef.current
      const result = await getSharedWork(shareId)
      if (!mounted) return
      setWork(result)
      setIsLoading(false)
      if (result) {
        incrementViewCount(shareId) // 결과 무시
        const m = await fetchMaker(result.user_id)
        if (mounted) setMaker(m)
      }
    })()
    return () => {
      mounted = false
    }
  }, [shareId])

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <PairDots label="작품 불러오는 중" />
      </div>
    )
  }

  if (!work) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-16 md:px-8">
        <EmptyState variant="works" title="작품을 찾을 수 없어요" actionLabel="홈으로" actionHref="/" />
      </div>
    )
  }

  const templateId = work.builtin_template ?? work.template_id
  const startHref = templateId ? editorHref(templateId) : '/editor/new'
  const date = work.published_at
    ? new Date(work.published_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
    : null

  const copy = async () => {
    if (await copyToClipboard(window.location.href)) toast.success('링크를 복사했어요')
    else toast.error('링크를 복사하지 못했어요')
  }
  const toX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${work.title} #페어리`)}&url=${encodeURIComponent(window.location.href)}`
    window.open(url, '_blank', 'noopener,noreferrer,width=600,height=420')
  }
  // 모바일 공유 시트(카카오톡 등). 없으면 링크 복사
  const shareSheet = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: work.title, url: window.location.href })
        return
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
      }
    }
    copy()
  }

  const icon =
    'inline-flex size-11 items-center justify-center rounded-full border-[1.5px] border-line bg-card text-ink-soft transition-[border-color,transform] duration-[80ms] ease-press hover:border-ink-faint hover:text-ink active:translate-y-px'

  const makerRow = maker && (
    <>
      <PersonAvatar src={maker.avatar} size={36} />
      <span className="truncate text-sm font-bold text-ink">{maker.name}</span>
    </>
  )

  return (
    <div>
      <div className="mx-auto max-w-[560px] px-4 pb-16 pt-6 md:pb-20 md:pt-10">
        <article className="overflow-hidden rounded-[28px] border-[1.5px] border-line bg-card shadow-paper">
          <Thumb
            src={work.og_image_url || work.thumbnail_url}
            className="aspect-[4/5] rounded-none border-0 border-b-[1.5px] border-line"
          />
          <div className="p-5 md:p-7">
            <h1 className="break-words text-[24px] font-extrabold leading-tight text-ink md:text-[28px]">{work.title}</h1>
            <div className="mt-3 flex min-h-9 items-center justify-between gap-3">
              {maker?.username ? (
                <Link href={`/creator/${encodeURIComponent(maker.username)}`} className="flex min-w-0 items-center gap-2 hover:underline">
                  {makerRow}
                </Link>
              ) : (
                <span className="flex min-w-0 items-center gap-2">{makerRow}</span>
              )}
              {date && <span className="shrink-0 text-[13px] text-ink-faint">{date}</span>}
            </div>

            <Button asChild size="lg" className="mt-6 w-full">
              <Link href={startHref}>나도 이 틀 채우기</Link>
            </Button>
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" onClick={copy} aria-label="링크 복사" className={icon}>
                <Link2 className="size-[18px]" aria-hidden="true" />
              </button>
              <button type="button" onClick={toX} aria-label="X에 공유" className={icon}>
                <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
                  <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58l11.09 14.47Z" />
                </svg>
              </button>
              <button type="button" onClick={shareSheet} aria-label="다른 앱으로 공유" className={icon}>
                <Share className="size-[18px]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  )
}
