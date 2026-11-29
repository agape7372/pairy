'use client'

import { cn } from '@/lib/utils/cn'
import { useEditorEntryStore } from '@/stores/editorEntryStore'
import type { EditorMode } from '@/types/editor-entry'

/** 혼자: 두 칸을 분홍 커서 하나가 채운다 */
function SoloArt() {
  return (
    <svg viewBox="0 0 120 84" aria-hidden="true" className="h-auto w-full max-w-[160px]">
      <rect x="10" y="8" width="100" height="66" rx="10" fill="var(--card)" stroke="var(--outline)" strokeWidth="2" />
      <rect x="20" y="17" width="38" height="48" rx="6" fill="var(--sticker-pink)" stroke="var(--on-sticker)" strokeWidth="1.5" />
      <rect x="62" y="17" width="38" height="48" rx="6" fill="var(--sticker-pink)" stroke="var(--on-sticker)" strokeWidth="1.5" />
      <path d="M74 44 92 52.4l-7.8 2.3-3.3 7.5z" fill="var(--sticker-pink)" stroke="var(--on-sticker)" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

/** 같이: 분홍(나)은 A칸, 민트(너)는 B칸 */
function DuoArt() {
  return (
    <svg viewBox="0 0 120 84" aria-hidden="true" className="h-auto w-full max-w-[160px]">
      <rect x="10" y="8" width="100" height="66" rx="10" fill="var(--card)" stroke="var(--outline)" strokeWidth="2" />
      <rect x="20" y="17" width="38" height="48" rx="6" fill="var(--sticker-pink)" stroke="var(--on-sticker)" strokeWidth="1.5" />
      <rect x="62" y="17" width="38" height="48" rx="6" fill="var(--sticker-mint)" stroke="var(--on-sticker)" strokeWidth="1.5" />
      <path d="M30 44 48 52.4l-7.8 2.3-3.3 7.5z" fill="var(--sticker-pink)" stroke="var(--on-sticker)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M72 44 90 52.4l-7.8 2.3-3.3 7.5z" fill="var(--sticker-mint)" stroke="var(--on-sticker)" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

const MODES: { id: EditorMode; title: string; Art: () => React.ReactElement }[] = [
  { id: 'solo', title: '혼자 채우기', Art: SoloArt },
  { id: 'duo', title: '같이 채우기', Art: DuoArt },
]

interface ModeSelectionStepProps {
  /** 모드를 고른 뒤(틀이 정해져 온 경우 제목 단계로 넘기기) */
  onSelected?: () => void
  className?: string
}

export function ModeSelectionStep({ onSelected, className }: ModeSelectionStepProps) {
  const { mode: selectedMode, selectMode } = useEditorEntryStore()

  return (
    <section className={cn('mx-auto w-full max-w-xl', className)} aria-labelledby="mode-title">
      <h2 id="mode-title" className="mb-6 text-center font-display text-[26px] leading-tight md:text-[30px]">
        방식 고르기
      </h2>
      <div className="grid grid-cols-2 gap-3 md:gap-4">
        {MODES.map(({ id, title, Art }) => {
          const isSelected = selectedMode === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                selectMode(id)
                onSelected?.()
              }}
              aria-pressed={isSelected}
              className={cn(
                'flex flex-col items-center gap-4 rounded-[20px] border-[1.5px] bg-card px-3 pb-5 pt-6',
                'transition-[border-color,transform,box-shadow] duration-[80ms] ease-press active:translate-y-[2px]',
                isSelected
                  ? 'border-outline shadow-sticker-sm'
                  : 'border-line hover:border-outline'
              )}
            >
              <Art />
              <span className="text-[16px] font-bold text-ink">{title}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
