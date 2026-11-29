import type { CSSProperties } from 'react'
import { SPARKLE_PATH } from '@/components/ui/sparkle'
import s from './dust.module.css'

const O = 'var(--outline)'
const PINK = 'var(--sticker-pink)'
const MINT = 'var(--sticker-mint)'
const FIG = 'rgb(46 34 38 / .22)'

/** 날개 한 짝(뿌리 = 0,0, 왼쪽으로 뻗음) */
const WING_UP = 'M0 0C-3 -8 -13 -13 -17.5 -8.5C-21 -4.5 -12 0.5 0 0Z'
const WING_DOWN = 'M0 1.2C-7 2 -13.5 7 -11 11C-8.5 14 -2.5 8 0 1.2Z'

/** 날개 한 쌍. (x, y) = 몸 가운데, gap = 몸에서 뿌리까지 */
export function Wings({ x, y, gap = 3, scale = 1, delay = 0 }: { x: number; y: number; gap?: number; scale?: number; delay?: number }) {
  const wing = (
    <g className={s.wing} style={{ '--wd': `${delay}s` } as CSSProperties}>
      <path d={WING_UP} fill="var(--card)" stroke={O} strokeWidth={1.4 / scale} strokeLinejoin="round" />
      <path d={WING_DOWN} fill="var(--card)" stroke={O} strokeWidth={1.4 / scale} strokeLinejoin="round" />
      <path d="M-3 -1.2C-7 -4 -10 -6 -13 -7" fill="none" stroke="var(--sticker-butter)" strokeWidth={1.6 / scale} strokeLinecap="round" />
    </g>
  )
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g transform={`translate(${-gap} 0)`}>{wing}</g>
      <g transform={`translate(${gap} 0) scale(-1 1)`}>{wing}</g>
    </g>
  )
}

/** 로고: 겹친 두 칸(분홍 · 민트) + ✦, 바깥으로 날개 한 쌍이 숨쉰다 */
export function WingedLogo({ size = 28, wordmark = true }: { size?: number; wordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-ink">
      <svg width={(size * 60) / 34} height={size} viewBox="0 0 60 34" aria-hidden="true" className="shrink-0 overflow-visible">
        {/* 날개는 두 칸 뒤에 — 왼 날개는 분홍 칸, 오른 날개는 민트 칸에서 돋는다 */}
        <g transform="translate(14 16)">
          <g className={s.wing}>
            <path d={WING_UP} transform="scale(.8)" fill="var(--card)" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
            <path d={WING_DOWN} transform="scale(.8)" fill="var(--card)" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        </g>
        <g transform="translate(46 13) scale(-1 1)">
          <g className={s.wing} style={{ '--wd': '-.6s' } as CSSProperties}>
            <path d={WING_UP} transform="scale(.8)" fill="var(--card)" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
            <path d={WING_DOWN} transform="scale(.8)" fill="var(--card)" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
          </g>
        </g>
        <rect x="12" y="8" width="20" height="23" rx="6" fill={PINK} stroke={O} strokeWidth="2" />
        <rect x="26" y="3" width="20" height="23" rx="6" fill={MINT} stroke={O} strokeWidth="2" />
        <g transform="translate(22.76 10.76) scale(0.52)">
          <path d={SPARKLE_PATH} fill="var(--sticker-butter)" stroke={O} strokeWidth="3.4" strokeLinejoin="round" />
        </g>
      </svg>
      {wordmark ? (
        <span className="font-display leading-none tracking-[-0.01em]" style={{ fontSize: Math.round(size * 0.86) }}>
          pairy
        </span>
      ) : (
        <span className="sr-only">pairy</span>
      )}
    </span>
  )
}

/** 작은 요정 빛(그림 안에 넣는 g): 빛 번짐 + 날개 + 먹 테 둥근 몸 */
export function MiniFairy({ x, y, tone, r = 5, delay = 0 }: { x: number; y: number; tone: 'pink' | 'mint'; r?: number; delay?: number }) {
  const c = tone === 'pink' ? PINK : MINT
  return (
    <g>
      <circle cx={x} cy={y} r={r * 3.2} fill={`url(#dust-glow-${tone})`} />
      <Wings x={x} y={y} gap={r * 0.7} scale={r / 7} delay={delay} />
      <circle cx={x} cy={y} r={r} fill={c} stroke={O} strokeWidth="1.5" />
      <circle cx={x - r * 0.32} cy={y - r * 0.32} r={r * 0.3} fill="var(--sticker-paper)" />
    </g>
  )
}

