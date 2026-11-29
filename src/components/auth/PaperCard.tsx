import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

// 홈 시연 종이와 같은 테이프(양 끝 톱니)
const TORN =
  'polygon(0 0,100% 0,calc(100% - 4px) 25%,100% 50%,calc(100% - 4px) 75%,100% 100%,0 100%,4px 75%,0 50%,4px 25%)'

interface PaperCardProps {
  /** 제목(h1, 제목 글꼴). 없으면 children 이 머리를 맡는다 */
  title?: ReactNode
  children: ReactNode
  /** 카드 아래 바깥에 붙는 한 줄(약관 동의 등) */
  footer?: ReactNode
  className?: string
  /** 바깥 가운데 맞춤 칸(기본 = 머리 · 탭을 뺀 화면 높이) */
  wrapperClassName?: string
}

/**
 * 로그인 · 비밀번호 · 결제 결과가 함께 쓰는 「종이 한 장」.
 * 화면 가운데에 테이프로 붙인 카드 한 장(폼 · 결과 전용 — 빈 상태는 EmptyState). 큰 면이라 움직이지 않고 불투명도로만 들어온다.
 */
export function PaperCard({ title, children, footer, className, wrapperClassName }: PaperCardProps) {
  return (
    // 머리(56) + 아래 탭(64)을 뺀 높이의 세로 가운데 — 모바일도 같다. 점 모눈은 깔지 않는다(머리 띠 전용)
    <div
      className={cn(
        'flex min-h-[calc(100dvh-120px)] items-center justify-center px-4 py-10 md:min-h-[calc(100dvh-64px)] md:py-16',
        wrapperClassName
      )}
    >
      <div className={cn('w-full max-w-[420px] animate-paper-in', className)}>
        <div className="relative rounded-[28px] border-[1.5px] border-outline bg-card px-5 pb-6 pt-8 shadow-[0_1px_0_var(--line),0_18px_40px_-22px_rgb(46_34_38/.35)] md:px-8 md:pb-8 md:pt-10">
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-[-12px] h-[22px] w-[84px] -translate-x-1/2"
            style={{ background: 'color-mix(in srgb, var(--sticker-butter) 85%, transparent)', clipPath: TORN }}
          />
          {title && (
            <h1 className="mb-6 text-center font-display text-[28px] leading-tight text-ink md:text-[32px]">
              {title}
            </h1>
          )}
          {children}
        </div>
        {footer && <div className="mt-5 text-center text-xs leading-relaxed text-ink-soft">{footer}</div>}
      </div>
    </div>
  )
}

/** 카드 안 알림 한 줄 — 오류(role=alert) · 완료(role=status). 흔들기 · 깜빡임 없음 */
export function Notice({ tone, children }: { tone: 'error' | 'success' | 'warning'; children: ReactNode }) {
  const tones = {
    error: 'border-error-dark/30 bg-error-light text-error-dark',
    success: 'border-success-dark/30 bg-success-light text-success-dark',
    warning: 'border-warning-dark/30 bg-warning-light text-warning-dark',
  }
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('rounded-[14px] border px-4 py-3 text-sm font-medium leading-snug', tones[tone])}
    >
      {children}
    </p>
  )
}

/** 「또는」 가는 선 */
export function OrDivider({ label = '또는' }: { label?: string }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs font-medium text-ink-faint" role="separator">
      <span className="h-px flex-1 bg-line" aria-hidden="true" />
      {label}
      <span className="h-px flex-1 bg-line" aria-hidden="true" />
    </div>
  )
}
