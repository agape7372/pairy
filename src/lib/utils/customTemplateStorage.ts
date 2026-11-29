/**
 * 커스텀 템플릿 localStorage 저장소
 *
 * @description
 * 데모 모드에서 사용자가 만든 PSD 기반 템플릿을
 * localStorage에 저장하고 불러오는 유틸리티입니다.
 */

import type { TemplateConfig, ImageSlot, TextField } from '@/types/template'
import type { Template as DatabaseTemplate } from '@/types/database.types'

// ============================================
// 타입 정의
// ============================================

/** 저장되는 커스텀 템플릿 */
export interface CustomTemplate {
  id: string
  title: string
  description: string
  emoji: string
  tags: string[]
  /** 캔버스 크기 */
  canvasSize: { width: number; height: number }
  /** PSD 합성 이미지 (data URL) */
  compositeImage?: string
  /** 슬롯 데이터 */
  slots: Array<{
    id: string
    label: string
    x: number
    y: number
    width: number
    height: number
  }>
  /** 필드 데이터 */
  fields: Array<{
    id: string
    slotId: string
    label: string
    type: 'text' | 'image'
    /** 글 자리 상자(문서 좌표 · 왼위 기준). 없으면 칸 안에 줄 세운다(옛 저장본) */
    x?: number
    y?: number
    width?: number
    height?: number
    /** 처음 보이는 글(PSD 글 레이어 내용) */
    defaultValue?: string
  }>
  /** 레이어 이미지 데이터 */
  layers?: Array<{
    id: string
    name: string
    imageUrl?: string
    x: number
    y: number
    width: number
    height: number
    visible: boolean
  }>
  createdAt: string
  updatedAt: string
}

/** 저장소 데이터 */
interface StorageData {
  templates: CustomTemplate[]
  version: number
}

// ============================================
// 상수
// ============================================

const STORAGE_KEY = 'pairy-custom-templates'
const STORAGE_VERSION = 1

// ============================================
// 유틸리티 함수
// ============================================

