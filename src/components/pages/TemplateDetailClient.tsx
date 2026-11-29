'use client'

/**
 * /templates/[id] 「틀 상세」 — 왼쪽 큰 미리 보기(종이 위 한 장) · 오른쪽 이름 · 작가 · 단추 · 아래 비슷한 틀 · 댓글.
 * 같은 뼈대로 자료 상세도 그린다(주 단추: 파일 = 「내려받기」 · 주소만 = 「열기」).
 * id 풀이: 내장 틀(catalog) → 이 브라우저 자료(res_) → 서버 자료(UUID) → 서버 틀(UUID).
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Bookmark, Link2 } from 'lucide-react'
import { Button, EmptyState, Tag, useToast } from '@/components/ui'
import { CommentSection, LikeButton, PopIcon } from '@/components/social'
import { SectionErrorBoundary } from '@/components/common'
import { PurchaseButton } from '@/components/marketplace'
import { Thumb } from '@/components/ui/template-card'
import { CATEGORY_ICONS, TemplateTile, TILE_GRID, templatePrice, won } from '@/components/templates/Tiles'
import { useMarketplaceStore } from '@/stores/marketplaceStore'
import { useSubscriptionStore } from '@/stores/subscriptionStore'
import { useBookmarks } from '@/hooks/useBookmarks'
import { useResource } from '@/hooks/useResources'
import { useTemplate, useTemplates, type TemplateWithDetails } from '@/hooks/useTemplates'
import { IS_DEMO_MODE } from '@/lib/supabase/client'
import { getCatalogTemplate } from '@/lib/templates/catalog'
import { editorHref } from '@/lib/routes'
import { cn } from '@/lib/utils/cn'
import { copyToClipboard } from '@/lib/utils/clipboard'
import { getResourcePostById, isResourcePostId, toResourceViewModel } from '@/lib/utils/resourceStorage'
import { LICENSE_INFO, RESOURCE_CATEGORIES, resourceFormatLabel, resourceTarget, type Resource } from '@/types/resources'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface TemplateDetailClientProps {
  templateId: string
}

type Found =
  | { kind: 'template'; template: TemplateWithDetails }
  | { kind: 'resource'; resource: Resource; isLocal: boolean }

/** 이 브라우저에 올린 자료(localStorage) — 첫 렌더 뒤에 읽는다. undefined = 아직 안 읽음 */
function useLocalResource(id: string): Resource | null | undefined {
  const [value, setValue] = useState<Resource | null | undefined>(isResourcePostId(id) ? undefined : null)
  useEffect(() => {
    if (!isResourcePostId(id)) return
    const post = getResourcePostById(id)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 클라 전용 저장소 첫 읽기
    setValue(post ? toResourceViewModel(post) : null)
  }, [id])
  return value
}

export default function TemplateDetailClient({ templateId }: TemplateDetailClientProps) {
  const isServerId = !IS_DEMO_MODE && UUID.test(templateId)
  const isBuiltin = Boolean(getCatalogTemplate(templateId))

  const local = useLocalResource(templateId)
  const { resource: serverResource, isLoading: resourceLoading } = useResource(isServerId ? templateId : null)
  // 내장 틀이면 바로, 서버 id 면 자료가 없을 때 틀 테이블을 본다(F-16a)
  const { template, isLoading: templateLoading } = useTemplate(
    isBuiltin || (isServerId && !resourceLoading && !serverResource) ? templateId : null
  )

  let found: Found | null = null
  let loading = false
  if (template) found = { kind: 'template', template }
  else if (local) found = { kind: 'resource', resource: local, isLocal: true }
  else if (serverResource) found = { kind: 'resource', resource: serverResource, isLocal: false }
  else loading = local === undefined || (isServerId && (resourceLoading || templateLoading))

  if (loading) return <DetailSkeleton />

  if (!found) {
    return (
      <Shell back={{ href: '/templates', label: '틀' }}>
        <EmptyState variant="templates" title="틀을 찾을 수 없어요" actionLabel="틀 목록" actionHref="/templates" />
      </Shell>
    )
  }

  return found.kind === 'template' ? (
    <TemplateDetail template={found.template} />
  ) : (
    <ResourceDetail resource={found.resource} isLocal={found.isLocal} />
  )
}

// ─── 뼈대 ───────────────────────────────────────────────

