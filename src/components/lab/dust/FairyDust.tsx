'use client'

import { useEffect, useRef } from 'react'
import s from './dust.module.css'

const POOL = 7

/**
 * 요정 가루 층(화면 고정, 가루 7알을 돌려 쓴다 — 한 화면 파티클 15개 이하 유지).
 * - 마우스: 움직일 때만 몇 알 떨어져 위로 스러진다(멈추면 없음).
 * - [data-dust] 를 누르면(마우스 · 손가락) 그 자리에서 가루가 퍼졌다 스러진다.
 * 줄이기 설정이면 아무것도 안 한다.
 */
export function FairyDust() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const layer = ref.current
    if (!layer || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const motes = Array.from(layer.children) as HTMLElement[]
    const fine = matchMedia('(hover: hover) and (pointer: fine)')
    let next = 0
    let lx = -999
    let ly = -999
    let lt = 0

    const puff = (x: number, y: number, dx: number, dy: number, size: number, delay = 0) => {
      const el = motes[next]
      next = (next + 1) % motes.length
      el.getAnimations().forEach((a) => a.cancel())
      el.animate(
        [
          { opacity: 0, transform: `translate(${x}px, ${y}px) scale(.4)` },
          { opacity: 0.95, transform: `translate(${x + dx * 0.35}px, ${y + dy * 0.35}px) scale(${size})`, offset: 0.28 },
          { opacity: 0, transform: `translate(${x + dx}px, ${y + dy}px) scale(.3)` },
        ],
        { duration: 1150, delay, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'both' }
      )
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !fine.matches) return
      const now = performance.now()
      if (Math.hypot(e.clientX - lx, e.clientY - ly) < 36 || now - lt < 80) return
      lx = e.clientX
      ly = e.clientY
      lt = now
      // 빛은 떠오른다: 아래가 아니라 위로 흩어진다
      puff(e.clientX + 6, e.clientY + 10, (Math.random() - 0.5) * 18, -16 - Math.random() * 14, 0.7 + Math.random() * 0.4)
    }

    const onClick = (e: MouseEvent) => {
      if (e.detail === 0) return // 키보드로 누른 단추에는 가루 없음
      if (!(e.target as Element | null)?.closest?.('[data-dust]')) return
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.random() * 0.5
        const r = 26 + Math.random() * 16
        puff(e.clientX, e.clientY, Math.cos(a) * r, Math.sin(a) * r - 10, 0.85 + Math.random() * 0.3, i * 22)
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('click', onClick, true)
    }
  }, [])

  return (
    <div ref={ref} aria-hidden="true" className={s.dustLayer}>
      {Array.from({ length: POOL }, (_, i) => (
        <span key={i} className={s.dustMote} />
      ))}
    </div>
  )
}
