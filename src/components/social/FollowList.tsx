'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { EmptyState, PairDots, Silhouette } from '@/components/ui'
import { useCreatorProfile } from '@/hooks/useCreatorProfile'
import { useFollowers, useFollowing } from '@/hooks/useFollow'
import { FollowButton } from './FollowButton'

interface Person {
  id: string
  username: string | null
  display_name: string | null
  avatar_url: string | null
}

export function PersonAvatar({ src, size }: { src: string | null; size: number }) {
  return (
    <span
      className="flex shrink-0 items-end justify-center overflow-hidden rounded-full border-[1.5px] border-outline bg-sticker-paper"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- 사용자 아바타
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        <Silhouette className="w-[76%] text-[rgb(46_34_38/0.22)]" />
      )}
    </span>
  )
}

function Loading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <PairDots label="불러오는 중" />
    </div>
  )
}

/** /creator/[username]/followers · following — 작가 이름 머리 + 사람 줄 목록 */
export function FollowList({ username, kind }: { username: string; kind: 'followers' | 'following' }) {
  const { creator, isLoading, notFound } = useCreatorProfile(username)

  if (isLoading) return <Loading />

  if (notFound || !creator) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-16 md:px-8">
        <EmptyState variant="followers" title="작가를 찾을 수 없어요" actionLabel="작가 목록" actionHref="/creators" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[680px] px-4 pb-16 pt-4 md:px-8 md:pt-6">
      <Link
        href={`/creator/${encodeURIComponent(creator.username)}`}
        className="-ml-2 inline-flex h-11 max-w-full items-center gap-1.5 rounded-full px-2 text-sm font-bold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{creator.displayName}</span>
      </Link>
      <h1 className="mt-2 font-display text-[30px] leading-tight text-ink md:text-[36px]">
        {kind === 'followers' ? '팔로워' : '팔로잉'}
      </h1>
      {kind === 'followers' ? <FollowersBody userId={creator.id} /> : <FollowingBody userId={creator.id} />}
    </div>
  )
}

function FollowersBody({ userId }: { userId: string }) {
  const { followers, isLoading } = useFollowers(userId)
  return <People kind="followers" people={followers as Person[]} isLoading={isLoading} />
}

function FollowingBody({ userId }: { userId: string }) {
  const { following, isLoading } = useFollowing(userId)
  return <People kind="following" people={following as Person[]} isLoading={isLoading} />
}

function People({ kind, people, isLoading }: { kind: 'followers' | 'following'; people: Person[]; isLoading: boolean }) {
  if (isLoading) return <Loading />
  if (people.length === 0) {
    return (
      <EmptyState
        variant="followers"
        title={kind === 'followers' ? '팔로워가 없어요' : '팔로잉이 없어요'}
        actionLabel="작가 목록"
        actionHref="/creators"
      />
    )
  }
  return (
    <ul className="mt-6 flex flex-col divide-y divide-line border-y border-line">
      {people.map((p) => {
        const row = (
          <>
            <PersonAvatar src={p.avatar_url} size={48} />
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-bold text-ink">{p.display_name || p.username || '손님'}</span>
              {p.username && <span className="block truncate text-[13px] text-ink-faint">@{p.username}</span>}
            </span>
          </>
        )
        return (
          <li key={p.id} className="flex items-center gap-3 py-3">
            {p.username ? (
              <Link href={`/creator/${encodeURIComponent(p.username)}`} className="flex min-w-0 flex-1 items-center gap-3">
                {row}
              </Link>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-3">{row}</div>
            )}
            <FollowButton userId={p.id} size="sm" />
          </li>
        )
      })}
    </ul>
  )
}
