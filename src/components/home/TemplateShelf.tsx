import { SectionHeading } from '@/components/ui/section-heading'
import { TemplateCard } from '@/components/ui/template-card'
import { TEMPLATE_CATALOG } from '@/lib/templates/catalog'
import { SCENE, d } from './art'
import m from './scene.module.css'

/** 줄마다 고른 개수: 4개 이상이면 4의 배수(모바일 2열 · 데스크톱 4열 모두 꽉 참), 최대 8개 */
export function pickShelf<T>(items: T[]): T[] {
  if (items.length < 4) return items
  return items.slice(0, Math.min(8, items.length - (items.length % 4)))
}

export function TemplateShelf() {
  const items = pickShelf(TEMPLATE_CATALOG)

  return (
    <section aria-labelledby="shelf-title" className="mx-auto max-w-[1120px] px-4 py-12 md:px-8 md:py-16">
      <SectionHeading
        id="shelf-title"
        title="바로 쓰는 틀"
        action={{ href: '/templates', label: '전체 보기' }}
      />
      <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:mt-8 md:grid-cols-4 md:gap-x-6 md:gap-y-8">
        {/* 카드마다 장면이다: 이미 보이는 카드는 그대로 있고, 아래 줄 카드는 스크롤이 닿을 때 왼쪽부터 떠오른다 */}
        {items.map((t, i) => (
          <li key={t.id} {...SCENE} className={m.scene}>
            <div className={m.fadeUp} style={d((i % 4) * 0.07)}>
              <TemplateCard template={t} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
