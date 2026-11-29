import type { CSSProperties } from 'react'
import s from './story.module.css'

/*
 * 장면 그림(도형 SVG). 깨어나는 차례 = 선이 그려짐(draw) → 색이 번짐(bleed · rise) → 빛이 한 번 피고 스러짐(flash).
 * 지연은 --d(초), 길이는 --t. 움직임이 꺼진 판에서는 모두 완성 장면 그대로다.
 */

const d = (delay: number, t?: number) => ({ '--d': `${delay}s`, ...(t ? { '--t': `${t}s` } : {}) }) as CSSProperties

const INK = 'var(--sb-ink)'
const STAR = 'M0-1C.12-.31.31-.12 1 0 .31.12.12.31 0 1-.12.31-.31.12-1 0-.31-.12-.12-.31 0-1Z'

/** 네 갈래 별. size = 반지름 */
function Star({ x, y, size, delay, fill = 'var(--sb-gold)' }: { x: number; y: number; size: number; delay: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={size * 1.9} className={s.flash} style={d(delay + 0.05)} fill="url(#sbGlow)" />
      <g className={s.bloom} style={d(delay)}>
        <path d={STAR} transform={`scale(${size})`} fill={fill} stroke="var(--sb-gold-deep)" strokeWidth={1.4 / size} strokeLinejoin="round" />
      </g>
    </g>
  )
}

/** 자캐 자리 표시(머리 + 어깨). 칸 안에서 잘린다 */
function Fig({ cx, base, r, color }: { cx: number; base: number; r: number; color: string }) {
  return (
    <g fill={color} opacity={0.42}>
      <circle cx={cx} cy={base - r * 2.6} r={r} />
      <path d={`M${cx - r * 1.9} ${base}c0-${r * 1.6} ${r * 0.85}-${r * 2.3} ${r * 1.9}-${r * 2.3}s${r * 1.9} ${r * 0.7} ${r * 1.9} ${r * 2.3}z`} />
    </g>
  )
}

/** 그라디언트 정의 — 페이지에 한 번만 깐다 */
export function ArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="sbGlow">
        <stop offset="0" stopColor="rgb(255 214 130)" stopOpacity="0.9" />
        <stop offset="0.45" stopColor="rgb(255 196 110)" stopOpacity="0.35" />
        <stop offset="1" stopColor="rgb(255 190 110)" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="sbWarm">
        <stop offset="0" stopColor="rgb(255 226 170)" stopOpacity="0.55" />
        <stop offset="0.6" stopColor="rgb(255 210 200)" stopOpacity="0.18" />
        <stop offset="1" stopColor="rgb(255 210 200)" stopOpacity="0" />
      </radialGradient>
    </defs>
    </svg>
  )
}

/** 표지 — 빈 두 칸, 그 사이에 별 하나 */
export function CoverArt() {
  const frame = (x: number, rot: number, cx: number, fill: string, ink: string, delay: number) => (
    <g transform={`rotate(${rot} ${cx} 200)`}>
      <rect x={x} y={78} width={170} height={232} rx={18} fill="var(--sb-card)" className={s.bleed} style={d(delay + 0.25)} />
      <rect x={x} y={78} width={170} height={232} rx={18} fill="none" stroke={INK} strokeWidth={2.4} pathLength={1} className={s.draw} style={d(delay, 1.2)} />
      <rect x={x + 16} y={94} width={138} height={152} rx={12} fill={fill} className={s.bleed} style={d(delay + 0.9)} />
      <rect x={x + 16} y={94} width={138} height={152} rx={12} fill="none" stroke={ink} strokeWidth={1.6} strokeDasharray="6 6" className={s.fadeIn} style={d(delay + 1.05)} />
      <path d={`M${x + 85} 152v36M${x + 67} 170h36`} stroke={ink} strokeWidth={2.4} strokeLinecap="round" className={s.fadeIn} style={d(delay + 1.2)} />
      <rect x={x + 18} y={262} width={84} height={7} rx={3.5} fill={INK} opacity={0.16} className={s.fadeIn} style={d(delay + 1.3)} />
      <rect x={x + 18} y={277} width={52} height={7} rx={3.5} fill={INK} opacity={0.1} className={s.fadeIn} style={d(delay + 1.4)} />
    </g>
  )
  return (
    <svg viewBox="0 0 520 440" className={s.artSvg} aria-hidden="true">
      <g className={s.breathe}>
        <ellipse cx={260} cy={205} rx={250} ry={200} fill="url(#sbWarm)" />
      </g>
      {frame(66, -6, 151, 'var(--sb-pink-2)', 'var(--sb-pink-ink)', 0)}
      {frame(284, 6, 369, 'var(--sb-mint-2)', 'var(--sb-mint-ink)', 0.18)}
      <g className={s.breathe}>
        <Star x={260} y={150} size={26} delay={1.55} />
      </g>
      <Star x={446} y={64} size={9} delay={1.95} />
      <Star x={74} y={52} size={7} delay={2.15} />
      {/* 손글씨 주석 */}
      <g className={s.fadeIn} style={d(2.2)}>
        <text x={84} y={398} className={s.handSvg} fill="var(--sb-pink-ink)" fontSize={34}>나</text>
        <text x={412} y={398} className={s.handSvg} fill="var(--sb-mint-ink)" fontSize={34}>너</text>
      </g>
      <path d="M116 384c18-4 30-18 34-46m-10 8 10-9 6 12" fill="none" stroke="var(--sb-pink-ink)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className={s.draw} style={d(2.35, 0.8)} />
      <path d="M404 384c-18-4-30-18-34-46m10 8-10-9-6 12" fill="none" stroke="var(--sb-mint-ink)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className={s.draw} style={d(2.45, 0.8)} />
      <circle cx={262} cy={56} r={1} fill="none" data-anchor="" />
    </svg>
  )
}

