'use client'

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { House, LayoutGrid, Plus, BookHeart, User, ArrowRight } from 'lucide-react'
import { TEMPLATE_CATALOG } from '@/lib/templates/catalog'
import { ArtDefs, CoverArt, FillArt, HaloArt, QuillArt, RibbonArt, TocIcon, WingMark } from './art'
import { FairyGuide } from './FairyGuide'
import s from './story.module.css'

const NAV = [
  { href: '/templates', label: '틀' },
  { href: '/templates?tab=resources', label: '자료' },
  { href: '/creators', label: '작가' },
  { href: '/premium', label: '프리미엄' },
]

const TABS = [
  { href: '/', label: '홈', icon: House },
  { href: '/templates', label: '틀', icon: LayoutGrid },
  { href: '/editor/new', label: '채우기', icon: Plus },
  { href: '/my/library', label: '서재', icon: BookHeart },
  { href: '/my', label: '내 정보', icon: User },
]

const STEPS = [
  { n: 1 as const, title: '틀 고르기', href: '#ch1' },
  { n: 2 as const, title: '자캐 넣기', href: '#ch2' },
  { n: 3 as const, title: '같이 채우고 내보내기', href: '#ch3' },
]

// 유기적 간격(기계적 등간격 피함)
const JITTER = [0, 0.07, 0.13, 0.22, 0.27, 0.36, 0.41, 0.5]

/**
 * 장면 깨우기
 * - 장전(data-armed): 화면 아래에서 다가올 때(아직 안 보일 때) 「깨기 전」 첫 장면으로 바꿔 둔다.
 *   이미 보이거나 지나간 장면은 장전하지 않아 완성 장면 그대로다(깜빡임 없음).
 * - 깨움(data-awake): 요정(화면 42% 높이)이 닿을 즈음 한 번.
 * - 보임(data-inview): 보이는 동안만 대기 모션을 돌린다.
 */
function useScenes(bookRef: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const book = bookRef.current
    if (!book) return
    const scenes = book.querySelectorAll<HTMLElement>('[data-scene]')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const arm = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return
        const el = e.target as HTMLElement
        if (!reduce && e.boundingClientRect.top > window.innerHeight) el.dataset.armed = ''
        arm.unobserve(el)
      }),
      { rootMargin: '0px 0px 14% 0px' }
    )
    const wake = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          ;(e.target as HTMLElement).dataset.awake = ''
          wake.unobserve(e.target)
        }
      }),
      { rootMargin: '0px 0px -55% 0px' }
    )
    const seen = new IntersectionObserver(
      (es) => es.forEach((e) => {
        const el = e.target as HTMLElement
        if (e.isIntersecting) el.dataset.inview = ''
        else delete el.dataset.inview
      }),
      { rootMargin: '80px 0px' }
    )
    scenes.forEach((el) => {
      if (!('armed' in el.dataset)) arm.observe(el)
      wake.observe(el)
      seen.observe(el)
    })
    return () => {
      arm.disconnect()
      wake.disconnect()
      seen.disconnect()
    }
  }, [bookRef])
}

