import type { CSSProperties } from 'react'
import { SPARKLE_PATH } from '@/components/ui/sparkle'
import m from './scene.module.css'

/*
 * 홈 그림(도형 SVG)의 공용 조각. 움직임 규칙은 scene.module.css.
 * 깨어나는 차례 = 선이 그려짐(draw) → 색이 번짐(bleed · rise) → 빛이 한 번 피고 스러짐(flash).
 */

/** 지연(초) · 길이(초) */
export const d = (delay: number, t?: number) =>
  ({ '--d': `${delay}s`, ...(t ? { '--t': `${t}s` } : {}) }) as CSSProperties

/** 작은 그림(160칸 안팎)은 이동 거리를 줄인다 */
export const SMALL = { '--k': 0.32 } as CSSProperties

/** 장면 표시. 첫 화면 장면은 서버에서부터 장전 · 깨움 상태라 불러오자마자 한 번 돈다 */
export const SCENE = { 'data-scene': '' }
export const FIRST_SCENE = { 'data-scene': '', 'data-armed': '', 'data-awake': '', 'data-inview': '' }

/** 둥근 사각형 경로 — 선 그리기용(왼쪽 위에서 시계 방향) */
export const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
  `h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`

/** 빛 그라디언트 — 페이지에 한 번만 깐다 */
export function GlowDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="homeGlow">
          <stop offset="0" stopColor="rgb(255 214 130)" stopOpacity="0.9" />
          <stop offset="0.45" stopColor="rgb(255 196 110)" stopOpacity="0.35" />
          <stop offset="1" stopColor="rgb(255 190 110)" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  )
}

/** 네 갈래 별(로고의 ✦ 와 같은 꼴). size = 반지름. 뒤에서 빛이 한 번 피고 스러진다 */
export function Star({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  const k = size / 10.5
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={size * 1.9} fill="url(#homeGlow)" className={m.flash} style={d(delay + 0.05)} />
      <g className={m.bloom} style={d(delay)}>
        <path
          d={SPARKLE_PATH}
          transform={`scale(${k}) translate(-12 -12)`}
          fill="var(--sticker-butter)"
          stroke="var(--gold-deep)"
          strokeWidth={1.3 / k}
          strokeLinejoin="round"
        />
      </g>
    </g>
  )
}

/** 자캐 자리 표시(머리 + 어깨). base = 어깨 바닥, r = 머리 반지름. 칸 안에서 잘린다 */
export function Fig({ cx, base, r, color }: { cx: number; base: number; r: number; color: string }) {
  return (
    <g fill={color} opacity={0.42}>
      <circle cx={cx} cy={base - r * 2.6} r={r} />
      <path
        d={`M${cx - r * 1.9} ${base}c0 ${-r * 1.6} ${r * 0.85} ${-r * 2.3} ${r * 1.9} ${-r * 2.3}s${r * 1.9} ${r * 0.7} ${r * 1.9} ${r * 2.3}z`}
      />
    </g>
  )
}

/**
 * 마우스 커서 화살표. 끝이 (0,0) 에 온다. size = 배율(1 = 17칸 너비).
 * line = 선 색. 색 면(두 판 같은 색) 위에 놓일 때는 var(--on-sticker) 를 준다.
 */
export function Arrow({ fill, size = 1, line = 'var(--outline)' }: { fill: string; size?: number; line?: string }) {
  return (
    <path
      d="M3 2.5 20 10.2l-7.3 2.2-3.1 7.1z"
      transform={`scale(${size}) translate(-3 -2.5)`}
      fill={fill}
      stroke={line}
      strokeWidth={1.6}
      strokeLinejoin="round"
    />
  )
}
