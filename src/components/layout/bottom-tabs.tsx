'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { House, LayoutGrid, Plus, BookHeart, Archive, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

type Tab = { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean }

const TABS: Tab[] = [
  { href: '/', label: '홈', icon: House, match: (p) => p === '/' },
  { href: '/templates', label: '틀', icon: LayoutGrid, match: (p) => p.startsWith('/templates') || p.startsWith('/resources') },
  { href: '/editor/new', label: '채우기', icon: Plus, match: (p) => p.startsWith('/editor') },
  { href: '/my/library', label: '서재', icon: BookHeart, match: (p) => p.startsWith('/my/library') },
  { href: '/my', label: '서랍', icon: Archive, match: (p) => p === '/my' || (p.startsWith('/my/') && !p.startsWith('/my/library')) },
]

/** 모바일 아래 탭 5칸. 가운데 「채우기」는 분홍 면 단추(공용 단추와 같은 결). 칸 높이 64, 누름 칸 44 이상 */
export function BottomTabs() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="아래 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-[480px] grid-cols-5">
        {TABS.map((tab, i) => {
          const active = tab.match(pathname)
          const Icon = tab.icon
          const center = i === 2
          return (
            <li key={tab.href} className="flex">
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-1 flex-col items-center justify-end gap-1 pb-2 text-[11px] font-bold leading-none',
                  active ? 'text-ink' : 'text-ink-faint'
                )}
              >
                {center ? (
                  <span
                    className={cn(
                      'flex size-12 items-center justify-center rounded-full border-[1.5px] border-sticker-pink-line bg-sticker-pink text-on-sticker',
                      'transition-transform duration-150 ease-out active:scale-95'
                    )}
                  >
                    <Icon className="size-6" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                ) : (
                  <Icon className="size-6" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                )}
                <span>{tab.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