function generateTemplateId(): string {
  return `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

function getStorageData(): StorageData {
  if (typeof window === 'undefined') {
    return { templates: [], version: STORAGE_VERSION }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return { templates: [], version: STORAGE_VERSION }
    }

    const data = JSON.parse(raw) as StorageData
    return data
  } catch (err) {
    console.warn('Failed to read custom templates:', err)
    return { templates: [], version: STORAGE_VERSION }
  }
}

function saveStorageData(data: StorageData): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch (err) {
    console.error('Failed to save custom templates:', err)
    return false
  }
}

// ============================================
// 공개 API
// ============================================

/**
 * 모든 커스텀 템플릿 가져오기
 */
export function getCustomTemplates(): CustomTemplate[] {
  return getStorageData().templates
}

/**
 * ID로 커스텀 템플릿 가져오기
 */
export function getCustomTemplateById(id: string): CustomTemplate | null {
  const templates = getStorageData().templates
  return templates.find((t) => t.id === id) || null
}

/**
 * 커스텀 템플릿 저장
 */
export function saveCustomTemplate(
  template: Omit<CustomTemplate, 'id' | 'createdAt' | 'updatedAt'>
): { success: boolean; templateId?: string; error?: string } {
  try {
    const data = getStorageData()
    const now = new Date().toISOString()

    const newTemplate: CustomTemplate = {
      ...template,
      id: generateTemplateId(),
      createdAt: now,
      updatedAt: now,
    }

    data.templates.push(newTemplate)

    if (saveStorageData(data)) {
      return { success: true, templateId: newTemplate.id }
    } else {
      return { success: false, error: '저장하지 못했어요. 다시 시도해 주세요' }
    }
  } catch (err) {
    console.error('Save template error:', err)
    return { success: false, error: '저장하지 못했어요. 다시 시도해 주세요' }
  }
}

/**
 * 커스텀 템플릿 업데이트
 */
export function updateCustomTemplate(
  id: string,
  updates: Partial<Omit<CustomTemplate, 'id' | 'createdAt' | 'updatedAt'>>
): boolean {
  const data = getStorageData()
  const index = data.templates.findIndex((t) => t.id === id)

  if (index === -1) {
    return false
  }

  data.templates[index] = {
    ...data.templates[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  }

  return saveStorageData(data)
}

/**
 * 커스텀 템플릿 삭제
 */
export function deleteCustomTemplate(id: string): boolean {
  const data = getStorageData()
  const filteredTemplates = data.templates.filter((t) => t.id !== id)

  if (filteredTemplates.length === data.templates.length) {
    return false // 삭제할 템플릿 없음
  }

  data.templates = filteredTemplates
  return saveStorageData(data)
}

/** 글 자리 상자. 네 값이 다 있고 크기가 양수일 때만 */
function readFieldBox(
  field: CustomTemplate['fields'][number]
): { x: number; y: number; width: number; height: number } | null {
  const { x, y, width, height } = field
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(width) || !isFiniteNumber(height)) return null
  if (width <= 0 || height <= 0) return null
  return { x, y, width, height }
}

/**
 * 커스텀 템플릿을 에디터용 TemplateConfig로 변환
 */
export function convertToTemplateConfig(template: CustomTemplate): TemplateConfig {
  const { canvasSize, compositeImage, slots, fields } = template

  // 슬롯 설정 변환
  const slotConfigs: ImageSlot[] = slots.map((slot, index) => ({
    id: slot.id,
    name: slot.label,
    dataKey: `slot_${index}_image`, // 데이터 바인딩 키
    // ImageSlotRenderer 는 x · y 를 왼위로 읽는다(내장 틀 json 과 같다)
    transform: {
      x: slot.x,
      y: slot.y,
      width: slot.width,
      height: slot.height,
      rotation: 0,
    },
    imageFit: 'cover' as const,
    border: {
      width: 2,
      color: '#2E2226', // 먹색 선(DESIGN §2)
      style: 'dashed' as const,
    },
  }))

  // 텍스트 설정 변환 — TextFieldRenderer 는 x · y 를 상자 가운데로 읽는다
  const textConfigs: TextField[] = fields
    .filter((f) => f.type === 'text')
    .map((field, index) => {
      const box = readFieldBox(field)
      let transform: TextField['transform']
      let fontSize = 16
      if (box) {
        transform = {
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
          width: box.width,
          height: box.height,
          rotation: 0,
        }
        // 글 레이어 높이 ≈ 한 줄 높이
        fontSize = Math.min(72, Math.max(12, Math.round(box.height * 0.75)))
      } else {
        // 좌표 없는 옛 저장본: 칸 안에 줄 세운다
        const slot = slots.find((s) => s.id === field.slotId)
        transform = {
          x: slot ? slot.x + slot.width / 2 : canvasSize.width / 2,
          y: slot ? slot.y + (index + 1) * 30 : canvasSize.height / 2,
          width: 200,
          height: 30,
          rotation: 0,
        }
      }

      return {
        id: field.id,
        dataKey: field.id,
        defaultValue: field.defaultValue || field.label,
        transform,
        style: {
          fontFamily: 'Pretendard',
          fontSize,
          fontWeight: 'normal' as const,
          fontStyle: 'normal' as const,
          color: '#333333',
          align: 'center' as const,
          lineHeight: 1.4,
        },
      }
    })

  // 배경 설정 (compositeImage 또는 layers)
  const backgroundConfig = compositeImage
    ? {
        type: 'image' as const,
        imageUrl: compositeImage,
      }
    : {
        type: 'solid' as const,
        color: '#ffffff',
      }

  // 입력 필드 설정
  const inputFields = [
    // 슬롯 이미지 입력
    ...slots.map((slot, index) => ({
      key: `slot_${index}_image`,
      type: 'image' as const,
      label: `${slot.label} 그림`, // 내장 틀의 「A 그림」과 같은 꼴(카드 머리의 칸 이름과 겹쳐 보이지 않게)
      slotId: slot.id,
    })),
    // 텍스트 입력 — 칸에 딸린 글은 그 칸 카드 안에 묶인다(안 묶으면 글 탭에 「이름」이 칸 수만큼 줄 선다)
    ...fields
      .filter((f) => f.type === 'text')
      .map((f) => ({
        key: f.id,
        type: 'text' as const,
        label: f.label,
        placeholder: f.label,
        ...(slots.some((s) => s.id === f.slotId) ? { slotId: f.slotId } : {}),
      })),
  ]

  return {
    id: template.id,
    name: template.title,
    description: template.description,
    category: 'custom',
    tags: template.tags,
    version: '1.0.0',
    canvas: {
      width: canvasSize.width,
      height: canvasSize.height,
    },
    colors: [], // 커스텀 템플릿은 색상 설정 없음
    layers: {
      background: backgroundConfig,
      slots: slotConfigs,
      texts: textConfigs,
    },
    inputFields,
  }
}

type DatabaseTemplateSource = Pick<
  DatabaseTemplate,
  'id' | 'title' | 'description' | 'preview_url' | 'editor_data' | 'created_at' | 'updated_at'
>

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readCanvasSize(
  editorData: UnknownRecord,
  slots: CustomTemplate['slots']
): CustomTemplate['canvasSize'] {
  const canvasSize = editorData.canvasSize
  if (
    isRecord(canvasSize) &&
    isFiniteNumber(canvasSize.width) &&
    canvasSize.width > 0 &&
    isFiniteNumber(canvasSize.height) &&
    canvasSize.height > 0
  ) {
    return { width: canvasSize.width, height: canvasSize.height }
  }

  // 초기 seed 데이터에는 canvasSize가 없었다. 슬롯 경계를 포함하는 안전한
  // 기본 캔버스를 만들어 기존 템플릿도 다시 열 수 있게 한다.
  const maxX = slots.reduce((value, slot) => Math.max(value, slot.x + slot.width), 0)
  const maxY = slots.reduce((value, slot) => Math.max(value, slot.y + slot.height), 0)
  return {
    width: Math.max(600, Math.ceil(maxX + 50)),
    height: Math.max(400, Math.ceil(maxY + 50)),
  }
}

function parseDatabaseSlots(value: unknown): CustomTemplate['slots'] {
  if (!Array.isArray(value)) {
    throw new Error('작업 파일이 올바르지 않아요')
  }

  return value.map((item, index) => {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      !isFiniteNumber(item.x) ||
      !isFiniteNumber(item.y) ||
      !isFiniteNumber(item.width) ||
      item.width <= 0 ||
      !isFiniteNumber(item.height) ||
      item.height <= 0
    ) {
      throw new Error('작업 파일이 올바르지 않아요')
    }

    return {
      id: item.id,
      label: typeof item.label === 'string' ? item.label : `슬롯 ${index + 1}`,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
    }
  })
}

function parseDatabaseFields(value: unknown): CustomTemplate['fields'] {
  if (value === undefined) return []
  if (!Array.isArray(value)) {
    throw new Error('작업 파일이 올바르지 않아요')
  }

  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.slotId !== 'string' ||
      typeof item.label !== 'string' ||
      (item.type !== 'text' && item.type !== 'image')
    ) {
      throw new Error('작업 파일이 올바르지 않아요')
    }

    return {
      id: item.id,
      slotId: item.slotId,
      label: item.label,
      type: item.type,
      // 글 자리 좌표는 선택 칸 — 숫자가 아니면 버리고 옛 방식(줄 세우기)으로
      ...(isFiniteNumber(item.x) &&
      isFiniteNumber(item.y) &&
      isFiniteNumber(item.width) &&
      isFiniteNumber(item.height)
        ? { x: item.x, y: item.y, width: item.width, height: item.height }
        : {}),
      ...(typeof item.defaultValue === 'string' ? { defaultValue: item.defaultValue } : {}),
    }
  })
}

function parseDatabaseLayers(value: unknown): CustomTemplate['layers'] {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) {
    throw new Error('작업 파일이 올바르지 않아요')
  }

  return value.map((item) => {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.name !== 'string' ||
      !isFiniteNumber(item.x) ||
      !isFiniteNumber(item.y) ||
      !isFiniteNumber(item.width) ||
      !isFiniteNumber(item.height) ||
      typeof item.visible !== 'boolean'
    ) {
      throw new Error('작업 파일이 올바르지 않아요')
    }

    return {
      id: item.id,
      name: item.name,
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
      visible: item.visible,
    }
  })
}

/**
 * Supabase templates 행을 캔버스 에디터 설정으로 변환한다.
 *
 * 현재 제작기 스키마와 canvasSize가 없던 초기 seed 스키마를 모두 지원한다.
 * DB JSON은 신뢰하지 않고 필요한 필드를 런타임 검증한 뒤 사용한다.
 */
export function convertDatabaseTemplateToConfig(
  template: DatabaseTemplateSource
): TemplateConfig {
  if (!isRecord(template.editor_data)) {
    throw new Error('작업 파일이 올바르지 않아요')
  }

  const editorData = template.editor_data
  const slots = parseDatabaseSlots(editorData.slots)
  if (slots.length === 0) {
    throw new Error('그림 칸이 없는 틀이에요')
  }

  const tags = Array.isArray(editorData.tags)
    ? editorData.tags.filter((tag): tag is string => typeof tag === 'string')
    : []

  return convertToTemplateConfig({
    id: template.id,
    title: template.title,
    description: template.description || '',
    emoji: typeof editorData.emoji === 'string' ? editorData.emoji : '🎨',
    tags,
    canvasSize: readCanvasSize(editorData, slots),
    compositeImage: template.preview_url || undefined,
    slots,
    fields: parseDatabaseFields(editorData.fields),
    layers: parseDatabaseLayers(editorData.layers),
    createdAt: template.created_at,
    updatedAt: template.updated_at,
  })
}

/**
 * 커스텀 템플릿인지 확인
 */
export function isCustomTemplateId(templateId: string): boolean {
  return templateId.startsWith('custom_')
}
