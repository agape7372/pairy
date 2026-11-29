import { TIER_LIMITS, type SubscriptionTier } from '@/stores/subscriptionStore'

/** 등급별 내보내기 약속(요금표와 같은 정본 TIER_LIMITS 에서 읽는다) */
export function exportPolicy(tier: SubscriptionTier) {
  const limits = TIER_LIMITS[tier]
  return {
    watermark: limits.hasWatermark,
    highRes: limits.canExportHighRes,
    exportsPerMonth: limits.exportsPerMonth,
  }
}

/** 이번 달 남은 횟수 — 달이 바뀌었으면 스토어가 다음 내보내기 때 0 으로 되돌리므로 한도 전체 */
export function remainingExports(
  tier: SubscriptionTier,
  usage: { exportsThisMonth: number; lastResetDate: string },
  now = new Date()
): number {
  const { exportsPerMonth } = exportPolicy(tier)
  if (exportsPerMonth === Infinity) return Infinity
  const used = usage.lastResetDate === now.toISOString().slice(0, 7) ? usage.exportsThisMonth : 0
  return Math.max(0, exportsPerMonth - used)
}

const WATERMARK_TEXT = 'made with pairy'

/** 오른쪽 아래 작은 종이 표 — 틀 그림을 가리지 않게 짧은 변의 약 2.4% 글씨 */
export function drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const fontSize = Math.max(11, Math.round(Math.min(width, height) * 0.024))
  const padX = fontSize * 0.7
  const padY = fontSize * 0.4
  const margin = fontSize

  ctx.save()
  ctx.font = `700 ${fontSize}px sans-serif`
  const textWidth = ctx.measureText(WATERMARK_TEXT).width
  const boxW = textWidth + padX * 2
  const boxH = fontSize + padY * 2
  const x = width - margin - boxW
  const y = height - margin - boxH

  ctx.globalAlpha = 0.85
  ctx.fillStyle = '#FFF8F1'
  ctx.beginPath()
  ctx.roundRect(x, y, boxW, boxH, boxH / 2)
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.fillStyle = '#2E2226'
  ctx.textBaseline = 'middle'
  ctx.fillText(WATERMARK_TEXT, x + padX, y + boxH / 2)
  ctx.restore()
}
