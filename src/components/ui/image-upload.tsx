'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { AvatarCropModal } from './avatar-crop-modal'
import { PairDots } from './pair-dots'

interface ImageUploadProps {
  value?: string | null
  onChange: (url: string | null) => void
  onUpload: (file: File) => Promise<string | null>
  className?: string
  placeholder?: string
  shape?: 'square' | 'circle'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  /** 업로드 전 크롭·줌·위치조정 모달을 띄운다(프로필/캐릭터 사진용) */
  enableCrop?: boolean
}

export function ImageUpload({
  value,
  onChange,
  onUpload,
  className,
  placeholder = '그림 올리기',
  shape = 'square',
  size = 'md',
  disabled = false,
  enableCrop = false,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)
  // 크롭 대상 원본(objectURL). 설정되면 크롭 모달이 뜬다.
  const [cropState, setCropState] = useState<{ src: string; name: string } | null>(null)

  // 크롭 모달이 닫힐 때 objectURL 해제(메모리 누수 방지)
  useEffect(() => {
    return () => { if (cropState) URL.revokeObjectURL(cropState.src) }
  }, [cropState])

  const sizes = {
    sm: 'w-20 h-20',
    md: 'w-32 h-32',
    lg: 'w-40 h-40',
  }

  const handleFile = useCallback(async (file: File) => {
    setError(null)
    setIsUploading(true)

    try {
      const url = await onUpload(file)
      if (url) {
        onChange(url)
      } else {
        setError('올리지 못했어요. 다시 시도해 주세요')
      }
    } catch (err) {
      // 원인 문구는 콘솔에만
      console.error('[ImageUpload] upload error:', err)
      setError('올리지 못했어요. 다시 시도해 주세요')
    } finally {
      setIsUploading(false)
    }
  }, [onUpload, onChange])

  // 파일 선택 → 크롭 활성 시 모달, 아니면 바로 업로드
  const acceptFile = useCallback((file: File) => {
    if (enableCrop) {
      setError(null)
      setCropState({ src: URL.createObjectURL(file), name: file.name })
    } else {
      handleFile(file)
    }
  }, [enableCrop, handleFile])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      acceptFile(file)
    }
    // 같은 파일 재선택 허용
    e.target.value = ''
  }

  const handleCropped = useCallback((file: File) => {
    setCropState((prev) => {
      if (prev) URL.revokeObjectURL(prev.src)
      return null
    })
    handleFile(file)
  }, [handleFile])

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (disabled) return

    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith('image/')) {
      acceptFile(file)
    } else {
      setError('그림 파일만 올릴 수 있어요')
    }
  }

  const handleRemove = () => onChange(null)

  const round = shape === 'circle' ? 'rounded-full' : 'rounded-[14px]'
  const busy = disabled || isUploading

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={handleInputChange}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        disabled={busy}
      />

      <div className={cn(sizes[size], 'relative')}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          disabled={busy}
          aria-label={value ? `${placeholder} · 바꾸기` : placeholder}
          aria-busy={isUploading || undefined}
          className={cn(
            'flex size-full items-center justify-center overflow-hidden border-[1.5px] transition-[border-color,background-color] duration-150',
            round,
            value
              ? 'border-line'
              : dragActive
                ? 'border-dashed border-outline bg-paper-sunk'
                : 'border-dashed border-line bg-card hover:border-ink-faint',
            'disabled:cursor-not-allowed disabled:opacity-60'
          )}
        >
          {isUploading ? (
            <span className="flex flex-col items-center gap-2 text-ink-soft">
              <PairDots size="sm" label="올리는 중" />
              <span className="text-xs font-semibold" aria-hidden="true">올리는 중</span>
            </span>
          ) : value ? (
            // eslint-disable-next-line @next/next/no-img-element -- 사용자 그림(외부 주소 · dataURL)
            <img src={value} alt="" className={cn('size-full object-cover', round)} />
          ) : (
            <span className="flex flex-col items-center gap-1 text-ink-soft">
              {size === 'sm' ? (
                <ImageIcon className="size-5" aria-hidden="true" />
              ) : (
                <>
                  <Upload className="size-6" aria-hidden="true" />
                  <span className="px-2 text-center text-xs font-semibold">{placeholder}</span>
                </>
              )}
            </span>
          )}
        </button>

        {value && !disabled && !isUploading && (
          // 누름 칸 44px · 보이는 동그라미 28px
          <button
            type="button"
            onClick={handleRemove}
            aria-label="그림 지우기"
            className="group/rm absolute -right-3.5 -top-3.5 flex size-11 items-center justify-center rounded-full"
          >
            <span className="flex size-7 items-center justify-center rounded-full border-[1.5px] border-outline bg-card text-ink shadow-paper transition-colors group-hover/rm:bg-paper-sunk">
              <X className="size-4" aria-hidden="true" />
            </span>
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-1 text-xs font-semibold text-error-dark">
          {error}
        </p>
      )}

      {cropState && (
        <AvatarCropModal
          imageSrc={cropState.src}
          fileName={cropState.name}
          cropShape={shape === 'circle' ? 'round' : 'rect'}
          onCancel={() => setCropState((prev) => {
            if (prev) URL.revokeObjectURL(prev.src)
            return null
          })}
          onCropped={handleCropped}
        />
      )}
    </div>
  )
}