/** MiniFairy 가 쓰는 빛 번짐 그라데이션(그림마다 한 번) */
export function GlowDefs() {
  return (
    <defs>
      <radialGradient id="dust-glow-pink">
        <stop offset="0" stopColor="#FF9FB1" stopOpacity=".55" />
        <stop offset="1" stopColor="#FF9FB1" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dust-glow-mint">
        <stop offset="0" stopColor="#84E2D0" stopOpacity=".5" />
        <stop offset="1" stopColor="#84E2D0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="dust-glow-gold">
        <stop offset="0" stopColor="#FFF4CC" stopOpacity=".95" />
        <stop offset=".45" stopColor="#FFD15C" stopOpacity=".45" />
        <stop offset="1" stopColor="#FFD15C" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

/** 히어로 요정(44px 상자): 날개 + 몸. 빛 번짐은 CSS(.fairyGlow) */
export function FairyGlyph({ tone, delay = 0 }: { tone: 'pink' | 'mint'; delay?: number }) {
  return (
    <svg viewBox="-22 -22 44 44" aria-hidden="true">
      <Wings x={0} y={0} gap={5} scale={1.05} delay={delay} />
      <circle r="7.5" fill={tone === 'pink' ? PINK : MINT} stroke={O} strokeWidth="1.8" />
      <circle cx="-2.4" cy="-2.4" r="2.3" fill="var(--sticker-paper)" />
    </svg>
  )
}

/** 구역 머리 앞 날개 ✦ */
export function Mark() {
  return (
    <span className={s.mark} aria-hidden="true">
      <span className={s.markGlow} />
      <svg viewBox="-17 -13 34 26">
        <Wings x={0} y={0} gap={4} scale={0.78} />
        <g transform="translate(-7.5 -7.5) scale(.625)">
          <path d={SPARKLE_PATH} fill="var(--sticker-butter)" stroke={O} strokeWidth="2.6" strokeLinejoin="round" />
        </g>
      </svg>
    </span>
  )
}

/** 구역 사이 가루 길: 물결 위 가루 열네 알 + 끝의 ✦. 깨어날 때 앞에서부터 차례로 피어난다 */
const TRAIL_N = 14
export function Trail({ flip = false }: { flip?: boolean }) {
  const pts = Array.from({ length: TRAIL_N }, (_, i) => {
    const u = i / (TRAIL_N - 1)
    const x = 30 + u * 460
    const y = 34 + Math.sin(u * Math.PI * 2.2 + 0.4) * 16
    // 소수 둘째 자리까지만 — 서버 · 브라우저 Math.sin 끝자리 차이로 하이드레이션이 어긋나지 않게
    const r2 = (v: number) => Math.round(v * 100) / 100
    return { x: r2(x), y: r2(y), r: r2(2.2 + (i % 3 === 1 ? 1.8 : 0.8) + u * 0.8) }
  })
  const end = pts[pts.length - 1]
  return (
    <svg
      viewBox="0 0 560 64"
      aria-hidden="true"
      className={s.trail}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={p.r}
          className={s.tdot}
          fill={i % 4 === 2 ? '#FF9FB1' : '#FFD15C'}
          // 유기적 간격: 앞에서부터, 조금씩 고르지 않게
          style={{ '--d': `${Math.round(i * 62 + ((i * 37) % 23))}ms` } as CSSProperties}
        />
      ))}
      <g
        className={s.tdot}
        style={{ '--d': `${TRAIL_N * 62 + 60}ms` } as CSSProperties}
        transform={`translate(${end.x + 18} ${end.y - 12}) scale(.8)`}
      >
        <path d={SPARKLE_PATH} fill="var(--sticker-butter)" stroke={O} strokeWidth="1.8" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

// ── 쓰는 순서 그림 셋(지금 판 Steps 의 그림을 베껴 요정을 얹음) ──

function Fig({ x, y, s: sc = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g fill={FIG} transform={`translate(${x} ${y}) scale(${sc})`}>
      <circle cx="0" cy="-17" r="6" />
      <path d="M-12 0c0-7.5 5.4-12 12-12s12 4.5 12 12z" />
    </g>
  )
}

/** 1 틀 고르기: 종이 세 장 중 가운데 위에 분홍 요정 */
export function PickArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full overflow-visible">
      <GlowDefs />
      <rect x="14" y="30" width="38" height="50" rx="7" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <rect x="108" y="30" width="38" height="50" rx="7" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" />
      <circle cx="80" cy="52" r="40" fill="url(#dust-glow-gold)" />
      <rect x="57" y="22" width="46" height="60" rx="8" fill="var(--card)" stroke={O} strokeWidth="2" />
      <rect x="62" y="28" width="17" height="34" rx="4" fill={PINK} />
      <rect x="81" y="28" width="17" height="34" rx="4" fill={MINT} />
      <rect x="62" y="67" width="24" height="4" rx="2" fill={FIG} />
      <MiniFairy x={106} y={18} tone="pink" r={5.5} />
    </svg>
  )
}

