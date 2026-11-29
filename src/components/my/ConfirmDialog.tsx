'use client'

import type { ReactNode } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'

export interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  /** 대상 이름 등 한 줄(말줄임) */
  detail?: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onClose: () => void
  isLoading?: boolean
  /** 지우기처럼 되돌릴 수 없는 일 */
  danger?: boolean
  children?: ReactNode
}

/** 확인 창: 중앙 팝업 · 제목 한 줄 · 단추 둘(같은 폭) */
export function ConfirmDialog({
  isOpen,
  title,
  detail,
  confirmLabel,
  onConfirm,
  onClose,
  isLoading,
  danger,
  children,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={() => !isLoading && onClose()} title={title} size="sm">
      {detail && <p className="truncate text-[15px] text-ink-soft">{detail}</p>}
      {children}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={onClose} disabled={isLoading}>
          취소
        </Button>
        <Button
          variant={danger ? 'secondary' : 'primary'}
          onClick={onConfirm}
          isLoading={isLoading}
          className={danger ? 'bg-error-light text-error-dark' : undefined}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
