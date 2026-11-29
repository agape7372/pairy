'use client'

import { Suspense, useState, type ReactNode } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { FileUp, X } from 'lucide-react'
import { Button, Chip, EmptyState, Input, PairDots, useToast } from '@/components/ui'
import {
  RESOURCE_CATEGORIES,
  CATEGORY_TAGS,
  LICENSE_INFO,
  checkResourceUrl,
  type ResourceCategory,
  type LicenseType,
} from '@/types/resources'
import { saveResourcePost, MAX_INLINE_FILE_KB, type ResourceFileMeta } from '@/lib/utils/resourceStorage'
import { createResource, MAX_RESOURCE_FILE_MB } from '@/hooks/useResources'
import { useUser } from '@/hooks/useUser'
import { IS_DEMO_MODE } from '@/lib/supabase/client'
import { StepShell } from '@/components/upload/StepShell'
import { PageHeader, pageColumn } from '@/components/ui/page-header'
import { Dropzone } from '@/components/upload/Dropzone'
import { Field, SummaryRow, textareaClass } from '@/components/upload/Field'
import { readAsDataUrl, shrinkImage } from '@/components/upload/shrinkImage'

const CATEGORY_KEYS = Object.keys(RESOURCE_CATEGORIES) as ResourceCategory[]
const LICENSE_KEYS = Object.keys(LICENSE_INFO) as LicenseType[]
const STEPS = ['종류 · 파일', '정보 · 이용 범위', '확인']
/** 링크 종류는 파일 칸이 없다 */
const LINK_STEPS = ['종류 · 주소', ...STEPS.slice(1)]
/** 브라우저 모드는 작은 파일만 그대로 담는다 */
const FILE_LIMIT_MB = IS_DEMO_MODE ? MAX_INLINE_FILE_KB / 1024 : MAX_RESOURCE_FILE_MB

