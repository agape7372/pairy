'use client'

import { useCallback, useState } from 'react'
import { Silhouette } from '@/components/ui'
import { getCatalogTemplate } from '@/lib/templates/catalog'
import { cn } from '@/lib/utils/cn'

/** 틀 작은 미리 보기(4:5). 내장 틀이면 썸네일, 없으면 A · B 두 칸 자리 표시 */
export function TemplateMini({ templateId, className }: { templateId?: string; className?: string }) {
  const template = templateId ? getCatalogTemplate(templateId) : undefined
  const [failed, setFailed] = useState(false)
  const imgRef = useCallback((img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth === 0) setFailed(true)
  }, [])
  const [a, b] = template?.palette ?? ['var(--sticker-pink)', 'var(--sticker-mint)']

  return (
    <div
      className={cn(
        'relative aspect-[4/5] shrink-0 overflow-hidden rounded-[14px] border-[1.5px] border-line bg-paper-sunk',
        className
      )}
      aria-hidden="true"
    >
      {template && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- 정적 썸네일, 실패 시 자리 표시
        <img
          ref={imgRef}
          src={template.thumbnail}
          alt=""
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-contain"
        />
      ) : (
        <div className="absolute inset-[12%] grid grid-cols-2 gap-[8%]">
          {[a, b].map((color, i) => (
            <div
              key={i}
              className="flex items-end justify-center overflow-hidden rounded-[8px] border-[1.5px] border-on-sticker/70"
              style={{ background: color }}
            >
              <Silhouette className="w-[76%] text-[rgb(46_34_38/0.22)]" />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
