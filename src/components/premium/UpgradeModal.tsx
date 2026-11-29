'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { PlanCard } from './PlanCompare'
import { PremiumButton } from './PremiumButton'

interface UpgradeModalProps {
  isOpen: boolean
  onClose: () => void
  /** 어떤 기능 때문에 열었는지(머리 아래 한 줄) */
  feature?: string
}

/** 프리미엄 안내 — 중앙 팝업, 무료 / 프리미엄 두 칸 축약판 */
export function UpgradeModal({ isOpen, onClose, feature }: UpgradeModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="프리미엄" size="md">
      {feature && <p className="-mt-1 mb-4 text-sm font-bold text-ink-soft">{feature}</p>}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
        <PlanCard tier="free" rows={3} className="p-3 sm:p-4" action={<Button variant="ghost" className="w-full" onClick={onClose}>닫기</Button>} />
        <PlanCard tier="premium" rows={3} className="p-3 sm:p-4" action={<PremiumButton className="w-full" onStart={onClose} />} />
      </div>
      <div className="mt-3 text-center">
        <Link
          href="/premium"
          onClick={onClose}
          className="inline-flex h-11 items-center px-2 text-sm font-bold text-ink-soft transition-colors hover:text-ink"
        >
          전체 비교
        </Link>
      </div>
    </Modal>
  )
}
