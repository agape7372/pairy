// 「딸기 크림 요정」 시안의 도형 그림. 요정은 사람 그림이 아니라 날개 · 빛 · 리본 · 별로만 나타낸다.
import { useId } from 'react'

/** 네 갈래 별(반짝임) — 중심 (0,0), 반지름 10 */
export const STAR = 'M0-10C1.2-3.2 3.2-1.2 10 0C3.2 1.2 1.2 3.2 0 10C-1.2 3.2-3.2 1.2-10 0C-3.2-1.2-1.2-3.2 0-10Z'

/** 꽃잎 — 중심 (0,0) 근처 */
export const PETAL = 'M0-9C6.5-7 7.5 2 0 10C-7.5 2-6.5-7 0-9Z'

export function Star({ className, fill = 'var(--butter)' }: { className?: string; fill?: string }) {
  return (
    <svg viewBox="-11 -11 22 22" aria-hidden="true" className={className}>
      <path d={STAR} fill={fill} />
    </svg>
  )
}

/** 요정 날개 한 쌍. 왼쪽 · 오른쪽 날개를 따로 감싸 각자 천천히 접었다 편다 */
export function Wings({ className, wingClass }: { className?: string; wingClass?: { l: string; r: string } }) {
  const id = useId().replace(/:/g, '')
  const wing = (
    <>
      <path
        d="M0 0C-6-22-34-46-60-38C-80-31-74-6-50 2C-34 7-14 5 0 0Z"
        fill={`url(#${id}u)`}
        stroke="var(--wing-line)"
        strokeWidth="1.4"
      />
      <path
        d="M0 0C-16 6-40 18-40 36C-40 50-22 50-12 36C-5 26-2 12 0 0Z"
        fill={`url(#${id}l)`}
        stroke="var(--wing-line)"
        strokeWidth="1.4"
      />
      <path d="M-4-2C-18-14-34-24-52-26M-6 2C-22 2-38-2-56-10M-3 4C-12 14-22 24-30 36" fill="none" stroke="var(--wing-vein)" strokeWidth="1.1" strokeLinecap="round" />
    </>
  )
  return (
    <svg viewBox="-86 -52 172 112" aria-hidden="true" className={className} overflow="visible">
      <defs>
        <linearGradient id={`${id}u`} x1="0" y1="0" x2="-1" y2="-0.6">
          <stop offset="0" stopColor="#FFE9B8" stopOpacity=".95" />
          <stop offset=".45" stopColor="#FFC3D5" stopOpacity=".9" />
          <stop offset="1" stopColor="#D9C4F5" stopOpacity=".85" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="-0.6" y2="1">
          <stop offset="0" stopColor="#FFE3B0" stopOpacity=".95" />
          <stop offset="1" stopColor="#FFB4CA" stopOpacity=".88" />
        </linearGradient>
      </defs>
      <g className={wingClass?.l}>{wing}</g>
      <g className={wingClass?.r}>
        <g transform="scale(-1 1)">{wing}</g>
      </g>
      <ellipse cx="0" cy="4" rx="3.2" ry="9" fill="var(--berry)" />
      <circle cx="0" cy="-8" r="3.4" fill="var(--butter)" />
    </svg>
  )
}

/** 리본 매듭 도형 — 중심 (0,0), 폭 약 72 */
export function BowPaths() {
  return (
    <>
      <path d="M-4 4C-10 14-16 24-20 32L-10 29-6 34C-4 24-2 14 0 6Z" fill="var(--berry-deep)" />
      <path d="M4 4C10 14 16 24 20 32L10 29 6 34C4 24 2 14 0 6Z" fill="var(--berry-deep)" />
      <path d="M-2 0C-14-16-36-20-36-4C-36 10-16 10-2 2Z" fill="var(--berry)" />
      <path d="M2 0C14-16 36-20 36-4C36 10 16 10 2 2Z" fill="var(--berry)" />
      <path d="M-8-4C-18-12-28-12-30-5" fill="none" stroke="#FFD6E2" strokeWidth="2.2" strokeLinecap="round" opacity=".8" />
      <path d="M8-4C18-12 28-12 30-5" fill="none" stroke="#FFD6E2" strokeWidth="2.2" strokeLinecap="round" opacity=".8" />
      <rect x="-6" y="-6" width="12" height="12" rx="5" fill="var(--berry-deep)" />
      <rect x="-3.5" y="-4" width="5" height="3" rx="1.5" fill="#FFD6E2" opacity=".75" />
    </>
  )
}

