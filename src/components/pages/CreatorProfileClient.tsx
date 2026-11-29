'use client'

import Link from 'next/link'
import { ArrowLeft, Link2 } from 'lucide-react'
import { Button, EmptyState, useToast } from '@/components/ui'
import { FollowButton } from '@/components/social'
import { PersonAvatar } from '@/components/social/FollowList'
import { PlainTemplateTile, TILE_GRID, TileSkeletons } from '@/components/templates/Tiles'
import { useFollow } from '@/hooks/useFollow'
import { useCreatorProfile, type CreatorProfile } from '@/hooks/useCreatorProfile'
import { copyToClipboard } from '@/lib/utils/clipboard'

interface CreatorProfileClientProps {
  username: string
}

const back = (
  <Link
    href="/creators"
    className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-ink-soft hover:text-ink"
  >
    <ArrowLeft className="size-4" aria-hidden="true" />
    작가
  </Link>
)

export default function CreatorProfileClient({ username }: CreatorProfileClientProps) {
  // 실 profiles 조회(F-22). 익명(이름 없는) 프로필은 훅이 뺀다
  const { creator, isLoading, notFound } = useCreatorProfile(username)

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 pb-16 pt-4 md:px-8 md:pt-6" aria-busy="true">
        {back}
        <div className="mt-4 flex items-center gap-5">
          <div className="size-20 shrink-0 rounded-full bg-paper-sunk md:size-28" />
          <div className="flex-1">
            <div className="h-7 w-40 rounded-full bg-paper-sunk" />
            <div className="mt-3 h-4 w-24 rounded-full bg-paper-sunk" />
          </div>
        </div>
        <div className="mt-12">
          <TileSkeletons count={4} />
        </div>
      </div>
    )
  }

  if (notFound || !creator) {
    return (
      <div className="mx-auto max-w-[1120px] px-4 pb-16 pt-4 md:px-8 md:pt-6">
        {back}
        <EmptyState variant="followers" title="작가를 찾을 수 없어요" actionLabel="작가 목록" actionHref="/creators" />
      </div>
    )
  }

  return <Profile creator={creator} />
}

function Profile({ creator }: { creator: CreatorProfile }) {
  const toast = useToast()
  const { followerCount } = useFollow(creator.id)
  const followers = followerCount || creator.stats.followers
  const base = `/creator/${encodeURIComponent(creator.username)}`

  const share = async () => {
    if (await copyToClipboard(window.location.href)) toast.success('링크를 복사했어요')
    else toast.error('링크를 복사하지 못했어요')
  }

  const stat = 'inline-flex items-baseline gap-1.5'
  const num = 'font-bold text-ink tabular-nums'

  return (
    <div>
      <section aria-labelledby="creator-name" className="bg-dots border-b border-line">
        <div className="mx-auto max-w-[1120px] px-4 pb-8 pt-4 md:px-8 md:pb-12 md:pt-6">
          {back}
          <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex min-w-0 items-center gap-4 md:gap-6">
              <span className="md:hidden">
                <PersonAvatar src={creator.avatarUrl} size={80} />
              </span>
              <span className="hidden md:block">
                <PersonAvatar src={creator.avatarUrl} size={112} />
              </span>
              <div className="min-w-0">
                <h1 id="creator-name" className="truncate text-[26px] font-extrabold leading-tight text-ink md:text-[34px]">
                  {creator.displayName}
                </h1>
                <p className="mt-0.5 truncate text-sm text-ink-faint">@{creator.username}</p>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                  <span className={stat}>
                    틀 <span className={num}>{creator.stats.totalTemplates}</span>
                  </span>
                  <Link href={`${base}/followers`} className={`${stat} hover:text-ink`}>
                    팔로워 <span className={num}>{followers.toLocaleString('ko-KR')}</span>
                  </Link>
                  <Link href={`${base}/following`} className="hover:text-ink">
                    팔로잉
                  </Link>
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <FollowButton userId={creator.id} className="flex-1 md:flex-none" />
              <Button variant="outline" onClick={share} aria-label="링크 복사" className="w-11 px-0">
                <Link2 className="size-[18px]" aria-hidden="true" />
              </Button>
            </div>
          </div>
          {creator.bio && (
            <p className="mt-5 max-w-[560px] whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-soft">
              {creator.bio}
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="creator-templates" className="mx-auto max-w-[1120px] px-4 pb-16 pt-8 md:px-8 md:pb-20 md:pt-12">
        <h2 id="creator-templates" className="font-display text-[24px] leading-tight text-ink md:text-[28px]">
          올린 틀
        </h2>
        {creator.templates.length === 0 ? (
          <EmptyState variant="templates" title="올린 틀이 없어요" actionLabel="틀 둘러보기" actionHref="/templates" />
        ) : (
          <ul className={`${TILE_GRID} mt-6`}>
            {creator.templates.map((t) => (
              <li key={t.id}>
                <PlainTemplateTile id={t.id} title={t.title} src={t.previewUrl} likes={t.likeCount} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
