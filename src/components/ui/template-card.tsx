'use client'

import { useCallback, useState, type ReactNode } from 'react'
import Link from 'next/link'
import type { CatalogTemplate } from '@/lib/templates/catalog'
import { cn } from '@/lib/utils/cn'
import { Silhouette } from './silhouette'
import { Tag } from './tag'

/**
 * 썸네일 우물 바탕: 틀 종이와 같은 크림(#FFF8F1, 내장 틀 JSON 바탕).
 * 어두운 판에서도 같은 값 — 가로형 · 정사각 틀의 위아래 여백이 띠로 떠 보이지 않게.
 */
const WELL = 'bg-[#FFF8F1]'

/** 「책상 위에 한 장」 우물: 종이보다 한 톤 가라앉은 면(토큰 — 어두운 판에서도 성립) */
const DESK = 'bg-paper-sunk'

/** 팔레트가 없는 틀(올라온 틀)의 자리 표시 두 칸 */
const DEFAULT_PAIR: [string, string] = ['#FFD9DF', '#D3F5EE']

/** A · B 두 칸 자리 표시(썸네일이 없거나 못 불러왔을 때) */
function PairPlaceholder({ palette = DEFAULT_PAIR }: { palette?: [string, string] }) {
  return (
    <div className="absolute inset-[10%] grid grid-cols-2 gap-[6%]" aria-hidden="true">
      {palette.map((color, i) => (
        <div
          key={i}
          className="flex items-end justify-center overflow-hidden rounded-[14px] border-[1.5px] border-[rgb(46_34_38/0.8)]"
          style={{ background: color }}
        >
          <Silhouette className="w-[72%] text-[rgb(46_34_38/0.22)]" />
        </div>
      ))}
    </div>
  )
}

export interface ThumbProps {
  src?: string | null
  /** 그림이 없을 때 그릴 것(기본 = 두 칸 자리 표시) */
  fallback?: ReactNode
  palette?: [string, string]
  fit?: 'contain' | 'cover'
  /**
   * 책상 위에 한 장: 가라앉은 우물 위에 그림을 비율 그대로(object-contain) 얹고 얇은 먹 테두리 + 작은 그림자.
   * 가로형 틀도 세로 칸에서 휑하지 않고 같은 문법으로 읽힌다. fit='cover' 와 함께 쓰지 않는다.
   */
  sheet?: boolean
  className?: string
  children?: ReactNode
}

/**
 * 크림 우물 위 그림 한 장. 그림이 없거나 실패하면 자리 표시로 갈아끼운다. 크기는 부모가 정한다.
 */
export function Thumb({ src, fallback, palette, fit = 'contain', sheet = false, className, children }: ThumbProps) {
  const [failed, setFailed] = useState(false)
  // 하이드레이션 전에 이미 실패한 그림은 onError 가 다시 안 온다 → 붙는 순간 한 번 확인
  const imgRef = useCallback((img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth === 0) setFailed(true)
  }, [])

  return (
    <div className={cn('relative overflow-hidden rounded-[20px] border-[1.5px] border-line', sheet ? DESK : WELL, className)}>
      {src && !failed && sheet ? (
        <div className="absolute inset-[9%] flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- 정적 · 사용자 썸네일, 실패 시 자리 표시로 갈아끼운다 */}
          <img
            ref={imgRef}
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="block h-auto max-h-full w-auto max-w-full rounded-[4px] border border-[rgb(46_34_38/0.55)] object-contain shadow-[0_1px_0_rgb(46_34_38/0.08),0_6px_14px_-6px_rgb(46_34_38/0.35)]"
          />
        </div>
      ) : src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- 정적 · 사용자 썸네일, 실패 시 자리 표시로 갈아끼운다
        <img
          ref={imgRef}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={cn('absolute inset-0 size-full', fit === 'cover' ? 'object-cover' : 'object-contain')}
        />
      ) : (
        fallback ?? <PairPlaceholder palette={palette} />
      )}
      {children}
    </div>
  )
}

export interface TemplateCardProps {
  /** 내장 틀. 주면 id · 이름 · 설명 · 썸네일 · 팔레트를 여기서 읽는다 */
  template?: CatalogTemplate
  /** 올라온 틀 · 자료 · 내 틀: template 대신(또는 덮어써서) 직접 준다 */
  id?: string
  title?: string
  /** 둘째 줄(설명 · 작가 · 종류) */
  sub?: ReactNode
  src?: string | null
  palette?: [string, string]
  fit?: 'contain' | 'cover'
  fallback?: ReactNode
  /** 그림 칸 위에 얹는 꼬리표(가격 · 이 브라우저) */
  badges?: ReactNode
  /** 기본 = 상세 /templates/<id> */
  href?: string
  /** 보조 줄만 따로 거는 주소(작가 페이지). 카드 전체 링크 위에 얹힌다 */
  subHref?: string
  className?: string
}

/**
 * 틀 카드: 4:5 크림 우물 + 이름 한 줄 + 보조 한 줄(같은 바닥선). 누르면 어디서나 상세 /templates/<id>.
 * 이름 링크를 카드 전체로 늘린다(after:inset-0) — 보조 줄에 작가 링크를 따로 걸 수 있게(링크 안 링크 금지).
 */
export function TemplateCard({
  template,
  id = template?.id ?? '',
  title = template?.title ?? '',
  sub = template?.description,
  src = template?.thumbnail,
  palette = template?.palette,
  fit,
  fallback,
  badges,
  href = `/templates/${encodeURIComponent(id)}`,
  subHref,
  className,
}: TemplateCardProps) {
  return (
    <div
      className={cn(
        'group relative flex flex-col gap-3',
        'transition-transform duration-[80ms] ease-press has-[.card-link:active]:translate-y-px',
        className
      )}
    >
      <Thumb
        src={src}
        palette={palette}
        fit={fit}
        fallback={fallback}
        sheet={fit !== 'cover'}
        className="aspect-[4/5] transition-colors group-hover:border-outline"
      >
        {template?.isNew && (
          <Tag variant="new" className="absolute left-3 top-3">
            새 틀
          </Tag>
        )}
        {badges}
      </Thumb>
      <div className="min-w-0 px-1">
        <p className="truncate text-[15px] font-bold leading-snug text-ink">
          <Link
            href={href}
            className={cn(
              'card-link focus-visible:outline-none',
              'after:absolute after:inset-0 after:rounded-[20px]',
              'focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-[var(--outline)] focus-visible:after:[outline-style:solid]'
            )}
          >
            {title}
          </Link>
        </p>
        <p className="mt-0.5 truncate text-[13px] leading-snug text-ink-soft">
          {subHref ? (
            <Link href={subHref} className="relative z-10 transition-colors hover:text-ink hover:underline">
              {sub}
            </Link>
          ) : (
            sub
          )}
        </p>
      </div>
    </div>
  )
}
