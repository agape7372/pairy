'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart } from 'lucide-react'
import { Button, Modal, PairDots, Silhouette, useToast } from '@/components/ui'
import { useComments } from '@/hooks/useComments'
import { useUser } from '@/hooks/useUser'
import { cn } from '@/lib/utils/cn'
import type { CommentWithUser } from '@/types/database.types'
import { PopIcon } from './PopIcon'

interface CommentSectionProps {
  templateId: string
  className?: string
}

const field =
  'w-full resize-none rounded-[14px] border-[1.5px] border-line bg-card px-4 py-3 text-[15px] text-ink placeholder:text-ink-faint ' +
  'transition-[border-color] duration-150 ease-out hover:border-ink-faint focus:border-outline focus:outline-none'

function relativeTime(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간 전`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}일 전`
  return new Date(dateStr).toLocaleDateString('ko-KR')
}

function Avatar({ src, size = 40 }: { src?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false)
  return (
    <span
      className="flex shrink-0 items-end justify-center overflow-hidden rounded-full border-[1.5px] border-line bg-paper-sunk"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- 사용자 아바타
        <img src={src} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <Silhouette className="w-[78%] text-ink-faint/50" />
      )}
    </span>
  )
}

export function CommentSection({ templateId, className }: CommentSectionProps) {
  const { comments, isLoading, addComment, editComment, deleteComment, likeComment, unlikeComment } =
    useComments(templateId)
  const { user, isLoading: userLoading } = useUser()
  const pathname = usePathname()
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  const total = comments.reduce((n, c) => n + 1 + (c.replies?.length ?? 0), 0)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    const ok = await addComment(text.trim())
    setBusy(false)
    if (ok) setText('')
    else toast.error('댓글을 저장하지 못했어요')
  }

  const item = (c: CommentWithUser, isReply = false) => (
    <CommentItem
      key={c.id}
      comment={c}
      isReply={isReply}
      isMine={Boolean(user && c.user_id === user.id)}
      canWrite={Boolean(user)}
      onReply={addComment}
      onEdit={editComment}
      onAskDelete={setDeleting}
      onLike={c.isLiked ? unlikeComment : likeComment}
    >
      {c.replies?.map((r) => item(r, true))}
    </CommentItem>
  )

  return (
    <section aria-labelledby="comments-title" className={className}>
      <h2 id="comments-title" className="flex items-baseline gap-2 text-xl font-bold text-ink">
        댓글
        {total > 0 && <span className="text-base font-semibold text-ink-faint tabular-nums">{total}</span>}
      </h2>

      <div className="mt-5">
        {!userLoading && (user ? (
          <form onSubmit={submit} className="flex flex-col gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="댓글"
              aria-label="댓글"
              rows={3}
              maxLength={1000}
              className={field}
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={!text.trim()} isLoading={busy}>
                등록
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-[20px] border-[1.5px] border-line bg-card px-5 py-4">
            <p className="text-[15px] font-semibold text-ink">로그인이 필요해요</p>
            <Button asChild size="sm" variant="secondary">
              <Link href={`/login?redirectTo=${encodeURIComponent(pathname)}`}>로그인</Link>
            </Button>
          </div>
        ))}
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <PairDots label="댓글 불러오는 중" />
          </div>
        ) : comments.length === 0 ? (
          <p className="py-6 text-center text-[15px] text-ink-faint">댓글이 없어요</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">{comments.map((c) => item(c))}</ul>
        )}
      </div>

      <Modal isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} title="댓글을 지울까요?" size="sm">
        <div className="mt-2 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            취소
          </Button>
          <Button
            onClick={async () => {
              const id = deleting
              setDeleting(null)
              if (id && !(await deleteComment(id))) toast.error('지우지 못했어요')
            }}
          >
            지우기
          </Button>
        </div>
      </Modal>
    </section>
  )
}

interface CommentItemProps {
  comment: CommentWithUser
  isReply: boolean
  isMine: boolean
  canWrite: boolean
  onReply: (content: string, parentId: string) => Promise<boolean>
  onEdit: (commentId: string, content: string) => Promise<boolean>
  onAskDelete: (commentId: string) => void
  onLike: (commentId: string) => Promise<boolean>
  children?: React.ReactNode
}

function CommentItem({ comment, isReply, isMine, canWrite, onReply, onEdit, onAskDelete, onLike, children }: CommentItemProps) {
  const toast = useToast()
  const [mode, setMode] = useState<'view' | 'edit' | 'reply'>('view')
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!draft.trim() || busy) return
    setBusy(true)
    const ok = mode === 'edit' ? await onEdit(comment.id, draft.trim()) : await onReply(draft.trim(), comment.id)
    setBusy(false)
    if (ok) {
      setMode('view')
      setDraft('')
    } else toast.error('댓글을 저장하지 못했어요')
  }

  const like = async () => {
    if (!(await onLike(comment.id))) toast.error('로그인이 필요해요')
  }

  const action = 'h-8 rounded-full px-2 text-[13px] font-semibold text-ink-faint transition-colors hover:text-ink'

  return (
    <li className={cn('flex gap-3', isReply ? 'pt-4' : 'py-5')}>
      <Avatar src={comment.user.avatar_url} size={isReply ? 32 : 40} />
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-sm font-bold text-ink">{comment.user.display_name || '손님'}</span>
          <span className="shrink-0 text-xs text-ink-faint">
            {relativeTime(comment.created_at)}
            {comment.is_edited && ' · 고침'}
          </span>
        </p>

        {mode !== 'edit' && (
          <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink">{comment.content}</p>
        )}

        {mode !== 'view' && (
          <div className="mt-2 flex flex-col gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label={mode === 'edit' ? '댓글 고치기' : '답글'}
              placeholder={mode === 'edit' ? undefined : '답글'}
              rows={2}
              maxLength={1000}
              autoFocus
              className={field}
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setMode('view')}>
                취소
              </Button>
              <Button size="sm" onClick={save} disabled={!draft.trim()} isLoading={busy}>
                {mode === 'edit' ? '저장' : '등록'}
              </Button>
            </div>
          </div>
        )}

        <div className="-ml-2 mt-1 flex items-center gap-1">
          <button
            type="button"
            onClick={like}
            aria-pressed={Boolean(comment.isLiked)}
            aria-label={comment.isLiked ? '좋아요 취소' : '좋아요'}
            className={cn(action, 'inline-flex items-center gap-1')}
          >
            <PopIcon on={Boolean(comment.isLiked)}>
              <Heart
                className={cn('size-4', comment.isLiked && 'fill-sticker-pink text-outline')}
                aria-hidden="true"
              />
            </PopIcon>
            <span className="tabular-nums">{comment.like_count}</span>
          </button>
          {!isReply && canWrite && mode === 'view' && (
            <button type="button" className={action} onClick={() => setMode('reply')}>
              답글
            </button>
          )}
          {isMine && mode === 'view' && (
            <>
              <button
                type="button"
                className={action}
                onClick={() => {
                  setDraft(comment.content)
                  setMode('edit')
                }}
              >
                고치기
              </button>
              <button type="button" className={action} onClick={() => onAskDelete(comment.id)}>
                지우기
              </button>
            </>
          )}
        </div>

        {children && <ul className="flex flex-col">{children}</ul>}
      </div>
    </li>
  )
}
