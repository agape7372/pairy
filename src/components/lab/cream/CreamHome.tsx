'use client'

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type RefObject } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, useScroll, useTransform } from 'framer-motion'
import { BookOpen, ChevronRight, Crown, LayoutGrid, Sparkles, Users } from 'lucide-react'
import { TEMPLATE_CATALOG } from '@/lib/templates/catalog'
import { useMagneticHover } from '@/hooks/useMagneticHover'
import { BowPaths, DoneArt, FillArt, Mark, PETAL, PickArt, Star, UploadArt, Wings } from './art'
import { display } from './font'
import s from './cream.module.css'


type Vars = CSSProperties & Record<`--${string}`, string>

/** 구역이 처음 보이면 data-seen(한 번), 화면 밖이면 data-off(움직임 멈춤) */
function useWatch<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.removeAttribute('data-off')
          if (e.intersectionRatio > 0.18) el.setAttribute('data-seen', '')
        } else el.setAttribute('data-off', '')
      },
      { threshold: [0, 0.18, 0.4] }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

/** 자석 단추(마우스에서만 끌린다. 터치는 훅이 스스로 끈다) */
function Magnet({ children }: { children: React.ReactNode }) {
  const { ref, style } = useMagneticHover({ intensity: 0.35, radius: 120 })
  return (
    <span ref={ref as RefObject<HTMLSpanElement>} style={style} className={s.magnet}>
      {children}
    </span>
  )
}

/* ── 바탕 ───────────────────────────────────────── */
const FAR = [
  { k: 'p', l: '8%', t: '62%', d: '-3s', u: '21s' },
  { k: 'm', l: '86%', t: '28%', d: '-9s', u: '17s' },
  { k: 'm', l: '42%', t: '88%', d: '-5s', u: '23s' },
]
const NEAR = [
  { k: 'p', l: '90%', t: '70%', d: '-11s', u: '19s' },
  { k: 'p', l: '54%', t: '10%', d: '-6s', u: '24s' },
  { k: 'm', l: '64%', t: '46%', d: '-2s', u: '20s' },
]

function Particles({ list }: { list: typeof FAR }) {
  return list.map((p, i) =>
    p.k === 'm' ? (
      <i key={i} className={s.mote} style={{ left: p.l, top: p.t, animationDelay: p.d, animationDuration: p.u }} />
    ) : (
      <i key={i} className={s.petal} style={{ left: p.l, top: p.t, animationDelay: p.d, animationDuration: p.u }}>
        <svg viewBox="-10 -10 20 20" aria-hidden="true">
          <defs>
            <linearGradient id={`pt${i}`} x1="0" y1="-1" x2="0" y2="1">
              <stop offset="0" stopColor="#FFD3DF" />
              <stop offset="1" stopColor="#FF9DB9" />
            </linearGradient>
          </defs>
          <path d={PETAL} fill={`url(#pt${i})`} />
        </svg>
      </i>
    )
  )
}

function Sky() {
  const { scrollY } = useScroll()
  const farY = useTransform(scrollY, [0, 3000], [0, -150])
  const nearY = useTransform(scrollY, [0, 3000], [0, -420])
  return (
    <div className={s.sky} aria-hidden="true">
      <div className={s.aurora} />
      <div className={s.aurora} />
      <div className={s.aurora} />
      <motion.div className={s.layer} style={{ y: farY }}>
        <Particles list={FAR} />
      </motion.div>
      <motion.div className={s.layer} style={{ y: nearY }}>
        <Particles list={NEAR} />
      </motion.div>
    </div>
  )
}

/* ── 머리 · 꼬리 · 아래 탭 ─────────────────────────── */
const NAV = [
  { href: '/templates', label: '틀' },
  { href: '/templates?tab=resources', label: '자료' },
  { href: '/creators', label: '작가' },
  { href: '/premium', label: '프리미엄' },
]

function Header() {
  return (
    <header className={s.header}>
      <div className={s.headerIn}>
        <Link href="/lab/cream" className={s.brand} aria-label="pairy 홈">
          <Mark />
          <span className={s.display}>pairy</span>
        </Link>
        <nav className={s.nav} aria-label="주 메뉴">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={s.navLink}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className={s.headRight}>
          <Link href="/login" className={s.login}>
            로그인
          </Link>
          <Link href="/editor/new" className={`${s.btn} ${s.primary} ${s.small} ${s.headCta}`}>
            틀 채우기
          </Link>
        </div>
      </div>
    </header>
  )
}