function Shell({ back, children }: { back: { href: string; label: string }; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1120px] px-4 pb-16 pt-4 md:px-8 md:pb-20 md:pt-6">
      <Link
        href={back.href}
        className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {back.label}
      </Link>
      {children}
    </div>
  )
}

/** 왼쪽 미리 보기 + 오른쪽 정보. 데스크톱에서 오른쪽은 스크롤 따라 붙는다 */
function Layout({ preview, info }: { preview: ReactNode; info: ReactNode }) {
  return (
    <div className="mt-2 grid items-start gap-8 md:mt-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-12">
      {preview}
      <div className="flex min-w-0 flex-col md:sticky md:top-24">{info}</div>
    </div>
  )
}

/** 종이 위에 놓인 한 장: 꺼진 종이 판 + 가운데 카드 */
function Sheet({ children, ratio }: { children: ReactNode; ratio: string }) {
  return (
    <div className="bg-dots flex items-center justify-center rounded-[28px] border-[1.5px] border-line bg-paper-sunk p-5 md:p-10">
      <div className="w-full max-w-[280px] md:max-w-[440px]" style={{ aspectRatio: ratio }}>
        {children}
      </div>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 pb-16 pt-4 md:px-8 md:pt-6" aria-busy="true" aria-label="불러오는 중">
      <div className="h-11" />
      <div className="mt-2 grid gap-8 md:mt-4 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-12">
        <div className="aspect-[4/5] rounded-[28px] bg-paper-sunk" />
        <div>
          <div className="h-6 w-24 rounded-full bg-paper-sunk" />
          <div className="mt-4 h-9 w-3/4 rounded-full bg-paper-sunk" />
          <div className="mt-3 h-4 w-1/2 rounded-full bg-paper-sunk" />
          <div className="mt-8 grid grid-cols-2 gap-3">
            <div className="h-[52px] rounded-full bg-paper-sunk" />
            <div className="h-[52px] rounded-full bg-paper-sunk" />
          </div>
        </div>
      </div>
    </div>
  )
}

function Title({ children }: { children: ReactNode }) {
  return <h1 className="break-words text-[28px] font-extrabold leading-tight text-ink md:text-[34px]">{children}</h1>
}

function Tags({ tags, extra }: { tags: string[]; extra?: ReactNode }) {
  if (tags.length === 0 && !extra) return null
  return (
    <div className="mb-3 flex flex-wrap gap-1.5">
      {extra}
      {tags.map((t) => (
        <Tag key={t} variant="gray">
          {t}
        </Tag>
      ))}
    </div>
  )
}

/** 작가 줄: 아이디가 있으면 작가 페이지로 */
function Byline({ name, username }: { name: string; username?: string | null }) {
  const body = (
    <>
      <span className="text-ink-faint">작가</span>
      <span className="truncate font-bold text-ink">{name}</span>
    </>
  )
  return username ? (
    <Link href={`/creator/${encodeURIComponent(username)}`} className="mt-2 inline-flex max-w-full items-center gap-2 text-sm hover:underline">
      {body}
    </Link>
  ) : (
    <p className="mt-2 flex max-w-full items-center gap-2 text-sm">{body}</p>
  )
}

