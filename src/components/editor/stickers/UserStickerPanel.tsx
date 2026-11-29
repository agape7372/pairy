'use client'

/**
 * Sprint 34: 유저 스티커 패널
 *
 * UX 특징:
 * - 스켈레톤 로딩
 * - 드래그 앤 드롭 업로드
 * - 업로드 진행률 표시
 * - 부드러운 애니메이션
 * - 키보드 접근성 (A11y)
 * - 에러 상태 시각적 피드백
 */

import React, { useCallback, useRef, useState, memo, useMemo } from 'react'
import {
  Plus,
  X,
  FolderHeart,
  AlertCircle,
  CheckCircle,
  Upload,
  ImageIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { PairDots } from '@/components/ui/pair-dots'
import { Skeleton } from '@/components/ui/skeleton'
import { useUserStickers, type UploadStatus } from '@/hooks/useUserStickers'
import {
  type UserSticker,
  type Sticker,
  userStickerToSticker,
  USER_STICKER_LIMITS,
} from '@/types/sticker'
import { formatFileSize } from '@/lib/utils/imageCompressor'

// ============================================
// 타입 정의
// ============================================

interface UserStickerPanelProps {
  /** 스티커 클릭 시 콜백 */
  onAddToCanvas: (sticker: Sticker) => void
  /** 프리미엄 유저 여부 */
  isPremium?: boolean
}

// ============================================
// 서브 컴포넌트: 스켈레톤 로더
// ============================================

const StickerSkeleton = memo(function StickerSkeleton() {
  return (
    <div className="grid grid-cols-4 gap-2">
      {Array.from({ length: 8 }).map((_, i) => (
        <Skeleton
          key={i}
          variant="rounded"
          className="aspect-square"
          style={{ animationDelay: `${i * 50}ms` }}
        />
      ))}
    </div>
  )
})

// ============================================
// 서브 컴포넌트: 업로드 영역
// ============================================

interface UploadZoneProps {
  onUpload: (file: File) => void
  disabled: boolean
  uploadStatus: UploadStatus
  uploadProgress: number
  remainingSlots: number
  maxSlots: number
  currentCount: number
  totalSize: number
}

const UploadZone = memo(function UploadZone({
  onUpload,
  disabled,
  uploadStatus,
  uploadProgress,
  remainingSlots,
  maxSlots,
  currentCount,
  totalSize,
}: UploadZoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)

  // 파일 선택 핸들러
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        onUpload(file)
      }
      // 입력 초기화
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    },
    [onUpload]
  )

  // 드래그 앤 드롭 핸들러
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) {
      setIsDragging(true)
    }
  }, [disabled])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)

      if (disabled) return

      // 형식 · 크기 검사와 안내는 onUpload(서비스 validateFile) 한 곳에서
      const file = e.dataTransfer.files[0]
      if (file) onUpload(file)
    },
    [disabled, onUpload]
  )

  // 키보드 접근성
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
        e.preventDefault()
        fileInputRef.current?.click()
      }
    },
    [disabled]
  )

  // 상태별 아이콘 (useMemo로 최적화)
  const statusIcon = useMemo(() => {
    switch (uploadStatus) {
      case 'validating':
      case 'compressing':
      case 'saving':
        return <PairDots size="sm" label="올리는 중" />
      case 'success':
        return <CheckCircle className="w-5 h-5 text-success" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-error-dark" />
      default:
        return <Plus className="w-5 h-5" />
    }
  }, [uploadStatus])

  // 상태별 텍스트
  const statusText = useMemo(() => {
    switch (uploadStatus) {
      case 'validating':
        return '파일 확인 중'
      case 'compressing':
        return '그림 줄이는 중'
      case 'saving':
        return '저장 중'
      case 'success':
        return '올렸어요'
      case 'error':
        return '올리지 못했어요'
      default:
        return disabled ? '자리가 없어요' : '스티커 추가'
    }
  }, [uploadStatus, disabled])

  const isUploading = ['validating', 'compressing', 'saving'].includes(uploadStatus)

  return (
    <div className="space-y-2">
      {/* 파일 입력 (숨김) */}
      <input
        ref={fileInputRef}
        type="file"
        accept={USER_STICKER_LIMITS.ALLOWED_MIME_TYPES.join(',')}
        onChange={handleFileChange}
        className="hidden"
        aria-label="스티커 그림 올리기"
        disabled={disabled || isUploading}
      />

      {/* 업로드 버튼 / 드롭존 */}
      <div
        role="button"
        tabIndex={disabled || isUploading ? -1 : 0}
        onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed transition-colors duration-200',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-outline focus-visible:ring-offset-2',
          isDragging && 'border-outline bg-paper-sunk',
          disabled
            ? 'border-line bg-paper-sunk text-ink-faint cursor-not-allowed'
            : isUploading
            ? 'border-outline bg-paper-sunk text-ink cursor-wait'
            : 'border-line bg-card text-ink hover:border-outline hover:bg-paper-sunk cursor-pointer'
        )}
        aria-disabled={disabled || isUploading}
        aria-busy={isUploading}
      >
        {statusIcon}
        <span className="text-sm font-medium">{statusText}</span>

        {/* 진행률 바 */}
        {isUploading && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-line rounded-b-lg overflow-hidden">
            <div
              className="h-full bg-sticker-pink transition-[width] duration-300 ease-out"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* 용량 정보 */}
      <div className="flex items-center justify-between text-xs text-ink-soft">
        <span>
          {currentCount}/{maxSlots}개
          {remainingSlots <= 5 && remainingSlots > 0 && (
            <span className="text-ink-soft ml-1">({remainingSlots}개 남음)</span>
          )}
        </span>
        <span>{formatFileSize(totalSize)}</span>
      </div>
    </div>
  )
})

