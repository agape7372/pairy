/**
 * Konva 캔버스 안 편집 표시 색 — 한 곳에서만 정한다(DESIGN.md §2: 먹색 선 · 분홍 핸들).
 * 캔버스는 CSS 변수를 못 읽으니 토큰 값을 그대로 적는다.
 */
export const CANVAS_THEME = {
  /** 선택 테두리 · Transformer 테두리(먹) */
  selectStroke: '#2E2226',
  /** Transformer 핸들 면(분홍 스티커) */
  handleFill: '#FF9FB1',
  /** Transformer 핸들 외곽선(먹) */
  handleStroke: '#2E2226',
  /** 그림 없는 빈 칸(꺼진 종이) */
  emptySlot: '#FAEEE3',
  /** 그림 처리 중 칸(종이) */
  loadingSlot: '#FFF8F1',
} as const

/**
 * 변형 핸들 크기 — 캔버스가 CSS 로 확대/축소되므로 화면 기준 크기를 캔버스 단위로 받아 쓴다.
 * handleSize = 화면 px ÷ 확대 배율(CanvasEditor 가 마우스 12 · 터치 22 로 넘긴다).
 */
export function transformerSizing(handleSize = 12) {
  const unit = handleSize / 12
  return {
    anchorSize: handleSize,
    anchorStrokeWidth: unit,
    anchorCornerRadius: 2 * unit,
    borderStrokeWidth: 1.5 * unit,
    rotateAnchorOffset: 30 * unit,
  }
}