/** 공유: 링크 복사 · X */
function ShareButtons({ title }: { title: string }) {
  const toast = useToast()
  const copy = async () => {
    if (await copyToClipboard(window.location.href)) toast.success('링크를 복사했어요')
    else toast.error('링크를 복사하지 못했어요')
  }
  const toX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`${title} #페어리`)}&url=${encodeURIComponent(window.location.href)}`
    window.open(url, '_blank', 'noopener,noreferrer,width=600,height=420')
  }
  const icon =
    'inline-flex size-11 items-center justify-center rounded-full border-[1.5px] border-line bg-card text-ink-soft transition-[border-color,transform] duration-[80ms] ease-press hover:border-ink-faint hover:text-ink active:translate-y-px'
  return (
    <>
      <button type="button" onClick={copy} aria-label="링크 복사" className={icon}>
        <Link2 className="size-[18px]" aria-hidden="true" />
      </button>
      <button type="button" onClick={toX} aria-label="X에 공유" className={icon}>
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
          <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58l11.09 14.47Z" />
        </svg>
      </button>
    </>
  )
}

function BookmarkButton({ id }: { id: string }) {
  const toast = useToast()
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks()
  const on = isBookmarked(id)
  const [busy, setBusy] = useState(false)
  const toggle = async () => {
    if (busy) return
    setBusy(true)
    const ok = on ? await removeBookmark(id) : await addBookmark(id)
    setBusy(false)
    if (!ok) toast.error('로그인이 필요해요')
  }
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={on}
      className={cn(
        'inline-flex h-11 items-center justify-center gap-2 rounded-full border-[1.5px] bg-card px-4 text-sm font-bold text-ink',
        'transition-[border-color,transform] duration-[80ms] ease-press active:translate-y-px',
        on ? 'border-outline' : 'border-line hover:border-ink-faint'
      )}
    >
      <PopIcon on={on}>
        <Bookmark
          className={cn('size-[18px]', on ? 'fill-sticker-butter text-outline' : 'text-ink-soft')}
          strokeWidth={on ? 2 : 1.75}
          aria-hidden="true"
        />
      </PopIcon>
      {on ? '저장됨' : '저장'}
    </button>
  )
}

// ─── 틀 ─────────────────────────────────────────────────

function TemplateDetail({ template: t }: { template: TemplateWithDetails }) {
  const router = useRouter()
  const catalog = t.isBuiltin ? getCatalogTemplate(t.id) : undefined
  const price = templatePrice(t)
  const purchased = useMarketplaceStore((s) => s.hasPurchased(t.id))
  const locked = price !== null && !purchased
  const isServer = !t.isBuiltin && !IS_DEMO_MODE && UUID.test(t.id)
  const tags = t.tags.map((tag) => tag.name)
  const ratio = catalog ? `${catalog.width} / ${catalog.height}` : '4 / 5'

  return (
    <Shell back={{ href: '/templates', label: '틀' }}>
      <Layout
        preview={
          <Sheet ratio={ratio}>
            <Thumb src={t.preview_url} palette={catalog?.palette} className="size-full shadow-paper" />
          </Sheet>
        }
        info={
          <>
            <Tags tags={tags} extra={price !== null ? <Tag variant="premium" className="tabular-nums">{won(price)}</Tag> : null} />
            <Title>{t.title}</Title>
            {!t.isBuiltin && <Byline name={t.creator?.display_name ?? '손님'} username={t.creator?.username} />}
            {t.description && (
              <p className="mt-4 whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-soft">{t.description}</p>
            )}

            <div className="mt-7">
              {locked ? (
                <PurchaseButton
                  template={{
                    id: t.id,
                    title: t.title,
                    preview: t.preview_url ?? '',
                    creatorId: t.creator?.id ?? t.creator_id,
                    creatorName: t.creator?.display_name ?? '손님',
                    price: price!,
                    pricingType: 'paid',
                  }}
                  onUseTemplate={() => router.push(editorHref(t.id))}
                  size="lg"
                  fullWidth
                />
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button asChild size="lg">
                    <Link href={editorHref(t.id)}>이 틀 채우기</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href={editorHref(t.id, { collab: true })}>같이 채우기</Link>
                  </Button>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {isServer && <LikeButton templateId={t.id} initialLikeCount={t.like_count} />}
              {isServer && <BookmarkButton id={t.id} />}
              <ShareButtons title={t.title} />
            </div>
          </>
        }
      />

      <SimilarTemplates current={t} />

      {isServer && (
        <div className="mt-14 max-w-[720px] border-t border-line pt-10">
          <SectionErrorBoundary sectionName="댓글">
            <CommentSection templateId={t.id} />
          </SectionErrorBoundary>
        </div>
      )}
    </Shell>
  )
}

/** 같은 꼬리표 틀 4개(꼬리표가 없으면 아무 틀). 없으면 구역을 그리지 않는다 */
function SimilarTemplates({ current }: { current: TemplateWithDetails }) {
  const { templates } = useTemplates({ limit: 24 })
  const items = useMemo(() => {
    const mine = new Set(current.tags.map((t) => t.name))
    const others = templates.filter((t) => t.id !== current.id)
    const same = others.filter((t) => t.tags.some((tag) => mine.has(tag.name)))
    return [...same, ...others.filter((t) => !same.includes(t))].slice(0, 4)
  }, [templates, current])

  if (items.length === 0) return null
  return (
    <section aria-labelledby="similar-title" className="mt-14 md:mt-20">
      <h2 id="similar-title" className="font-display text-[24px] leading-tight text-ink md:text-[28px]">
        비슷한 틀
      </h2>
      <ul className={cn(TILE_GRID, 'mt-6')}>
        {items.map((t) => (
          <li key={t.id}>
            <TemplateTile template={t} />
          </li>
        ))}
      </ul>
    </section>
  )
}

// ─── 자료 ───────────────────────────────────────────────

function sizeLabel(kb: number) {
  if (!kb) return null
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)}MB` : `${kb}KB`
}

