'use client'

/** PSD 레이어 목록 — 칸 · 글 자리를 만들 레이어를 고른다(그룹은 접기만) */

import { useState } from 'react'
import { Check, ChevronDown, ChevronRight, EyeOff, Folder, Image as ImageIcon, Type } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import type { ParsedLayer, ParsedPSD } from '@/lib/utils/agPsdParser'

interface PSDLayerListProps {
  layerTree: ParsedLayer[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
}

const ICONS = { group: Folder, text: Type, image: ImageIcon, adjustment: ImageIcon }

const isSelectable = (l: ParsedLayer) => l.type !== 'group' && l.type !== 'adjustment' && l.visible

function LayerRow({
  layer,
  selectedIds,
  onToggle,
  depth,
  gutter,
}: Omit<PSDLayerListProps, 'layerTree'> & { layer: ParsedLayer; depth: number; gutter: boolean }) {
  const [open, setOpen] = useState(true)
  const isGroup = Boolean(layer.children?.length)
  const selectable = isSelectable(layer)
  const checked = selectedIds.has(layer.id)
  const Icon = ICONS[layer.type]

  const body = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-5 shrink-0 items-center justify-center rounded-md border-[1.5px]',
          !selectable && 'invisible',
          checked ? 'border-outline bg-sticker-pink text-on-sticker' : 'border-ink-faint bg-card'
        )}
      >
        {checked && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <Icon aria-hidden="true" className={cn('size-4 shrink-0', layer.visible ? 'text-ink-soft' : 'text-ink-faint')} />
      <span className={cn('min-w-0 flex-1 truncate text-sm', layer.visible ? 'text-ink' : 'text-ink-faint')}>
        {layer.name}
      </span>
      {layer.type === 'text' && (
        <span className="shrink-0 rounded-full border border-line bg-paper px-2 py-0.5 text-[11px] font-bold text-ink-soft">
          글
        </span>
      )}
      {!layer.visible && <EyeOff aria-label="숨김" className="size-3.5 shrink-0 text-ink-faint" />}
    </>
  )

  return (
    <li>
      <div className="flex items-center" style={{ paddingLeft: depth * 16 }}>
        {isGroup ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={`${layer.name} ${open ? '접기' : '펼치기'}`}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-paper-sunk"
          >
            {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          </button>
        ) : (
          gutter && <span className="w-8 shrink-0" />
        )}
        {selectable ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            onClick={() => onToggle(layer.id)}
            className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-[12px] px-2 text-left hover:bg-paper-sunk"
          >
            {body}
          </button>
        ) : (
          <div className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 px-2">{body}</div>
        )}
      </div>
      {isGroup && open && (
        <ul>
          {layer.children!.map((child) => (
            <LayerRow
              key={child.id}
              layer={child}
              selectedIds={selectedIds}
              onToggle={onToggle}
              depth={depth + 1}
              gutter={gutter}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function PSDLayerList({ layerTree, selectedIds, onToggle }: PSDLayerListProps) {
  // 그룹이 없으면 접기 단추 자리를 비우지 않는다
  const hasGroups = layerTree.some((l) => l.children?.length)
  return (
    <ul
      aria-label="레이어"
      className="max-h-[320px] overflow-y-auto rounded-[16px] border-[1.5px] border-line bg-paper p-1"
    >
      {layerTree.map((layer) => (
        <LayerRow
          key={layer.id}
          layer={layer}
          selectedIds={selectedIds}
          onToggle={onToggle}
          depth={0}
          gutter={hasGroups}
        />
      ))}
    </ul>
  )
}

/** 칸 · 글 자리를 만들 수 있는 레이어(보이는 그림 · 글) */
export function selectableLayers(parsed: Pick<ParsedPSD, 'layers'>): ParsedLayer[] {
  return parsed.layers.filter(isSelectable)
}

/**
 * 처음 골라 둘 레이어. 문서를 거의 다 덮는 바탕 레이어는 뺀다 —
 * 넣으면 convertToTemplate 이 한쪽 칸을 문서 전체 크기로 키운다.
 */
export function defaultLayerIds(parsed: Pick<ParsedPSD, 'layers' | 'width' | 'height'>): Set<string> {
  const docArea = parsed.width * parsed.height
  return new Set(
    selectableLayers(parsed)
      .filter((l) => l.bounds.width * l.bounds.height < docArea * 0.9)
      .map((l) => l.id)
  )
}
