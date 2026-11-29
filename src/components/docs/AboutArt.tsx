const O = 'var(--outline)'
const FIG = 'rgb(46 34 38 / .22)'

function Fig({ x, y }: { x: number; y: number }) {
  return (
    <g fill={FIG} transform={`translate(${x} ${y})`}>
      <circle cx="0" cy="-20" r="7" />
      <path d="M-14 0c0-9 6.3-14 14-14s14 5 14 14z" />
    </g>
  )
}

/** 두 칸: 나(분홍) · 너(민트) */
export function TwoCellsArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full">
      <rect x="28" y="10" width="104" height="80" rx="11" fill="var(--card)" stroke={O} strokeWidth="2" />
      <rect x="36" y="18" width="42" height="56" rx="7" fill="var(--sticker-pink)" stroke={O} strokeWidth="1.5" />
      <rect x="82" y="18" width="42" height="56" rx="7" fill="var(--sticker-mint)" stroke={O} strokeWidth="1.5" />
      <svg x="36" y="18" width="42" height="56" overflow="hidden"><Fig x={21} y={57} /></svg>
      <svg x="82" y="18" width="42" height="56" overflow="hidden"><Fig x={21} y={57} /></svg>
      <rect x="40" y="79" width="22" height="4" rx="2" fill={FIG} />
      <rect x="86" y="79" width="18" height="4" rx="2" fill={FIG} />
    </svg>
  )
}

/** 같이 채우기: 한 장 위의 두 커서 */
export function TogetherArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full">
      <rect x="28" y="10" width="104" height="80" rx="11" fill="var(--card)" stroke={O} strokeWidth="2" />
      <rect x="36" y="18" width="42" height="56" rx="7" fill="var(--sticker-pink)" stroke={O} strokeWidth="1.5" />
      <rect x="82" y="18" width="42" height="56" rx="7" fill="var(--paper-sunk)" stroke="var(--ink-faint)" strokeWidth="1.5" strokeDasharray="4 3" />
      <g transform="translate(66 44)">
        <path d="M0 0 15 6.8l-6.4 1.9-2.7 6.2z" fill="var(--sticker-pink)" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="8" y="14" width="22" height="16" rx="8" fill="var(--sticker-pink)" stroke={O} strokeWidth="1.4" />
        <text x="19" y="26" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--on-sticker)">나</text>
      </g>
      <g transform="translate(104 30)">
        <path d="M0 0 15 6.8l-6.4 1.9-2.7 6.2z" fill="var(--sticker-mint)" stroke={O} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="8" y="14" width="22" height="16" rx="8" fill="var(--sticker-mint)" stroke={O} strokeWidth="1.4" />
        <text x="19" y="26" textAnchor="middle" fontSize="10" fontWeight="800" fill="var(--on-sticker)">너</text>
      </g>
    </svg>
  )
}

/** 틀 올리기: 빈 틀 한 장 + 올림 표시 */
export function UploadArt() {
  return (
    <svg viewBox="0 0 160 100" aria-hidden="true" className="h-full w-full">
      <rect x="34" y="16" width="80" height="74" rx="11" fill="var(--card)" stroke={O} strokeWidth="2" />
      <rect x="42" y="24" width="30" height="44" rx="6" fill="var(--paper-sunk)" stroke="var(--ink-faint)" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="76" y="24" width="30" height="44" rx="6" fill="var(--paper-sunk)" stroke="var(--ink-faint)" strokeWidth="1.5" strokeDasharray="4 3" />
      <rect x="42" y="75" width="40" height="4" rx="2" fill={FIG} />
      <circle cx="116" cy="20" r="13" fill="var(--sticker-butter)" stroke={O} strokeWidth="1.8" />
      <path d="M116 27v-13m-5.5 5.5 5.5-5.5 5.5 5.5" fill="none" stroke={O} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** 404 · 오류용: 아무것도 안 찬 빈 두 칸 */
export function EmptyPairArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 110" aria-hidden="true" className={className}>
      <rect x="20" y="12" width="120" height="88" rx="13" fill="var(--card)" stroke={O} strokeWidth="2" />
      <rect x="30" y="22" width="47" height="60" rx="8" fill="var(--paper-sunk)" stroke="var(--ink-faint)" strokeWidth="1.6" strokeDasharray="5 4" />
      <rect x="83" y="22" width="47" height="60" rx="8" fill="var(--paper-sunk)" stroke="var(--ink-faint)" strokeWidth="1.6" strokeDasharray="5 4" />
      <rect x="30" y="88" width="26" height="4" rx="2" fill={FIG} />
      <rect x="83" y="88" width="20" height="4" rx="2" fill={FIG} />
    </svg>
  )
}
