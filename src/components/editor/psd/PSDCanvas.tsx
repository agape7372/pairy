'use client'

/**
 * PSD 미리 보기 캔버스(react-konva).
 * 합성 그림(없으면 레이어 그림)을 깔고, 그 위에 칸을 그린다. 0번 칸 = A(분홍) · 나머지 = B(민트).
 * onSlotMove 를 주면 칸을 끌어 옮길 수 있다.
 */

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils/cn'
import { Group, Image as KonvaImage, Label, Layer, Rect, Stage, Tag, Text } from 'react-konva'

// 캔버스는 CSS 변수를 못 읽어서 토큰 값을 그대로 쓴다(DESIGN §2 스티커 면 · 먹)
const INK = '#2E2226'
const PAPER = '#FFFDFA'
const SLOT_COLORS = ['#FF9FB1', '#84E2D0']
const BUTTER = '#FFE08A'
/** 테두리(1.5px × 2) — 캔버스는 이만큼 작게 그려 우물 밖으로 안 나가게 */
const FRAME = 3

export interface PSDLayerData {
  id: string
  name: string
  imageUrl?: string
  x: number
  y: number
  width: number
  height: number
  visible: boolean
}

/** 글 자리(문서 좌표 · 왼위). 좌표가 없으면 그리지 않는다 */
interface PSDFieldData {
  id: string
  slotId: string
  label: string
  x?: number
  y?: number
  width?: number
  height?: number
}

interface PSDSlotData {
  id: string
  label: string
  x: number
  y: number
  width: number
  height: number
}

interface PSDCanvasProps {
  width: number
  height: number
  compositeImage?: string
  layers?: PSDLayerData[]
  slots?: PSDSlotData[]
  selectedSlotId?: string
  onSlotSelect?: (slotId: string) => void
  /** 칸을 끌어 옮긴 뒤(문서 좌표) */
  onSlotMove?: (slotId: string, pos: { x: number; y: number }) => void
  fields?: PSDFieldData[]
  /** 글 자리를 끌어 옮긴 뒤(문서 좌표) */
  onFieldMove?: (fieldId: string, pos: { x: number; y: number }) => void
  /** 화면에 그릴 최대 높이(px) */
  maxHeight?: number
  showOverlay?: boolean
  className?: string
}

function useImage(url: string | undefined): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{ url: string; img: HTMLImageElement } | null>(null)

  useEffect(() => {
    if (!url) return
    let alive = true
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => alive && setLoaded({ url, img })
    img.src = url
    return () => {
      alive = false
      img.onload = null
    }
  }, [url])

  return url && loaded?.url === url ? loaded.img : null
}

function LayerImage({ layer, scale }: { layer: PSDLayerData; scale: number }) {
  const image = useImage(layer.imageUrl)
  if (!image || !layer.visible) return null
  return (
    <KonvaImage
      image={image}
      x={layer.x * scale}
      y={layer.y * scale}
      width={layer.width * scale}
      height={layer.height * scale}
    />
  )
}

