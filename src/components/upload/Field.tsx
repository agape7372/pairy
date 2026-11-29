import type { ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'

/** 폼 칸 이름표 + 내용. `htmlFor` 가 없으면 묶음(fieldset)으로 그린다 */
export function Field({
  label,
  htmlFor,
  required,
  aside,
  children,
}: {
  label: string
  htmlFor?: string
  required?: boolean
  /** 이름표 오른쪽 끝(개수 · 작은 단추) */
  aside?: ReactNode
  children: ReactNode
}) {
  const head = (
    <span className="flex min-h-6 items-center justify-between gap-3">
      <span className="text-[13px] font-bold text-ink-soft">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-error-dark">
            *
          </span>
        )}
      </span>
      {aside}
    </span>
  )

  if (htmlFor) {
    return (
      <div>
        <label htmlFor={htmlFor} className="mb-2 block">
          {head}
        </label>
        {children}
      </div>
    )
  }
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 w-full">{head}</legend>
      {children}
    </fieldset>
  )
}

/** 공용 Input 과 같은 결의 여러 줄 칸 */
export const textareaClass = cn(
  'block w-full resize-none rounded-[14px] border-[1.5px] border-line bg-card px-4 py-3 text-base text-ink',
  'placeholder:text-ink-faint transition-[border-color] duration-150 ease-out',
  'hover:border-ink-faint focus:border-outline focus:outline-none'
)

/** 확인 단계 요약 한 줄 */
export function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-3 last:border-b-0">
      <dt className="shrink-0 text-[13px] font-bold text-ink-soft">{label}</dt>
      <dd className="min-w-0 truncate text-right text-[15px] font-semibold text-ink">{children}</dd>
    </div>
  )
}
