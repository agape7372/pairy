'use client'

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, BookHeart, House, LayoutGrid, Plus, User, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Thumb } from '@/components/ui/template-card'
import { Tag } from '@/components/ui/tag'
import { TEMPLATE_CATALOG, type CatalogTemplate } from '@/lib/templates/catalog'
import { cn } from '@/lib/utils/cn'
import { DoneArt, FairyPair, FillArt, Mark, PickArt, Trail, UploadMark, WingedLogo } from './art'
import { FairyDust } from './FairyDust'
import { HeroScene } from './HeroScene'
import s from './dust.module.css'

const WRAP = 'mx-auto max-w-[1120px] px-4 md:px-8'
/** 깨어나는 차례(ms) — 일부러 고르지 않게 */
const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties

/** 붙여 넣은 초대 주소에서도 코드만 뽑는다 */
function toInviteCode(raw: string): string {
  const last = raw.trim().replace(/\/+$/, '').split('/').pop() ?? ''
  return last.split(/[?#]/)[0].trim()
}

/**
 * 구역 깨어나기(한 번, 되돌리지 않음). data-wait = 숨겨 둔 채 기다림 → 지우면서 data-awake 로 깨운다.
 * - 처음 화면에 보이는 구역: 다음 프레임에 깨운다.
 * - 아래 구역: 사람이 처음 스크롤할 때에야 숨기고, 보이면 깨운다.
 *   스크롤 없이 찍는 전체 페이지 캡처 · 스크립트 꺼짐에서는 늘 완성 장면이 보인다(빈 화면 금지).
 */
function useWake(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.setAttribute('data-js', '')
    const all = Array.from(el.querySelectorAll<HTMLElement>('[data-wake]'))
    const wake = (n: Element) => {
      n.removeAttribute('data-wait')
      n.setAttribute('data-awake', '')
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          wake(e.target)
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -12% 0px' }
    )
    const below = (n: Element) => n.getBoundingClientRect().top > innerHeight * 0.9
    const first = all.filter((n) => !below(n))
    first.forEach((n) => n.setAttribute('data-wait', ''))
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => first.forEach(wake)))

    const arm = () => {
      for (const n of all) {
        if (first.includes(n) || !below(n)) continue
        n.setAttribute('data-wait', '')
        io.observe(n)
      }
    }
    addEventListener('scroll', arm, { once: true, passive: true })
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('scroll', arm)
      io.disconnect()
    }
  }, [root])
}

// ── 머리 ────────────────────────────────────────────────
const NAV = [
  { href: '/templates', label: '틀' },
  { href: '/templates?tab=resources', label: '자료' },
  { href: '/creators', label: '작가' },
  { href: '/premium', label: '프리미엄' },
]

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-[2px]">
      <div className={cn(WRAP, 'flex h-14 items-center gap-6 md:h-16')}>
        <Link href="/" aria-label="페어리 홈" className="-ml-1 flex h-11 items-center rounded-full px-1">
          <WingedLogo size={26} />
        </Link>
        <nav aria-label="주 메뉴" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex h-10 items-center rounded-full px-3 text-[15px] font-bold text-ink-soft transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild size="sm" className="hidden md:inline-flex" data-dust>
            <Link href="/editor/new">틀 채우기</Link>
          </Button>
          <Button asChild size="sm" variant="ghost" className="h-11 md:h-9">
            <Link href="/login">로그인</Link>
          </Button>
        </div>
      </div>
    </header>
  )
}

// ── 히어로 ──────────────────────────────────────────────
function Hero() {
  return (
    <section aria-labelledby="hero-title" className={cn(s.sky, 'border-b border-line')}>
      <span aria-hidden="true" className={s.float} style={{ left: '8%', top: '78%', '--t': '7.5s', '--fx': '8px' } as CSSProperties} />
      <span aria-hidden="true" className={s.float} style={{ left: '44%', top: '14%', '--t': '9s', '--fx': '-6px' } as CSSProperties} />
      <span aria-hidden="true" className={s.float} style={{ left: '93%', top: '70%', '--t': '8.2s', '--fx': '-10px' } as CSSProperties} />
      <div className={cn(WRAP, 'relative grid items-center gap-4 pb-10 pt-9 md:grid-cols-[1fr_1.1fr] md:gap-10 md:py-16')}>
        <div className="flex flex-col items-start">
          <h1
            id="hero-title"
            className={cn(s.rise, 'font-display text-[42px] leading-[1.12] tracking-[-0.01em] text-ink md:text-[60px]')}
          >
            페어틀,
            <br />
            <span className={s.glowLine}>둘이</span> 같이 채워요
          </h1>
          <p className={cn(s.rise, 'mt-5 text-base font-semibold text-ink-soft md:text-lg')} style={d(140)}>
            포토샵 없이, 웹에서 둘이
          </p>
          <div className={cn(s.rise, 'mt-7 grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto')} style={d(260)}>
            <span className={cn(s.glowBtn, 'w-full sm:w-auto')}>
              <Button asChild size="lg" className="w-full" data-dust>
                <Link href="/editor/new">틀 채우기</Link>
              </Button>
            </span>
            <Button asChild size="lg" variant="secondary">
              <Link href="/templates">틀 둘러보기</Link>
            </Button>
          </div>
        </div>
        <HeroScene />
      </div>
    </section>
  )
}