/** 둘째 장 — 빈 칸에 가루가 내려앉고 자캐 자리가 차오름 */
export function FillArt() {
  const slot = (x: number, fill: string, ink: string, delay: number, id: string) => (
    <g>
      <clipPath id={id}>
        <rect x={x} y={86} width={180} height={200} rx={16} />
      </clipPath>
      <rect x={x} y={86} width={180} height={200} rx={16} fill="var(--sb-paper-2)" stroke="var(--sb-ink-2)" strokeWidth={1.4} strokeDasharray="5 6" />
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={86} width={180} height={200} fill={fill} className={s.rise} style={d(delay, 1)} />
        <g className={s.fadeUp} style={d(delay + 0.6)}>
          <Fig cx={x + 90} base={290} r={30} color={ink} />
        </g>
      </g>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 50 + i * 40} cy={72 - (i % 2) * 14} r={3.6} fill="var(--sb-gold)" className={s.fall} style={d(delay - 0.45 + i * 0.13)} />
      ))}
      <rect x={x} y={302} width={92} height={8} rx={4} fill={INK} opacity={0.18} className={s.fadeIn} style={d(delay + 0.9)} />
    </g>
  )
  return (
    <svg viewBox="0 0 520 420" className={s.artSvg} aria-hidden="true">
      <g className={s.breathe}>
        <ellipse cx={260} cy={200} rx={250} ry={190} fill="url(#sbWarm)" />
      </g>
      <rect x={40} y={40} width={440} height={300} rx={24} fill="var(--sb-card)" className={s.bleed} style={d(0.3)} />
      <rect x={40} y={40} width={440} height={300} rx={24} fill="none" stroke={INK} strokeWidth={2.4} pathLength={1} className={s.draw} style={d(0, 1.2)} />
      <rect x={70} y={60} width={120} height={8} rx={4} fill={INK} opacity={0.14} className={s.fadeIn} style={d(0.7)} />
      {slot(70, 'var(--sb-pink)', 'var(--sb-pink-ink)', 1.0, 'sbSlotA')}
      {slot(270, 'var(--sb-mint)', 'var(--sb-mint-ink)', 1.55, 'sbSlotB')}
      <Star x={260} y={86} size={15} delay={2.5} />
      <g className={s.fadeIn} style={d(2.6)}>
        <text x={82} y={396} className={s.handSvg} fill="var(--sb-pink-ink)" fontSize={30}>내 자캐</text>
        <text x={344} y={396} className={s.handSvg} fill="var(--sb-mint-ink)" fontSize={30}>네 자캐</text>
      </g>
      <circle cx={260} cy={196} r={1} fill="none" data-anchor="" />
    </svg>
  )
}

