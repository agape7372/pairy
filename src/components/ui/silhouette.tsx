import { cn } from '@/lib/utils/cn'

/** 캐릭터 자리 표시(원 + 어깨). 캐릭터 그림은 그리지 않는다 — 자캐가 들어갈 자리일 뿐이다 */
export function Silhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn('block', className)} fill="currentColor">
      <circle cx="20" cy="15" r="7.5" />
      <path d="M5 40c0-9.4 6.7-15 15-15s15 5.6 15 15z" />
    </svg>
  )
}