function TabBar() {
  const tabs = [
    { href: '/templates', label: '틀', icon: <LayoutGrid /> },
    { href: '/templates?tab=resources', label: '자료', icon: <BookOpen /> },
    { href: '/editor/new', label: '채우기', icon: <Sparkles />, main: true },
    { href: '/creators', label: '작가', icon: <Users /> },
    { href: '/premium', label: '프리미엄', icon: <Crown /> },
  ]
  return (
    <nav className={s.tabbar} aria-label="아래 메뉴">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className={`${s.tab} ${t.main ? s.tabMain : ''}`}>
          {t.main ? <span className={s.tabBubble}>{t.icon}</span> : t.icon}
          {t.label}
        </Link>
      ))}
    </nav>
  )
}

function Footer() {
  const links = [
    { href: '/help', label: '도움말' },
    { href: '/terms', label: '이용약관' },
    { href: '/privacy', label: '개인정보처리방침' },
    { href: '/about', label: '소개' },
  ]
  return (
    <footer className={s.footer}>
      <div className={s.footerIn}>
        <Link href="/lab/cream" className={s.brand} aria-label="pairy 홈">
          <Mark />
          <span className={s.display}>pairy</span>
        </Link>
        <ul className={s.footLinks}>
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href}>{l.label}</Link>
            </li>
          ))}
        </ul>
        <p className={s.copy}>© 2026 pairy</p>
      </div>
    </footer>
  )
}

/* ── 히어로 ─────────────────────────────────────── */
// 글자마다 조금씩 어긋난 지연(기계적 등간격 금지)
const JITTER = [0, 70, 125, 205, 300, 350, 430, 470, 560, 610, 700, 745, 820]

function Title() {
  let n = 0
  const word = (text: string, cls?: string) =>
    [...text].map((c) => {
      const i = n++
      return (
        <span key={i} className={`${s.ch} ${cls ?? ''}`} style={{ animationDelay: `${120 + JITTER[i % JITTER.length]}ms` }}>
          {c}
        </span>
      )
    })
  return (
    <h1 id="hero-title" className={`${s.title} ${s.display}`}>
      <span className={s.titleLine}>{word('페어틀,')}</span>
      <span className={s.titleLine}>
        {word('둘이', s.berry)} {word('같이')} {word('채워요')}
      </span>
      <span className={s.sweep} aria-hidden="true" />
    </h1>
  )
}

const BURST = [
  { x: '-46px', y: '-30px', d: '0ms' },
  { x: '44px', y: '-36px', d: '60ms' },
  { x: '-60px', y: '8px', d: '110ms' },
  { x: '58px', y: '12px', d: '40ms' },
  { x: '2px', y: '-54px', d: '150ms' },
]

function Orb({ cls }: { cls?: string }) {
  return (
    <div className={cls}>
      <div className={s.orbX}>
        <div className={s.orbY}>
          {!cls && <Wings className={s.orbWings} wingClass={{ l: s.wingL, r: s.wingR }} />}
          <i className={s.orb} />
        </div>
      </div>
    </div>
  )
}

function Frame({ side }: { side: 'A' | 'B' }) {
  const a = side === 'A'
  return (
    <div className={`${s.frame} ${a ? s.frameA : s.frameB}`}>
      <div className={s.frameCard}>
        <div className={s.window}>
          <i className={s.empty} />
          <div className={`${s.fill} ${a ? s.fillA : s.fillB}`}>
            <Star className={s.s1} fill="rgba(255,255,255,.85)" />
            <Star className={s.s2} fill="rgba(255,240,200,.95)" />
          </div>
          <i className={`${s.flash} ${a ? s.flashA : s.flashB}`} />
        </div>
        <span className={`${s.tag} ${a ? s.tagA : s.tagB}`}>{a ? '나' : '너'}</span>
        <span className={s.lines}>
          <i />
          <i />
        </span>
      </div>
    </div>
  )
}

