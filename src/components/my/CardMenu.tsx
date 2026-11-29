'use client'

import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

export interface CardMenuItem {
  label: string
  icon: LucideIcon
  onSelect: () => void
  danger?: boolean
}

/** 카드 오른쪽 「⋯」 → 작은 종이 쪽지(제자리 불투명도). 바깥 누름 · Esc 로 닫힌다 */
export function CardMenu({ label, items }: { label: string; items: CardMenuItem[] }) {
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const itemButtons = () => Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])

  // 열리면 첫 항목으로 포커스
  useEffect(() => {
    if (open) itemButtons()[0]?.focus()
  }, [open])

  const onMenuKeyDown = (e: React.KeyboardEvent) => {
    const list = itemButtons()
    const i = list.indexOf(document.activeElement as HTMLButtonElement)
    const next =
      e.key === 'ArrowDown' ? (i + 1) % list.length
      : e.key === 'ArrowUp' ? (i - 1 + list.length) % list.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? list.length - 1
      : -1
    if (next < 0) return
    e.preventDefault()
    list[next]?.focus()
  }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      triggerRef.current?.focus()
    }
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <div ref={boxRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          '-mr-2 flex size-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunk hover:text-ink',
          open && 'bg-paper-sunk text-ink'
        )}
      >
        <MoreHorizontal className="size-5" aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          onKeyDown={onMenuKeyDown}
          className="absolute right-0 top-full z-20 mt-1 w-44 animate-paper-in rounded-2xl border-[1.5px] border-outline bg-card p-1.5 shadow-paper"
        >
          {items.map(({ label: itemLabel, icon: Icon, onSelect, danger }) => (
            <button
              key={itemLabel}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onSelect()
              }}
              className={cn(
                'flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-semibold hover:bg-paper-sunk',
                danger ? 'text-error-dark' : 'text-ink'
              )}
            >
              <Icon className={cn('size-4', danger ? 'text-error-dark' : 'text-ink-soft')} aria-hidden="true" />
              {itemLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