/** 로고 표: 리본으로 묶인 두 액자 */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 40" aria-hidden="true" className={className}>
      <rect x="3" y="9" width="20" height="26" rx="6" fill="var(--pink)" transform="rotate(-8 13 22)" />
      <rect x="21" y="9" width="20" height="26" rx="6" fill="var(--mint)" transform="rotate(7 31 22)" />
      <path d="M22 11C17 4 9 4 10 9C11 13 18 12 22 11ZM22 11C27 4 35 4 34 9C33 13 26 12 22 11Z" fill="var(--berry)" />
      <circle cx="22" cy="11" r="2.6" fill="var(--berry-deep)" />
      <path d={STAR} transform="translate(22 27) scale(.55)" fill="var(--butter-deep)" />
    </svg>
  )
}

/* ── 쓰는 순서 그림 ─────────────────────────────────── */

export function PickArt() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="8" y="16" width="20" height="28" rx="5" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" transform="rotate(-14 18 30)" />
      <rect x="36" y="16" width="20" height="28" rx="5" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" transform="rotate(14 46 30)" />
      <rect x="20" y="12" width="24" height="34" rx="6" fill="var(--card)" stroke="var(--berry)" strokeWidth="2" />
      <rect x="24" y="17" width="7.5" height="16" rx="2.5" fill="var(--pink)" />
      <rect x="32.5" y="17" width="7.5" height="16" rx="2.5" fill="var(--mint)" />
      <path d={STAR} transform="translate(44 12) scale(.55)" fill="var(--butter-deep)" />
    </svg>
  )
}

export function FillArt() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="9" y="14" width="46" height="36" rx="8" fill="var(--card)" stroke="var(--berry)" strokeWidth="2" />
      <rect x="14" y="19" width="17" height="26" rx="4" fill="var(--pink)" />
      <rect x="33" y="19" width="17" height="26" rx="4" fill="var(--cream-2)" stroke="var(--ink-faint)" strokeWidth="1.4" strokeDasharray="3 2.5" />
      <path d={STAR} transform="translate(41.5 32) scale(.6)" fill="var(--butter-deep)" />
    </svg>
  )
}

export function DoneArt() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="9" y="12" width="46" height="34" rx="8" fill="var(--card)" stroke="var(--berry)" strokeWidth="2" />
      <rect x="14" y="17" width="17" height="24" rx="4" fill="var(--pink)" />
      <rect x="33" y="17" width="17" height="24" rx="4" fill="var(--mint)" />
      <path d="M32 13C28 7 21 7 22 11C23 14 29 13 32 13ZM32 13C36 7 43 7 42 11C41 14 35 13 32 13Z" fill="var(--berry)" />
      <path d="M32 50v8m-4-4 4 4 4-4" fill="none" stroke="var(--berry-deep)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 틀 작가: 빈 액자 위로 별 하나가 떠오른다 */
export function UploadArt({ starClass }: { starClass?: string }) {
  return (
    <svg viewBox="0 0 96 80" aria-hidden="true" overflow="visible">
      <rect x="20" y="24" width="56" height="48" rx="10" fill="var(--card)" stroke="var(--berry)" strokeWidth="2" />
      <rect x="27" y="31" width="20" height="34" rx="5" fill="var(--pink)" opacity=".85" />
      <rect x="49" y="31" width="20" height="34" rx="5" fill="var(--mint)" opacity=".85" />
      <g className={starClass}>
        <circle cx="48" cy="14" r="11" fill="var(--glow-butter)" />
        <path d={STAR} transform="translate(48 14) scale(.9)" fill="var(--butter-deep)" />
      </g>
    </svg>
  )
}