function Scene() {
  return (
    <div className={s.scene} aria-hidden="true">
      <div className={s.halo} />
      <Frame side="A" />
      <Frame side="B" />
      <svg className={s.ribbon} viewBox="0 0 112 100">
        <path d="M56 17C48 22 41 17 31 28" fill="none" stroke="var(--berry)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M56 17C64 22 71 17 81 28" fill="none" stroke="var(--berry)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M54 17.6C48 21 42 17.4 33 26" fill="none" stroke="#FFD6E2" strokeWidth=".45" strokeLinecap="round" opacity=".8" />
        <path d="M58 17.6C64 21 70 17.4 79 26" fill="none" stroke="#FFD6E2" strokeWidth=".45" strokeLinecap="round" opacity=".8" />
        <g transform="translate(56 16) scale(.27)">
          <g className={s.bow}>
            <BowPaths />
          </g>
        </g>
      </svg>
      <Orb cls={s.trail2} />
      <Orb cls={s.trail1} />
      <Orb />
      <div className={s.burst}>
        {BURST.map((b, i) => (
          <span key={i} style={{ '--x': b.x, '--y': b.y, '--d': b.d } as Vars}>
            <Star fill={i % 2 ? '#FFC2D4' : '#FFD98C'} />
          </span>
        ))}
      </div>
    </div>
  )
}

function Hero() {
  const ref = useWatch<HTMLElement>()
  return (
    <section ref={ref} aria-labelledby="hero-title" className={`${s.hero} ${s.watch}`}>
      <div className={s.heroText}>
        <div className={s.titleWrap}>
          <Title />
          <Wings className={s.wings} wingClass={{ l: s.wingL, r: s.wingR }} />
        </div>
        <ul className={s.tags}>
          <li>자캐 페어틀</li>
          <li>둘이 같이</li>
          <li>웹에서 바로</li>
        </ul>
        <div className={s.ctaRow}>
          <Magnet>
            <Link href="/editor/new" className={`${s.btn} ${s.primary}`}>
              <Star className={s.btnStar} fill="#FFE7B0" />
              틀 채우기
            </Link>
          </Magnet>
          <Link href="/templates" className={`${s.btn} ${s.ghost}`}>
            틀 둘러보기
          </Link>
        </div>
      </div>
      <Scene />
    </section>
  )
}

/* ── 바로 쓰는 틀 ───────────────────────────────── */
const CARD_DELAY = [0, 90, 150, 260, 120, 230, 300, 380]

