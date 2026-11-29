import Link from 'next/link'
import { Logo } from '@/components/ui/logo'
import { IS_DEMO_MODE } from '@/lib/supabase/client'
import { ThemeToggle } from './theme-toggle'

const ROWS = [
  [
    { href: '/templates', label: '틀' },
    { href: '/creators', label: '작가' },
    { href: '/premium', label: '프리미엄' },
    { href: '/about', label: '소개' },
  ],
  [
    { href: '/help', label: '도움말' },
    { href: '/terms', label: '이용약관' },
    { href: '/privacy', label: '개인정보처리방침' },
  ],
]

/** 꼬리: 워드마크 · 링크 두 줄 · 저작 표기. 한 화면 안 넘게 */
export function Footer() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-4 py-10 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" aria-label="페어리 홈" className="rounded-full">
            <Logo size={22} />
          </Link>
          <ThemeToggle />
        </div>

        <nav aria-label="꼬리 메뉴" className="-my-2 flex flex-col">
          {ROWS.map((row, i) => (
            <ul key={i} className="flex flex-wrap gap-x-5">
              {row.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex h-11 items-center text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-ink-faint">
          <p>© 2026 pairy</p>
          {IS_DEMO_MODE && (
            <p className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-butter-500" />
              이 브라우저에만 저장돼요
            </p>
          )}
        </div>
      </div>
    </footer>
  )
}