/** 2 자캐 넣기: A칸은 채워짐, B칸 빈 자리로 민트 요정이 날아오는 중 */
export function FillArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full overflow-visible">
      <GlowDefs />
      <rect x="30" y="12" width="100" height="78" rx="10" fill="var(--card)" stroke={O} strokeWidth="2" />
      <rect x="38" y="20" width="40" height="54" rx="7" fill={PINK} stroke={O} strokeWidth="1.5" />
      <svg x="38" y="20" width="40" height="54" overflow="hidden">
        <Fig x={20} y={55} s={1.2} />
      </svg>
      <rect x="82" y="20" width="40" height="54" rx="7" fill="var(--paper-sunk)" stroke="var(--ink-faint)" strokeWidth="1.5" strokeDasharray="4 3" />
      <path d="M102 40v14M95 47h14" stroke="var(--ink-faint)" strokeWidth="2" strokeLinecap="round" />
      <rect x="40" y="79" width="22" height="4" rx="2" fill={FIG} />
      {[
        [150, 12, 1.4],
        [143, 20, 2],
        [134, 26, 1.6],
      ].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#FFD15C" style={{ filter: 'drop-shadow(0 0 3px rgb(255 209 92 / .7))' }} />
      ))}
      <MiniFairy x={124} y={34} tone="mint" r={5.5} delay={-1.1} />
    </svg>
  )
}

/** 3 같이 채우고 내보내기: 두 칸 다 차고 가운데 후광 ✦, 옆에 내려받기 */
export function DoneArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full overflow-visible">
      <GlowDefs />
      <rect x="16" y="12" width="100" height="78" rx="10" fill="var(--card)" stroke={O} strokeWidth="2" />
      <rect x="24" y="20" width="40" height="54" rx="7" fill={PINK} stroke={O} strokeWidth="1.5" />
      <rect x="68" y="20" width="40" height="54" rx="7" fill={MINT} stroke={O} strokeWidth="1.5" />
      <svg x="24" y="20" width="40" height="54" overflow="hidden">
        <Fig x={20} y={55} s={1.2} />
      </svg>
      <svg x="68" y="20" width="40" height="54" overflow="hidden">
        <Fig x={20} y={55} s={1.2} />
      </svg>
      <circle cx="66" cy="40" r="17" fill="url(#dust-glow-gold)" opacity=".8" />
      <g transform="translate(56 30) scale(0.83)">
        <path d={SPARKLE_PATH} fill="var(--sticker-butter)" stroke={O} strokeWidth="2" strokeLinejoin="round" />
      </g>
      <rect x="124" y="40" width="26" height="30" rx="7" fill="var(--sticker-butter)" stroke={O} strokeWidth="1.8" />
      <path d="M137 47v13m-5-5 5 5 5-5" fill="none" stroke={O} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 같이 채우기 표: 「나」「너」 요정 둘 */
export function FairyPair() {
  return (
    <svg viewBox="0 0 104 48" aria-hidden="true" className="h-12 w-[104px] shrink-0 overflow-visible">
      <GlowDefs />
      <MiniFairy x={24} y={16} tone="pink" r={6} />
      <MiniFairy x={78} y={16} tone="mint" r={6} delay={-1.4} />
      <rect x="12" y="30" width="24" height="17" rx="8.5" fill={PINK} stroke={O} strokeWidth="1.5" />
      <text x="24" y="42.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--on-sticker)">나</text>
      <rect x="66" y="30" width="24" height="17" rx="8.5" fill={MINT} stroke={O} strokeWidth="1.5" />
      <text x="78" y="42.5" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--on-sticker)">너</text>
      <circle cx="44" cy="12" r="1.6" fill="#FFD15C" />
      <circle cx="51" cy="8" r="2.2" fill="#FFD15C" />
      <circle cx="58" cy="12" r="1.6" fill="#FFD15C" />
    </svg>
  )
}

/** 틀 작가 표: 종이 + 올리기 + 날개 */
export function UploadMark() {
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className="h-12 w-16 shrink-0 overflow-visible">
      <GlowDefs />
      <rect x="10" y="8" width="30" height="34" rx="7" fill="var(--card)" stroke={O} strokeWidth="1.6" />
      <rect x="15" y="13" width="9" height="16" rx="3" fill={PINK} />
      <rect x="26" y="13" width="9" height="16" rx="3" fill={MINT} />
      <circle cx="44" cy="12" r="18" fill="url(#dust-glow-gold)" />
      <Wings x={44} y={12} gap={6} scale={0.62} delay={-0.8} />
      <circle cx="44" cy="12" r="8" fill="var(--sticker-butter)" stroke={O} strokeWidth="1.6" />
      <path d="M44 16V8.5m-3.2 3.2L44 8.5l3.2 3.2" fill="none" stroke={O} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
