import { PairDots } from '@/components/ui/pair-dots'

/** 첫 화면 불러오는 중 — 두 점만, 깜빡임 없이 */
export default function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-1 items-center justify-center">
      <PairDots size="lg" />
    </div>
  )
}