/** 표지 그림: 데스크톱은 포인터 쪽으로 따뜻한 빛이 따라오고, 누르면(모바일 탭 포함) 가루가 한 번 핀다 */
function CoverStage() {
  const stageRef = useRef<HTMLDivElement>(null)
  const lightRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const burstRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const stage = stageRef.current
    const light = lightRef.current
    const art = artRef.current
    if (!stage || !light || !art) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let raf = 0
    let tx = 0.5, ty = 0.4, x = 0.5, y = 0.4, on = 0, onT = 0
    const step = () => {
      x += (tx - x) * 0.08
      y += (ty - y) * 0.08
      on += (onT - on) * 0.08
      const r = stage.getBoundingClientRect()
      light.style.transform = `translate3d(${x * r.width}px, ${y * r.height}px, 0) translate(-50%, -50%)`
      light.style.opacity = (on * 0.9).toFixed(3)
      art.style.transform = `translate3d(${((x - 0.5) * -10).toFixed(2)}px, ${((y - 0.5) * -8).toFixed(2)}px, 0)`
      const settled = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(onT - on) < 0.002
      raf = settled ? 0 : requestAnimationFrame(step)
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(step) }
    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect()
      tx = (e.clientX - r.left) / r.width
      ty = (e.clientY - r.top) / r.height
      onT = 1
      kick()
    }
    const leave = () => { onT = 0; tx = 0.5; ty = 0.4; kick() }
    // 히어로 전체에서 포인터를 받는다
    const hero = stage.closest('section') ?? stage
    hero.addEventListener('pointermove', move as EventListener)
    hero.addEventListener('pointerleave', leave)
    return () => {
      hero.removeEventListener('pointermove', move as EventListener)
      hero.removeEventListener('pointerleave', leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  const burst = (e: React.PointerEvent) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const layer = burstRef.current
    const stage = stageRef.current
    if (!layer || !stage) return
    const r = stage.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    Array.from(layer.children).forEach((m, i, all) => {
      const a = (i / all.length) * Math.PI * 2 + 0.4
      const dist = 34 + (i % 2) * 14
      m.getAnimations().forEach((an) => an.cancel())
      ;(m as HTMLElement).animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(.5)`, opacity: 0 },
          { transform: `translate(${x + Math.cos(a) * dist * 0.5}px, ${y + Math.sin(a) * dist * 0.5}px) scale(1)`, opacity: 0.9, offset: 0.3 },
          { transform: `translate(${x + Math.cos(a) * dist}px, ${y + Math.sin(a) * dist - 10}px) scale(.3)`, opacity: 0 },
        ],
        { duration: 1100 + i * 60, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }
      )
    })
  }

  return (
    <div ref={stageRef} className={s.coverStage} onPointerDown={burst}>
      <div ref={lightRef} className={s.pointerLight} aria-hidden="true" />
      <div ref={artRef} className={s.coverArt}>
        <CoverArt />
      </div>
      {/* 늘 떠다니는 금빛 알갱이 넷(느린 떠다님만, 밝기는 그대로) */}
      <span className={s.floatMote} style={{ left: '12%', top: '22%', '--fd': '7.2s' } as CSSProperties} aria-hidden="true" />
      <span className={s.floatMote} style={{ left: '84%', top: '30%', '--fd': '8.4s' } as CSSProperties} aria-hidden="true" />
      <span className={s.floatMote} style={{ left: '70%', top: '80%', '--fd': '6.6s' } as CSSProperties} aria-hidden="true" />
      <span className={s.floatMote} style={{ left: '28%', top: '86%', '--fd': '9s' } as CSSProperties} aria-hidden="true" />
      <div ref={burstRef} className={s.burstLayer} aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => <span key={i} className={s.mote} />)}
      </div>
    </div>
  )
}

function ChapterHead({ no, title, id, anchor }: { no: string; title: string; id: string; anchor?: boolean }) {
  return (
    <div className={s.chapterHead}>
      <p className={s.chapterNo} {...(anchor ? { 'data-anchor': '' } : {})}>
        <span className={s.chapterRule} aria-hidden="true" />
        {no}
      </p>
      <h2 id={id} className={s.chapterTitle}>{title}</h2>
    </div>
  )
}

function InviteForm() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const trimmed = code.trim()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (trimmed) router.push(`/collab/${encodeURIComponent(trimmed)}`)
  }
  return (
    <form className={s.invite} onSubmit={submit}>
      <label htmlFor="sb-invite" className={s.inviteLabel}>초대 코드</label>
      <div className={s.inviteRow}>
        <input
          id="sb-invite"
          className={s.inviteInput}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          inputMode="text"
          placeholder="코드"
        />
        <button type="submit" className={s.btnMint} disabled={!trimmed}>참가</button>
      </div>
    </form>
  )
}

export function StoryHome({ fontClass }: { fontClass: string }) {
  const bookRef = useRef<HTMLDivElement>(null)
  useScenes(bookRef)

  return (
    <div ref={bookRef} className={`${s.book} ${fontClass}`}>
      <ArtDefs />
      <a href="#sb-main" className={s.skip}>본문으로 건너뛰기</a>
      <FairyGuide bookRef={bookRef} />

      <header className={s.header}>
        <div className={`${s.wrap} ${s.headerRow}`} data-wrap="">
          <Link href="/" className={s.logo} aria-label="pairy 홈">
            <WingMark className={s.logoMark} />
            <span>pairy</span>
          </Link>
          <nav aria-label="주 메뉴" className={s.nav}>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={s.navLink}>{n.label}</Link>
            ))}
          </nav>
          <div className={s.headerEnd}>
            <Link href="/login" className={s.loginLink}>로그인</Link>
            <Link href="/editor/new" className={`${s.btnPink} ${s.btnSm} ${s.hideMobile}`}>틀 채우기</Link>
          </div>
        </div>
      </header>

      <main id="sb-main" className={s.main}>
        {/* 표지 = 빈 두 칸 */}
        <section className={`${s.scene} ${s.hero}`} data-scene="" data-armed="" data-awake="" data-inview="" aria-labelledby="sb-hero-title">
          <div className={`${s.wrap} ${s.heroGrid}`}>
            <div className={s.heroText}>
              <p className={`${s.hand} ${s.heroNote} ${s.fadeUp}`} style={{ '--d': '0.1s' } as CSSProperties}>
                둘 <span aria-hidden="true">+</span> 요정
              </p>
              <h1 id="sb-hero-title" className={s.heroTitle}>
                <span className={`${s.line} ${s.fadeUp}`} style={{ '--d': '0.2s' } as CSSProperties}>페어틀,</span>
                <span className={`${s.line} ${s.fadeUp}`} style={{ '--d': '0.38s' } as CSSProperties}>
                  둘이 <span className={s.underlined}>같이<svg viewBox="0 0 120 16" preserveAspectRatio="none" className={s.underline} aria-hidden="true"><path d="M3 11C30 4 70 4 117 9" pathLength={1} className={s.draw} style={{ '--d': '1s', '--t': '0.9s' } as CSSProperties} /></svg></span> 채워요
                </span>
              </h1>
              <p className={`${s.heroSub} ${s.fadeUp}`} style={{ '--d': '0.55s' } as CSSProperties}>
                자캐 둘 <span aria-hidden="true">·</span> 틀 하나 <span aria-hidden="true">·</span> 웹에서 바로
              </p>
              <div className={`${s.heroCtas} ${s.fadeUp}`} style={{ '--d': '0.7s' } as CSSProperties}>
                <Link href="/editor/new" className={`${s.btnPink} ${s.btnLg}`}>
                  <span className={s.btnGlow} aria-hidden="true" />
                  틀 채우기
                </Link>
                <Link href="/templates" className={`${s.btnGhost} ${s.btnLg}`}>틀 둘러보기</Link>
              </div>
            </div>
            <CoverStage />
          </div>
        </section>

        {/* 차례 = 쓰는 순서 세 걸음 */}
        <section className={`${s.scene} ${s.toc}`} data-scene="" data-lane="right" aria-labelledby="sb-toc">
          <div className={s.wrap}>
            <div className={s.tocBox}>
              <h2 id="sb-toc" className={s.tocTitle} data-anchor="">차례</h2>
              <ol className={s.tocList}>
                {STEPS.map((st, i) => (
                  <li key={st.n}>
                    <a href={st.href} className={s.tocRow}>
                      <span className={s.tocNum}>{st.n}</span>
                      <span className={s.tocName}>{st.title}</span>
                      <span className={s.tocLeader} aria-hidden="true"><span className={s.leaderFill} style={{ '--d': `${0.35 + JITTER[i * 2]}s` } as CSSProperties} /></span>
                      <TocIcon step={st.n} />
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 첫째 장 — 틀이 책장처럼 펼쳐짐 */}
        <section id="ch1" className={`${s.scene} ${s.chapter}`} data-scene="" data-lane="left" aria-labelledby="sb-ch1">
          <div className={s.wrap}>
            <div className={s.shelfHead}>
              <ChapterHead no="첫째 장" title="틀 고르기" id="sb-ch1" anchor />
              <Link href="/templates" className={s.moreLink}>
                전체 보기 <ArrowRight className={s.moreIcon} aria-hidden="true" />
              </Link>
            </div>
            <ul className={s.shelf}>
              {TEMPLATE_CATALOG.map((t, i) => (
                <li
                  key={t.id}
                  className={s.card}
                  style={{ '--c': i % 4, '--r': Math.floor(i / 4), '--d': `${0.1 + JITTER[i]}s` } as CSSProperties}
                >
                  <Link href={`/templates/${t.id}`} className={s.cardLink}>
                    <span className={s.cardGlow} aria-hidden="true" />
                    <span className={s.cardFrame}>
                      <Image src={t.thumbnail} alt="" fill sizes="(max-width: 767px) 62vw, 260px" className={s.cardImg} />
                    </span>
                    <span className={s.cardTitle}>{t.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 둘째 장 — 자캐 자리가 채워짐 */}
        <section id="ch2" className={`${s.scene} ${s.chapter}`} data-scene="" data-lane="left" aria-labelledby="sb-ch2">
          <div className={`${s.wrap} ${s.spread}`}>
            <div className={s.spreadArt}><FillArt /></div>
            <div className={s.spreadText}>
              <ChapterHead no="둘째 장" title="자캐 넣기" id="sb-ch2" />
              <ul className={s.chips} aria-label="채우는 칸">
                {['그림', '이름', '한마디'].map((c, i) => (
                  <li key={c} className={`${s.chip} ${s.fadeUp}`} style={{ '--d': `${1.2 + JITTER[i + 1]}s` } as CSSProperties}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 셋째 장 — 리본으로 이어짐 + 초대 코드 */}
        <section id="ch3" className={`${s.scene} ${s.chapter}`} data-scene="" data-lane="right" aria-labelledby="sb-ch3">
          <div className={`${s.wrap} ${s.spread} ${s.spreadFlip}`}>
            <div className={s.spreadArt}><RibbonArt /></div>
            <div className={s.spreadText}>
              <ChapterHead no="셋째 장" title="같이 채우고 내보내기" id="sb-ch3" />
              <div className={s.fadeUp} style={{ '--d': '0.9s' } as CSSProperties}>
                <InviteForm />
              </div>
            </div>
          </div>
        </section>

        {/* 덧붙임 — 틀 작가 */}
        <section className={`${s.scene} ${s.chapter} ${s.colophonSec}`} data-scene="" data-lane="left" aria-labelledby="sb-maker">
          <div className={s.wrap}>
            <div className={s.colophon}>
              <div className={s.quill}><QuillArt /></div>
              <div className={s.colophonText}>
                <ChapterHead no="덧붙임" title="틀 작가" id="sb-maker" />
                <Link href="/templates/new" className={`${s.btnGhost} ${s.btnMd}`}>틀 올리기</Link>
              </div>
            </div>
          </div>
        </section>

        {/* 맺음 — 완성 후광 */}
        <section className={`${s.scene} ${s.finale}`} data-scene="" data-lane="right" aria-labelledby="sb-end">
          <div className={`${s.wrap} ${s.finaleInner}`}>
            <div className={s.haloArt}><HaloArt /></div>
            <p className={`${s.chapterNo} ${s.centerNo}`}>
              <span className={s.chapterRule} aria-hidden="true" />
              맺음
              <span className={s.chapterRule} aria-hidden="true" />
            </p>
            <h2 id="sb-end" className={`${s.finaleTitle} ${s.fadeUp}`} style={{ '--d': '1.3s' } as CSSProperties}>둘이 채운 한 장</h2>
            <div className={s.fadeUp} style={{ '--d': '1.5s' } as CSSProperties}>
              <Link href="/editor/new" className={`${s.btnPink} ${s.btnLg}`}>
                <span className={s.btnGlow} aria-hidden="true" />
                틀 채우기
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={s.footer}>
        <div className={`${s.wrap} ${s.footerInner}`}>
          <Link href="/" className={s.logo} aria-label="pairy 홈">
            <WingMark className={s.logoMark} />
            <span>pairy</span>
          </Link>
          <nav aria-label="바닥 메뉴" className={s.footerNav}>
            <Link href="/help">도움말</Link>
            <Link href="/terms">이용약관</Link>
            <Link href="/privacy">개인정보처리방침</Link>
            <Link href="/about">소개</Link>
          </nav>
          <p className={s.copy}>© 2026 pairy</p>
        </div>
      </footer>

      <nav aria-label="아래 메뉴" className={s.tabs}>
        <ul className={s.tabList}>
          {TABS.map((t, i) => {
            const Icon = t.icon
            return (
              <li key={t.href}>
                <Link href={t.href} className={s.tab} aria-current={i === 0 ? 'page' : undefined}>
                  {i === 2 ? (
                    <span className={s.tabCenter}><Icon aria-hidden="true" strokeWidth={2.5} /></span>
                  ) : (
                    <Icon aria-hidden="true" strokeWidth={i === 0 ? 2.2 : 1.7} />
                  )}
                  <span>{t.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
