/**
 * 홈 — DESIGN §4 「/」: 히어로(같이 채우기 시연) · 바로 쓰는 틀 · 쓰는 순서 · 같이 채우기/틀 올리기 · 마무리.
 * 가짜 숫자 · 작가 · 후기 · 이벤트 띠 없음. 구역은 components/home/* 에 있다.
 * 구역마다 스크롤이 닿을 때 한 번 깨어난다(SceneRoot · scene.module.css).
 */
import type { CSSProperties } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/ui/logo'
import { cn } from '@/lib/utils/cn'
import { GlowDefs, SCENE, d } from '@/components/home/art'
import { Hero } from '@/components/home/Hero'
import { JoinAndUpload } from '@/components/home/JoinAndUpload'
import { SceneRoot } from '@/components/home/SceneRoot'
import { Steps } from '@/components/home/Steps'
import { TemplateShelf } from '@/components/home/TemplateShelf'
import m from '@/components/home/scene.module.css'

/** 맺음 후광: 로고 뒤에서 금빛 고리 셋이 한 번 퍼지고 옅게 남는다 */
const RINGS = [
  { r: 46, o: 0.5 },
  { r: 68, o: 0.3 },
  { r: 90, o: 0.16 },
]

export default function MainPageClient() {
  return (
    <SceneRoot>
      <GlowDefs />
      <Hero />
      <TemplateShelf />
      <Steps />
      <JoinAndUpload />
      {/* 장면은 여백을 뺀 안쪽에 건다(여백부터 세면 로고가 화면에 들기 전에 깨어난다) */}
      <section aria-label="마무리" className="bg-dots flex justify-center border-t border-line px-4 py-10 md:px-8 md:py-14">
        <div {...SCENE} className={cn(m.scene, 'flex flex-col items-center')}>
          <div className="relative flex h-[196px] w-[280px] max-w-full items-center justify-center">
            <svg viewBox="0 0 280 196" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
              <circle cx={140} cy={98} r={80} fill="url(#homeGlow)" className={m.flash} style={d(0.45, 1.8)} />
              {RINGS.map(({ r, o }, i) => (
                <circle
                  key={r}
                  cx={140}
                  cy={98}
                  r={r}
                  fill="none"
                  stroke="var(--gold)"
                  strokeWidth={1.5}
                  className={m.ring}
                  style={{ ...d(0.4 + i * 0.22, 1.8), '--o': o } as CSSProperties}
                />
              ))}
            </svg>
            <span className={cn('relative block', m.bleed)} style={d(0)}>
              <Logo size={52} wordmark={false} />
            </span>
          </div>
          {/* 움직임은 단추가 아니라 줄에 건다(단추의 눌림 변형과 겹치지 않게) */}
          <div className={cn('mt-1', m.fadeUp)} style={d(1.1)}>
            <Button asChild size="lg">
              <Link href="/editor/new">틀 채우기</Link>
            </Button>
          </div>
        </div>
      </section>
    </SceneRoot>
  )
}
