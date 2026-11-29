'use client'

/**
 * 자캐 편집 폼 — 한 판(그림 · 이름 · 소개 · 색 · 자세히)
 * 브라우저 모드(계정 없음)에서는 그림을 이 브라우저에 data URL 로 담는다.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Copy, Trash2, X } from 'lucide-react'
import { Button, Input, ImageUpload, ColorPicker } from '@/components/ui'
import { MyPageHeader } from '@/components/my/MyPageHeader'
import { ConfirmDialog } from '@/components/my/ConfirmDialog'
import { FIELD_LABEL, PAPER_CARD, TEXTAREA } from '@/components/my/field'
import { characterColors } from './CharacterCard'
import { cn } from '@/lib/utils/cn'
import { uploadFile } from '@/lib/supabase/storage'
import { useUser } from '@/hooks/useUser'
import { addRecentColor } from '@/lib/utils/color'
import type { Character, CharacterMetadata } from '@/types/database.types'
import type { CreateCharacterInput, UpdateCharacterInput } from '@/hooks/useCharacters'
import { CHARACTER_NAME_MAX_LENGTH, CHARACTER_DESCRIPTION_MAX_LENGTH } from '@/types/database.types'

// 색 고르기 기본 견본(캐릭터 색 팔레트 데이터)
const COLOR_PRESETS = {
  hair: ['#2C1810', '#4A3728', '#8B4513', '#D4A574', '#FFD700', '#FF6B6B', '#4ECDC4', '#9B59B6', '#1ABC9C', '#E74C3C', '#3498DB', '#E91E63'],
  eye: ['#2C1810', '#4A3728', '#3498DB', '#27AE60', '#8E44AD', '#E74C3C', '#F39C12', '#1ABC9C', '#95A5A6', '#34495E', '#9C27B0', '#00BCD4'],
  main: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#F8B500', '#98D8C8', '#FF85A2', '#7C73E6', '#6C5CE7', '#00B894'],
}

type ColorKey = 'hairColor' | 'eyeColor' | 'mainColor'
const COLOR_FIELDS: { key: ColorKey; label: string; presets: string[]; fallback: string }[] = [
  { key: 'hairColor', label: '머리', presets: COLOR_PRESETS.hair, fallback: '#4A3728' },
  { key: 'eyeColor', label: '눈', presets: COLOR_PRESETS.eye, fallback: '#4A3728' },
  { key: 'mainColor', label: '대표색', presets: COLOR_PRESETS.main, fallback: '#FF9FB1' },
]

interface CharacterEditFormProps {
  character?: Character | null
  onSave: (data: CreateCharacterInput | UpdateCharacterInput) => Promise<Character | boolean | null>
  onDelete?: () => Promise<boolean>
  onDuplicate?: () => Promise<Character | null>
  isSaving: boolean
  isDeleting?: boolean
  validationError?: string | null
}

interface FormData {
  name: string
  description: string
  avatar_url: string
  metadata: CharacterMetadata
}

const initialFormData: FormData = {
  name: '',
  description: '',
  avatar_url: '',
  metadata: {
    hairColor: '#4A3728',
    eyeColor: '#4A3728',
    mainColor: '#FF9FB1',
    englishName: '',
    age: '',
    height: '',
    weight: '',
    catchphrase: '',
    features: [],
    tags: [],
  },
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

// ============================================
// 꼬리표 입력(특징 · 키워드)
// ============================================

function TagInput({
  id,
  value,
  onChange,
  maxTags = 10,
  prefix,
  disabled,
}: {
  id: string
  value: string[]
  onChange: (tags: string[]) => void
  maxTags?: number
  prefix?: string
  disabled?: boolean
}) {
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const addTag = () => {
    const trimmed = inputValue.trim()
    setInputValue('')
    if (!trimmed || value.length >= maxTags || value.includes(trimmed)) return
    onChange([...value, trimmed])
  }

  const removeTag = (index: number) => onChange(value.filter((_, i) => i !== index))

  return (
    <div
      className={cn(
        'flex min-h-11 cursor-text flex-wrap items-center gap-1.5 rounded-[14px] border-[1.5px] border-line bg-card px-2.5 py-1.5',
        'transition-[border-color] hover:border-ink-faint focus-within:border-outline',
        disabled && 'cursor-not-allowed opacity-60'
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((tag, index) => (
        <span
          key={`${tag}-${index}`}
          className="inline-flex h-7 max-w-full items-center gap-1 rounded-full border border-line bg-paper-sunk pl-2.5 pr-1 text-sm text-ink"
        >
          <span className="truncate">
            {prefix}
            {tag}
          </span>
          {!disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                removeTag(index)
              }}
              aria-label={`${tag} 빼기`}
              className="relative flex size-5 items-center justify-center rounded-full text-ink-soft hover:bg-line after:absolute after:left-1/2 after:top-1/2 after:size-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          )}
        </span>
      ))}
      {value.length < maxTags && !disabled && (
        <input
          id={id}
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              addTag()
            } else if (e.key === 'Backspace' && !inputValue && value.length > 0) {
              removeTag(value.length - 1)
            }
          }}
          onBlur={addTag}
          className="h-7 min-w-[80px] flex-1 bg-transparent px-1 text-base text-ink outline-none"
        />
      )}
    </div>
  )
}

// ============================================
// 폼
// ============================================

export function CharacterEditForm({
  character,
  onSave,
  onDelete,
  onDuplicate,
  isSaving,
  isDeleting = false,
  validationError,
}: CharacterEditFormProps) {
  const router = useRouter()
  const { user } = useUser()
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})
  const [isUploading, setIsUploading] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)
  const [openColor, setOpenColor] = useState<ColorKey | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const isEditMode = !!character

  // 초기 데이터
  useEffect(() => {
    if (character) {
      const metadata = character.metadata as CharacterMetadata | null
      const colors = characterColors(character)
      setFormData({
        name: character.name,
        description: character.description || '',
        avatar_url: character.avatar_url || '',
        metadata: {
          hairColor: colors.hair,
          eyeColor: colors.eye,
          mainColor: colors.main,
          englishName: metadata?.englishName || '',
          birthday: metadata?.birthday,
          age: metadata?.age || '',
          height: metadata?.height || '',
          weight: metadata?.weight || '',
          catchphrase: metadata?.catchphrase || '',
          features: metadata?.features || [],
          tags: metadata?.tags || [],
        },
      })
    } else {
      setFormData(initialFormData)
      setTimeout(() => nameInputRef.current?.focus(), 100)
    }
    setErrors({})
    setHasChanges(false)
  }, [character])

  const updateField = useCallback(<K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setHasChanges(true)
  }, [])

  const updateMetadata = useCallback(<K extends keyof CharacterMetadata>(key: K, value: CharacterMetadata[K]) => {
    setFormData((prev) => ({ ...prev, metadata: { ...prev.metadata, [key]: value } }))
    setHasChanges(true)
  }, [])

  // 그림 올리기: 계정이 있으면 avatars 버킷, 없으면 이 브라우저(data URL)
  const handleImageUpload = useCallback(
    async (file: File): Promise<string | null> => {
      setIsUploading(true)
      try {
        if (!user?.id) return await readAsDataUrl(file)
        const fileExt = file.name.split('.').pop() || 'jpg'
        // 소유 검증되는 경로: avatars 버킷 RLS 가 첫 폴더=uid 를 강제(M-5)
        const path = `${user.id}/characters/${Date.now()}.${fileExt}`
        const result = await uploadFile({ bucket: 'avatars', path, file, upsert: true })
        if (result.error) throw result.error
        return result.url
      } catch (err) {
        console.error('Image upload error:', err)
        return null
      } finally {
        setIsUploading(false)
      }
    },
    [user?.id]
  )

  const validate = useCallback((): boolean => {
    const next: Partial<Record<keyof FormData, string>> = {}
    if (!formData.name.trim()) next.name = '이름을 적어 주세요'
    else if (formData.name.length > CHARACTER_NAME_MAX_LENGTH) next.name = `${CHARACTER_NAME_MAX_LENGTH}자까지 적을 수 있어요`
    if (formData.description.length > CHARACTER_DESCRIPTION_MAX_LENGTH)
      next.description = `${CHARACTER_DESCRIPTION_MAX_LENGTH}자까지 적을 수 있어요`
    setErrors(next)
    return Object.keys(next).length === 0
  }, [formData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    const { hairColor, eyeColor, mainColor } = formData.metadata
    for (const c of [hairColor, eyeColor, mainColor]) if (c) addRecentColor(c)

    const result = await onSave({
      name: formData.name.trim(),
      color: mainColor || '#FF9FB1',
      description: formData.description.trim() || null,
      avatar_url: formData.avatar_url.trim() || null,
      metadata: formData.metadata,
    })
    if (result) router.push('/my/characters')
  }

  const handleDelete = async () => {
    if (!onDelete) return
    if (await onDelete()) router.push('/my/characters')
  }

  const handleDuplicate = async () => {
    if (!onDuplicate) return
    const copy = await onDuplicate()
    if (copy) router.push(`/my/characters/edit?id=${copy.id}`)
  }

  const handleBack = (e: React.MouseEvent) => {
    if (hasChanges && !confirm('고친 내용이 저장되지 않아요. 나갈까요?')) e.preventDefault()
  }

  const isDisabled = isSaving || isUploading || isDeleting
  const m = formData.metadata
  const hasDetails = Boolean(
    m.englishName || m.catchphrase || m.age || m.height || m.weight || m.birthday || m.features?.length || m.tags?.length
  )
  const openField = COLOR_FIELDS.find((f) => f.key === openColor)

  return (
    <div>
      <Link
        href="/my/characters"
        onClick={handleBack}
        className="-ml-2 mb-2 inline-flex h-9 items-center gap-1 rounded-full px-2 text-sm font-bold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        자캐
      </Link>
      <MyPageHeader title={isEditMode ? '자캐 고치기' : '자캐 추가'} />

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <section className={PAPER_CARD} aria-label="기본">
          <div className="flex flex-col gap-6 sm:flex-row">
            <div className="flex shrink-0 justify-center sm:block">
              <ImageUpload
                value={formData.avatar_url || null}
                onChange={(url) => updateField('avatar_url', url || '')}
                onUpload={handleImageUpload}
                shape="circle"
                size="md"
                placeholder="그림"
                disabled={isDisabled}
                enableCrop
              />
            </div>
            <div className="min-w-0 flex-1 space-y-4">
              <div>
                <label htmlFor="character-name" className={FIELD_LABEL}>이름</label>
                <Input
                  id="character-name"
                  ref={nameInputRef}
                  value={formData.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  maxLength={CHARACTER_NAME_MAX_LENGTH}
                  error={!!errors.name}
                  disabled={isDisabled}
                  aria-describedby={errors.name ? 'character-name-error' : undefined}
                />
                {errors.name && (
                  <p id="character-name-error" className="mt-1.5 text-sm text-error-dark">{errors.name}</p>
                )}
              </div>
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor="character-desc" className={FIELD_LABEL}>소개</label>
                  <span className="text-xs tabular-nums text-ink-faint">
                    {formData.description.length}/{CHARACTER_DESCRIPTION_MAX_LENGTH}
                  </span>
                </div>
                <textarea
                  id="character-desc"
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  maxLength={CHARACTER_DESCRIPTION_MAX_LENGTH}
                  rows={3}
                  disabled={isDisabled}
                  className={TEXTAREA}
                />
                {errors.description && <p className="mt-1.5 text-sm text-error-dark">{errors.description}</p>}
              </div>
            </div>
          </div>
        </section>

        <section className={PAPER_CARD} aria-labelledby="character-colors">
          <h2 id="character-colors" className={FIELD_LABEL}>색</h2>
          <div className="mt-1 grid gap-2 lg:grid-cols-3 lg:gap-3">
            {COLOR_FIELDS.map((f) => {
              const value = m[f.key] || f.fallback
              const open = openColor === f.key
              return (
                <button
                  key={f.key}
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenColor(open ? null : f.key)}
                  disabled={isDisabled}
                  className={cn(
                    'flex h-14 min-w-0 items-center gap-2.5 rounded-[14px] border-[1.5px] px-2.5 text-left transition-[border-color,transform] duration-[80ms] ease-press active:translate-y-px sm:px-3',
                    open ? 'border-outline bg-paper-sunk' : 'border-line bg-card hover:border-ink-faint'
                  )}
                >
                  <span className="size-8 shrink-0 rounded-full border-[1.5px] border-outline" style={{ backgroundColor: value }} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-ink">{f.label}</span>
                    <span className="block truncate font-mono text-[11px] uppercase text-ink-faint">{value}</span>
                  </span>
                </button>
              )
            })}
          </div>
          {openField && (
            <div className="mt-3 animate-paper-in rounded-[14px] border border-line bg-paper-sunk p-3 sm:p-4">
              <ColorPicker
                value={m[openField.key] || openField.fallback}
                onChange={(color: string) => {
                  updateMetadata(openField.key, color)
                  addRecentColor(color)
                }}
                disabled={isDisabled}
                presetColors={openField.presets}
                showRecentColors
              />
            </div>
          )}
        </section>

        <details className={cn(PAPER_CARD, 'group')} open={hasDetails || undefined}>
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
            자세히
            <span aria-hidden="true" className="text-ink-faint group-open:hidden">+</span>
            <span aria-hidden="true" className="hidden text-ink-faint group-open:inline">−</span>
          </summary>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <TextField id="c-en" label="영문 이름" value={m.englishName || ''} onChange={(v) => updateMetadata('englishName', v)} disabled={isDisabled} />
            <TextField id="c-line" label="한마디" value={m.catchphrase || ''} onChange={(v) => updateMetadata('catchphrase', v)} disabled={isDisabled} />
            <div className="grid grid-cols-3 gap-3 sm:col-span-2">
              <TextField id="c-age" label="나이" value={m.age || ''} onChange={(v) => updateMetadata('age', v)} disabled={isDisabled} />
              <TextField id="c-height" label="키" value={m.height || ''} onChange={(v) => updateMetadata('height', v)} disabled={isDisabled} />
              <TextField id="c-weight" label="몸무게" value={m.weight || ''} onChange={(v) => updateMetadata('weight', v)} disabled={isDisabled} />
            </div>
            <TextField id="c-birthday" label="생일" type="date" value={m.birthday || ''} onChange={(v) => updateMetadata('birthday', v)} disabled={isDisabled} />
            <div className="sm:col-span-2">
              <label htmlFor="c-features" className={FIELD_LABEL}>특징</label>
              <TagInput id="c-features" value={m.features || []} onChange={(t) => updateMetadata('features', t)} maxTags={10} disabled={isDisabled} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="c-tags" className={FIELD_LABEL}>키워드</label>
              <TagInput id="c-tags" value={m.tags || []} onChange={(t) => updateMetadata('tags', t)} maxTags={15} prefix="#" disabled={isDisabled} />
            </div>
          </div>
        </details>

        {validationError && (
          <p role="alert" className="rounded-[14px] bg-error-light px-4 py-3 text-sm font-semibold text-error-dark">
            {validationError}
          </p>
        )}

        <div className="flex items-center gap-2 pt-2">
          {isEditMode && onDelete && (
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowDeleteConfirm(true)} disabled={isDisabled} aria-label="지우기" className="text-error-dark">
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          )}
          {isEditMode && onDuplicate && (
            <Button type="button" variant="ghost" size="sm" onClick={handleDuplicate} disabled={isDisabled} aria-label="복제">
              <Copy className="size-4" aria-hidden="true" />
            </Button>
          )}
          <div className="ml-auto flex gap-2">
            <Button asChild variant="outline">
              <Link href="/my/characters" onClick={handleBack}>취소</Link>
            </Button>
            <Button type="submit" disabled={isDisabled || !formData.name.trim()} isLoading={isSaving}>
              {isEditMode ? '저장' : '추가'}
            </Button>
          </div>
        </div>
      </form>

      {character && (
        <ConfirmDialog
          isOpen={showDeleteConfirm}
          title="자캐를 지울까요?"
          detail={character.name}
          confirmLabel="지우기"
          danger
          isLoading={isDeleting}
          onConfirm={() => void handleDelete()}
          onClose={() => setShowDeleteConfirm(false)}
        />
      )}
    </div>
  )
}

function TextField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  disabled,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  disabled?: boolean
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={FIELD_LABEL}>{label}</label>
      <Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
    </div>
  )
}

export default CharacterEditForm
