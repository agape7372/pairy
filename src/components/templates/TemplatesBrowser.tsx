'use client'

/**
 * /templates 「틀」 — 탭 둘(채우는 틀 · 자료) + 검색 + 칩 + 정렬. 처음 상태는 주소(?q · tab · tag · cat · sort)에서,
 * 바꾸면 주소도 맞춘다(머리 검색 칸 → ?q=, 머리 「자료」 → ?tab=resources).
 */

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Search, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { PageHeader, pageColumn } from '@/components/ui/page-header'
import { Tag } from '@/components/ui/tag'
import { useTemplates } from '@/hooks/useTemplates'
import { useResources } from '@/hooks/useResources'
import { IS_DEMO_MODE } from '@/lib/supabase/client'
import { TEMPLATE_CATALOG } from '@/lib/templates/catalog'
import { editorHref } from '@/lib/routes'
import { cn } from '@/lib/utils/cn'
import { getResourcePosts, toResourceViewModel } from '@/lib/utils/resourceStorage'
import { deleteCustomTemplate, getCustomTemplates, type CustomTemplate } from '@/lib/utils/customTemplateStorage'
import { RESOURCE_CATEGORIES, type Resource, type ResourceCategory } from '@/types/resources'
import { ResourceTile, TemplateTile, TileSkeletons, TILE_GRID } from './Tiles'
import { TemplateCard } from '@/components/ui/template-card'

type TabId = 'templates' | 'resources'
type TemplateSort = 'popular' | 'recent'
type ResourceSort = 'recent' | 'downloads'

const TABS: { id: TabId; label: string }[] = [
  { id: 'templates', label: '채우는 틀' },
  { id: 'resources', label: '자료' },
]

/** 자료 탭 종류 칩(페어틀은 「채우는 틀」 탭이 맡는다) */
const RESOURCE_KINDS = (['imeres', 'tretle', 'sessionlog', 'cocofolia', 'webgame', 'webapp', 'program'] as const).map((id) => ({
  id,
  label: RESOURCE_CATEGORIES[id].nameKo,
}))

const TEMPLATE_TAGS = [...new Set(TEMPLATE_CATALOG.flatMap((t) => t.tags))]

const TEMPLATE_SORTS: { id: TemplateSort; label: string }[] = [
  { id: 'popular', label: '인기' },
  { id: 'recent', label: '최신' },
]
const RESOURCE_SORTS: { id: ResourceSort; label: string }[] = [
  { id: 'recent', label: '최신' },
  { id: 'downloads', label: '내려받기' },
]

function matches(text: string, q: string) {
  return text.toLowerCase().includes(q)
}

