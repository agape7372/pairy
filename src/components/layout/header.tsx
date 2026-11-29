'use client'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { LogOut, Search, User, Library, Archive } from 'lucide-react'
import { Button, Logo } from '@/components/ui'
import { cn } from '@/lib/utils/cn'
import { useUser } from '@/hooks/useUser'
import { NotificationBell } from '@/components/notifications/NotificationPanel'

// 데스크톱 머리 메뉴(DESIGN §4)
const NAV = [
  { href: '/templates', label: '틀' },
  { href: '/templates?tab=resources', label: '자료' },
  { href: '/creators', label: '작가' },
  { href: '/premium', label: '프리미엄' },
]

/** 지금 있는 메뉴: 자료(?tab=resources · /resources/**) · 틀(그 밖 /templates/**) · 작가(/creators · /creator/**) · 프리미엄 */
function activeNav(pathname: string, tab: string | null): string | null {
  const under = (p: string) => pathname === p || pathname.startsWith(p + '/')
  if (under('/resources') || (pathname === '/templates' && tab === 'resources')) return '자료'
  if (under('/templates')) return '틀'
  if (under('/creators') || under('/creator')) return '작가'
  if (under('/premium')) return '프리미엄'
  return null
}

function MainNav({ tab = null }: { tab?: string | null }) {
  const pathname = usePathname()
  const current = activeNav(pathname, tab)
  return (
    <nav aria-label="주 메뉴" className="hidden items-center gap-1 md:flex">
      {NAV.map((item) => {
        const active = item.label === current
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative inline-flex h-11 items-center rounded-full px-3 text-[15px] font-bold transition-colors',
              active ? 'text-ink' : 'text-ink-soft hover:text-ink'
            )}
          >
            {item.label}
            {active && (
              <span aria-hidden="true" className="absolute inset-x-3 -bottom-[11px] h-[3px] rounded-full bg-sticker-pink" />
            )}
          </Link>
        )
      })}
    </nav>
  )
}

/** ?tab= 을 읽는 메뉴 — useSearchParams 는 Suspense 경계 안에서만 */
function MainNavWithTab() {
  return <MainNav tab={useSearchParams().get('tab')} />
}

export function Header() {
  const pathname = usePathname()
  const { user } = useUser()
  // 틀 목록은 화면 안에 「틀 찾기」 칸이 따로 있다 — 머리 검색을 겹쳐 그리지 않는다
  const showSearch = pathname !== '/templates'

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-[1120px] items-center gap-6 px-4 md:h-16 md:px-8">
        <Link href="/" aria-label="페어리 홈" className="-ml-1 rounded-full px-1">
          <Logo size={26} />
        </Link>

        <Suspense fallback={<MainNav />}>
          <MainNavWithTab />
        </Suspense>

        <div className="ml-auto flex items-center gap-1 md:gap-2">
          {showSearch && (
            <>
              <HeaderSearch />
              <Link
                href="/templates"
                aria-label="틀 찾기"
                className="flex size-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-sunk hover:text-ink md:hidden"
              >
                <Search className="size-5" aria-hidden="true" />
              </Link>
            </>
          )}
          {user && <NotificationBell />}
          {/* 머리 단추는 외곽선 — 채운 분홍은 각 화면의 주인공 하나에게 */}
          <Button asChild size="sm" variant="outline" className="hidden h-11 md:inline-flex">
            <Link href="/editor/new">틀 채우기</Link>
          </Button>
          <div className="hidden md:block">
            {user ? (
              <UserMenu />
            ) : (
              <Button asChild size="sm" variant="ghost" className="h-11">
                <Link href="/login">로그인</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

/** 데스크톱 검색 칸 → /templates?q= */
function HeaderSearch() {
  const router = useRouter()
  const [q, setQ] = useState('')

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const v = q.trim()
    router.push(v ? `/templates?q=${encodeURIComponent(v)}` : '/templates')
  }

  return (
    <form role="search" onSubmit={onSubmit} className="relative hidden lg:block">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="틀 찾기"
        aria-label="틀 찾기"
        className="h-10 w-52 rounded-full border-[1.5px] border-line bg-card pl-10 pr-4 text-sm text-ink placeholder:text-ink-faint transition-[border-color] hover:border-ink-faint focus:border-outline focus:outline-none"
      />
    </form>
  )
}

/** 내 메뉴: 동그란 스티커 단추 → 작은 종이 쪽지(제자리 불투명도) */
function UserMenu() {
  const router = useRouter()
  const { user, profile, signOut } = useUser()
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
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

  const name = profile?.display_name || '손님'

  const handleSignOut = async () => {
    setOpen(false)
    await signOut()
    router.push('/')
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="내 메뉴"
        aria-expanded={open}
        aria-controls={open ? 'user-menu' : undefined}
        className="flex size-11 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-outline bg-sticker-mint text-on-sticker"
      >
        {profile?.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- 사용자 아바타(외부 주소)
          <img src={profile.avatar_url} alt="" className="size-full object-cover" />
        ) : (
          <User className="size-5" strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>

      {open && (
        // 메뉴 역할 없이 링크 · 단추 목록(Tab 으로 다닌다). Esc · 바깥 누르기로 닫힌다
        <div
          id="user-menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 animate-paper-in rounded-2xl border-[1.5px] border-outline bg-card p-1.5 shadow-paper"
        >
          <div className="px-3 py-2">
            <p className="truncate text-sm font-bold text-ink">{name}</p>
            {user?.email && <p className="truncate text-xs text-ink-soft">{user.email}</p>}
          </div>
          <div className="my-1 h-px bg-line" />
          <MenuLink href="/my" icon={Archive} onClick={() => setOpen(false)}>
            서랍
          </MenuLink>
          <MenuLink href="/my/library" icon={Library} onClick={() => setOpen(false)}>
            서재
          </MenuLink>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex h-11 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-error-dark hover:bg-paper-sunk"
          >
            <LogOut className="size-4" aria-hidden="true" />
            로그아웃
          </button>
        </div>
      )}
    </div>
  )
}

function MenuLink({
  href,
  icon: Icon,
  onClick,
  children,
}: {
  href: string
  icon: typeof User
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-ink hover:bg-paper-sunk"
    >
      <Icon className="size-4 text-ink-soft" aria-hidden="true" />
      {children}
    </Link>
  )
}
