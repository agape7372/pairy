'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import m from './scene.module.css'

/**
 * 장면 깨우기 — 안쪽의 [data-scene] 을 지켜본다.
 * - 장전(data-armed): 화면 아래에서 다가올 때(아직 안 보일 때)만 「깨기 전」 첫 장면으로 바꿔 둔다.
 *   이미 보이거나 지나간 장면은 장전하지 않아 완성 장면 그대로다(깜빡임 없음).
 * - 깨움(data-awake): 장면 윗선이 화면 아래쪽 22% 선을 넘어 들어오면 한 번. 그 선에 못 닿는 장면은 다 보일 때 깨운다.
 * - 보임(data-inview): 보이는 동안만 움직임이 돈다.
 * 움직임 줄이기 설정이면 아무것도 장전하지 않는다. 첫 화면 장면은 서버에서부터 장전돼 있다(art.tsx FIRST_SCENE).
 */
export function SceneRoot({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    const scenes = root.querySelectorAll<HTMLElement>('[data-scene]')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const arm = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          const el = e.target as HTMLElement
          if (!reduce && e.boundingClientRect.top > window.innerHeight) el.dataset.armed = ''
          arm.unobserve(el)
        }),
      { rootMargin: '0px 0px 40% 0px' }
    )
    const wake = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          ;(e.target as HTMLElement).dataset.awake = ''
          wake.unobserve(e.target)
        }),
      { rootMargin: '0px 0px -22% 0px' }
    )
    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const el = e.target as HTMLElement
          if (e.isIntersecting) el.dataset.inview = ''
          else delete el.dataset.inview
          if (e.intersectionRatio >= 0.99) el.dataset.awake = ''
        }),
      { threshold: [0, 1] }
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
  }, [])

  return (
    <div ref={ref} className={m.root}>
      {children}
    </div>
  )
}