/** 셋째 장 — 두 장이 리본으로 이어지고 매듭에서 빛이 핌 */
export function RibbonArt() {
  const card = (x: number, rot: number, fill: string, ink: string) => (
    <g transform={`rotate(${rot} ${x + 70} 180)`} className={s.bleed} style={d(0)}>
      <rect x={x} y={84} width={140} height={184} rx={16} fill="var(--sb-card)" stroke={INK} strokeWidth={2.2} />
      <clipPath id={`sbRib${x}`}>
        <rect x={x + 14} y={98} width={112} height={122} rx={10} />
      </clipPath>
      <rect x={x + 14} y={98} width={112} height={122} rx={10} fill={fill} />
      <g clipPath={`url(#sbRib${x})`}>
        <Fig cx={x + 70} base={224} r={18} color={ink} />
      </g>
      <rect x={x + 14} y={234} width={70} height={7} rx={3.5} fill={INK} opacity={0.16} />
      <rect x={x + 14} y={248} width={44} height={7} rx={3.5} fill={INK} opacity={0.1} />
    </g>
  )
  return (
    <svg viewBox="0 0 520 360" className={s.artSvg} aria-hidden="true">
      <g className={s.breathe}>
        <ellipse cx={260} cy={180} rx={250} ry={170} fill="url(#sbWarm)" />
      </g>
      {card(42, -7, 'var(--sb-pink)', 'var(--sb-pink-ink)')}
      {card(338, 7, 'var(--sb-mint)', 'var(--sb-mint-ink)')}
      {/* 리본: 양 끝에서 매듭으로 */}
      <path d="M182 168C214 112 236 236 260 180" fill="none" stroke="var(--sb-pink)" strokeWidth={8} strokeLinecap="round" pathLength={1} className={s.draw} style={d(0.45, 1.1)} />
      <path d="M182 168C214 112 236 236 260 180" fill="none" stroke="var(--sb-pink-ink)" strokeWidth={1.4} strokeLinecap="round" opacity={0.5} pathLength={1} className={s.draw} style={d(0.5, 1.1)} />
      <path d="M338 168C306 112 284 236 260 180" fill="none" stroke="var(--sb-mint)" strokeWidth={8} strokeLinecap="round" pathLength={1} className={s.draw} style={d(0.45, 1.1)} />
      <path d="M338 168C306 112 284 236 260 180" fill="none" stroke="var(--sb-mint-ink)" strokeWidth={1.4} strokeLinecap="round" opacity={0.5} pathLength={1} className={s.draw} style={d(0.5, 1.1)} />
      <g transform="translate(260 180) scale(1.35)">
        <circle r={70} className={s.flash} style={d(1.55, 1.6)} fill="url(#sbGlow)" />
        <g className={s.breathe}>
          <g className={s.bloom} style={d(1.45)}>
            <path d="M0 0C-22-30-48-14-36 8-28 22-12 12 0 0Z" fill="var(--sb-pink)" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
            <path d="M0 0C22-30 48-14 36 8 28 22 12 12 0 0Z" fill="var(--sb-mint)" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
            <path d="M-3 4-14 34M3 4 14 34" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
            <circle r={8} fill="var(--sb-gold)" stroke="var(--sb-gold-deep)" strokeWidth={1.6} />
          </g>
        </g>
        <circle r={1} fill="none" data-anchor="" />
      </g>
      <Star x={196} y={84} size={8} delay={1.9} />
      <Star x={332} y={290} size={10} delay={2.05} />
      <g className={s.fadeIn} style={d(2.1)}>
        <text x={236} y={88} className={s.handSvg} fill="var(--sb-ink-2)" fontSize={28}>같이</text>
      </g>
    </svg>
  )
}

/** 덧붙임 — 깃펜이 금빛 가루로 그은 선 */
export function QuillArt() {
  return (
    <svg viewBox="0 0 260 210" className={s.artSvg} aria-hidden="true">
      <g className={s.fadeUp} style={d(0)}>
        <path d="M200 30C138 40 100 96 92 164 150 144 194 96 200 30Z" fill="var(--sb-pink-2)" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M200 30C176 70 140 118 92 164" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
        <path d="M160 64l-20-8M148 88l-24-6M136 112l-22-2M178 72l14 6M164 98l18 6" stroke="var(--sb-pink-ink)" strokeWidth={1.2} strokeLinecap="round" opacity={0.55} />
        <path d="M92 164 76 188" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </g>
      <path d="M74 190C44 198 26 168 46 150S94 152 70 120" fill="none" stroke="var(--sb-gold-deep)" strokeWidth={2.2} strokeLinecap="round" pathLength={1} className={s.draw} style={d(0.6, 1.2)} />
      <Star x={70} y={116} size={12} delay={1.6} />
      <circle cx={70} cy={116} r={1} fill="none" data-anchor="" />
    </svg>
  )
}

