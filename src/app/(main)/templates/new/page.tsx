'use client'

import { useCallback, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2, X } from 'lucide-react'
import { Button, Chip, EmptyState, Input, PairDots, useToast } from '@/components/ui'
import { IS_DEMO_MODE, createClient } from '@/lib/supabase/client'
import { saveCustomTemplate } from '@/lib/utils/customTemplateStorage'
import { convertToTemplate, type ParsedPSD } from '@/lib/utils/agPsdParser'
import { dataUrlToBlob } from '@/hooks/useResources'
import { useUser } from '@/hooks/useUser'
import { editorHref } from '@/lib/routes'
import type { Json } from '@/types/database.types'
import PSDUploader from '@/components/editor/psd/PSDUploader'
import PSDLayerList, { defaultLayerIds, selectableLayers } from '@/components/editor/psd/PSDLayerList'
import PSDCanvas, { type PSDLayerData } from '@/components/editor/psd/PSDCanvas'
import { StepShell } from '@/components/upload/StepShell'
import { PageHeader, pageColumn } from '@/components/ui/page-header'
import { Field, SummaryRow, textareaClass } from '@/components/upload/Field'
import { shrinkImage } from '@/components/upload/shrinkImage'

const TAG_OPTIONS = ['커플', '친구', '관계도', '프로필', '1인용', '2인용', '3인용+', 'OC', '팬아트']
const BLANK_SIZE = { width: 600, height: 400 }

interface TemplateSlot {
  id: string
  label: string
  x: number
  y: number
  width: number
  height: number
}

/** 글 자리. 에디터는 글 자리만 읽는다(옛 「이미지」 종류는 에디터가 버려서 뺐다) */
interface TemplateField {
  id: string
  slotId: string
  label: string
  type: 'text'
  /** 글 자리 상자(문서 좌표 · 왼위) — 에디터에 이 자리 그대로 나온다 */
  x: number
  y: number
  width: number
  height: number
  /** 처음 보이는 글(PSD 글 레이어 내용) */
  defaultValue?: string
}

type Pricing = 'free' | 'paid'

const uid = () => Math.random().toString(36).slice(2, 8)

/** 두 칸(A · B) 기본 배치 */
function blankSlots(size: { width: number; height: number }): TemplateSlot[] {
  return ['A', 'B'].map((n, i) => ({
    id: `slot_${i + 1}`,
    label: `캐릭터 ${n}`,
    x: Math.round(size.width * (i === 0 ? 0.05 : 0.55)),
    y: Math.round(size.height * 0.1),
    width: Math.round(size.width * 0.4),
    height: Math.round(size.height * 0.8),
  }))
}

/** 칸 아래쪽에 n번째 글 자리 상자(아래에서 위로 쌓는다) */
function fieldBoxIn(slot: TemplateSlot, n: number) {
  const height = Math.max(16, Math.min(32, Math.round(slot.height / 6)))
  const width = Math.max(24, Math.min(slot.width - 16, 240))
  return {
    x: Math.round(slot.x + (slot.width - width) / 2),
    y: Math.max(slot.y, Math.round(slot.y + slot.height - 12 - (n + 1) * (height + 6))),
    width,
    height,
  }
}

function nameField(slot: TemplateSlot): TemplateField {
  return { id: `name_${slot.id}`, slotId: slot.id, label: '이름', type: 'text', ...fieldBoxIn(slot, 0) }
}

const STEPS_SERVER =['파일', '칸 · 글 자리', '정보 · 가격', '확인']
const STEPS_BROWSER = ['파일', '칸 · 글 자리', '정보', '확인']