// ── 구역 머리 ───────────────────────────────────────────
function Heading({ id, title, action }: { id: string; title: string; action?: { href: string; label: string } }) {
  return (
    <div className={cn(s.w, 'flex items-end justify-between gap-4')}>
      <div className="flex min-w-0 items-center gap-2.5">
        <Mark />
        <h2 id={id} className="font-display text-[26px] leading-[1.15] text-ink md:text-[32px]">
          {title}
        </h2>
      </div>
      {action && (
        <Link
          href={action.href}
          className="-mr-2 inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-2 text-sm font-bold text-ink-soft transition-colors hover:text-ink"
        >
          {action.label}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}

/** 구역 사이 가루 길(깨어날 때 그려짐) */
function TrailRow({ flip }: { flip?: boolean }) {
  return (
    <div data-wake className="px-4 pt-6 md:pt-10">
      <Trail flip={flip} />
    </div>
  )
}

// ── 바로 쓰는 틀 ────────────────────────────────────────
function DustCard({ t }: { t: CatalogTemplate }) {
  return (
    <div className={s.card} data-dust>
      <div className={s.lift}>
        <span className={s.cardGlow} aria-hidden="true" />
        <Thumb src={t.thumbnail} palette={t.palette} className={cn(s.thumbBorder, 'aspect-[4/5] transition-colors')}>
          {t.isNew && (
            <Tag variant="new" className="absolute left-3 top-3">
              새 틀
            </Tag>
          )}
          <span className={s.sheen} aria-hidden="true" />
        </Thumb>
      </div>
      <div className="min-w-0 px-1">
        <p className="truncate text-[15px] font-bold leading-snug text-ink">
          <Link
            href={`/templates/${encodeURIComponent(t.id)}`}
            className="focus-visible:outline-none after:absolute after:inset-0 after:rounded-[20px] focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-[var(--outline)] focus-visible:after:[outline-style:solid]"
          >
            {t.title}
          </Link>
        </p>
        <p className="mt-0.5 truncate text-[13px] leading-snug text-ink-soft">{t.description}</p>
      </div>
    </div>
  )
}

function Shelf() {
  return (
    <section aria-labelledby="shelf-title" data-wake className={cn(WRAP, 'pb-14 pt-6 md:pb-20 md:pt-8')}>
      <Heading id="shelf-title" title="바로 쓰는 틀" action={{ href: '/templates', label: '전체 보기' }} />
      <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:mt-8 md:grid-cols-4 md:gap-x-6 md:gap-y-8">
        {TEMPLATE_CATALOG.map((t, i) => (
          // 줄마다 왼쪽부터, 조금씩 고르지 않게
          <li key={t.id} className={s.w} style={d(80 + (i % 4) * 70 + Math.floor(i / 4) * 110 + ((i * 29) % 17))}>
            <DustCard t={t} />
          </li>
        ))}
      </ul>
    </section>
  )
}

// ── 쓰는 순서 ───────────────────────────────────────────
const STEPS: { n: number; label: string; art: ReactNode }[] = [
  { n: 1, label: '틀 고르기', art: <PickArt /> },
  { n: 2, label: '자캐 넣기', art: <FillArt /> },
  { n: 3, label: '같이 채우고 내보내기', art: <DoneArt /> },
]

function Steps() {
  return (
    <section aria-labelledby="steps-title" data-wake className="border-y border-line bg-paper-sunk">
      <div className={cn(WRAP, 'py-12 md:py-16')}>
        <Heading id="steps-title" title="쓰는 순서" />
        <ol className="mt-6 grid gap-3 md:mt-8 md:grid-cols-3 md:gap-6">
          {STEPS.map((step, i) => (
            <li
              key={step.n}
              className={cn(
                s.w,
                'flex items-center gap-4 rounded-[20px] border-[1.5px] border-line bg-card p-3 shadow-paper md:flex-col md:items-stretch md:gap-0 md:p-4'
              )}
              style={d(120 + i * 150 + i * 13)}
            >
              <div className="h-[76px] w-[120px] shrink-0 rounded-[14px] bg-paper-sunk px-1 md:h-36 md:w-full md:px-4">
                {step.art}
              </div>
              <div className="flex min-w-0 items-center gap-3 md:mt-4 md:px-1">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-outline bg-sticker-butter font-display text-base leading-none text-on-sticker"
                >
                  {step.n}
                </span>
                <span className="text-[15px] font-bold leading-snug text-ink md:text-base">
                  <span className="sr-only">{step.n}단계 </span>
                  {step.label}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

// ── 같이 채우기 · 틀 작가 ───────────────────────────────
const card = 'flex flex-col rounded-[28px] border-[1.5px] border-outline bg-card p-5 shadow-sticker md:p-7'
const cardTitle = 'font-display text-[24px] leading-tight text-ink md:text-[28px]'

function JoinAndUpload() {
  const router = useRouter()
  const [raw, setRaw] = useState('')
  const code = toInviteCode(raw)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (code) router.push(`/collab/${encodeURIComponent(code)}`)
  }

  return (
    <section aria-label="같이 채우기 · 틀 올리기" data-wake className={cn(WRAP, 'pb-14 pt-6 md:pb-20 md:pt-8')}>
      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        <div className={cn(s.w, card)} style={d(60)}>
          <div className="flex items-start justify-between gap-4">
            <h2 id="join-title" className={cardTitle}>같이 채우기</h2>
            <FairyPair />
          </div>
          <form onSubmit={onSubmit} aria-labelledby="join-title" className="mt-auto flex gap-2 pt-6">
            <Input
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder="초대 코드"
              aria-label="초대 코드"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className="min-w-0 flex-1"
            />
            <Button type="submit" variant="accent" disabled={!code} data-dust>
              참가
            </Button>
          </form>
        </div>
        <div className={cn(s.w, card)} style={d(190)}>
          <div className="flex items-start justify-between gap-4">
            <h2 className={cardTitle}>틀 작가</h2>
            <UploadMark />
          </div>
          <div className="mt-auto pt-6">
            <Button asChild variant="secondary" data-dust>
              <Link href="/templates/new">틀 올리기</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── 마무리 ──────────────────────────────────────────────
function Closing() {
  return (
    <section aria-label="마무리" data-wake className={cn(s.sky, 'border-t border-line')}>
      <div className={cn(WRAP, 'relative flex flex-col items-center gap-7 py-16 md:py-24')}>
        <span className={s.endHalo} style={{ top: '38%' }} aria-hidden="true" />
        <span className={cn(s.w, 'relative')} style={d(120)}>
          <WingedLogo size={56} wordmark={false} />
        </span>
        <span className={cn(s.w, s.glowBtn, 'relative')} style={d(320)}>
          <Button asChild size="lg" data-dust>
            <Link href="/editor/new">틀 채우기</Link>
          </Button>
        </span>
      </div>
    </section>
  )
}

// ── 꼬리 ────────────────────────────────────────────────
const FOOT = [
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

function Footer() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className={cn(WRAP, 'flex flex-col gap-6 py-10')}>
        <Link href="/" aria-label="페어리 홈" className="flex h-11 w-fit items-center rounded-full">
          <WingedLogo size={22} />
        </Link>
        <nav aria-label="꼬리 메뉴" className="flex flex-col gap-1">
          {FOOT.map((row, i) => (
            <ul key={i} className="-mx-2 flex flex-wrap gap-x-1">
              {row.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex h-11 min-w-11 items-center justify-center px-2 text-sm font-semibold text-ink-soft transition-colors hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>
        <p className="text-xs text-ink-faint">© 2026 pairy</p>
      </div>
    </footer>
  )
}

// ── 모바일 아래 탭 ──────────────────────────────────────
const TABS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/', label: '홈', icon: House },
  { href: '/templates', label: '틀', icon: LayoutGrid },
  { href: '/editor/new', label: '채우기', icon: Plus },
  { href: '/my/library', label: '서재', icon: BookHeart },
  { href: '/my', label: '내 정보', icon: User },
]

function BottomTabs() {
  return (
    <nav aria-label="아래 메뉴" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid h-16 max-w-[480px] grid-cols-5">
        {TABS.map((tab, i) => {
          const Icon = tab.icon
          const home = i === 0
          return (
            <li key={tab.href} className="flex">
              <Link
                href={tab.href}
                aria-current={home ? 'page' : undefined}
                className={cn('flex flex-1 flex-col items-center justify-end gap-1 pb-2 text-[11px] font-bold leading-none', home ? 'text-ink' : 'text-ink-faint')}
                data-dust={i === 2 ? '' : undefined}
              >
                {i === 2 ? (
                  <span className="flex size-12 items-center justify-center rounded-full border-2 border-outline bg-sticker-pink text-on-sticker shadow-[0_3px_0_var(--outline),0_0_18px_2px_rgb(255_159_177/.45)] transition-transform duration-[80ms] active:translate-y-[3px]">
                    <Icon className="size-6" strokeWidth={2.5} aria-hidden="true" />
                  </span>
                ) : (
                  <Icon className="size-6" strokeWidth={home ? 2.25 : 1.75} aria-hidden="true" />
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

/** 시안 「요정 가루」 홈 한 벌 — 머리 · 꼬리 · 아래 탭까지 직접 그린다 */
export function DustHome() {
  const root = useRef<HTMLDivElement>(null)
  useWake(root)

  return (
    <div ref={root} className={cn(s.root, 'min-h-dvh bg-paper pb-20 text-ink md:pb-0')}>
      <Header />
      <main>
        <Hero />
        <TrailRow />
        <Shelf />
        <Steps />
        <TrailRow flip />
        <JoinAndUpload />
        <Closing />
      </main>
      <Footer />
      <BottomTabs />
      <FairyDust />
    </div>
  )
}