/** 맺음 — 다 채운 한 장에 날개가 돋고 후광이 퍼짐 */
export function HaloArt() {
  return (
    <svg viewBox="0 0 440 400" className={s.artSvg} aria-hidden="true">
      <g className={s.breathe}>
        <circle cx={220} cy={190} r={190} fill="url(#sbWarm)" />
      </g>
      {[96, 136, 176].map((r, i) => (
        <circle key={r} cx={220} cy={190} r={r} fill="none" stroke="var(--sb-gold)" strokeWidth={2} className={s.ring} style={{ ...d(1.1 + i * 0.22, 1.8), '--o': [0.5, 0.3, 0.16][i] } as CSSProperties} />
      ))}
      <g className={s.sway}>
        <path d="M128 176C74 104 18 130 36 186 16 234 76 262 128 218Z" fill="var(--sb-pink-2)" stroke="var(--sb-pink-ink)" strokeWidth={1.6} strokeLinejoin="round" className={s.wingL} style={d(0.8, 1.4)} />
      </g>
      <g className={s.swayR}>
        <path d="M312 176C366 104 422 130 404 186 424 234 364 262 312 218Z" fill="var(--sb-mint-2)" stroke="var(--sb-mint-ink)" strokeWidth={1.6} strokeLinejoin="round" className={s.wingR} style={d(0.8, 1.4)} />
      </g>
      <g className={s.bleed} style={d(0)}>
        <rect x={120} y={100} width={200} height={184} rx={18} fill="var(--sb-card)" stroke={INK} strokeWidth={2.2} />
        <clipPath id="sbHaloA"><rect x={136} y={116} width={80} height={112} rx={10} /></clipPath>
        <clipPath id="sbHaloB"><rect x={224} y={116} width={80} height={112} rx={10} /></clipPath>
        <rect x={136} y={116} width={80} height={112} rx={10} fill="var(--sb-pink)" />
        <rect x={224} y={116} width={80} height={112} rx={10} fill="var(--sb-mint)" />
        <g clipPath="url(#sbHaloA)"><Fig cx={176} base={232} r={15} color="var(--sb-pink-ink)" /></g>
        <g clipPath="url(#sbHaloB)"><Fig cx={264} base={232} r={15} color="var(--sb-mint-ink)" /></g>
        <rect x={136} y={244} width={96} height={8} rx={4} fill={INK} opacity={0.16} />
        <rect x={136} y={259} width={60} height={8} rx={4} fill={INK} opacity={0.1} />
      </g>
      <Star x={220} y={116} size={20} delay={1.0} />
      <Star x={98} y={96} size={8} delay={1.7} />
      <Star x={350} y={292} size={9} delay={1.9} />
      <circle cx={220} cy={190} r={1} fill="none" data-anchor="" />
    </svg>
  )
}

/** 로고 · 차례에 쓰는 작은 날개(분홍 = 나 · 민트 = 너, 가운데 금빛 알) */
export function WingMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 32" className={className} aria-hidden="true">
      <path d="M19 17C12 4 2 6 3 14 1 22 10 26 19 19Z" fill="var(--sb-pink)" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M21 17C28 4 38 6 37 14 39 22 30 26 21 19Z" fill="var(--sb-mint)" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <circle cx={20} cy={18} r={4} fill="var(--sb-gold)" stroke="var(--sb-gold-deep)" strokeWidth={1.4} />
    </svg>
  )
}

/** 차례 그림 셋 */
export function TocIcon({ step }: { step: 1 | 2 | 3 }) {
  return (
    <svg viewBox="0 0 48 40" className={s.tocIcon} aria-hidden="true">
      {step === 1 && (
        <>
          <rect x={6} y={8} width={20} height={26} rx={4} fill="var(--sb-card)" stroke={INK} strokeWidth={1.6} transform="rotate(-8 16 21)" />
          <rect x={20} y={6} width={22} height={28} rx={4} fill="var(--sb-card)" stroke={INK} strokeWidth={1.6} />
          <rect x={24} y={10} width={7} height={12} rx={2} fill="var(--sb-pink)" />
          <rect x={33} y={10} width={6} height={12} rx={2} fill="var(--sb-mint)" />
        </>
      )}
      {step === 2 && (
        <>
          <rect x={6} y={6} width={36} height={28} rx={5} fill="var(--sb-card)" stroke={INK} strokeWidth={1.6} />
          <rect x={10} y={10} width={13} height={20} rx={3} fill="var(--sb-pink)" />
          <rect x={25} y={10} width={13} height={20} rx={3} fill="var(--sb-paper-2)" stroke="var(--sb-ink-2)" strokeWidth={1.2} strokeDasharray="2.5 2.5" />
          <path d="M31.5 16v8M27.5 20h8" stroke="var(--sb-ink-2)" strokeWidth={1.6} strokeLinecap="round" />
        </>
      )}
      {step === 3 && (
        <>
          <path d="M6 24C14 10 20 30 24 20M42 24C34 10 28 30 24 20" fill="none" stroke="var(--sb-pink)" strokeWidth={3.5} strokeLinecap="round" />
          <path d="M42 24C34 10 28 30 24 20" fill="none" stroke="var(--sb-mint)" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={24} cy={20} r={4.5} fill="var(--sb-gold)" stroke="var(--sb-gold-deep)" strokeWidth={1.4} />
        </>
      )}
    </svg>
  )
}
