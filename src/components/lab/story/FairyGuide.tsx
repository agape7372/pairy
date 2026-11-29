'use client'

import { useEffect, useRef, type RefObject } from 'react'
import s from './story.module.css'

type Pt = { x: number; y: number }

/** Catmull-Rom 을 3차 베지어로 — 점을 모두 지나는 부드러운 길 */
function smoothPath(p: Pt[]): string {
  if (p.length < 2) return ''
  let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i]
    const b = p[i]
    const c = p[i + 1]
    const e = p[i + 2] ?? c
    d += `C${(b.x + (c.x - a.x) / 6).toFixed(1)} ${(b.y + (c.y - a.y) / 6).toFixed(1)} ${(c.x - (e.x - b.x) / 6).toFixed(1)} ${(c.y - (e.y - b.y) / 6).toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`
  }
  return d
}

const DUST = 6 // 요정 뒤 가루 알갱이 수(동시에 떠 있는 최대)
const STEP = 4 // 길 표본 간격(px)

/**
 * 요정 빛 하나가 스크롤을 따라 책장을 가로질러 내려간다.
 * - 길: 각 장면의 [data-anchor] 를 지나고, 장면 사이에서는 좌우 여백 길(lane)로 건넌다.
 * - 요정은 「화면 42% 높이」에 해당하는 길 위 지점을 부드럽게 따라간다(지수 감쇠라 넘치지 않는다).
 * - 지나온 길은 금빛 가루 선으로 남는다(마스크를 진행만큼 연다).
 * 스크롤은 건드리지 않는다. 움직임 줄이기면 길 전체를 그려 두고 요정은 표지에 머문다.
 */
