'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ExternalLink, Link2, Pencil, Trash2 } from 'lucide-react'
import { Button, EmptyState, Input, Modal, Skeleton, useToast } from '@/components/ui'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { PaperThumb } from '@/components/my/PaperThumb'
import { CardMenu, type CardMenuItem } from '@/components/my/CardMenu'
import { ConfirmDialog } from '@/components/my/ConfirmDialog'
import { CARD_GRID } from '@/components/my/field'
import { useWorks, type WorkWithTemplate } from '@/hooks/useWorks'
import { useShareWork } from '@/hooks/useShareWork'
import { getCatalogTemplate } from '@/lib/templates/catalog'
import { copyToClipboard } from '@/lib/utils/clipboard'
import { formatTimeAgo } from '@/lib/utils/editorUtils'

export default function MyWorksPage() {
  const router = useRouter()
  const toast = useToast()
  const { works, isLoading, error, refetch, updateWork, deleteWork } = useWorks()
  const { generateShareLink } = useShareWork()

  const [renaming, setRenaming] = useState<WorkWithTemplate | null>(null)
  const [deleting, setDeleting] = useState<WorkWithTemplate | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // 공유는 서버 작품만 — 링크(일부 공개)를 만들거나 있던 것을 복사한다
  const handleShare = async (work: WorkWithTemplate) => {
    const share = await generateShareLink(work.id)
    if (!share) {
      toast.error('링크를 만들지 못했어요')
      return
    }
    const url = share.shareUrl
    if (navigator.share) {
      navigator.share({ title: work.title, url }).catch(() => {})
      return
    }
    if (await copyToClipboard(url)) toast.success('링크를 복사했어요')
    else toast.error('링크를 복사하지 못했어요')
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setIsDeleting(true)
    const ok = await deleteWork(deleting.id)
    setIsDeleting(false)
    setDeleting(null)
    if (ok) toast.success('작품을 지웠어요')
    else toast.error('지우지 못했어요')
  }

  const menuFor = (work: WorkWithTemplate): CardMenuItem[] => [
    {
      label: '열기',
      icon: ExternalLink,
      onSelect: () => router.push(work.href),
    },
    ...(work.isLocal
      ? []
      : [
          {
            label: '링크 복사',
            icon: Link2,
            onSelect: () => void handleShare(work),
          },
        ]),
    { label: '이름 바꾸기', icon: Pencil, onSelect: () => setRenaming(work) },
    {
      label: '지우기',
      icon: Trash2,
      onSelect: () => setDeleting(work),
      danger: true,
    },
  ]

  return (
    <div>
      <MyPageHeader
        title="작품"
        count={works.length}
        action={
          works.length > 0 && (
            <Button asChild size="sm">
              <Link href="/editor/new">틀 채우기</Link>
            </Button>
          )
        }
      />

      {isLoading ? (
        <ul className={CARD_GRID} aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <li key={i}>
              <Skeleton className="aspect-[4/5] h-auto rounded-[20px]" />
              <Skeleton className="mx-1 mt-3 h-4 w-2/3" />
              <Skeleton className="mx-1 mt-2 h-3 w-1/3" />
            </li>
          ))}
        </ul>
      ) : error && works.length === 0 ? (
        <EmptyState title="작품을 불러오지 못했어요" actionLabel="다시 시도" onAction={refetch} />
      ) : works.length === 0 ? (
        <div className="rounded-[20px] border-[1.5px] border-dashed border-line bg-card">
          <EmptyState
            variant="works"
            title="아직 만든 작품이 없어요"
            actionLabel="틀 채우기"
            actionHref="/editor/new"
          />
        </div>
      ) : (
        <ul className={CARD_GRID}>
          {works.map((work) => (
            <li key={work.id} className="group min-w-0">
              <Link href={work.href} className="relative block rounded-[20px]" tabIndex={-1} aria-hidden="true">
                <PaperThumb
                  src={work.thumbnail_url || work.template?.preview_url}
                  palette={work.template ? getCatalogTemplate(work.template.id)?.palette : undefined}
                  className="group-hover:border-outline"
                />
              </Link>
              <div className="mt-3 flex items-start gap-1 pl-1">
                <div className="min-w-0 flex-1">
                  <Link href={work.href} className="block truncate text-[15px] font-bold leading-snug text-ink">
                    {work.title || '제목 없음'}
                  </Link>
                  <p className="mt-0.5 truncate text-[13px] leading-snug text-ink-soft">
                    {work.isLocal && '이 브라우저 · '}
                    {formatTimeAgo(work.updated_at || work.created_at)}
                  </p>
                </div>
                <CardMenu label={`${work.title} 메뉴`} items={menuFor(work)} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {renaming && (
        <RenameModal
          initial={renaming.title}
          onClose={() => setRenaming(null)}
          onSave={async (title) => {
            const ok = await updateWork(renaming.id, { title })
            setRenaming(null)
            if (ok) toast.success('이름을 바꿨어요')
            else toast.error('바꾸지 못했어요')
          }}
        />
      )}

      <ConfirmDialog
        isOpen={!!deleting}
        title="작품을 지울까요?"
        detail={deleting?.title}
        confirmLabel="지우기"
        danger
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}

function RenameModal({
  initial,
  onClose,
  onSave,
}: {
  initial: string
  onClose: () => void
  onSave: (title: string) => Promise<void>
}) {
  const [title, setTitle] = useState(initial)
  const [isSaving, setIsSaving] = useState(false)
  const value = title.trim()

  const submit = async () => {
    if (!value || isSaving) return
    setIsSaving(true)
    await onSave(value)
  }

  return (
    <Modal isOpen onClose={() => !isSaving && onClose()} title="이름 바꾸기" size="sm">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="작품 이름"
          maxLength={60}
          autoFocus
          className="mt-3"
        />
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            취소
          </Button>
          <Button type="submit" isLoading={isSaving} disabled={!value}>
            저장
          </Button>
        </div>
      </form>
    </Modal>
  )
}
