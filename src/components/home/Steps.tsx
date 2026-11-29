import type { CSSProperties, ReactNode } from 'react'
import { SectionHeading } from '@/components/ui/section-heading'
import { cn } from '@/lib/utils/cn'
import { Arrow, Fig, SCENE, SMALL, Star, d, rr } from './art'
import m from './scene.module.css'

const O = 'var(--outline)'
const SUNK = 'var(--paper-sunk)'
const CARD = 'var(--card)'
const PINK = 'var(--sticker-pink)'
const MINT = 'var(--sticker-mint)'

const svg = { viewBox: '0 0 160 100', 'aria-hidden': true, className: 'h-full w-full', style: SMALL } as const

/** 이름 줄 */
function Line({ x, y, at }: { x: number; y: number; at: number }) {
  return <rect x={x} y={y} width="22" height="4" rx="2" fill="var(--ink)" opacity={0.2} className={m.fadeIn} style={d(at)} />
}

/** 종이: 선이 먼저, 면이 뒤따라 번진다 */
function Sheet({ path }: { path: string }) {
  return (
    <>
      <path d={path} fill={CARD} className={m.bleed} style={d(0.2)} />
      <path d={path} fill="none" stroke={O} strokeWidth="1.6" pathLength={1} className={m.draw} style={d(0, 1)} />
    </>
  )
}

/** 칸이 차오르고 자캐 자리가 떠오른다 */
function Filled({ x, id, fill, ink, at }: { x: number; id: string; fill: string; ink: string; at: number }) {
  return (
    <>
      <clipPath id={id}>
        <rect x={x} y="20" width="40" height="54" rx="7" />
      </clipPath>
      <rect x={x} y="20" width="40" height="54" rx="7" fill={SUNK} className={m.fadeIn} style={d(0.45)} />
      <g clipPath={`url(#${id})`}>
        <rect x={x} y="20" width="40" height="54" fill={fill} className={m.rise} style={d(at, 0.9)} />
        <g className={m.fadeUp} style={d(at + 0.45)}>
          <Fig cx={x + 20} base={75} r={8} color={ink} />
        </g>
      </g>
    </>
  )
}

/** 1 틀 고르기: 종이 세 장 중 가운데가 골라짐 */
function PickArt() {
  const sheet = rr(57, 16, 46, 60, 8)
  return (
    <svg {...svg}>
      <rect x="14" y="26" width="38" height="50" rx="7" fill={CARD} stroke="var(--line)" strokeWidth="1.5" className={m.fadeIn} style={d(0)} />
      <rect x="108" y="26" width="38" height="50" rx="7" fill={CARD} stroke="var(--line)" strokeWidth="1.5" className={m.fadeIn} style={d(0.1)} />
      <path d={sheet} fill={CARD} className={m.bleed} style={d(0.4)} />
      <path d={sheet} fill="none" stroke={O} strokeWidth="1.6" pathLength={1} className={m.draw} style={d(0.2, 0.9)} />
      <rect x="62" y="22" width="17" height="34" rx="4" fill={PINK} className={m.bleed} style={d(0.75)} />
      <rect x="81" y="22" width="17" height="34" rx="4" fill={MINT} className={m.bleed} style={d(0.85)} />
      <Line x={62} y={61} at={1} />
      <g transform="translate(92 66)">
        <g className={m.fadeUp} style={d(1.1)}>
          <Arrow fill={PINK} size={0.82} />
        </g>
      </g>
    </svg>
  )
}

/** 2 자캐 넣기: A칸은 채워짐, B칸은 빈 자리 */
function FillArt() {
  return (
    <svg {...svg}>
      <Sheet path={rr(30, 12, 100, 78, 10)} />
      <rect x="82" y="20" width="40" height="54" rx="7" fill={SUNK} stroke="var(--ink-faint)" strokeWidth="1.2" strokeDasharray="4 3" className={m.fadeIn} style={d(0.45)} />
      <path d="M102 40v14M95 47h14" stroke="var(--ink-faint)" strokeWidth="1.8" strokeLinecap="round" className={m.fadeIn} style={d(0.55)} />
      <Filled x={38} id="stepFillA" fill={PINK} ink="var(--pink-ink)" at={0.8} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={48 + i * 10} cy={16 - (i % 2) * 4} r={1.3} fill="var(--gold)" className={m.fall} style={d(0.4 + i * 0.13)} />
      ))}
      <Line x={40} y={79} at={1.45} />
    </svg>
  )
}

/** 3 같이 채우고 내보내기: 두 칸 다 차고 ✦, 옆에 내려받기 */
function DoneArt() {
  return (
    <svg {...svg}>
      <Sheet path={rr(16, 12, 100, 78, 10)} />
      <Filled x={24} id="stepDoneA" fill={PINK} ink="var(--pink-ink)" at={0.6} />
      <Filled x={68} id="stepDoneB" fill={MINT} ink="var(--mint-ink)" at={0.85} />
      <Line x={26} y={79} at={1.45} />
      <Star x={66} y={40} size={9} delay={1.55} />
      <g className={m.bleed} style={d(1.85)}>
        <rect x="124" y="40" width="26" height="30" rx="7" fill="var(--sticker-butter)" stroke="var(--gold-deep)" strokeWidth="1.3" />
        <path d="M137 47v13m-5-5 5 5 5-5" fill="none" stroke="var(--on-sticker)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

const STEPS: { n: number; label: string; art: ReactNode }[] = [
  { n: 1, label: '틀 고르기', art: <PickArt /> },
  { n: 2, label: '자캐 넣기', art: <FillArt /> },
  { n: 3, label: '같이 채우고 내보내기', art: <DoneArt /> },
]

export function Steps() {
  return (
    <section aria-labelledby="steps-title" className="border-y border-line bg-paper-sunk">
      <div className="mx-auto max-w-[1120px] px-4 py-12 md:px-8 md:py-16">
        <SectionHeading id="steps-title" title="쓰는 순서" />
        <ol {...SCENE} className={cn(m.scene, 'mt-6 grid gap-3 md:mt-8 md:grid-cols-3 md:gap-6')}>
          {STEPS.map((step, i) => (
            <li
              key={step.n}
              // 그림은 1 → 2 → 3 차례로 깨어난다
              style={{ '--b': `${i * 0.3}s` } as CSSProperties}
              className="flex items-center gap-4 rounded-[20px] border border-line bg-card p-3 shadow-paper md:flex-col md:items-stretch md:gap-0 md:p-4"
            >
              <div className="h-[72px] w-[116px] shrink-0 rounded-[14px] bg-paper-sunk md:h-36 md:w-full">
                {step.art}
              </div>
              <div className="flex min-w-0 items-center gap-3 md:mt-4 md:px-1">
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sticker-butter font-display text-base leading-none text-on-sticker"
                >
                  {step.n}
                </span>
                <span className="text-[15px] font-bold leading-snug text-ink md:text-base">
                  <span className="sr-only">{step.n}단계 </span>
                  {step.label}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
