'use client'

import { AppWindow, Dices, Gamepad2, Image as ImageIcon, PenLine, ScrollText, Terminal, Users, type LucideIcon } from 'lucide-react'
import { Tag } from '@/components/ui/tag'
import { TemplateCard } from '@/components/ui/template-card'
import type { TemplateWithDetails } from '@/hooks/useTemplates'
import { getCatalogTemplate } from '@/lib/templates/catalog'
import { RESOURCE_CATEGORIES, resourceFormatLabel, type Resource, type ResourceCategory } from '@/types/resources'

/** 틀 · 자료 격자: 모바일 2열 · 태블릿 3열 · 데스크톱 4열 */
export const TILE_GRID =
  'grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:grid-cols-3 md:gap-x-6 md:gap-y-8 lg:grid-cols-4'

export const CATEGORY_ICONS: Record<ResourceCategory, LucideIcon> = {
  imeres: ImageIcon,
  tretle: PenLine,
  pairtl: Users,
  sessionlog: ScrollText,
  cocofolia: Dices,
  webgame: Gamepad2,
  webapp: AppWindow,
  program: Terminal,
}

export const won = (n: number) => `₩${n.toLocaleString('ko-KR')}`

/** 틀이 유료면 가격(내장 틀은 늘 무료) */
export function templatePrice(t: TemplateWithDetails): number | null {
  if (t.isBuiltin) return null
  const price = Number(t.price ?? 0)
  return t.pricing_type === 'paid' && price > 0 ? price : null
}

/** 올라온 · 내장 틀 → 공용 카드(작가 이름은 작가 페이지로) */
export function TemplateTile({ template }: { template: TemplateWithDetails }) {
  const catalog = template.isBuiltin ? getCatalogTemplate(template.id) : undefined
  const price = templatePrice(template)
  const username = template.creator?.username

  return (
    <TemplateCard
      template={catalog}
      id={template.id}
      title={template.title}
      sub={catalog ? catalog.description : (template.creator?.display_name ?? '손님')}
      subHref={!catalog && username ? `/creator/${encodeURIComponent(username)}` : undefined}
      src={template.preview_url ?? catalog?.thumbnail}
      badges={
        price !== null && (
          <Tag variant="premium" className="absolute left-3 top-3 tabular-nums">
            {won(price)}
          </Tag>
        )
      }
    />
  )
}

/** 작가 프로필의 틀(이름 · 그림 · 좋아요 수만 있는 모양) */
export function PlainTemplateTile({ id, title, src, likes }: { id: string; title: string; src?: string | null; likes: number }) {
  return (
    <TemplateCard
      id={id}
      title={title}
      src={src}
      sub={<span className="tabular-nums">좋아요 {likes.toLocaleString('ko-KR')}</span>}
    />
  )
}

/** 자료 그림이 없을 때: 종류 아이콘 하나 */
function CategoryMark({ category }: { category: ResourceCategory }) {
  const Icon = CATEGORY_ICONS[category] ?? ImageIcon
  return (
    <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span className="flex size-16 items-center justify-center rounded-full border-[1.5px] border-[rgb(46_34_38/0.12)] bg-white/70 text-[#6B5A60]">
        <Icon className="size-7" strokeWidth={1.75} />
      </span>
    </div>
  )
}

export function ResourceTile({ resource, isLocal }: { resource: Resource; isLocal?: boolean }) {
  const category = RESOURCE_CATEGORIES[resource.category]
  const format = resourceFormatLabel(resource)
  const paid = resource.license === 'paid' && resource.price ? resource.price : null

  return (
    <TemplateCard
      id={resource.id}
      title={resource.title}
      sub={[category?.nameKo, format].filter(Boolean).join(' · ')}
      src={resource.thumbnailUrl}
      fit="cover"
      fallback={<CategoryMark category={resource.category} />}
      badges={
        <>
          {paid !== null && (
            <Tag variant="premium" className="absolute left-3 top-3 tabular-nums">
              {won(paid)}
            </Tag>
          )}
          {isLocal && (
            <Tag variant="outline" className="absolute bottom-3 left-3">
              이 브라우저
            </Tag>
          )}
        </>
      }
    />
  )
}

/** 불러오는 중: 같은 칸 모양의 옅은 면(움직임 없음) */
export function TileSkeletons({ count = 8 }: { count?: number }) {
  return (
    <ul className={TILE_GRID} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex flex-col gap-3">
          <div className="aspect-[4/5] rounded-[20px] bg-paper-sunk" />
          <div className="px-1">
            <div className="h-[18px] w-3/4 rounded-full bg-paper-sunk" />
            <div className="mt-1.5 h-[14px] w-1/2 rounded-full bg-paper-sunk" />
          </div>
        </li>
      ))}
    </ul>
  )
}
