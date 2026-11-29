import type { CSSProperties } from 'react'
import { Arrow, Fig, Star, d, rr } from './art'
import m from './scene.module.css'

const SHEET = rr(40, 28, 440, 312, 24)

/** 커서가 칸을 누르는 때(초) = 그 칸이 차오르기 시작하는 때 */
const CLICK_A = 1.82
const CLICK_B = 2.62
/** 두 칸이 다 찬 뒤 ✦ 가 피는 때 */
const STAR = 3.6
/** 커서 움직임 길이 2.2초의 51% 지점이 누르는 순간이다(scene.module.css cursor) */
const cursorDelay = (click: number) => click - 2.2 * 0.51

function Slot({ x, id, fill, ink, at }: { x: number; id: string; fill: string; ink: string; at: number }) {
  return (
    <g>
      {/* 빈 칸: 점선 + 더하기 */}
      <rect
        x={x}
        y={74}
        width={180}
        height={200}
        rx={16}
        fill="var(--paper-sunk)"
        stroke="var(--ink-faint)"
        strokeWidth={1.5}
        strokeDasharray="5 6"
        className={m.fadeIn}
        style={d(0.7)}
      />
      <path
        d={`M${x + 90} 156v36M${x + 72} 174h36`}
        stroke="var(--ink-faint)"
        strokeWidth={2.4}
        strokeLinecap="round"
        className={m.fadeIn}
        style={d(0.8)}
      />
      {/* 채움: 점선이 가장자리로 비치지 않게 두 칸 넓게 자른다 */}
      <clipPath id={id}>
        <rect x={x - 2} y={72} width={184} height={204} rx={18} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x - 2} y={72} width={184} height={204} fill={fill} className={m.rise} style={d(at, 0.9)} />
        <g className={m.fadeUp} style={d(at + 0.5)}>
          <Fig cx={x + 90} base={278} r={30} color={ink} />
        </g>
      </g>
      {/* 금빛 가루 셋이 내려앉는다 */}
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={x + 50 + i * 40}
          cy={62 - (i % 2) * 14}
          r={3.6}
          fill="var(--gold)"
          className={m.fall}
          style={d(at - 0.45 + i * 0.13)}
        />
      ))}
      {/* 이름 줄 */}
      <rect x={x} y={290} width={92} height={8} rx={4} fill="var(--ink)" opacity={0.2} className={m.fadeIn} style={d(at + 0.75)} />
      <rect x={x} y={306} width={56} height={8} rx={4} fill="var(--ink)" opacity={0.11} className={m.fadeIn} style={d(at + 0.85)} />
    </g>
  )
}

function Cursor({ x, y, from, fill, click }: { x: number; y: number; from: [number, number]; fill: string; click: number }) {
  // 누르는 자리 = 칸 가운데 더하기 위(쉬는 자리에서 본 거리). 누른 뒤 칸 구석으로 비켜선다
  const style = {
    '--sx': `${from[0]}px`,
    '--sy': `${from[1]}px`,
    '--cx': '-56px',
    '--cy': '-64px',
    ...d(cursorDelay(click)),
  } as CSSProperties
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={m.cursor} style={style}>
        <Arrow fill={fill} size={1.45} line="var(--on-sticker)" />
      </g>
    </g>
  )
}

/**
 * 히어로 「같이 채우기」 시연 — 종이 한 장이 그려지고, 분홍 · 민트 커서가 두 칸을 하나씩 채우면 가운데 ✦ 가 핀다.
 * 한 번만 돈다. 끝나면 ✦ 만 느리게 숨 쉰다. 움직임 줄이기 설정이면 완성 장면 그대로다.
 * 장면 표시(data-scene)는 바깥 Hero 가 건다.
 */
export function HeroDemo() {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <svg
        viewBox="0 0 520 366"
        role="img"
        aria-label="분홍 커서와 민트 커서가 페어틀 두 칸을 하나씩 채우는 장면"
        className={m.art}
      >
        {/* 종이: 선이 먼저, 면이 뒤따라 번진다 */}
        <path d={SHEET} fill="var(--card)" className={m.bleed} style={d(0.25)} />
        <path d={SHEET} fill="none" stroke="var(--outline)" strokeWidth={2.2} pathLength={1} className={m.draw} style={d(0, 1.1)} />
        <rect x={70} y={50} width={112} height={8} rx={4} fill="var(--ink)" opacity={0.14} className={m.fadeIn} style={d(0.6)} />

        <Slot x={70} id="heroSlotA" fill="var(--sticker-pink)" ink="var(--pink-ink)" at={CLICK_A} />
        <Slot x={270} id="heroSlotB" fill="var(--sticker-mint)" ink="var(--mint-ink)" at={CLICK_B} />

        <g className={m.breathe} style={d(STAR + 1.6)}>
          <Star x={260} y={174} size={24} delay={STAR} />
        </g>

        {/* 커서는 종이 아래 양쪽 구석에서 들어온다 */}
        <Cursor x={222} y={244} from={[-192, 112]} fill="var(--sticker-pink)" click={CLICK_A} />
        <Cursor x={422} y={244} from={[68, 112]} fill="var(--sticker-mint)" click={CLICK_B} />
      </svg>
    </div>
  )
}