function ResourceDetail({ resource: r, isLocal }: { resource: Resource; isLocal: boolean }) {
  const toast = useToast()
  const { subscription, incrementDownloads, getRemainingDownloads } = useSubscriptionStore()
  const category = RESOURCE_CATEGORIES[r.category]
  const Icon = CATEGORY_ICONS[r.category]
  const paid = r.license === 'paid' && r.price ? r.price : null
  const purchased = useMarketplaceStore((s) => s.hasPurchased(r.id))
  const remaining = getRemainingDownloads()
  const target = resourceTarget(r, isLocal)
  const isLink = target?.kind === 'link'
  let linkHost = ''
  if (target?.kind === 'link') {
    try {
      linkHost = new URL(target.url).host
    } catch {
      linkHost = target.url
    }
  }

  const download = () => {
    if (paid !== null && !purchased) {
      toast.warning('구매 뒤에 내려받을 수 있어요')
      return
    }
    if (r.isPremium && subscription.tier === 'free') {
      toast.warning('프리미엄 자료예요')
      return
    }
    if (!target) {
      toast.warning('내려받을 파일이 없어요')
      return
    }
    // 월 한도는 파일만 센다(주소 열기는 세지 않는다)
    if (target.kind === 'file' && !incrementDownloads()) {
      toast.error('이번 달 내려받기를 다 썼어요')
      return
    }
    if (target.url.startsWith('data:')) {
      const a = document.createElement('a')
      a.href = target.url
      a.download = r.title
      a.click()
    } else {
      window.open(target.url, '_blank', 'noopener,noreferrer')
    }
  }

  const rows: [string, ReactNode][] = [
    ['종류', category?.nameKo],
    ['형식', resourceFormatLabel(r) || null],
    ['크기', sizeLabel(r.fileInfo.sizeKB)],
    ['이용', LICENSE_INFO[r.license]?.name],
    ['주소', linkHost || null],
  ].filter((row): row is [string, string] => Boolean(row[1]))

  return (
    <Shell back={{ href: '/templates?tab=resources', label: '자료' }}>
      <Layout
        preview={
          <Sheet ratio="4 / 5">
            <Thumb
              src={r.thumbnailUrl}
              fit="cover"
              className="size-full shadow-paper"
              fallback={
                <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                  <span className="flex size-24 items-center justify-center rounded-full border-[1.5px] border-[rgb(46_34_38/0.12)] bg-white/70 text-[#6B5A60]">
                    <Icon className="size-10" strokeWidth={1.5} />
                  </span>
                </div>
              }
            />
          </Sheet>
        }
        info={
          <>
            <Tags
              tags={r.tags}
              extra={
                <>
                  {paid !== null && <Tag variant="premium" className="tabular-nums">{won(paid)}</Tag>}
                  {isLocal && <Tag variant="outline">이 브라우저</Tag>}
                </>
              }
            />
            <Title>{r.title}</Title>
            {!isLocal && <Byline name={r.creator.displayName} username={r.creator.username || null} />}
            {r.description && (
              <p className="mt-4 whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-soft">{r.description}</p>
            )}

            <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y border-line py-4 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-ink-faint">{k}</dt>
                  <dd className="font-semibold text-ink tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6">
              {paid !== null && !purchased ? (
                <PurchaseButton
                  template={{
                    id: r.id,
                    title: r.title,
                    preview: r.thumbnailUrl,
                    creatorId: r.creator.id,
                    creatorName: r.creator.displayName,
                    price: paid,
                    pricingType: 'paid',
                  }}
                  onUseTemplate={download}
                  size="lg"
                  fullWidth
                />
              ) : (
                <Button size="lg" className="w-full" onClick={download}>
                  {isLink ? '열기' : '내려받기'}
                </Button>
              )}
              {target?.kind === 'file' && subscription.tier === 'free' && remaining <= 5 && (
                <p className="mt-3 flex items-center justify-between gap-3 text-sm text-ink-soft">
                  <span className="tabular-nums">이번 달 {remaining}회 남음</span>
                  <Link href="/premium" className="font-bold text-ink hover:underline">
                    프리미엄
                  </Link>
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <ShareButtons title={r.title} />
            </div>
          </>
        }
      />

    </Shell>
  )
}