export default function PSDCanvas({
  width,
  height,
  compositeImage,
  layers = [],
  slots = [],
  fields = [],
  onFieldMove,
  selectedSlotId,
  onSlotSelect,
  onSlotMove,
  maxHeight = 560,
  showOverlay = true,
  className,
}: PSDCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setContainerWidth(Math.floor(entry.contentRect.width))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // 가로 · 세로 둘 다 contain. 끌기 좌표는 이 배율로 문서 좌표로 되돌린다
  const scale = containerWidth > FRAME ? Math.min((containerWidth - FRAME) / width, maxHeight / height) : 0
  const stageWidth = Math.round(width * scale)
  const stageHeight = Math.round(height * scale)
  const compositeImg = useImage(compositeImage)
  // 칸 · 글 자리는 캔버스 안에서만 끌린다
  const keepInStage = (w: number, h: number) => (pos: { x: number; y: number }) => ({
    x: Math.min(Math.max(pos.x, 0), Math.max(stageWidth - w, 0)),
    y: Math.min(Math.max(pos.y, 0), Math.max(stageHeight - h, 0)),
  })

  return (
    <div ref={containerRef} className={cn('w-full min-w-0 overflow-hidden', className)}>
      {scale > 0 && (
        <div
          className="mx-auto overflow-hidden rounded-[12px] border-[1.5px] border-line"
          style={{ width: stageWidth + FRAME, height: stageHeight + FRAME }}
        >
          <Stage width={stageWidth} height={stageHeight}>
            <Layer listening={false}>
              <Rect width={stageWidth} height={stageHeight} fill={PAPER} />
              {compositeImg ? (
                <KonvaImage image={compositeImg} width={stageWidth} height={stageHeight} />
              ) : (
                layers.map((layer) => <LayerImage key={layer.id} layer={layer} scale={scale} />)
              )}
            </Layer>

            {showOverlay && (
              <Layer>
                {slots.map((slot, index) => {
                  const selected = slot.id === selectedSlotId
                  const color = SLOT_COLORS[index === 0 ? 0 : 1]
                  const w = slot.width * scale
                  const h = slot.height * scale
                  return (
                    <Group
                      key={slot.id}
                      x={slot.x * scale}
                      y={slot.y * scale}
                      draggable={Boolean(onSlotMove)}
                      dragBoundFunc={keepInStage(w, h)}
                      onDragStart={() => onSlotSelect?.(slot.id)}
                      onDragEnd={(e) =>
                        onSlotMove?.(slot.id, {
                          x: Math.round(e.target.x() / scale),
                          y: Math.round(e.target.y() / scale),
                        })
                      }
                      onClick={() => onSlotSelect?.(slot.id)}
                      onTap={() => onSlotSelect?.(slot.id)}
                      onMouseEnter={(e) => {
                        const stage = e.target.getStage()
                        if (stage && onSlotMove) stage.container().style.cursor = 'move'
                      }}
                      onMouseLeave={(e) => {
                        const stage = e.target.getStage()
                        if (stage) stage.container().style.cursor = ''
                      }}
                    >
                      <Rect
                        width={w}
                        height={h}
                        fill={color}
                        opacity={selected ? 0.42 : 0.24}
                        cornerRadius={8}
                      />
                      <Rect
                        width={w}
                        height={h}
                        stroke={INK}
                        strokeWidth={selected ? 2.5 : 1.5}
                        dash={selected ? undefined : [6, 4]}
                        cornerRadius={8}
                      />
                      <Label x={6} y={6}>
                        <Tag fill={color} stroke={INK} strokeWidth={1.5} cornerRadius={9} />
                        <Text
                          text={slot.label || `칸 ${index + 1}`}
                          fontSize={12}
                          fontStyle="bold"
                          fontFamily="Pretendard Variable, Pretendard, system-ui, sans-serif"
                          fill={INK}
                          padding={5}
                        />
                      </Label>
                    </Group>
                  )
                })}
                {fields.map((field) => {
                  if (field.x == null || field.y == null || !field.width || !field.height) return null
                  const w = Math.max(field.width * scale, 8)
                  const h = Math.max(field.height * scale, 8)
                  return (
                    <Group
                      key={field.id}
                      x={field.x * scale}
                      y={field.y * scale}
                      draggable={Boolean(onFieldMove)}
                      dragBoundFunc={keepInStage(w, h)}
                      onDragStart={() => onSlotSelect?.(field.slotId)}
                      onDragEnd={(e) =>
                        onFieldMove?.(field.id, {
                          x: Math.round(e.target.x() / scale),
                          y: Math.round(e.target.y() / scale),
                        })
                      }
                      onMouseEnter={(e) => {
                        const stage = e.target.getStage()
                        if (stage && onFieldMove) stage.container().style.cursor = 'move'
                      }}
                      onMouseLeave={(e) => {
                        const stage = e.target.getStage()
                        if (stage) stage.container().style.cursor = ''
                      }}
                    >
                      <Rect width={w} height={h} fill={BUTTER} opacity={0.55} cornerRadius={4} />
                      <Rect width={w} height={h} stroke={INK} strokeWidth={1.25} dash={[4, 3]} cornerRadius={4} />
                      <Text
                        text={field.label || '글'}
                        width={w}
                        height={h}
                        align="center"
                        verticalAlign="middle"
                        fontSize={Math.min(12, Math.max(9, h * 0.6))}
                        fontStyle="bold"
                        fontFamily="Pretendard Variable, Pretendard, system-ui, sans-serif"
                        fill={INK}
                        ellipsis
                        wrap="none"
                      />
                    </Group>
                  )
                })}
              </Layer>
            )}
          </Stage>
        </div>
      )}
    </div>
  )
}
