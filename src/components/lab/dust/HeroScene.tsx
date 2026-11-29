'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { SPARKLE_PATH } from '@/components/ui/sparkle'
import { Silhouette } from '@/components/ui/silhouette'
import { cn } from '@/lib/utils/cn'
import { FairyGlyph } from './art'
import s from './dust.module.css'

const LOOP = 10 // dust.module.css --loop 과 같은 값

/** cubic-bezier(x1,y1,x2,y2) 의 y(x) — 가루를 요정이 실제로 지나간 자리에 놓으려고 CSS 와 같은 곡선을 푼다 */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  return (x: number) => {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (at(x1, x2, mid) < x) lo = mid
      else hi = mid
    }
    return at(y1, y2, (lo + hi) / 2)
  }
}
// dust.module.css 의 pink-x/pink-y · mint-x/mint-y 첫 구간과 같은 값
const easeX = bezier(0.22, 0.7, 0.3, 1)
const easeY = bezier(0.5, 0, 0.3, 1)

type Flight = { t0: number; t1: number; x0: number; x1: number; y0: number; y1: number }
const PINK: Flight = { t0: 0.03, t1: 0.18, x0: -6, x1: 27, y0: 96, y1: 36 }
const MINT: Flight = { t0: 0.22, t1: 0.38, x0: 106, x1: 73, y0: 2, y1: 36 }

/** 날아오는 길 위 가루 다섯 알(간격은 고르지 않게) */
function motes(f: Flight, color: string) {
  return [0.16, 0.34, 0.49, 0.67, 0.83].map((u) => ({
    left: `${(f.x0 + (f.x1 - f.x0) * easeX(u)).toFixed(2)}%`,
    top: `${(f.y0 + (f.y1 - f.y0) * easeY(u)).toFixed(2)}%`,
    '--at': `${((f.t0 + (f.t1 - f.t0) * u) * LOOP).toFixed(2)}s`,
    '--m': color,
  })) as CSSProperties[]
}
const MOTES = [...motes(PINK, '#FF9FB1'), ...motes(MINT, '#FFD15C')]

// 후광과 함께 퍼지는 ✦ 넷
const BURST = [
  { '--dx': '-64px', '--dy': '-38px' },
  { '--dx': '58px', '--dy': '-46px' },
  { '--dx': '-46px', '--dy': '40px' },
  { '--dx': '66px', '--dy': '30px' },
] as unknown as CSSProperties[]

function Slot({ side }: { side: 'A' | 'B' }) {
  const a = side === 'A'
  return (
    <div className={cn(s.slot, a ? s.slotA : s.slotB)}>
      <div className={cn(s.fill, a ? s.fillA : s.fillB)}>
        <div className={s.fillInner}>
          <Silhouette className={s.figure} />
          <div className={s.plate}>
            <span className={s.bar} style={{ width: a ? '72%' : '64%' }} />
            <span className={s.bar} />
          </div>
        </div>
      </div>
    </div>
  )
}

function Fairy({ tone }: { tone: 'pink' | 'mint' }) {
  const pink = tone === 'pink'
  return (
    <div className={cn(s.laneX, pink ? s.pinkX : s.mintX)} aria-hidden="true">
      <div className={cn(s.laneY, pink ? s.pinkY : s.mintY)}>
        <div className={cn(s.fairy, pink ? s.pink : s.mint)}>
          <div className={s.fairyBob}>
            <span className={s.fairyGlow} />
            <FairyGlyph tone={tone} delay={pink ? 0 : -1.3} />
            <span className={s.tag}>{pink ? '나' : '너'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * 히어로 시연(한 번, 약 7초): 분홍 요정 빛 → A칸, 민트 요정 빛 → B칸, 지나간 자리에 가루가 남았다 스러지고,
 * 두 칸이 다 차면 가운데에서 후광이 한 번 퍼진다. CSS 키프레임만 쓴다.
 * 끝나면 완성 장면에 머물고(요정은 숨쉬며 떠 있음), 누르거나 화면 밖에 나갔다 다시 들어오면 한 번 더 한다.
 * 화면 밖이면 멈추고, 줄이기 설정이면 처음부터 완성 장면(두 칸 참 · 요정 둘 앉음 · ✦).
 */
export function HeroScene() {
  const ref = useRef<HTMLDivElement>(null)
  // 판을 새로 붙여(key) 키프레임을 처음부터 다시 돌린다
  const [run, setRun] = useState(0)
  const started = useRef(0)
  const replay = () => {
    // 도는 중에는 끊지 않는다(✦ 가 앉은 뒤에만)
    if (performance.now() - started.current < LOOP * 0.56 * 1000) return
    started.current = performance.now()
    setRun((r) => r + 1)
  }

  useEffect(() => {
    started.current = performance.now()
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    let left = false
    const io = new IntersectionObserver(([entry]) => {
      el.toggleAttribute('data-paused', !entry.isIntersecting)
      if (!entry.isIntersecting) left = true
      else if (left) {
        left = false
        replay()
      }
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      role="img"
      aria-label="분홍 요정 빛과 민트 요정 빛이 페어틀 두 칸을 하나씩 채우는 장면"
      className={s.stage}
      data-dust
      onClick={replay}
    >
      <div key={run} className={s.sheet}>
        <span className={s.tape} aria-hidden="true" />
        <Slot side="A" />
        <Slot side="B" />
        <span className={s.halo} aria-hidden="true" />
        {BURST.map((style, i) => (
          <span key={i} className={s.burst} style={style} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d={SPARKLE_PATH} fill="#FFD15C" />
            </svg>
          </span>
        ))}
        <span className={s.star} aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d={SPARKLE_PATH} fill="var(--sticker-butter)" stroke="var(--outline)" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>
        </span>
        {MOTES.map((style, i) => (
          <span key={i} className={s.mote} style={style} aria-hidden="true" />
        ))}
        <Fairy tone="pink" />
        <Fairy tone="mint" />
      </div>
    </div>
  )
}