export default function TemplatesBrowser() {
  const params = useSearchParams()
  const pathname = usePathname()

  const urlQ = params.get('q') ?? ''
  const tab: TabId = params.get('tab') === 'resources' ? 'resources' : 'templates'
  const tag = params.get('tag') ?? ''
  const cat = (RESOURCE_KINDS.some((k) => k.id === params.get('cat')) ? params.get('cat') : '') as ResourceCategory | ''
  const tSort: TemplateSort = params.get('sort') === 'recent' ? 'recent' : 'popular'
  const rSort: ResourceSort = params.get('sort') === 'downloads' ? 'downloads' : 'recent'

  /** 주소 한 칸을 바꾼다(기록은 쌓지 않음). Next 가 history.replaceState 를 useSearchParams 에 이어 준다 */
  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    const qs = next.toString()
    window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname)
  }

  // 검색 칸: 입력은 자기 상태(한글 조합이 끊기지 않게), 주소는 따라간다. 밖(머리 검색)에서 주소가 바뀌면 칸도 따라간다.
  const [query, setQuery] = useState(urlQ)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 머리 검색 칸에서 온 ?q= 를 칸에 맞춘다
    setQuery((cur) => (cur.trim() === urlQ.trim() ? cur : urlQ))
  }, [urlQ])
  // 서버 조회는 250ms 멈춘 뒤에
  const [search, setSearch] = useState(urlQ.trim())
  useEffect(() => {
    const id = window.setTimeout(() => setSearch(query.trim()), 250)
    return () => window.clearTimeout(id)
  }, [query])

  const searchLabel = tab === 'resources' ? '자료 찾기' : '틀 찾기'

  const onQueryChange = (value: string) => {
    setQuery(value)
    setParams({ q: value.trim() || null })
  }

  return (
    <div>
      <PageHeader
        id="templates-title"
        title={tab === 'resources' ? '자료' : '틀'}
        action={
          <>
            <SearchField
              label={searchLabel}
              value={query}
              onChange={onQueryChange}
              className="hidden w-[340px] md:block lg:w-[400px]"
            />
            <Button asChild variant="secondary" size="sm" className="h-11 md:px-5 md:text-[15px]">
              <Link href={tab === 'resources' ? '/resources/new' : '/templates/new'}>
                {tab === 'resources' ? '자료 올리기' : '틀 올리기'}
              </Link>
            </Button>
          </>
        }
      >
        <SearchField label={searchLabel} value={query} onChange={onQueryChange} className="mt-5 md:hidden" />
        <Tabs value={tab} onChange={(id) => setParams({ tab: id === 'templates' ? null : id, tag: null, cat: null, sort: null })} />
      </PageHeader>

      <div
        key={tab}
        id={`panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className={cn(pageColumn('wide'), 'animate-paper-in pb-16 pt-6 md:pb-20 md:pt-8')}
      >
        {tab === 'templates' ? (
          <TemplatesPanel
            search={search}
            tag={tag}
            sort={tSort}
            onTag={(v) => setParams({ tag: v || null })}
            onSort={(v) => setParams({ sort: v === 'popular' ? null : v })}
            onReset={() => {
              onQueryChange('')
              setParams({ q: null, tag: null })
            }}
          />
        ) : (
          <ResourcesPanel
            search={search}
            cat={cat}
            sort={rSort}
            onCat={(v) => setParams({ cat: v || null })}
            onSort={(v) => setParams({ sort: v === 'recent' ? null : v })}
            onReset={() => {
              onQueryChange('')
              setParams({ q: null, cat: null })
            }}
          />
        )}
      </div>
    </div>
  )
}

function SearchField({
  label,
  value,
  onChange,
  className,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  className?: string
}) {
  return (
    <div role="search" className={cn('relative w-full', className)}>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-ink-faint" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-label={label}
        enterKeyHint="search"
        className={cn(
          'h-11 w-full rounded-full border-[1.5px] border-line bg-card pl-11 pr-11 text-base text-ink',
          'placeholder:text-ink-faint transition-[border-color] duration-150 ease-out',
          'hover:border-ink-faint focus:border-outline focus:outline-none [&::-webkit-search-cancel-button]:hidden'
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="검색어 지우기"
          className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-faint hover:bg-paper-sunk hover:text-ink"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

function Tabs({ value, onChange }: { value: TabId; onChange: (id: TabId) => void }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    const next = value === 'templates' ? 'resources' : 'templates'
    onChange(next)
    refs.current[next]?.focus()
  }
  return (
    <div role="tablist" aria-label="틀 종류" className="mt-6 flex gap-6 md:mt-8" onKeyDown={onKeyDown}>
      {TABS.map((t) => {
        const selected = t.id === value
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el
            }}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`panel-${t.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn(
              'relative -mb-px h-12 text-base font-bold transition-colors',
              'after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full',
              selected ? 'text-ink after:bg-sticker-pink' : 'text-ink-faint after:bg-transparent hover:text-ink-soft'
            )}
          >
            {t.label}
          </button>
        )
      })}
    </div>
  )
}

