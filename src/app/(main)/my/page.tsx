'use client'

/** 서랍(내 것 첫 화면): 신원 줄 + 최근 작품 한 줄 + 자캐 한 줄 */

import { useState, useCallback, type ReactNode } from 'react'
import Link from 'next/link'
import { ChevronRight, Pencil, User } from 'lucide-react'
import { Button, EmptyState, ImageUpload, Input, Modal, Skeleton, useToast } from '@/components/ui'
import { Silhouette } from '@/components/ui/silhouette'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { PaperThumb } from '@/components/my/PaperThumb'
import { useAccountState } from '@/components/my/useAccountState'
import { FIELD_LABEL, TEXTAREA } from '@/components/my/field'
import { characterColors } from '@/components/characters/CharacterCard'
import { useUser } from '@/hooks/useUser'
import { useWorks } from '@/hooks/useWorks'
import { useCharacters } from '@/hooks/useCharacters'
import { getCatalogTemplate } from '@/lib/templates/catalog'
import { formatTimeAgo } from '@/lib/utils/editorUtils'
import { createClient } from '@/lib/supabase/client'
import { uploadAvatar } from '@/lib/supabase/storage'

const SHELF = 4
// 한 줄: 모바일은 옆으로 넘기고(칸 42%), 넓은 화면은 네 칸
const ROW =
  '-mx-4 grid auto-cols-[42%] grid-flow-col gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none] sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-4 sm:overflow-visible [&::-webkit-scrollbar]:hidden'

export default function MyDrawerPage() {
  const { user, profile, displayName, refreshProfile } = useUser()
  const state = useAccountState()
  const [editing, setEditing] = useState(false)

  const avatar = profile?.avatar_url || ''
  let sub = user?.email
  if (state === 'browser' || state === 'guest') sub = '이 브라우저에 저장'
  else if (state === 'anonymous') sub = '둘러보기'

  return (
    <div>
      <MyPageHeader
        title="서랍"
        action={
          user && profile ? (
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              <Pencil className="size-4" aria-hidden="true" />
              프로필 고치기
            </Button>
          ) : undefined
        }
      />

      {/* 데스크톱은 사이드바에 신원이 있다 — 모바일에서만 본문에 한 번 */}
      <section aria-label="프로필" className="flex items-center gap-4 md:hidden">
        <span className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-outline bg-sticker-mint text-on-sticker md:size-[72px]">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element -- 사용자 아바타(외부 주소)
            <img src={avatar} alt="" className="size-full object-cover" />
          ) : (
            <User className="size-7" strokeWidth={1.6} aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-bold text-ink">{profile?.display_name || displayName}</p>
          {sub && <p className="mt-0.5 truncate text-sm text-ink-soft">{sub}</p>}
          {profile?.bio && <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{profile.bio}</p>}
        </div>
      </section>

      <Shelves />

      {editing && profile && user && (
        <ProfileEditModal
          userId={user.id}
          profileId={profile.id}
          initial={{ name: profile.display_name || '', bio: profile.bio || '', avatar }}
          onClose={() => {
            refreshProfile() // 사진은 올리는 즉시 저장된다 — 취소해도 다시 읽는다
            setEditing(false)
          }}
          onSaved={() => {
            refreshProfile()
            setEditing(false)
          }}
        />
      )}
    </div>
  )
}