// ============================================
// 서브 컴포넌트: 스티커 아이템
// ============================================

interface StickerItemProps {
  sticker: UserSticker
  onAdd: () => void
  onDelete: () => void
  index: number
}

const StickerItem = memo(function StickerItem({
  sticker,
  onAdd,
  onDelete,
  index,
}: StickerItemProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [imageError, setImageError] = useState(false)

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      setIsDeleting(true)
      // 애니메이션 후 삭제
      setTimeout(() => {
        onDelete()
      }, 150)
    },
    [onDelete]
  )

  return (
    <div
      className={cn(
        'relative group aspect-square',
        'transition-opacity duration-200',
        isDeleting && 'opacity-0'
      )}
      style={{ animationDelay: `${index * 30}ms` }}
    >
      {/* 스티커 버튼 — Delete 는 여기서 받지 않는다(붙인 직후 누르면 캔버스의 스티커가 지워져야 한다. 보관함에서 지우기는 옆 단추) */}
      <button
        type="button"
        onClick={onAdd}
        className={cn(
          'w-full h-full flex items-center justify-center',
          'bg-paper-sunk rounded-xl border border-line overflow-hidden',
          'transition-[border-color,box-shadow,transform] duration-200',
          'hover:bg-paper-sunk hover:border-outline hover:shadow-sm',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-outline focus-visible:ring-offset-1',
          'active:scale-95'
        )}
        title={`${sticker.name} 추가`}
        aria-label={`${sticker.name} 스티커를 캔버스에 추가`}
      >
        {imageError ? (
          <ImageIcon className="w-8 h-8 text-ink-faint" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- 브라우저에 저장한 스티커(data URL)
          <img
            src={sticker.thumbnailUrl || sticker.imageUrl}
            alt={sticker.name}
            className="w-full h-full object-contain p-1.5"
            loading="lazy"
            onError={() => setImageError(true)}
          />
        )}
      </button>

      {/* 삭제 버튼 */}
      <button
        type="button"
        onClick={handleDelete}
        className={cn(
          'absolute -top-1.5 -right-1.5 w-6 h-6',
          "before:absolute before:-inset-2.5 before:content-['']",
          'bg-card text-ink border-[1.5px] border-outline rounded-full',
          'flex items-center justify-center',
          'transition-colors duration-150',
          'hover:bg-paper-sunk',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-outline focus-visible:ring-offset-1'
        )}
        title="지우기"
        aria-label={`${sticker.name} 스티커 지우기`}
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* 사용 횟수 배지 */}
      {sticker.useCount > 0 && (
        <div className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-[rgb(46_34_38/0.7)] text-paper text-[10px] rounded-full">
          {sticker.useCount}
        </div>
      )}
    </div>
  )
})

// ============================================
// 서브 컴포넌트: 빈 상태
// ============================================

interface EmptyStateProps {
  onUploadClick: () => void
}

