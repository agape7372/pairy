import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils/cn'
import { FIRST_SCENE, d } from './art'
import { HeroDemo } from './HeroDemo'
import m from './scene.module.css'

export function Hero() {
  return (
    <section aria-labelledby="hero-title" {...FIRST_SCENE} className={cn(m.scene, 'bg-dots border-b border-line')}>
      <div className="mx-auto grid max-w-[1120px] items-center gap-6 px-4 pb-8 pt-10 md:grid-cols-[1fr_1.05fr] md:gap-10 md:px-8 md:py-16">
        <div className="flex flex-col items-start">
          <h1 id="hero-title" className="font-display text-[42px] leading-[1.08] tracking-[-0.01em] text-ink md:text-[60px]">
            <span className={cn('block', m.fadeUp)} style={d(0.2)}>
              페어틀,
            </span>
            <span className={cn('block', m.fadeUp)} style={d(0.38)}>
              {/* 글자 밑 분홍 줄: 글자와 겹치지 않게 아래에 긋는다(어두운 판에서 파스텔 위 밝은 글씨 방지) */}
              <span className="relative inline-block">
                둘이
                <svg viewBox="0 0 120 14" aria-hidden="true" className="absolute left-0 top-full w-full overflow-visible">
                  <path
                    d="M5 8C32 4 72 11 115 6"
                    fill="none"
                    stroke="var(--sticker-pink)"
                    strokeWidth={9}
                    strokeLinecap="round"
                    pathLength={1}
                    className={m.draw}
                    style={d(0.95, 0.8)}
                  />
                </svg>
              </span>{' '}
              같이 채워요
            </span>
          </h1>
          <p className={cn('mt-4 text-base text-ink-soft md:mt-5 md:text-lg', m.fadeUp)} style={d(0.55)}>
            틀을 고르고 자캐를 넣으면 끝. 포토샵 없이 웹에서.
          </p>
          {/* 움직임은 단추가 아니라 줄에 건다(단추의 눌림 변형과 겹치지 않게) */}
          <div className={cn('mt-7 grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto', m.fadeUp)} style={d(0.7)}>
            <Button asChild size="lg">
              <Link href="/editor/new">틀 채우기</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/templates">틀 둘러보기</Link>
            </Button>
          </div>
        </div>
        <HeroDemo />
      </div>
    </section>
  )
}