export function FairyGuide({ bookRef }: { bookRef: RefObject<HTMLDivElement | null> }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const pathRef = useRef<SVGPathElement>(null)
  const maskRef = useRef<SVGPathElement>(null)
  const glowRef = useRef<SVGPathElement>(null)
  const ghostRef = useRef<SVGPathElement>(null)
  const fairyRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const introRef = useRef<HTMLDivElement>(null)
  const dustRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const book = bookRef.current
    const svg = svgRef.current
    const path = pathRef.current
    const mask = maskRef.current
    const glow = glowRef.current
    const ghost = ghostRef.current
    const fairy = fairyRef.current
    const tilt = tiltRef.current
    const dustLayer = dustRef.current
    const intro = introRef.current
    if (!book || !svg || !path || !mask || !glow || !ghost || !fairy || !tilt || !dustLayer || !intro) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let xs: number[] = []
    let ys: number[] = []
    let total = 0
    let cur = 0 // 지금 그려진 길이
    let target = 0
    let raf = 0
    let lastDust = { x: -999, y: -999 }
    let dustI = 0
    const motes = Array.from(dustLayer.children) as HTMLElement[]

    const build = () => {
      const br = book.getBoundingClientRect()
      const W = br.width
      const wrap = book.querySelector<HTMLElement>('[data-wrap]')
      const left = wrap ? wrap.getBoundingClientRect().left - br.left : 16
      // 날개 끝이 화면 밖으로 잘리지 않게: 요정 반폭 + 여유 이상
      const half = (fairy.querySelector('svg')?.getBoundingClientRect().width ?? 76) / 2
      const lane = Math.max(left / 2, half + 4)
      const pts: Pt[] = []
      const secs = Array.from(book.querySelectorAll<HTMLElement>('[data-scene]'))
      secs.forEach((sec, i) => {
        const r = sec.getBoundingClientRect()
        const x = sec.dataset.lane === 'left' ? lane : W - lane
        const top = r.top - br.top
        if (i > 0) pts.push({ x, y: top + 24 })
        const a = sec.querySelector('[data-anchor]')
        if (a) {
          const ar = a.getBoundingClientRect()
          pts.push({ x: ar.left - br.left + ar.width / 2, y: ar.top - br.top + ar.height / 2 })
        }
        if (i > 0 && i < secs.length - 1) pts.push({ x, y: top + r.height - 24 })
      })
      svg.setAttribute('viewBox', `0 0 ${W} ${br.height}`)
      svg.style.height = `${br.height}px`
      const d = smoothPath(pts)
      path.setAttribute('d', d)
      mask.setAttribute('d', d)
      glow.setAttribute('d', d)
      ghost.setAttribute('d', d)
      total = path.getTotalLength()
      xs = []
      ys = []
      for (let l = 0; l <= total; l += STEP) {
        const p = path.getPointAtLength(l)
        xs.push(p.x)
        ys.push(p.y)
      }
      mask.style.strokeDasharray = `${total + 40} ${total + 40}`
      if (reduce) {
        cur = total
        draw(0) // 요정은 표지에, 길은 다 그려 둔 채
        mask.style.strokeDashoffset = '0'
      }
    }

    const indexFor = (len: number) => Math.min(xs.length - 1, Math.max(0, Math.round(len / STEP)))

    const draw = (atLen: number) => {
      if (!xs.length) return
      const i = indexFor(atLen)
      const x = xs[i]
      const y = ys[i]
      fairy.style.transform = `translate3d(${x}px, ${y}px, 0)`
      fairy.style.opacity = '1'
      // 진행 방향으로 살짝 기울기(±14도)
      const j = Math.min(xs.length - 1, i + 6)
      const k = Math.max(0, i - 6)
      const ang = Math.max(-14, Math.min(14, (xs[j] - xs[k]) * 0.35))
      tilt.style.transform = `rotate(${ang.toFixed(1)}deg)`
      if (!reduce) mask.style.strokeDashoffset = `${total + 40 - atLen}`
      if (!reduce && Math.hypot(x - lastDust.x, y - lastDust.y) > 22) {
        lastDust = { x, y }
        shed(x, y)
      }
    }

    // 가루 한 알: 한 번 피었다 스러짐(깜빡임 없음)
    const shed = (x: number, y: number) => {
      const m = motes[dustI++ % motes.length]
      if (!m) return
      const dx = (Math.random() - 0.5) * 26
      const dy = 14 + Math.random() * 18
      m.getAnimations().forEach((a) => a.cancel())
      m.animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 0 },
          { transform: `translate(${x + dx * 0.3}px, ${y + dy * 0.3}px) scale(1)`, opacity: 0.85, offset: 0.25 },
          { transform: `translate(${x + dx}px, ${y + dy}px) scale(.3)`, opacity: 0 },
        ],
        { duration: 1300 + Math.random() * 400, easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'both' }
      )
    }

    const findTarget = () => {
      const br = book.getBoundingClientRect()
      const scrolled = -br.top
      // 처음엔 표지 자리(길의 시작)에 머물다가, 스크롤 400px 동안 화면 42% 높이 줄로 옮겨 탄다
      const startV = ys.length ? ys[0] : 0
      const line = window.innerHeight * 0.42
      const off = startV + (line - startV) * Math.min(1, Math.max(0, scrolled) / 400)
      const yAt = scrolled + off
      // 길에서 그 높이에 처음 닿는 지점(길은 대체로 아래로만 흐른다)
      let i = 0
      while (i < ys.length - 1 && ys[i] < yAt) i++
      return i * STEP
    }

    const tick = () => {
      const diff = target - cur
      cur += diff * 0.12
      if (Math.abs(diff) < 0.6) cur = target
      draw(cur)
      raf = cur === target ? 0 : requestAnimationFrame(tick)
    }

    const onScroll = () => {
      target = findTarget()
      if (!raf) raf = requestAnimationFrame(tick)
    }

    build()
    let introTimers: number[] = []
    if (!reduce) {
      target = findTarget()
      cur = Math.max(0, target - 1) // 첫 화면은 제자리에서 시작
      draw(cur)
      window.addEventListener('scroll', onScroll, { passive: true })
      // 첫 등장: 화면 위 바깥에서 곡선을 그리며 날아 들어와 표지에 내려앉는다(한 번, 넘침 없는 감속)
      if (window.scrollY < 40 && xs.length) {
        const W = book.getBoundingClientRect().width
        const fromRight = xs[0] < W / 2
        const sx = fromRight ? Math.min(420, W - xs[0] + 60) : -Math.min(420, xs[0] + 60)
        const sy = -Math.min(320, ys[0] + 60)
        // 2차 베지어: 시작 → 아래로 처진 조절점 → 제자리
        const cx = sx * 0.3
        const cy = 90
        const at = (t: number) => {
          const u = 1 - t
          return { x: u * u * sx + 2 * u * t * cx, y: u * u * sy + 2 * u * t * cy }
        }
        const kf: Keyframe[] = []
        for (let n = 0; n <= 16; n++) {
          const t = n / 16
          const p = at(t)
          kf.push({ transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`, opacity: Math.min(1, t * 4), offset: t })
        }
        const dur = 2400
        const delay = 250
        intro.animate(kf, { duration: dur, delay, easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'backwards' })
        // 날아오는 길에 가루 여섯 알(감속 곡선에서 그 진행률에 닿는 대략의 시각)
        introTimers = [0.15, 0.3, 0.45, 0.6, 0.74, 0.88].map((t) =>
          window.setTimeout(() => {
            const p = at(t)
            shed(xs[0] + p.x, ys[0] + p.y)
          }, delay + dur * (1 - Math.cbrt(1 - t)) * 0.85)
        )
      }
    }
    const ro = new ResizeObserver(() => {
      build()
      if (!reduce) onScroll()
    })
    ro.observe(book)
    // 글꼴이 늦게 와서 장면 높이가 바뀌면 다시 잰다
    document.fonts?.ready.then(() => {
      build()
      if (!reduce) onScroll()
    })

    return () => {
      introTimers.forEach((t) => clearTimeout(t))
      window.removeEventListener('scroll', onScroll)
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [bookRef])

  return (
    <>
      <svg ref={svgRef} className={s.trail} aria-hidden="true" preserveAspectRatio="none">
        <defs>
          <mask id="sbTrailMask" maskUnits="userSpaceOnUse">
            <path ref={maskRef} fill="none" stroke="#fff" strokeWidth={24} strokeLinecap="round" />
          </mask>
        </defs>
        {/* 아직 안 간 길: 아주 옅은 점선(그림책 지도) */}
        <path ref={ghostRef} className={s.trailGhost} />
        <g mask="url(#sbTrailMask)">
          <path ref={glowRef} className={s.trailGlow} />
          <path ref={pathRef} className={s.trailDust} />
        </g>
      </svg>
      <div ref={dustRef} className={s.dustLayer} aria-hidden="true">
        {Array.from({ length: DUST }, (_, i) => (
          <span key={i} className={s.mote} />
        ))}
      </div>
      <div ref={fairyRef} className={s.fairy} aria-hidden="true">
        <div ref={introRef} className={s.fairyIntro}>
          <div ref={tiltRef} className={s.fairyTilt}>
            <div className={s.fairyBob}>
              <span className={s.fairyHalo} />
              <svg viewBox="-24 -24 48 48" className={s.fairySvg}>
                {/* 뒤로 흐르는 금빛 꼬리 — 멀수록 작고 옅게(정지 화면에서도 「날아온 빛」으로 읽히게) */}
                <g fill="rgb(232 172 64)">
                  <circle cx={-9} cy={-15} r={1.8} opacity={0.9} />
                  <circle cx={-15} cy={-21} r={1.35} opacity={0.65} />
                  <circle cx={-20} cy={-27} r={1} opacity={0.45} />
                  <circle cx={-5} cy={-23} r={0.8} opacity={0.5} />
                </g>
                <g className={s.fWingL}>
                  <path d="M-2 0C-10-16-24-14-22-4-24 6-12 10-2 2Z" fill="rgb(249 172 194 / .94)" stroke="rgb(178 58 96 / .85)" strokeWidth={1.1} />
                  <path d="M-2 3C-10 6-16 14-10 17-4 18-2 10-2 3Z" fill="rgb(252 205 218 / .92)" stroke="rgb(178 58 96 / .65)" strokeWidth={0.9} />
                  <path d="M-5-1C-10-8-16-9-18-5" fill="none" stroke="rgb(255 250 240 / .9)" strokeWidth={1.1} strokeLinecap="round" />
                </g>
                <g className={s.fWingR}>
                  <path d="M2 0C10-16 24-14 22-4 24 6 12 10 2 2Z" fill="rgb(142 220 203 / .94)" stroke="rgb(30 116 102 / .85)" strokeWidth={1.1} />
                  <path d="M2 3C10 6 16 14 10 17 4 18 2 10 2 3Z" fill="rgb(196 240 230 / .92)" stroke="rgb(30 116 102 / .65)" strokeWidth={0.9} />
                  <path d="M5-1C10-8 16-9 18-5" fill="none" stroke="rgb(255 250 240 / .9)" strokeWidth={1.1} strokeLinecap="round" />
                </g>
                <circle r={6.6} fill="rgb(255 214 130)" />
                <circle r={4.4} fill="rgb(255 238 196)" />
                <circle r={2.2} fill="rgb(255 252 242)" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
