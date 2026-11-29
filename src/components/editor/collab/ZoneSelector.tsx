'use client'

/**
 * Zone 선택기 컴포넌트
 * A(분홍) · B(민트) 칸 중 내가 채울 칸을 고른다. 2인 협업에서 충돌 방지를 위한 영역 분리.
 */

import { Lock, X } from 'lucide-react'
import { useCollabOptional } from '@/lib/collab'
import type { EditingZone } from '@/lib/collab/types'
import { cn } from '@/lib/utils/cn'

interface ZoneSelectorProps {
  className?: string
  onZoneSelect?: (zone: EditingZone) => void
  /** 닫기 버튼 — 미지정 시 버튼 미표시 (기존 동작 유지) */
  onClose?: () => void
}

export function ZoneSelector({ className = '', onZoneSelect, onClose }: ZoneSelectorProps) {
  const collab = useCollabOptional()

  if (!collab || !collab.isConnected) return null

  const handleZoneSelect = (zone: EditingZone) => {
    collab.claimZone(zone)
    onZoneSelect?.(zone)
  }

  const ownerName = (ownerId: string | null | undefined) => {
    if (!ownerId) return undefined
    for (const remote of collab.remoteUsers.values()) {
      if (remote.userId === ownerId) return remote.userName ?? '손님'
    }
    return '손님'
  }

  const zones = (['A', 'B'] as const).map((zone) => {
    const owner = collab.getZoneOwner(zone)
    const isMine = owner === collab.localUser?.id
    return { zone, isMine, isTaken: Boolean(owner && !isMine), owner: isMine ? undefined : ownerName(owner) }
  })

  return (
    <div
      className={cn(
        'w-[15rem] rounded-[20px] border-[1.5px] border-outline bg-card p-3 shadow-paper animate-paper-in',
        className
      )}
      role="group"
      aria-label="칸 고르기"
    >
      <div className="mb-2 flex items-center justify-between pl-1">
        <h3 className="text-[14px] font-bold text-ink">내 칸</h3>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-my-1 flex size-11 items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunk hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {zones.map(({ zone, isMine, isTaken, owner }) => (
          <button
            key={zone}
            type="button"
            onClick={() => handleZoneSelect(zone)}
            disabled={isTaken}
            aria-pressed={isMine}
            aria-label={isTaken ? `${zone}칸 (${owner} 고치는 중)` : `${zone}칸`}
            title={isTaken ? `${owner} 고치는 중` : undefined}
            className={cn(
              'flex h-12 items-center justify-center gap-1 rounded-[14px] border-[1.5px] text-[14px] font-bold text-on-sticker',
              'transition-[transform,box-shadow] duration-[80ms] ease-press enabled:active:translate-y-px',
              zone === 'A' ? 'bg-sticker-pink' : 'bg-sticker-mint',
              isMine ? 'border-outline shadow-sticker-sm' : 'border-transparent',
              isTaken && 'cursor-not-allowed opacity-45'
            )}
          >
            {isTaken && <Lock className="size-3.5" aria-hidden="true" />}
            {zone}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handleZoneSelect(null)}
          aria-pressed={!collab.myZone}
          className={cn(
            'flex h-12 items-center justify-center rounded-[14px] border-[1.5px] bg-sticker-paper text-[14px] font-bold text-on-sticker',
            'transition-[transform,box-shadow] duration-[80ms] ease-press active:translate-y-px',
            !collab.myZone ? 'border-outline shadow-sticker-sm' : 'border-line'
          )}
        >
          자유
        </button>
      </div>
    </div>
  )
}

export default ZoneSelector
