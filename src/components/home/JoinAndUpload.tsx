'use client'

import { useState, type CSSProperties, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils/cn'
import { Arrow, SCENE, SMALL, Star, d, rr } from './art'
import m from './scene.module.css'

/** 붙여 넣은 초대 주소에서도 코드만 뽑는다 */
export function toInviteCode(raw: string): string {
  const last = raw.trim().replace(/\/+$/, '').split('/').pop() ?? ''
  return last.split(/[?#]/)[0].trim()
}

/** 커서 둘이 모이고 그 곁에 ✦ */
function CursorPair() {
  return (
    <svg viewBox="0 0 88 40" aria-hidden="true" className="h-10 w-[88px] shrink-0 overflow-visible" style={SMALL}>
      <g transform="translate(10 8)">
        <g className={m.fadeUp} style={d(0)}>
          <Arrow fill="var(--sticker-pink)" size={1.2} />
        </g>
      </g>
      <g transform="translate(42 14)">
        <g className={m.fadeUp} style={d(0.18)}>
          <Arrow fill="var(--sticker-mint)" size={1.2} />
        </g>
      </g>
      <Star x={76} y={11} size={7} delay={0.6} />
    </svg>
  )
}

function UploadMark() {
  const sheet = rr(4, 6, 30, 32, 7)
  return (
    <svg viewBox="0 0 44 40" aria-hidden="true" className="h-10 w-11 shrink-0 overflow-visible" style={SMALL}>
      <path d={sheet} fill="var(--card)" className={m.bleed} style={d(0.2)} />
      <path d={sheet} fill="none" stroke="var(--outline)" strokeWidth="1.5" pathLength={1} className={m.draw} style={d(0, 0.9)} />
      <rect x="9" y="11" width="9" height="15" rx="3" fill="var(--sticker-pink)" className={m.bleed} style={d(0.55)} />
      <rect x="20" y="11" width="9" height="15" rx="3" fill="var(--sticker-mint)" className={m.bleed} style={d(0.65)} />
      <g className={m.bloom} style={d(0.9)}>
        <circle cx="34" cy="10" r="8" fill="var(--sticker-butter)" stroke="var(--gold-deep)" strokeWidth="1.3" />
        <path d="M34 14V6.5m-3.2 3.2L34 6.5l3.2 3.2" fill="none" stroke="var(--on-sticker)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

const card = 'flex flex-col rounded-[28px] border-[1.5px] border-line bg-card p-5 md:p-7'
const title = 'font-display text-[24px] leading-tight text-ink md:text-[28px]'

/** 같이 채우기(초대 코드) · 틀 작가(틀 올리기) — 같은 높이 두 칸, 단추는 같은 바닥선 */
export function JoinAndUpload() {
  const router = useRouter()
  const [raw, setRaw] = useState('')
  const code = toInviteCode(raw)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (code) router.push(`/collab/${encodeURIComponent(code)}`)
  }

  return (
    <section aria-label="같이 채우기 · 틀 올리기" className="mx-auto max-w-[1120px] px-4 py-12 md:px-8 md:py-16">
      <div {...SCENE} className={cn(m.scene, 'grid gap-4 md:grid-cols-2 md:gap-6')}>
        <div className={card}>
          <div className="flex items-start justify-between gap-4">
            <h2 id="join-title" className={title}>같이 채우기</h2>
            <CursorPair />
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
            <Button type="submit" variant="accent" disabled={!code}>
              참가
            </Button>
          </form>
        </div>

        <div className={card} style={{ '--b': '0.25s' } as CSSProperties}>
          <div className="flex items-start justify-between gap-4">
            <h2 className={title}>틀 작가</h2>
            <UploadMark />
          </div>
          <div className="mt-auto pt-6">
            <Button asChild variant="secondary">
              <Link href="/templates/new">틀 올리기</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