const EmptyState = memo(function EmptyState({ onUploadClick }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <div className="w-16 h-16 mb-4 rounded-full bg-paper-sunk flex items-center justify-center">
        <FolderHeart className="w-8 h-8 text-ink-soft" />
      </div>
      <p className="text-ink-soft font-medium mb-1">스티커가 없어요</p>
      <p className="text-ink-faint text-sm mb-4">
        PNG, JPG, GIF, WEBP 지원 (최대 {formatFileSize(USER_STICKER_LIMITS.MAX_FILE_SIZE)})
      </p>
      <button
        type="button"
        onClick={onUploadClick}
        className={cn(
          'flex items-center gap-2 px-4 py-2.5 rounded-xl',
          'bg-sticker-pink text-on-sticker font-bold border-[1.5px] border-outline',
          'transition-[box-shadow,transform] duration-200',
          'hover:shadow-sticker-sm',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-outline focus-visible:ring-offset-2',
          'active:scale-95'
        )}
      >
        <Upload className="w-4 h-4" />
        스티커 올리기
      </button>
    </div>
  )
})

// ============================================
// 서브 컴포넌트: 에러 배너
// ============================================

interface ErrorBannerProps {
  message: string
  onDismiss: () => void
}

const ErrorBanner = memo(function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-lg',
        'bg-error-light text-error-dark text-sm',
        'animate-paper-in'
      )}
      role="alert"
    >
      <AlertCircle className="w-4 h-4 flex-shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="p-0.5 rounded hover:bg-card transition-colors"
        aria-label="닫기"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
})

// ============================================
// 메인 컴포넌트
// ============================================

export const UserStickerPanel = memo(function UserStickerPanel({
  onAddToCanvas,
  isPremium = false,
}: UserStickerPanelProps) {
  const {
    stickers,
    isLoading,
    uploadStatus,
    uploadProgress,
    error,
    remainingSlots,
    maxSlots,
    totalSize,
    addSticker,
    deleteSticker,
    recordUsage,
    clearError,
  } = useUserStickers(isPremium)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // 업로드 핸들러
  const handleUpload = useCallback(
    async (file: File) => {
      await addSticker(file)
    },
    [addSticker]
  )

  // 스티커 추가 핸들러
  const handleAddToCanvas = useCallback(
    (sticker: UserSticker) => {
      onAddToCanvas(userStickerToSticker(sticker))
      recordUsage(sticker.id)
    },
    [onAddToCanvas, recordUsage]
  )

  // 스티커 삭제 핸들러
  const handleDelete = useCallback(
    (id: string) => {
      deleteSticker(id)
    },
    [deleteSticker]
  )

  // 빈 상태에서 업로드 클릭
  const handleEmptyUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  return (
    <div className="space-y-4" role="region" aria-label="내 스티커">
      {/* 숨김 파일 입력 (빈 상태 업로드용) */}
      <input
        ref={fileInputRef}
        type="file"
        accept={USER_STICKER_LIMITS.ALLOWED_MIME_TYPES.join(',')}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleUpload(file)
          e.target.value = ''
        }}
        className="hidden"
      />

      {/* 에러 배너 */}
      {error && <ErrorBanner message={error} onDismiss={clearError} />}

      {/* 업로드 영역 */}
      <UploadZone
        onUpload={handleUpload}
        disabled={remainingSlots <= 0}
        uploadStatus={uploadStatus}
        uploadProgress={uploadProgress}
        remainingSlots={remainingSlots}
        maxSlots={maxSlots}
        currentCount={stickers.length}
        totalSize={totalSize}
      />

      {/* 로딩 상태 */}
      {isLoading && <StickerSkeleton />}

      {/* 스티커 그리드 */}
      {!isLoading && stickers.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {stickers.map((sticker, index) => (
            <StickerItem
              key={sticker.id}
              sticker={sticker}
              onAdd={() => handleAddToCanvas(sticker)}
              onDelete={() => handleDelete(sticker.id)}
              index={index}
            />
          ))}
        </div>
      )}

      {/* 빈 상태 */}
      {!isLoading && stickers.length === 0 && (
        <EmptyState onUploadClick={handleEmptyUploadClick} />
      )}

      {/* 프리미엄 업그레이드 안내 */}
      {!isPremium && stickers.length >= USER_STICKER_LIMITS.FREE_MAX_COUNT * 0.8 && (
        <div className="bg-paper-sunk border-[1.5px] border-line rounded-xl px-4 py-3">
          <p className="text-ink-soft text-sm">
            <span className="font-medium text-ink">프리미엄</span>은{' '}
            {USER_STICKER_LIMITS.PREMIUM_MAX_COUNT}개까지
          </p>
        </div>
      )}
    </div>
  )
})

export default UserStickerPanel
