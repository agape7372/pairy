'use client'

import { Download, Lock } from 'lucide-react'
import { Button, Modal } from '@/components/ui'
import { cn } from '@/lib/utils/cn'

export type ExportFormat = 'png' | 'jpg' | 'webp'

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
  formats: { format: ExportFormat }[]
  format: ExportFormat
  onFormatChange: (format: ExportFormat) => void
  scale: number
  onScaleChange: (scale: number) => void
  canvasWidth: number
  canvasHeight: number
  isExporting: boolean
  progress: number
  error: string | null
  onExport: () => void
  /** 무료 등급: 결과에 워터마크가 붙는다 */
  watermark: boolean
  /** 무료 등급: 2 · 3배는 잠금(눌러도 고르지 않고 프리미엄 안내) */
  highResLocked: boolean
  /** 이번 달 남은 횟수(무제한이면 Infinity) */
  exportsLeft: number
  onLocked: (reason: string) => void
}

const option = (selected: boolean) =>
  cn(
    'flex h-12 items-center justify-center rounded-[14px] border-[1.5px] text-[14px] font-bold',
    'transition-[background-color,border-color,transform] duration-[80ms] ease-press enabled:active:translate-y-px',
    selected
      ? 'border-outline bg-sticker-butter text-on-sticker'
      : 'border-line bg-card text-ink-soft hover:border-outline hover:text-ink'
  )

const groupLabel = 'mb-2 text-[13px] font-bold text-ink-soft'

/** 내보내기 창: 형식 3칸 · 크기 3칸(같은 칸 · 고른 줄) · 진행 막대 */
export function ExportModal({
  isOpen,
  onClose,
  formats,
  format,
  onFormatChange,
  scale,
  onScaleChange,
  canvasWidth,
  canvasHeight,
  isExporting,
  progress,
  error,
  onExport,
  watermark,
  highResLocked,
  exportsLeft,
  onLocked,
}: ExportModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="그림 내보내기" size="sm">
      <div className="mt-4 space-y-5">
        <div role="group" aria-label="파일 형식">
          <p className={groupLabel} aria-hidden="true">형식</p>
          <div className="grid grid-cols-3 gap-2">
            {formats.map(({ format: f }) => (
              <button
                key={f}
                type="button"
                onClick={() => onFormatChange(f)}
                disabled={isExporting}
                aria-pressed={format === f}
                className={option(format === f)}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div role="group" aria-label="해상도">
          <p className={groupLabel} aria-hidden="true">크기</p>
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((s) => {
              const locked = highResLocked && s > 1
              return (
              <button
                key={s}
                type="button"
                onClick={() => (locked ? onLocked('고해상도 내보내기') : onScaleChange(s))}
                disabled={isExporting}
                aria-pressed={scale === s}
                aria-label={`${s}배 (${canvasWidth * s} × ${canvasHeight * s}px)${locked ? ', 프리미엄' : ''}`}
                className={cn(option(scale === s), 'h-16 flex-col gap-0.5', locked && 'text-ink-faint')}
              >
                <span className="flex items-center gap-1">
                  {locked && <Lock className="size-3.5" aria-hidden="true" />}
                  {s}x
                </span>
                <span className="text-[11px] font-medium tabular-nums opacity-80">
                  {canvasWidth * s}×{canvasHeight * s}
                </span>
              </button>
              )
            })}
          </div>
        </div>

        {(watermark || exportsLeft !== Infinity) && (
          <div className="flex items-center justify-between gap-2">
            {exportsLeft !== Infinity ? (
              <p className="text-[13px] font-bold tabular-nums text-ink-soft">이번 달 {exportsLeft}번 남음</p>
            ) : (
              <span />
            )}
            {watermark && (
              <button
                type="button"
                onClick={() => onLocked('워터마크 없는 내보내기')}
                className="flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-line px-3.5 text-[13px] font-bold text-ink-soft transition-colors hover:border-outline hover:text-ink"
              >
                <Lock className="size-3.5" aria-hidden="true" />
                워터마크 없음 · 프리미엄
              </button>
            )}
          </div>
        )}

        {isExporting && (
          <div
            role="progressbar"
            aria-label="내보내는 중"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 overflow-hidden rounded-full border border-line bg-paper-sunk"
          >
            <div
              className="h-full rounded-full bg-sticker-pink transition-[width] duration-200 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-[14px] bg-paper-sunk px-4 py-3 text-[14px] text-error-dark">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button variant="secondary" onClick={onClose} disabled={isExporting}>
            취소
          </Button>
          <Button onClick={onExport} isLoading={isExporting}>
            {!isExporting && <Download className="size-[18px]" aria-hidden="true" />}
            {isExporting ? '내보내는 중' : '내보내기'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
