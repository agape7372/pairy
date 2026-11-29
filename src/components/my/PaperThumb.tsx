'use client'

import { useCallback, useState } from 'react'
import { Silhouette } from '@/components/ui/silhouette'
import { cn } from '@/lib/utils/cn'

export interface PaperThumbProps {
  src?: string | null
  /** 그림이 없을 때 A · B 두 칸 색(내장 틀 palette). 없으면 분홍 · 민트 스티커 면 */
  palette?: [string, string]
  className?: string
}

/** 작품 · 틀 썸네일 칸(4:5). 그림이 없거나 못 읽으면 두 칸 자리 표시 */
export function PaperThumb({ src, palette, className }: PaperThumbProps) {
  const [failed, setFailed] = useState(false)
  // 하이드레이션 전에 이미 실패한 그림은 onError 가 다시 안 온다
  const imgRef = useCallback((img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth === 0) setFailed(true)
  }, [])
  const [a, b] = palette ?? ['var(--sticker-pink)', 'var(--sticker-mint)']

  return (
    <div
      className={cn(
        'relative aspect-[4/5] overflow-hidden rounded-[20px] border-[1.5px] border-line bg-paper-sunk transition-colors',
        className
      )}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- 사용자 작품 · 외부 썸네일
        <img
          ref={imgRef}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-contain"
        />
      ) : (
        <div className="absolute inset-[10%] grid grid-cols-2 gap-[6%]" aria-hidden="true">
          {[a, b].map((color, i) => (
            <div
              key={i}
              className="flex items-end justify-center overflow-hidden rounded-[14px] border-[1.5px] border-outline/80"
              style={{ background: color }}
            >
              <Silhouette className="w-[72%] text-[rgb(46_34_38/0.22)]" />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