export default function NewTemplatePage() {
  const router = useRouter()
  const toast = useToast()
  const { user, isLoading: isUserLoading } = useUser()

  const [step, setStep] = useState(0)

  // ① 파일
  const [psd, setPsd] = useState<{ parsed: ParsedPSD; fileName: string } | null>(null)
  const [selectedLayerIds, setSelectedLayerIds] = useState<Set<string>>(new Set())
  /** 파일 · 레이어 고르기가 바뀌어 칸을 다시 만들어야 하는지 */
  const [needsConvert, setNeedsConvert] = useState(false)
  const [isBlank, setIsBlank] = useState(false)

  // ② 칸 · 글 자리
  const [canvasSize, setCanvasSize] = useState(BLANK_SIZE)
  const [compositeImage, setCompositeImage] = useState<string | undefined>()
  const [psdLayers, setPsdLayers] = useState<PSDLayerData[]>([])
  const [slots, setSlots] = useState<TemplateSlot[]>([])
  const [fields, setFields] = useState<TemplateField[]>([])
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)

  // ③ 정보 · 가격
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [pricing, setPricing] = useState<Pricing>('free')
  const [price, setPrice] = useState('')

  const [isSaving, setIsSaving] = useState(false)

  const steps = IS_DEMO_MODE ? STEPS_BROWSER : STEPS_SERVER
  const priceValue = Number(price)
  const isPaid = !IS_DEMO_MODE && pricing === 'paid'

  // ---------- ① 파일 ----------
  const handleParsed = useCallback((parsed: ParsedPSD, fileName: string) => {
    setPsd({ parsed, fileName })
    setSelectedLayerIds(defaultLayerIds(parsed))
    setNeedsConvert(true)
    setIsBlank(false)
  }, [])

  const toggleLayer = useCallback((id: string) => {
    setSelectedLayerIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    setNeedsConvert(true)
  }, [])

  const pickable = psd ? selectableLayers(psd.parsed) : []

  const startBlank = () => {
    setPsd(null)
    setIsBlank(true)
    setNeedsConvert(false)
    setCanvasSize(BLANK_SIZE)
    setCompositeImage(undefined)
    setPsdLayers([])
    const next = blankSlots(BLANK_SIZE)
    setSlots(next)
    setFields(next.map(nameField))
    setSelectedSlot(next[0].id)
    setStep(1)
  }

  /** PSD 에서 칸 · 글 자리 만들기(고르기가 바뀌었을 때만 — 손본 칸을 덮지 않게) */
  const convertPsd = () => {
    if (!psd || !needsConvert) return
    const data = convertToTemplate(psd.parsed, Array.from(selectedLayerIds))
    const nextSlots: TemplateSlot[] = data.slots.map(({ id, label, x, y, width, height }) => ({
      id,
      label,
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(width),
      height: Math.round(height),
    }))
    const nextFields: TemplateField[] = data.fields.map((f) => ({
      id: f.id,
      slotId: f.slotId,
      label: f.label,
      type: 'text',
      x: Math.round(f.x),
      y: Math.round(f.y),
      width: Math.max(Math.round(f.width), 24),
      height: Math.max(Math.round(f.height), 16),
      defaultValue: f.defaultValue,
    }))
    if (nextFields.length === 0) nextSlots.forEach((s) => nextFields.push(nameField(s)))
    setCanvasSize(data.documentSize)
    setCompositeImage(data.compositeImage)
    setPsdLayers(data.allLayers)
    setSlots(nextSlots)
    setFields(nextFields)
    setSelectedSlot(nextSlots[0]?.id ?? null)
    setNeedsConvert(false)
  }

  // ---------- ② 칸 · 글 자리 ----------
  /** 칸을 옮기면 그 칸의 글 자리도 같이 옮긴다 */
  const updateSlot = (slotId: string, updates: Partial<TemplateSlot>) => {
    const old = slots.find((s) => s.id === slotId)
    const dx = old && updates.x != null ? updates.x - old.x : 0
    const dy = old && updates.y != null ? updates.y - old.y : 0
    setSlots((prev) => prev.map((s) => (s.id === slotId ? { ...s, ...updates } : s)))
    if (dx || dy) {
      setFields((prev) => prev.map((f) => (f.slotId === slotId ? { ...f, x: f.x + dx, y: f.y + dy } : f)))
    }
  }

  const moveField = (fieldId: string, pos: { x: number; y: number }) =>
    setFields((prev) => prev.map((f) => (f.id === fieldId ? { ...f, ...pos } : f)))

  const addSlot = () => {
    const id = `slot_${uid()}`
    const w = Math.round(canvasSize.width * 0.3)
    const h = Math.round(canvasSize.height * 0.5)
    const slot = {
      id,
      label: '',
      x: Math.round((canvasSize.width - w) / 2),
      y: Math.round((canvasSize.height - h) / 2),
      width: w,
      height: h,
    }
    setSlots((prev) => [...prev, { ...slot, label: `칸 ${prev.length + 1}` }])
    setFields((prev) => [...prev, nameField(slot)])
    setSelectedSlot(id)
  }

  const removeSlot = (slotId: string) => {
    if (slots.length <= 1) return
    const rest = slots.filter((s) => s.id !== slotId)
    setSlots(rest)
    setFields((prev) => prev.filter((f) => f.slotId !== slotId))
    setSelectedSlot(rest[0]?.id ?? null)
  }

  const addField = (slotId: string) => {
    const slot = slots.find((s) => s.id === slotId)
    if (!slot) return
    setFields((prev) => [
      ...prev,
      {
        id: `field_${slotId}_${uid()}`,
        slotId,
        label: '',
        type: 'text',
        ...fieldBoxIn(slot, prev.filter((f) => f.slotId === slotId).length),
      },
    ])
  }

  const updateField = (fieldId: string, label: string) =>
    setFields((prev) => prev.map((f) => (f.id === fieldId ? { ...f, label } : f)))

  const removeField = (fieldId: string) => setFields((prev) => prev.filter((f) => f.id !== fieldId))

  /** 숫자 칸: 문서 밖으로 나가지 않게 */
  const setSlotNumber = (slot: TemplateSlot, key: 'x' | 'y' | 'width' | 'height', raw: string) => {
    const n = Math.round(Number(raw))
    if (!Number.isFinite(n)) return
    const maxW = canvasSize.width
    const maxH = canvasSize.height
    let v: number
    if (key === 'x') v = Math.min(Math.max(n, 0), maxW - slot.width)
    else if (key === 'y') v = Math.min(Math.max(n, 0), maxH - slot.height)
    else if (key === 'width') v = Math.min(Math.max(n, 10), maxW - slot.x)
    else v = Math.min(Math.max(n, 10), maxH - slot.y)
    updateSlot(slot.id, { [key]: v })
  }

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))

  // ---------- ④ 저장 ----------
  const handleSave = async () => {
    if (!title.trim() || slots.length === 0) return
    setIsSaving(true)
    try {
      const preview = compositeImage ? await shrinkImage(compositeImage) : undefined
      // 에디터는 합성 그림만 쓴다 — 레이어 그림(dataURL)은 용량만 먹어서 메타만 남긴다
      const layerMeta = psdLayers.map(({ id, name, x, y, width, height, visible }) => ({
        id,
        name,
        x,
        y,
        width,
        height,
        visible,
      }))
      const cleanFields = fields.map((f) => ({ ...f, label: f.label.trim() || '글' }))

      if (IS_DEMO_MODE) {
        const result = saveCustomTemplate({
          title: title.trim(),
          description: description.trim(),
          emoji: '',
          tags: selectedTags,
          canvasSize,
          compositeImage: preview,
          slots,
          fields: cleanFields,
          layers: layerMeta,
        })
        if (result.success && result.templateId) {
          toast.success('틀을 올렸어요')
          router.push(`/canvas-editor/custom?id=${result.templateId}`)
        } else {
          toast.error('이 브라우저에 저장할 자리가 모자라요')
        }
        return
      }

      const supabase = createClient()
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()
      if (!authUser) {
        toast.warning('로그인이 필요해요')
        return
      }

      let previewUrl = ''
      if (preview) {
        const blob = dataUrlToBlob(preview)
        const ext = blob.type.split('/')[1] ?? 'png'
        const path = `${authUser.id}/${Date.now()}_preview.${ext}`
        const { data: uploaded, error: uploadError } = await supabase.storage
          .from('templates')
          .upload(path, blob, { cacheControl: '3600', upsert: false })
        if (uploadError) {
          console.error('Failed to upload template preview:', uploadError)
          toast.error('미리 보기를 올리지 못했어요. 다시 시도해 주세요')
          return
        }
        previewUrl = supabase.storage.from('templates').getPublicUrl(uploaded.path).data.publicUrl
      }

      const { data: inserted, error: insertError } = await supabase
        .from('templates')
        .insert({
          creator_id: authUser.id,
          title: title.trim(),
          description: description.trim(),
          preview_url: previewUrl,
          editor_data: {
            tags: selectedTags,
            canvasSize,
            slots,
            fields: cleanFields,
            layers: layerMeta,
          } as unknown as Json,
          participant_count: slots.length,
          is_public: true,
          is_premium: false,
          price: isPaid ? priceValue : 0,
          pricing_type: isPaid ? 'paid' : 'free',
        })
        .select('id')
        .single()

      if (insertError || !inserted) {
        console.error('Failed to insert template:', insertError)
        toast.error('올리지 못했어요. 다시 시도해 주세요')
        return
      }
      toast.success('틀을 올렸어요')
      router.push(editorHref(inserted.id))
    } catch (err) {
      console.error('Failed to save template:', err)
      toast.error('올리지 못했어요. 다시 시도해 주세요')
    } finally {
      setIsSaving(false)
    }
  }

  // ---------- 계정 ----------
  if (!IS_DEMO_MODE && (isUserLoading || !user)) {
    return (
      <div>
        <PageHeader title="틀 올리기" width="mid" />
        <div className={`${pageColumn('mid')} pb-12 pt-6 md:pb-16 md:pt-8`}>
          {isUserLoading ? (
            <div className="flex justify-center py-16">
              <PairDots />
            </div>
          ) : (
            <EmptyState
              title="로그인이 필요해요"
              actionLabel="로그인"
              actionHref={`/login?redirectTo=${encodeURIComponent('/templates/new')}`}
            />
          )}
        </div>
      </div>
    )
  }

  // ---------- 단계별 화면 ----------
  let canNext = !isSaving
  if (step === 0) canNext = Boolean(psd ? selectedLayerIds.size > 0 : isBlank)
  else if (step === 1) canNext = slots.length > 0
  else if (step === 2) canNext = title.trim().length > 0 && (!isPaid || priceValue > 0)

  const goNext = () => {
    if (step === 0) convertPsd()
    if (step === 3) {
      handleSave()
      return
    }
    setStep((s) => s + 1)
  }

  const canvasProps = {
    width: canvasSize.width,
    height: canvasSize.height,
    compositeImage,
    layers: psdLayers,
    slots,
    fields,
  }

  let preview: ReactNode = null
  let form: ReactNode = null

  if (step === 0) {
    if (psd) {
      preview = (
        <div className="space-y-3">
          <PSDCanvas
            width={psd.parsed.width}
            height={psd.parsed.height}
            compositeImage={psd.parsed.compositeImage}
            layers={psd.parsed.layers.map((l) => ({
              id: l.id,
              name: l.name,
              imageUrl: l.imageUrl,
              x: l.bounds.left,
              y: l.bounds.top,
              width: l.bounds.width,
              height: l.bounds.height,
              visible: l.visible,
            }))}
            showOverlay={false}
          />
          <p className="flex items-center justify-between gap-3 px-1 text-[13px] text-ink-soft">
            <span className="min-w-0 truncate font-semibold text-ink">{psd.fileName}</span>
            <span className="shrink-0 tabular-nums">
              {psd.parsed.width}×{psd.parsed.height}
            </span>
          </p>
        </div>
      )
      form = (
        <>
          <Field
            label="레이어"
            aside={
              <span className="flex items-center gap-1">
                <span className="mr-1 text-[13px] tabular-nums text-ink-faint">
                  {selectedLayerIds.size}/{pickable.length}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-mr-3 h-8 px-3"
                  onClick={() => {
                    setSelectedLayerIds(
                      selectedLayerIds.size === pickable.length
                        ? new Set()
                        : new Set(pickable.map((l) => l.id))
                    )
                    setNeedsConvert(true)
                  }}
                >
                  {selectedLayerIds.size === pickable.length ? '모두 해제' : '모두 고르기'}
                </Button>
              </span>
            }
          >
            <PSDLayerList layerTree={psd.parsed.layerTree} selectedIds={selectedLayerIds} onToggle={toggleLayer} />
          </Field>
          <p className="text-[13px] text-ink-faint">이름이 A · B 인 레이어 = 칸 자리</p>
          <Button variant="secondary" size="sm" onClick={() => setPsd(null)}>
            다른 파일
          </Button>
        </>
      )
    } else {
      form = (
        <>
          <PSDUploader onParsed={handleParsed} />
          <div className="flex justify-center">
            <Button variant="ghost" size="sm" onClick={startBlank}>
              빈 종이로 시작
            </Button>
          </div>
        </>
      )
    }
  }

  const current = slots.find((s) => s.id === selectedSlot) ?? null

  if (step === 1) {
    preview = (
      <PSDCanvas
        {...canvasProps}
        selectedSlotId={selectedSlot ?? undefined}
        onSlotSelect={setSelectedSlot}
        onSlotMove={(id, pos) => updateSlot(id, pos)}
        onFieldMove={moveField}
      />
    )
    form = (
      <>
        <Field label="칸">
          <div className="flex flex-wrap gap-2">
            {slots.map((s, i) => (
              <Chip key={s.id} size="sm" selected={s.id === selectedSlot} onClick={() => setSelectedSlot(s.id)}>
                <span
                  aria-hidden="true"
                  className={`size-2.5 rounded-full border border-on-sticker ${i === 0 ? 'bg-sticker-pink' : 'bg-sticker-mint'}`}
                />
                <span className="max-w-[120px] truncate">{s.label || `칸 ${i + 1}`}</span>
              </Chip>
            ))}
            <Chip size="sm" onClick={addSlot} aria-label="칸 추가">
              <Plus className="size-3.5" aria-hidden="true" />칸
            </Chip>
          </div>
        </Field>

        {current && (
          <>
            <Field
              label="칸 이름"
              htmlFor="slot-label"
              aside={
                slots.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSlot(current.id)}
                    className="-mr-3 h-8 px-3 text-error-dark"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    칸 지우기
                  </Button>
                )
              }
            >
              <Input
                id="slot-label"
                value={current.label}
                maxLength={20}
                onChange={(e) => updateSlot(current.id, { label: e.target.value })}
              />
            </Field>

            <Field label="자리 · 크기">
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    ['x', 'X'],
                    ['y', 'Y'],
                    ['width', '너비'],
                    ['height', '높이'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="min-w-0">
                    <span className="mb-1 block text-center text-[12px] font-semibold text-ink-faint">{label}</span>
                    <Input
                      type="number"
                      inputMode="numeric"
                      value={current[key]}
                      onChange={(e) => setSlotNumber(current, key, e.target.value)}
                      className="h-10 px-2 text-center text-[15px] tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </Field>

            <Field
              label="글 자리"
              aside={
                <Button variant="ghost" size="sm" className="-mr-3 h-8 px-3" onClick={() => addField(current.id)}>
                  <Plus className="size-3.5" aria-hidden="true" />
                  추가
                </Button>
              }
            >
              <ul className="space-y-2">
                {fields
                  .filter((f) => f.slotId === current.id)
                  .map((f, i) => (
                    <li key={f.id} className="flex items-center gap-2">
                      <Input
                        value={f.label}
                        maxLength={20}
                        placeholder={`글 ${i + 1}`}
                        aria-label={`글 자리 ${i + 1} 이름`}
                        onChange={(e) => updateField(f.id, e.target.value)}
                        className="min-w-0 flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => removeField(f.id)}
                        aria-label={`글 자리 ${i + 1} 지우기`}
                        className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunk hover:text-ink"
                      >
                        <X className="size-4" />
                      </button>
                    </li>
                  ))}
              </ul>
            </Field>
          </>
        )}
      </>
    )
  }

  if (step === 2) {
    preview = <PSDCanvas {...canvasProps} showOverlay={false} />
    form = (
      <>
        <Field label="이름" htmlFor="tpl-title" required>
          <Input id="tpl-title" value={title} maxLength={30} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="설명" htmlFor="tpl-desc">
          <textarea
            id="tpl-desc"
            value={description}
            rows={3}
            maxLength={100}
            onChange={(e) => setDescription(e.target.value)}
            className={textareaClass}
          />
        </Field>
        <Field label="꼬리표">
          <div className="grid grid-cols-3 gap-2">
            {TAG_OPTIONS.map((tag) => (
              <Chip
                key={tag}
                size="sm"
                selected={selectedTags.includes(tag)}
                onClick={() => toggleTag(tag)}
                className="w-full justify-center"
              >
                {tag}
              </Chip>
            ))}
          </div>
        </Field>
        {!IS_DEMO_MODE && (
          <Field label="가격">
            <div className="grid grid-cols-2 gap-2">
              <Chip selected={pricing === 'free'} onClick={() => setPricing('free')} className="w-full justify-center">
                무료
              </Chip>
              <Chip selected={pricing === 'paid'} onClick={() => setPricing('paid')} className="w-full justify-center">
                유료
              </Chip>
            </div>
            {pricing === 'paid' && (
              <div className="mt-3 flex items-center gap-2">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={100}
                  step={100}
                  value={price}
                  aria-label="가격(원)"
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-40 tabular-nums"
                />
                <span className="text-[15px] font-semibold text-ink-soft">원</span>
              </div>
            )}
          </Field>
        )}
      </>
    )
  }

  if (step === 3) {
    preview = <PSDCanvas {...canvasProps} />
    form = (
      <>
        <dl>
          <SummaryRow label="이름">{title.trim()}</SummaryRow>
          <SummaryRow label="칸">{slots.length}개</SummaryRow>
          <SummaryRow label="글 자리">{fields.length}개</SummaryRow>
          <SummaryRow label="꼬리표">{selectedTags.length ? selectedTags.join(' · ') : '없음'}</SummaryRow>
          {!IS_DEMO_MODE && (
            <SummaryRow label="가격">{isPaid ? `${priceValue.toLocaleString('ko-KR')}원` : '무료'}</SummaryRow>
          )}
        </dl>
        {IS_DEMO_MODE && (
          <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-soft">
            <span aria-hidden="true" className="size-2 rounded-full border border-outline bg-sticker-butter" />
            이 브라우저에만 저장돼요
          </p>
        )}
      </>
    )
  }

  return (
    <StepShell
      title="틀 올리기"
      steps={steps}
      current={step}
      onStepClick={setStep}
      preview={preview}
      footer={
        <>
          {step > 0 ? (
            <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={isSaving}>
              이전
            </Button>
          ) : (
            <span />
          )}
          <Button onClick={goNext} disabled={!canNext} isLoading={step === 3 && isSaving}>
            {step === 3 ? '올리기' : '다음'}
          </Button>
        </>
      }
    >
      {form}
    </StepShell>
  )
}