function Shelf() {
  const ref = useWatch<HTMLElement>()
  return (
    <section ref={ref} aria-labelledby="shelf-title" className={`${s.section} ${s.watch}`}>
      <div className={s.secHead}>
        <h2 id="shelf-title" className={`${s.secTitle} ${s.display}`}>
          <Star fill="var(--butter-deep)" />
          바로 쓰는 틀
        </h2>
        <Link href="/templates" className={s.more}>
          전체 <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <ul className={s.shelf}>
        {TEMPLATE_CATALOG.map((t, i) => (
          <li key={t.id}>
            <Link href={`/templates/${t.id}`} className={s.card} style={{ '--d': `${CARD_DELAY[i % 8]}ms` } as Vars}>
              <span className={s.thumb}>
                <span className={s.thumbIn}>
                  <Image src={t.thumbnail} alt="" fill sizes="(min-width: 768px) 260px, 45vw" />
                </span>
                {t.isNew && <span className={s.newBadge}>새 틀</span>}
              </span>
              <span className={s.cardName}>{t.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ── 쓰는 순서 ──────────────────────────────────── */
const STEPS = [
  { label: '틀 고르기', art: <PickArt />, d: '400ms' },
  { label: '자캐 넣기', art: <FillArt />, d: '1550ms' },
  { label: '같이 채우고 내보내기', art: <DoneArt />, d: '2650ms' },
]

function Steps() {
  const ref = useWatch<HTMLElement>()
  return (
    <section ref={ref} aria-labelledby="steps-title" className={`${s.section} ${s.watch}`}>
      <div className={s.secHead}>
        <h2 id="steps-title" className={`${s.secTitle} ${s.display}`}>
          <Star fill="var(--butter-deep)" />
          쓰는 순서
        </h2>
      </div>
      <ol className={s.steps}>
        <i className={s.path} aria-hidden="true" />
        <i className={s.pathLit} aria-hidden="true" />
        <span className={s.runner} aria-hidden="true">
          <span className={s.runnerIn} />
        </span>
        {STEPS.map((st, i) => (
          <li key={st.label} className={s.step} style={{ '--d': st.d } as Vars}>
            <span className={s.medal} aria-hidden="true">
              <i className={s.medalGlow} />
              <i className={s.medalRing} />
              {st.art}
            </span>
            <span>
              <span className={s.stepNum}>{i + 1}</span>
              <span className={s.stepLabel}>{st.label}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ── 같이 채우기 · 틀 작가 ───────────────────────── */
function toInviteCode(raw: string): string {
  const last = raw.trim().replace(/\/+$/, '').split('/').pop() ?? ''
  return last.split(/[?#]/)[0].trim()
}

function Together() {
  const ref = useWatch<HTMLElement>()
  const router = useRouter()
  const [raw, setRaw] = useState('')
  const code = toInviteCode(raw)
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (code) router.push(`/collab/${encodeURIComponent(code)}`)
  }
  return (
    <section ref={ref} aria-label="같이 채우기 · 틀 작가" className={`${s.section} ${s.watch}`}>
      <div className={s.duo}>
        <div className={`${s.panel} ${s.reveal}`}>
          <div className={s.panelHead}>
            <h2 id="join-title" className={`${s.panelTitle} ${s.display}`}>
              같이 채우기
            </h2>
            <span className={s.pairArt} aria-hidden="true">
              <i className={`${s.dot} ${s.dotA}`} />
              <i className={`${s.dot} ${s.dotB}`} />
              <b className={`${s.dotLabel} ${s.dotLabelA}`}>나</b>
              <b className={`${s.dotLabel} ${s.dotLabelB}`}>너</b>
            </span>
          </div>
          <form onSubmit={onSubmit} aria-labelledby="join-title" className={s.join}>
            <input
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder="초대 코드"
              aria-label="초대 코드"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className={s.input}
            />
            <button type="submit" disabled={!code} className={`${s.btn} ${s.mintBtn} ${s.small}`} style={{ minHeight: 52 }}>
              참가
            </button>
          </form>
        </div>
        <div className={`${s.panel} ${s.reveal}`} style={{ '--d': '160ms' } as Vars}>
          <div className={s.panelHead}>
            <h2 className={`${s.panelTitle} ${s.display}`}>틀 작가</h2>
            <span className={s.uploadArt}>
              <UploadArt starClass={s.rise} />
            </span>
          </div>
          <div className={s.panelFoot}>
            <Link href="/templates/new" className={`${s.btn} ${s.ghost} ${s.small}`}>
              틀 올리기
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── 마무리 ─────────────────────────────────────── */
function Finale() {
  const ref = useWatch<HTMLElement>()
  return (
    <section ref={ref} aria-labelledby="finale-title" className={`${s.finale} ${s.watch}`}>
      <span className={`${s.finaleMark} ${s.reveal}`} aria-hidden="true">
        <Mark />
      </span>
      <h2 id="finale-title" className={`${s.finaleTitle} ${s.display} ${s.reveal}`} style={{ '--d': '180ms' } as Vars}>
        둘이 같이
      </h2>
      <div className={`${s.finaleRow} ${s.reveal}`} style={{ '--d': '320ms' } as Vars}>
        <Magnet>
          <Link href="/editor/new" className={`${s.btn} ${s.primary}`}>
            <Star className={s.btnStar} fill="#FFE7B0" />
            틀 채우기
          </Link>
        </Magnet>
      </div>
    </section>
  )
}

export function CreamHome() {
  // 제목 글꼴이 오기 전에 피어나면 중간에 글꼴이 바뀌어 덜컥인다 → 글꼴(최대 0.5초)을 기다렸다 히어로를 연다.
  // 문턱은 page.tsx 의 HTML 스크립트(READY_GATE)가 하이드레이션 전에 연다. 이 효과는 클라이언트 이동 때의 예비.
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const t = window.setTimeout(() => rootRef.current?.setAttribute('data-ready', ''), 500)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <div ref={rootRef} id="cream-root" className={`${s.root} ${display.variable}`} suppressHydrationWarning>
      <Sky />
      <Header />
      <main>
        <Hero />
        <Shelf />
        <Steps />
        <Together />
        <Finale />
      </main>
      <Footer />
      <TabBar />
    </div>
  )
}


