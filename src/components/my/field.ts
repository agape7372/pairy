// 내 서랍 폼 문법 — 공용 Input 과 같은 테두리 · 반경 · 높이
export const FIELD_LABEL = 'mb-1.5 block text-sm font-bold text-ink'

export const TEXTAREA =
  'w-full resize-none rounded-[14px] border-[1.5px] border-line bg-card px-4 py-3 text-base text-ink ' +
  'placeholder:text-ink-faint transition-[border-color] duration-150 ease-out hover:border-ink-faint ' +
  'focus:border-outline focus:outline-none disabled:cursor-not-allowed disabled:bg-paper-sunk disabled:opacity-60'

/** 종이 카드 한 장(구역 묶음) */
export const PAPER_CARD = 'rounded-[20px] border border-line bg-card p-5 shadow-paper md:p-6'

/** 작품 · 틀 카드 격자(줄마다 고른 개수) */
export const CARD_GRID = 'grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4'