/** 칩 줄 + 정렬. 모바일은 칩(가로 스크롤) 아래 줄에 정렬, 데스크톱은 한 줄 오른쪽 */
function Toolbar<C extends string, S extends string>({
  chips,
  chip,
  onChip,
  sorts,
  sort,
  onSort,
  label,
}: {
  chips: { id: C; label: string }[]
  chip: C | ''
  onChip: (v: C | '') => void
  sorts: { id: S; label: string }[]
  sort: S
  onSort: (v: S) => void
  label: string
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      <div
        role="group"
        aria-label={label}
        className="-mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <Chip size="sm" selected={!chip} onClick={() => onChip('')} className="h-11">
          전체
        </Chip>
        {chips.map((c) => (
          <Chip key={c.id} size="sm" selected={chip === c.id} onClick={() => onChip(chip === c.id ? '' : c.id)} className="h-11">
            {c.label}
          </Chip>
        ))}
      </div>
      <div role="group" aria-label="정렬" className="flex h-11 shrink-0 items-center self-start rounded-full border-[1.5px] border-line bg-card p-0.5 md:self-auto">
        {sorts.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={sort === s.id}
            onClick={() => onSort(s.id)}
            className={cn(
              'h-full rounded-full px-4 text-[13px] font-semibold transition-colors',
              sort === s.id ? 'bg-paper-sunk text-ink' : 'text-ink-faint hover:text-ink'
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function TemplatesPanel({
  search,
  tag,
  sort,
  onTag,
  onSort,
  onReset,
}: {
  search: string
  tag: string
  sort: TemplateSort
  onTag: (v: string) => void
  onSort: (v: TemplateSort) => void
  onReset: () => void
}) {
  const { templates, isLoading, hasMore, loadMore } = useTemplates({
    tag: tag || undefined,
    search: search || undefined,
    sortBy: sort,
    limit: 24,
  })

  // 이 브라우저에서 만든 틀(틀 올리기 · 브라우저 저장)
  const [mine, setMine] = useState<CustomTemplate[]>([])
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 클라 전용 저장소 첫 읽기
    setMine(getCustomTemplates())
  }, [])
  const q = search.toLowerCase()
  const myVisible = mine.filter((t) => (!q || matches(t.title, q)) && (!tag || t.tags.includes(tag)))
  const [deleting, setDeleting] = useState<CustomTemplate | null>(null)

  const chips = TEMPLATE_TAGS.map((t) => ({ id: t, label: t }))
  const filtered = Boolean(search || tag)

  return (
    <>
      <Toolbar label="꼬리표" chips={chips} chip={tag} onChip={onTag} sorts={TEMPLATE_SORTS} sort={sort} onSort={onSort} />

      {myVisible.length > 0 && (
        <section aria-labelledby="mine-title" className="mt-8">
          <h2 id="mine-title" className="text-lg font-bold text-ink">
            내가 만든 틀
          </h2>
          <ul className={cn(TILE_GRID, 'mt-4')}>
            {myVisible.map((t) => (
              <li key={t.id} className="relative">
                <TemplateCard
                  id={t.id}
                  href={editorHref(t.id)}
                  title={t.title}
                  sub={<span className="tabular-nums">{t.canvasSize.width}×{t.canvasSize.height}</span>}
                  src={t.compositeImage}
                  badges={
                    <Tag variant="outline" className="absolute bottom-3 left-3">
                      이 브라우저
                    </Tag>
                  }
                  className="[&>div:last-child]:pr-10"
                />
                <button
                  type="button"
                  onClick={() => setDeleting(t)}
                  aria-label={`${t.title} 지우기`}
                  className="absolute bottom-0 right-0 z-10 flex size-10 items-center justify-center rounded-full text-ink-faint hover:bg-paper-sunk hover:text-ink"
                >
                  <Trash2 className="size-[18px]" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <h2 className="mt-12 text-lg font-bold text-ink">모든 틀</h2>
        </section>
      )}

      <div className={myVisible.length > 0 ? 'mt-4' : 'mt-6 md:mt-8'}>
        {isLoading && templates.length === 0 ? (
          <TileSkeletons />
        ) : templates.length === 0 ? (
          filtered ? (
            <EmptyState variant="search" title="찾는 틀이 없어요" actionLabel="전체 보기" onAction={onReset} />
          ) : (
            <EmptyState variant="templates" title="틀이 없어요" actionLabel="틀 올리기" actionHref="/templates/new" />
          )
        ) : (
          <>
            <ul className={TILE_GRID}>
              {templates.map((t) => (
                <li key={t.id}>
                  <TemplateTile template={t} />
                </li>
              ))}
            </ul>
            {hasMore && (
              <div className="mt-10 flex justify-center">
                <Button variant="secondary" onClick={loadMore} isLoading={isLoading}>
                  더 보기
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <Modal isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} title="이 틀을 지울까요?" size="sm">
        <p className="truncate text-sm text-ink-soft">{deleting?.title}</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            취소
          </Button>
          <Button
            onClick={() => {
              if (deleting) deleteCustomTemplate(deleting.id)
              setMine(getCustomTemplates())
              setDeleting(null)
            }}
          >
            지우기
          </Button>
        </div>
      </Modal>
    </>
  )
}

function ResourcesPanel({
  search,
  cat,
  sort,
  onCat,
  onSort,
  onReset,
}: {
  search: string
  cat: ResourceCategory | ''
  sort: ResourceSort
  onCat: (v: ResourceCategory | '') => void
  onSort: (v: ResourceSort) => void
  onReset: () => void
}) {
  // 서버 자료(설정 있음) / 이 브라우저에 올린 자료(브라우저 모드)
  const { resources: server, isLoading: serverLoading, error, refetch } = useResources()
  const [local, setLocal] = useState<Resource[] | null>(null)
  useEffect(() => {
    if (!IS_DEMO_MODE) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 클라 전용 저장소 첫 읽기
    setLocal(getResourcePosts().map(toResourceViewModel))
  }, [])

  const isLoading = IS_DEMO_MODE ? local === null : serverLoading

  const list = useMemo(() => {
    const all = IS_DEMO_MODE ? (local ?? []) : server
    const q = search.toLowerCase()
    const hit = all.filter(
      (r) =>
        (!cat || r.category === cat) &&
        (!q || matches(r.title, q) || matches(r.creator.displayName, q) || r.tags.some((t) => matches(t, q)))
    )
    return sort === 'downloads'
      ? [...hit].sort((a, b) => b.stats.downloads - a.stats.downloads)
      : [...hit].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  }, [local, server, search, cat, sort])

  const filtered = Boolean(search || cat)

  return (
    <>
      <Toolbar label="종류" chips={RESOURCE_KINDS} chip={cat} onChip={onCat} sorts={RESOURCE_SORTS} sort={sort} onSort={onSort} />
      <div className="mt-6 md:mt-8">
        {isLoading ? (
          <TileSkeletons />
        ) : error ? (
          <EmptyState title="자료를 불러오지 못했어요" actionLabel="다시 시도" onAction={refetch} />
        ) : list.length === 0 ? (
          filtered ? (
            <EmptyState variant="search" title="찾는 자료가 없어요" actionLabel="전체 보기" onAction={onReset} />
          ) : (
            <EmptyState variant="templates" title="자료가 없어요" actionLabel="자료 올리기" actionHref="/resources/new" />
          )
        ) : (
          <ul className={TILE_GRID}>
            {list.map((r) => (
              <li key={r.id}>
                <ResourceTile resource={r} isLocal={IS_DEMO_MODE} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