function formatSize(kb: number) {
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)}MB` : `${Math.max(kb, 1)}KB`
}

function PageHead({ children }: { children: ReactNode }) {
  return (
    <div>
      <PageHeader title="자료 올리기" width="mid" />
      <div className={`${pageColumn('mid')} pb-12 pt-6 md:pb-16 md:pt-8`}>{children}</div>
    </div>
  )
}

function NewResourceForm() {
  const router = useRouter()
  const toast = useToast()
  const searchParams = useSearchParams()
  const { user, isLoading: isUserLoading } = useUser()

  const presetCategory = searchParams.get('category') as ResourceCategory | null
  const [category, setCategory] = useState<ResourceCategory | null>(
    presetCategory && CATEGORY_KEYS.includes(presetCategory) ? presetCategory : null
  )
  const [step, setStep] = useState(0)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [thumbnail, setThumbnail] = useState<string | null>(null)
  const [file, setFile] = useState<ResourceFileMeta | null>(null)
  const [rawFile, setRawFile] = useState<File | null>(null) // 서버 저장용 원본
  const [externalUrl, setExternalUrl] = useState('')
  const [license, setLicense] = useState<LicenseType>('free')
  const [price, setPrice] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const [thumbError, setThumbError] = useState<string | null>(null)

  const mode = category ? RESOURCE_CATEGORIES[category].uploadMode : null
  const isMedia = mode === 'media'
  const isLink = mode === 'link'
  const availableTags = category ? CATEGORY_TAGS[category] : []
  const licenseKeys = isLink ? LICENSE_KEYS.filter((k) => k !== 'paid') : LICENSE_KEYS

  const trimmedUrl = externalUrl.trim()
  const urlCheck = trimmedUrl === '' ? 'ok' : checkResourceUrl(trimmedUrl)
  const urlValid = urlCheck === 'ok'
  const hasFilePayload = IS_DEMO_MODE ? Boolean(file?.dataUrl) : Boolean(rawFile)
  // 링크 종류는 주소가 있어야 한다(그림만으로는 안 된다)
  const hasDeliverable = isLink ? Boolean(trimmedUrl) : Boolean((isMedia && thumbnail) || hasFilePayload || trimmedUrl)
  const priceValue = Number(price)

  const handleCategory = (next: ResourceCategory) => {
    if (next === category) return
    setCategory(next)
    setSelectedTags([])
    setFileError(null)
    const nextMode = RESOURCE_CATEGORIES[next].uploadMode
    if (nextMode === 'file') setThumbnail(null)
    if (nextMode === 'link') {
      clearFile()
      if (license === 'paid') setLicense('free')
    }
  }

  const handleThumbnail = async (f: File) => {
    setThumbError(null)
    if (!f.type.startsWith('image/')) {
      setThumbError('그림 파일만 올릴 수 있어요.')
      return
    }
    try {
      setThumbnail(await shrinkImage(await readAsDataUrl(f), 1600))
    } catch {
      setThumbError('그림을 읽지 못했어요.')
    }
  }

  const handleFile = async (f: File) => {
    setFileError(null)
    const sizeKB = Math.round(f.size / 1024)
    if (sizeKB > FILE_LIMIT_MB * 1024) {
      setFileError(`${FILE_LIMIT_MB}MB까지 올릴 수 있어요. 큰 파일은 링크로 올려 주세요.`)
      return
    }
    const meta: ResourceFileMeta = { name: f.name, sizeKB }
    if (IS_DEMO_MODE) {
      try {
        meta.dataUrl = await readAsDataUrl(f)
      } catch {
        setFileError('파일을 읽지 못했어요.')
        return
      }
    } else {
      setRawFile(f)
    }
    setFile(meta)
  }

  const clearFile = () => {
    setFile(null)
    setRawFile(null)
    setFileError(null)
  }

  const handleSubmit = async () => {
    if (!category || !title.trim() || !hasDeliverable || !urlValid) return
    if (license === 'paid' && !(priceValue > 0)) return
    setIsSaving(true)
    try {
      const common = {
        title: title.trim(),
        description: description.trim(),
        category,
        tags: selectedTags,
        license,
        price: license === 'paid' ? priceValue : undefined,
        externalUrl: trimmedUrl || undefined,
      }
      const result = IS_DEMO_MODE
        ? saveResourcePost({ ...common, thumbnail: thumbnail || undefined, file: file || undefined })
        : await createResource({ ...common, thumbnailDataUrl: thumbnail || undefined, file: rawFile || undefined })

      if (result.success) {
        toast.success('자료를 올렸어요')
        router.push('/templates?tab=resources')
      } else {
        toast.error(result.error || '올리지 못했어요')
      }
    } finally {
      setIsSaving(false)
    }
  }

  if (!IS_DEMO_MODE && (isUserLoading || !user)) {
    return (
      <PageHead>
        {isUserLoading ? (
          <div className="flex justify-center py-16">
            <PairDots />
          </div>
        ) : (
          <EmptyState
            title="로그인이 필요해요"
            actionLabel="로그인"
            actionHref={`/login?redirectTo=${encodeURIComponent('/resources/new')}`}
          />
        )}
      </PageHead>
    )
  }

  let canNext = !isSaving
  if (step === 0) canNext = Boolean(category) && hasDeliverable && urlValid
  else if (step === 1) canNext = title.trim().length > 0 && (license !== 'paid' || priceValue > 0)

  const thumbView = thumbnail ? (
    <div className="space-y-3">
      <div className="mx-auto w-fit max-w-full overflow-hidden rounded-[12px] border-[1.5px] border-line bg-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- 올리기 전 dataURL 미리 보기 */}
        <img src={thumbnail} alt={isLink ? '대표 그림' : '미리 보기 그림'} className="block max-h-[320px] w-auto max-w-full object-contain md:max-h-[520px]" />
      </div>
      {step === 0 && (
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={() => setThumbnail(null)}>
            <X className="size-4" aria-hidden="true" />
            그림 빼기
          </Button>
        </div>
      )}
    </div>
  ) : null

  let preview: ReactNode = null
  let form: ReactNode = null

  if (step === 0) {
    if (isMedia || isLink) {
      preview = thumbView ?? (
        <div className="space-y-2">
          <Dropzone
            label={isLink ? '대표 그림 끌어다 놓기' : '미리 보기 그림 끌어다 놓기'}
            hint="PNG · JPG · WEBP"
            accept="image/*"
            ariaLabel={isLink ? '대표 그림 고르기' : '미리 보기 그림 고르기'}
            onFile={handleThumbnail}
          />
          {thumbError && <p className="px-1 text-[13px] font-semibold text-error-dark">{thumbError}</p>}
        </div>
      )
    }
    form = (
      <>
        <Field label="종류" required>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CATEGORY_KEYS.map((key) => (
              <Chip
                key={key}
                size="sm"
                selected={category === key}
                onClick={() => handleCategory(key)}
                className="w-full justify-center px-2"
              >
                {RESOURCE_CATEGORIES[key].nameKo}
              </Chip>
            ))}
          </div>
        </Field>

        {category && (
          <>
            {!isLink && (
              <Field label="파일">
                {file ? (
                  <div className="flex items-center gap-3 rounded-[16px] border-[1.5px] border-line bg-paper p-3">
                    <FileUp className="size-5 shrink-0 text-ink-soft" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">{file.name}</span>
                    <span className="shrink-0 text-[13px] tabular-nums text-ink-faint">{formatSize(file.sizeKB)}</span>
                    <button
                      type="button"
                      onClick={clearFile}
                      aria-label="파일 제거"
                      className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-soft hover:bg-paper-sunk hover:text-ink"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <Dropzone
                    size="sm"
                    label="파일 끌어다 놓기"
                    hint={`${FILE_LIMIT_MB}MB까지`}
                    ariaLabel="파일 고르기"
                    onFile={handleFile}
                  />
                )}
                {fileError && <p className="mt-2 text-[13px] font-semibold text-error-dark">{fileError}</p>}
              </Field>
            )}

            <Field label={isLink ? '주소' : '배포 링크'} htmlFor="res-url" required={isLink}>
              <Input
                id="res-url"
                type="url"
                inputMode="url"
                value={externalUrl}
                placeholder="https://"
                error={!urlValid}
                onChange={(e) => setExternalUrl(e.target.value)}
              />
              {!urlValid && (
                <p className="mt-2 text-[13px] font-semibold text-error-dark">
                  {urlCheck === 'shortener' ? '줄인 주소는 쓸 수 없어요.' : 'http:// 또는 https:// 링크만 돼요.'}
                </p>
              )}
            </Field>
          </>
        )}
      </>
    )
  }

  if (step === 1) {
    preview = thumbView
    form = (
      <>
        <Field label="이름" htmlFor="res-title" required>
          <Input id="res-title" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="설명" htmlFor="res-desc">
          <textarea
            id="res-desc"
            value={description}
            rows={4}
            maxLength={500}
            onChange={(e) => setDescription(e.target.value)}
            className={textareaClass}
          />
        </Field>
        <Field label="꼬리표">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {availableTags.map((tag) => (
              <Chip
                key={tag}
                size="sm"
                className="w-full justify-center px-2"
                selected={selectedTags.includes(tag)}
                onClick={() =>
                  setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
                }
              >
                {tag}
              </Chip>
            ))}
          </div>
        </Field>
        <Field label="이용 범위">
          <div className={isLink ? 'grid grid-cols-3 gap-2' : 'grid grid-cols-2 gap-2'}>
            {licenseKeys.map((key) => (
              <Chip key={key} selected={license === key} onClick={() => setLicense(key)} className="w-full justify-center">
                {LICENSE_INFO[key].name}
              </Chip>
            ))}
          </div>
          {license === 'paid' && (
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
      </>
    )
  }

  if (step === 2 && category) {
    preview = thumbView
    let linkHost = ''
    try {
      linkHost = trimmedUrl ? new URL(trimmedUrl).host : ''
    } catch {
      linkHost = trimmedUrl
    }
    form = (
      <>
        <dl>
          <SummaryRow label="종류">{RESOURCE_CATEGORIES[category].nameKo}</SummaryRow>
          <SummaryRow label="이름">{title.trim()}</SummaryRow>
          {(isMedia || isLink) && (
            <SummaryRow label={isLink ? '대표 그림' : '미리 보기 그림'}>{thumbnail ? '있음' : '없음'}</SummaryRow>
          )}
          {!isLink && <SummaryRow label="파일">{file ? file.name : '없음'}</SummaryRow>}
          <SummaryRow label={isLink ? '주소' : '배포 링크'}>{linkHost || '없음'}</SummaryRow>
          <SummaryRow label="꼬리표">{selectedTags.length ? selectedTags.join(' · ') : '없음'}</SummaryRow>
          <SummaryRow label="이용 범위">
            {LICENSE_INFO[license].name}
            {license === 'paid' && ` · ${priceValue.toLocaleString('ko-KR')}원`}
          </SummaryRow>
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
      title="자료 올리기"
      steps={isLink ? LINK_STEPS : STEPS}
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
          <Button
            onClick={step === 2 ? handleSubmit : () => setStep((s) => s + 1)}
            disabled={!canNext}
            isLoading={step === 2 && isSaving}
          >
            {step === 2 ? '올리기' : '다음'}
          </Button>
        </>
      }
    >
      {form}
    </StepShell>
  )
}

export default function NewResourcePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <PairDots />
        </div>
      }
    >
      <NewResourceForm />
    </Suspense>
  )
}
