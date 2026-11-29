'use client'

import { useId, useState, type DragEvent } from 'react'
import { cn } from '@/lib/utils/cn'

interface DropzoneProps {
  /** 큰 글(무엇을 놓는지) */
  label: string
  /** 꼭 필요한 정보 한 줄(형식 · 크기) */
  hint: string
  accept?: string
  onFile: (file: File) => void
  disabled?: boolean
  size?: 'lg' | 'sm'
  /** 고르는 칸 접근성 이름(기본 = label) */
  ariaLabel?: string
}

function UploadMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 40" aria-hidden="true" className={className}>
      <rect x="4" y="6" width="30" height="32" rx="7" fill="var(--card)" stroke="var(--outline)" strokeWidth="1.6" />
      <rect x="9" y="11" width="9" height="15" rx="3" fill="var(--sticker-pink)" />
      <rect x="20" y="11" width="9" height="15" rx="3" fill="var(--sticker-mint)" />
      <circle cx="34" cy="10" r="8" fill="var(--sticker-butter)" stroke="var(--outline)" strokeWidth="1.6" />
      <path
        d="M34 14V6.5m-3.2 3.2L34 6.5l3.2 3.2"
        fill="none"
        stroke="var(--outline)"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** 끌어다 놓기 자리. 누르면 파일 고르기가 열린다 */
export function Dropzone({
  label,
  hint,
  accept,
  onFile,
  disabled = false,
  size = 'lg',
  ariaLabel,
}: DropzoneProps) {
  const id = useId()
  const [over, setOver] = useState(false)

  const stop = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        stop(e)
        if (!disabled) setOver(true)
      }}
      onDragLeave={(e) => {
        stop(e)
        setOver(false)
      }}
      onDrop={(e) => {
        stop(e)
        setOver(false)
        const file = e.dataTransfer.files?.[0]
        if (file && !disabled) onFile(file)
      }}
      className={cn(
        'flex cursor-pointer items-center rounded-[20px] border-[1.5px] border-dashed text-center',
        'transition-[border-color,background-color] duration-150 ease-out',
        'focus-within:border-outline focus-within:border-solid',
        size === 'lg' ? 'min-h-[260px] flex-col justify-center gap-3 p-6' : 'gap-3 p-4 text-left',
        over ? 'border-outline bg-card' : 'border-ink-faint bg-paper hover:border-outline',
        disabled && 'pointer-events-none opacity-50'
      )}
    >
      <UploadMark className={size === 'lg' ? 'h-14 w-[60px]' : 'h-10 w-11 shrink-0'} />
      <span className={cn('flex min-w-0 flex-col', size === 'lg' ? 'items-center gap-1' : 'gap-0.5')}>
        <span className={cn('font-bold text-ink', size === 'lg' ? 'text-base' : 'text-[15px]')}>{label}</span>
        <span className="text-[13px] text-ink-faint">{hint}</span>
      </span>
      <input
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onFile(file)
          e.target.value = ''
        }}
      />
    </label>
  )
}
