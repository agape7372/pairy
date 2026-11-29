'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { User } from 'lucide-react'
import { TapeLabel } from '@/components/ui/tape-label'
import { PairDots } from '@/components/ui/pair-dots'
import { cn } from '@/lib/utils/cn'
import { useUser } from '@/hooks/useUser'
import { MY_NAV, activeNavItem } from './nav'
import { useAccountState, type AccountState } from './useAccountState'
import { MyPageHeader } from './MyPageHeader'
import { NeedsAccount } from './NeedsAccount'

const SUBLINE: Record<AccountState, string> = {
  loading: '',
  browser: '이 브라우저에 저장',
  guest: '이 브라우저에 저장',
  anonymous: '둘러보기',
  account: '',
}

/**
 * 내 서랍 뼈대: 데스크톱 왼쪽 목록 / 모바일 위 가로 칩.
 * 계정이 있어야 쓰는 칸은 여기서 한 번에 안내로 바꾼다(페이지는 계정 상태를 몰라도 된다).
 */
export function MyShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const state = useAccountState()
  const current = activeNavItem(pathname)

  let content = children
  if (current?.needsAccount && state === 'loading') {
    content = (
      <div className="flex justify-center py-24">
        <PairDots />
      </div>
    )
  } else if (current?.needsAccount && state !== 'account') {
    content = (
      <>
        <MyPageHeader title={current.label} />
        <NeedsAccount mode={state === 'anonymous' ? 'link' : 'login'} />
      </>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 md:px-8">
      <MobileChips pathname={pathname} />
      <div className="py-6 md:grid md:grid-cols-[200px_minmax(0,1fr)] md:gap-12 md:py-12">
        <SideNav pathname={pathname} state={state} />
        <div key={pathname} className="min-w-0 animate-paper-in">
          {content}
        </div>
      </div>
    </div>
  )
}

function isCurrent(pathname: string, href: string) {
  return activeNavItem(pathname)?.href === href
}

function Identity({ state }: { state: AccountState }) {
  const { user, profile, displayName } = useUser()
  const sub = state === 'account' ? user?.email ?? '' : SUBLINE[state]

  return (
    <div className="flex items-center gap-3 px-1">
      <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-outline bg-sticker-mint text-on-sticker">
        {profile?.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- 사용자 아바타(외부 주소)
          <img src={profile.avatar_url} alt="" className="size-full object-cover" />
        ) : (
          <User className="size-5" strokeWidth={1.75} aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[15px] font-bold text-ink">{profile?.display_name || displayName}</p>
        {sub && <p className="truncate text-xs text-ink-faint">{sub}</p>}
      </div>
    </div>
  )
}

function SideNav({ pathname, state }: { pathname: string; state: AccountState }) {
  return (
    <aside className="hidden md:block">
      <div className="sticky top-24">
        <TapeLabel tone="mint" className="mb-4">내 서랍</TapeLabel>
        <Identity state={state} />
        <nav aria-label="내 서랍" className="mt-2">
          {MY_NAV.map((group) => (
            <div key={group.label} className="mt-5">
              <p className="mb-1.5 px-3 text-xs font-bold text-ink-faint">{group.label}</p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isCurrent(pathname, item.href)
                  const Icon = item.icon
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex h-10 items-center gap-2.5 rounded-full border-[1.5px] px-3 text-[15px] font-semibold',
                          'transition-colors duration-[80ms] ease-press active:translate-y-px',
                          active
                            ? 'border-outline bg-sticker-pink text-on-sticker'
                            : 'border-transparent text-ink-soft hover:bg-paper-sunk hover:text-ink'
                        )}
                      >
                        <Icon className="size-4 shrink-0" strokeWidth={active ? 2.25 : 1.9} aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </aside>
  )
}

function MobileChips({ pathname }: { pathname: string }) {
  const listRef = useRef<HTMLUListElement>(null)

  // 고른 칩이 보이게 가로로만 옮긴다(세로 스크롤은 건드리지 않는다)
  useEffect(() => {
    const list = listRef.current
    const chip = list?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!list || !chip) return
    list.scrollLeft = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2
  }, [pathname])

  return (
    <nav aria-label="내 서랍" className="sticky top-14 z-30 -mx-4 border-b border-line bg-paper md:hidden">
      <ul ref={listRef} className="flex items-center gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {MY_NAV.map((group, gi) => (
          <li key={group.label} className="flex shrink-0 items-center gap-2">
            {gi > 0 && <span aria-hidden="true" className="h-5 w-px bg-line" />}
            {group.items.map((item) => {
              const active = isCurrent(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'inline-flex h-11 min-w-16 shrink-0 items-center justify-center whitespace-nowrap rounded-full border-[1.5px] px-3.5 text-sm font-semibold',
                    'transition-colors duration-[80ms] ease-press active:translate-y-px',
                    active
                      ? 'border-outline bg-sticker-pink text-on-sticker'
                      : 'border-line bg-card text-ink-soft'
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </li>
        ))}
      </ul>
    </nav>
  )
}
