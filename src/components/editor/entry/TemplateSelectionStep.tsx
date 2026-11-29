'use client'

import { Tag } from '@/components/ui'
import { Thumb } from '@/components/ui/template-card'
import { cn } from '@/lib/utils/cn'
import { TEMPLATE_CATALOG, type CatalogTemplate } from '@/lib/templates/catalog'
import { useEditorEntryStore } from '@/stores/editorEntryStore'
import type { SelectedTemplate } from '@/types/editor-entry'

/** 내장 틀 → 진입 스토어가 받는 모양 */
export function toSelectedTemplate(t: CatalogTemplate): SelectedTemplate {
  return {
    id: t.id,
    title: t.title,
    emoji: '',
    description: t.description,
    source: 'built-in',
    category: 'pair',
    tags: t.tags,
    thumbnailUrl: t.thumbnail,
    isNew: t.isNew,
  }
}

interface TemplateSelectionStepProps {
  className?: string
}

/**
 * 틀 고르기: 내장 목록 격자. TemplateCard 는 상세로 가는 링크라, 여기선 같은 Thumb 로 짠 단추 카드를 쓴다.
 * ponytail: 내 서재 · 허브 틀은 실제 데이터가 붙을 때 탭으로 더한다.
 */
export function TemplateSelectionStep({ className }: TemplateSelectionStepProps) {
  const selectTemplate = useEditorEntryStore((s) => s.selectTemplate)

  return (
    <section className={cn('w-full', className)} aria-labelledby="template-title">
      <h2 id="template-title" className="mb-6 text-center font-display text-[26px] leading-tight md:text-[30px]">
        틀 고르기
      </h2>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
        {TEMPLATE_CATALOG.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => selectTemplate(toSelectedTemplate(t))}
              className="group flex w-full flex-col gap-3 text-left transition-transform duration-[80ms] ease-press active:translate-y-px"
            >
              <Thumb
                src={t.thumbnail}
                palette={t.palette}
                className="aspect-[4/5] w-full transition-colors group-hover:border-outline"
              >
                {t.isNew && (
                  <Tag variant="new" className="absolute left-3 top-3">
                    새 틀
                  </Tag>
                )}
              </Thumb>
              <span className="min-w-0 px-1">
                <span className="block truncate text-[15px] font-bold leading-snug text-ink">{t.title}</span>
                <span className="mt-0.5 block truncate text-[13px] leading-snug text-ink-soft">{t.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