/** 최근 작품 · 자캐 두 줄. 둘 다 비면 빈 상태 하나 */
function Shelves() {
  const { works, isLoading: worksLoading } = useWorks()
  const { characters, isLoading: charsLoading } = useCharacters()

  if (worksLoading || charsLoading) {
    return (
      <div className="mt-10 space-y-10 md:mt-0" aria-hidden="true">
        {[0, 1].map((r) => (
          <div key={r}>
            <Skeleton className="mb-4 h-6 w-24" />
            <div className={ROW}>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="aspect-[4/5] h-auto rounded-[20px]" />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (works.length === 0 && characters.length === 0) {
    return (
      <div className="mt-10 rounded-[20px] border-[1.5px] border-dashed border-line bg-card md:mt-0">
        <EmptyState compact hideIllustration title="작품과 자캐가 없어요" actionLabel="틀 채우기" actionHref="/editor/new" />
      </div>
    )
  }

  const recentChars = [...characters]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, SHELF)

  return (
    <div className="mt-10 space-y-10 md:mt-0">
      <Shelf title="작품" count={works.length} href="/my/works" empty={{ label: '틀 채우기', href: '/editor/new' }}>
        {works.slice(0, SHELF).map((work) => (
          <Link key={work.id} href={work.href} className="group min-w-0">
            <PaperThumb
              src={work.thumbnail_url || work.template?.preview_url}
              palette={work.template ? getCatalogTemplate(work.template.id)?.palette : undefined}
              className="group-hover:border-outline"
            />
            <span className="mt-2.5 block truncate px-1 text-sm font-bold text-ink">{work.title || '제목 없음'}</span>
            <span className="block truncate px-1 text-xs text-ink-soft">
              {work.isLocal && '이 브라우저 · '}
              {formatTimeAgo(work.updated_at || work.created_at)}
            </span>
          </Link>
        ))}
      </Shelf>

      <Shelf
        title="자캐"
        count={characters.length}
        href="/my/characters"
        empty={{ label: '자캐 추가', href: '/my/characters/new' }}
      >
        {recentChars.map((c) => (
          <Link key={c.id} href={`/my/characters/edit?id=${c.id}`} className="group min-w-0">
            <span
              className="relative block aspect-square overflow-hidden rounded-[20px] border-[1.5px] border-line group-hover:border-outline"
              style={{ backgroundColor: c.avatar_url ? undefined : characterColors(c).main }}
            >
              {c.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- 사용자 그림
                <img src={c.avatar_url} alt="" className="size-full object-cover" />
              ) : (
                <Silhouette className="absolute inset-x-[18%] bottom-0 text-[rgb(46_34_38/0.22)]" />
              )}
            </span>
            <span className="mt-2.5 block truncate px-1 text-sm font-bold text-ink">{c.name}</span>
          </Link>
        ))}
      </Shelf>
    </div>
  )
}

function Shelf({
  title,
  count,
  href,
  empty,
  children,
}: {
  title: string
  count: number
  href: string
  empty: { label: string; href: string }
  children: ReactNode
}) {
  return (
    <section aria-labelledby={`shelf-${href}`}>
      <div className="mb-4 flex h-9 items-center gap-2">
        <h2 id={`shelf-${href}`} className="text-lg font-bold text-ink">
          {title}
        </h2>
        {count > 0 && <span className="text-sm tabular-nums text-ink-faint">{count}</span>}
        {count > 0 && (
          <Link
            href={href}
            className="-mr-2 ml-auto inline-flex h-9 items-center gap-0.5 rounded-full px-2 text-sm font-bold text-ink-soft hover:text-ink"
          >
            전체 보기
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
      {count > 0 ? (
        <div className={ROW}>{children}</div>
      ) : (
        <div className="flex h-24 items-center justify-center rounded-[20px] border-[1.5px] border-dashed border-line bg-card">
          <Button asChild size="sm" variant="outline">
            <Link href={empty.href}>{empty.label}</Link>
          </Button>
        </div>
      )}
    </section>
  )
}

function ProfileEditModal({
  userId,
  profileId,
  initial,
  onClose,
  onSaved,
}: {
  userId: string
  profileId: string
  initial: { name: string; bio: string; avatar: string }
  onClose: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState(initial.name)
  const [bio, setBio] = useState(initial.bio)
  const [avatar, setAvatar] = useState(initial.avatar)
  const [isSaving, setIsSaving] = useState(false)

  // 아바타는 올리는 즉시 저장된다(기존 동작)
  const handleAvatarUpload = useCallback(
    async (file: File): Promise<string | null> => {
      const result = await uploadAvatar(userId, file)
      if (!result.url) return null
      const { error } = await createClient().from('profiles').update({ avatar_url: result.url }).eq('id', userId)
      if (error) {
        toast.error('프로필 사진을 저장하지 못했어요')
        return null
      }
      return result.url
    },
    [userId, toast]
  )

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const { error } = await createClient()
        .from('profiles')
        .update({ display_name: name.trim(), bio })
        .eq('id', profileId)
      if (error) throw error
      onSaved()
    } catch (err) {
      console.error('Failed to update profile:', err)
      toast.error('프로필을 저장하지 못했어요')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal isOpen onClose={() => !isSaving && onClose()} title="프로필 고치기">
      <div className="mt-4 flex justify-center">
        <ImageUpload
          value={avatar || null}
          onChange={(url) => setAvatar(url || '')}
          onUpload={handleAvatarUpload}
          shape="circle"
          size="md"
          placeholder="사진"
          enableCrop
        />
      </div>
      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="profile-name" className={FIELD_LABEL}>
            닉네임
          </label>
          <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} />
        </div>
        <div>
          <label htmlFor="profile-bio" className={FIELD_LABEL}>
            소개
          </label>
          <textarea
            id="profile-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            maxLength={200}
            className={TEXTAREA}
          />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={onClose} disabled={isSaving}>
          취소
        </Button>
        <Button onClick={handleSave} isLoading={isSaving} disabled={!name.trim()}>
          저장
        </Button>
      </div>
    </Modal>
  )
}
