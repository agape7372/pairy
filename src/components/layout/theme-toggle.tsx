'use client'

import { useSyncExternalStore } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { useThemeStore, type ThemeMode } from '@/stores/themeStore'

const OPTIONS: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: 'light', label: '밝게', icon: Sun },
  { mode: 'dark', label: '어둡게', icon: Moon },
  { mode: 'system', label: '자동', icon: Monitor },
]

const emptySubscribe = () => () => {}

/** 밝은 / 어두운 / 기기 따라 — 세 칸 고르기 */
export function ThemeToggle() {
  const mode = useThemeStore((s) => s.mode)
  const setMode = useThemeStore((s) => s.setMode)
  // 저장된 값은 브라우저에만 있으니 하이드레이션 뒤에만 고른 칸을 표시한다
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)

  return (
    <div
      role="radiogroup"
      aria-label="화면 밝기"
      className="inline-flex h-11 items-center gap-0.5 rounded-full border-[1.5px] border-line bg-card p-0.5"
    >
      {OPTIONS.map(({ mode: m, label, icon: Icon }) => {
        const checked = mounted && mode === m
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => setMode(m)}
            className={cn(
              // 알약은 띠 안에 들어가 41px — 누름 칸은 위아래로 늘려 44px 넘게
              'relative inline-flex h-full items-center gap-1 rounded-full px-3 text-xs font-bold transition-colors before:absolute before:inset-x-0 before:-inset-y-1',
              checked ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'
            )}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {label}
          </button>
        )
      })}
    </div>
  )
}
