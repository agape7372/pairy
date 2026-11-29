'use client'

import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize,
} from 'lucide-react'
import { Button, PairDots, useToast } from '@/components/ui'
import { cn } from '@/lib/utils/cn'
import { useCanvasEditorStore } from '@/stores/canvasEditorStore'
import EditorSidebar, { type EditorAssetContext } from './EditorSidebar'
import KeyboardShortcutsModal from './KeyboardShortcutsModal'
import { EditorTopBar, iconButton } from './EditorTopBar'
import { ExportModal, type ExportFormat } from './ExportModal'
import { exportPolicy, remainingExports, drawWatermark } from './exportPolicy'
import { UpgradeModal } from '@/components/premium/UpgradeModal'
import { useSubscriptionStore } from '@/stores/subscriptionStore'
import { CollabOverlay } from './CollabOverlay'
import { ContextMenu, useContextMenu, createContextMenuItems } from './ContextMenu'
// 협업 확장 컴포넌트
import {
  ParticipantAvatars,
  ConnectionBanner,
  InviteShareModal,
  ZoneSelector,
} from '@/components/editor/collab'
import { useCollabSession } from '@/hooks/useCollabSession'
import { createClient, IS_DEMO_MODE } from '@/lib/supabase/client'
import { CollabProvider, useCollabOptional } from '@/lib/collab'
import type { CollabUser } from '@/lib/collab/types'
import { useUser } from '@/hooks/useUser'
import { useGuestIdentity } from '@/lib/auth/guest'
import { ensureSession } from '@/lib/auth/session'
import { useReducedMotion, useAnnounce } from '@/hooks/useAccessibility'
import type Konva from 'konva'
import type { TemplateConfig, TemplateRendererRef } from '@/types/template'
import { DEFAULT_SLOT_TRANSFORM } from '@/types/template'
import { getSlotPanRange, nudgeSlotPosition } from '@/hooks/useKonvaImage'
import type { Json } from '@/types/database.types'
import {
  safeGetAutoSaveData,
  safeSetAutoSaveData,
  safeRemoveAutoSaveData,
  collectEditorImageSources,
  extractTemplateEdits,
  loadImage,
  makeImageDataDurable,
  makeTemplateEditsDurable,
  mergeTemplateEdits,
  parseWorkEditorData,
  calculateFitZoom as calculateFitZoomUtil,
  formatTimeAgo as formatTimeAgoUtil,
  sanitizeFilename as sanitizeFilenameUtil,
  clamp,
  getStorageErrorMessage,
  type AutoSaveData,
} from '@/lib/utils/editorUtils'
import {
  isCustomTemplateId,
  getCustomTemplateById,
  convertToTemplateConfig,
  convertDatabaseTemplateToConfig,
} from '@/lib/utils/customTemplateStorage'
import {
  IMAGE_COMPRESSION_CONFIG,
  isSupportedImageType,
  processImageFile,
} from '@/lib/utils/imageCompressor'
import {
  deleteEditorImage,
  uploadEditorImage,
} from '@/lib/supabase/storage'
import {
  localDraftKey,
  workSourceTemplateId,
  workTemplateRef,
} from '@/lib/works'

interface ExportOption {
  format: ExportFormat
  label: string
  quality?: number
}

const exportFormats: ExportOption[] = [
  { format: 'png', label: 'PNG (무손실)' },
  { format: 'jpg', label: 'JPG (고압축)', quality: 0.92 },
  { format: 'webp', label: 'WebP (최적화)', quality: 0.9 },
]

// react-konva는 SSR과 호환되지 않으므로 동적 import
const TemplateRenderer = dynamic(() => import('./TemplateRenderer'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center">
      <PairDots label="캔버스 불러오는 중" />
    </div>
  ),
})

// ============================================
// Props
// ============================================

interface CanvasEditorProps {
  templateId: string
  initialTitle?: string
  sessionId?: string // Sprint 32: 협업 세션 ID
  workId?: string
  draftId?: string
  startCollab?: boolean
}

interface CanvasEditorContentProps extends CanvasEditorProps {
  collabUser?: CollabUser
}

// ============================================
// 메인 컴포넌트
// ============================================

// 배포 경로 프리픽스 — Vercel 이전(DL-0001)으로 기본 '' (@/lib/constants 와 동일 규칙)
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || ''
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// 사용자 색상 생성
function generateUserColor(userId: string): string {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD']
  let hash = 0
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash) + userId.charCodeAt(i)
  }
  return colors[Math.abs(hash) % colors.length]
}

function waitForCanvasPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })
}

export default function CanvasEditor({
  templateId,
  initialTitle,
  sessionId,
  workId,
  draftId,
  startCollab,
}: CanvasEditorProps) {
  // 사용자 정보 가져오기
  const { user, profile, displayName, isLoading: isUserLoading } = useUser()
  // 브라우저 모드: 로그인이 없으니 탭마다 손님 신원으로 같이 채운다(하이드레이션 동안은 null).
  const guest = useGuestIdentity()

  // 협업 사용자 정보 생성 (익명 계정도 user 라 그대로 탄다)
  const userId = user?.id
  const avatarUrl = profile?.avatar_url || undefined
  const collabUser = useMemo<CollabUser | undefined>(() => {
    if (userId) {
      return {
        id: userId,
        name: displayName,
        color: generateUserColor(userId),
        avatar: avatarUrl,
      }
    }
    return IS_DEMO_MODE && guest ? guest : undefined
  }, [userId, displayName, avatarUrl, guest])

  // 서버 설정이 있는데 세션이 없으면(틀 카드 · 링크로 바로 들어옴) 둘러보기 계정부터 만든다.
  const [sessionTried, setSessionTried] = useState(false)
  useEffect(() => {
    if (IS_DEMO_MODE || isUserLoading || userId || sessionTried) return
    void ensureSession().finally(() => setSessionTried(true))
  }, [isUserLoading, userId, sessionTried])

  // user · 손님이 정해지기 전엔 본체를 그리지 않는다. 그린 뒤에 user 가 생기면 아래 CollabProvider
  // 트리로 바뀌며 에디터가 재마운트돼 미저장 편집이 날아간다. 서버 렌더도 여기서 멈춰 하이드레이션이 맞는다.
  if (
    isUserLoading ||
    (IS_DEMO_MODE ? !guest : !userId && !sessionTried)
  ) {
    return (
      <div className="flex h-dvh items-center justify-center bg-paper">
        <PairDots size="lg" />
      </div>
    )
  }

  // 로그인 사용자는 세션 생성 전부터 같은 Provider 트리를 유지한다.
  // 협업 시작 시 전체 페이지를 다시 로드해 미저장 편집을 잃는 일을 막는다.
  if (collabUser) {
    return (
      <CollabProvider
        sessionId={sessionId}
        user={collabUser}
        autoConnect={false}
      >
        <CanvasEditorContent
          templateId={templateId}
          initialTitle={initialTitle}
          sessionId={sessionId}
          workId={workId}
          draftId={draftId}
          startCollab={startCollab}
          collabUser={collabUser}
        />
      </CollabProvider>
    )
  }

  // 일반 모드 (협업 없음)
  return (
    <CanvasEditorContent
      templateId={templateId}
      initialTitle={initialTitle}
      sessionId={sessionId}
      workId={workId}
      draftId={draftId}
      startCollab={startCollab}
      collabUser={collabUser}
    />
  )
}

// ============================================
// 에디터 컨텐츠 (CollabProvider 내부에서 사용)
// ============================================

function CanvasEditorContent({
  templateId,
  initialTitle,
  sessionId,
  workId,
  draftId,
  startCollab,
  collabUser,
}: CanvasEditorContentProps) {
  const rendererRef = useRef<TemplateRendererRef>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // 협업 상태 (CollabProvider 내부에서만 사용 가능)
  const collab = useCollabOptional()
  const collabIsConnected = collab?.isConnected ?? false
  const connectCollab = collab?.connect
  const disconnectCollab = collab?.disconnect
  const updateCollabSelection = collab?.updateSelection
  const updateCollabCursor = collab?.updateCursor
  const collabConnectionStartedRef = useRef<string | null>(null)

  // Store
  const {
    templateConfig,
    isLoading,
    error,
    formData,
    images,
    colors,
    slotTransforms,
    selectedSlotId,
    selectedTextId,
    selectedStickerId, // Sprint 31
    zoom,
    isDirty,
    historyIndex,
    historyLength,
    hasPendingHistory,
    documentGeneration,
    loadTemplate,
    loadEditorData,
    setLoading,
    setError,
    selectSlot,
    selectText,
    selectSticker, // Sprint 31
    updateStickerTransform, // Sprint 31
    setZoom,
    undo,
    redo,
    markDirty,
    markSaved,
    restoreEditorData,
    updateSlotTransform,
    removeImage,
    updateImage,
    updateFormField,
    replaceAssetUrls,
    removeSticker,
    addSticker,
    toggleFlipX,
    toggleFlipY,
    resetSlotTransform,
    clearTextEffects,
  } = useCanvasEditorStore(
    useShallow((state) => ({
      templateConfig: state.templateConfig,
      isLoading: state.isLoading,
      error: state.error,
      formData: state.formData,
      images: state.images,
      colors: state.colors,
      slotTransforms: state.slotTransforms,
      selectedSlotId: state.selectedSlotId,
      selectedTextId: state.selectedTextId,
      selectedStickerId: state.selectedStickerId,
      zoom: state.zoom,
      isDirty: state.isDirty,
      historyIndex: state.historyIndex,
      historyLength: state.history.length,
      hasPendingHistory: state.hasPendingHistory,
      documentGeneration: state.documentGeneration,
      loadTemplate: state.loadTemplate,
      loadEditorData: state.loadEditorData,
      setLoading: state.setLoading,
      setError: state.setError,
      selectSlot: state.selectSlot,
      selectText: state.selectText,
      selectSticker: state.selectSticker,
      updateStickerTransform: state.updateStickerTransform,
      setZoom: state.setZoom,
      undo: state.undo,
      redo: state.redo,
      markDirty: state.markDirty,
      markSaved: state.markSaved,
      restoreEditorData: state.restoreEditorData,
      updateSlotTransform: state.updateSlotTransform,
      removeImage: state.removeImage,
      updateImage: state.updateImage,
      updateFormField: state.updateFormField,
      replaceAssetUrls: state.replaceAssetUrls,
      removeSticker: state.removeSticker,
      addSticker: state.addSticker,
      toggleFlipX: state.toggleFlipX,
      toggleFlipY: state.toggleFlipY,
      resetSlotTransform: state.resetSlotTransform,
      clearTextEffects: state.clearTextEffects,
    }))
  )

  const [activeSessionId, setActiveSessionId] = useState(sessionId)

  // Sprint 35+: 실제로 로드된 원본 템플릿과 작품을 기준으로 협업 세션을 만든다.
  const {
    session: collabSession,
    isHost,
    createSession,
  } = useCollabSession({
    templateId: templateConfig?.id || templateId,
    workId,
    sessionId: activeSessionId,
  })

  // H-2 완화: 서버 participants(join RPC 가 auth.uid() 강제 기록) 를
  // 인바운드 allowlist 로 provider 에 전달 — 목록 밖 신원의 업데이트/awareness 폐기
  const participantIds = collabSession?.participants.map((p) => p.userId)
  const participantKey = participantIds?.join(',')
  const collabRealtimeKey = collabSession?.realtimeKey
  const isActiveCollabMember = Boolean(
    collabSession &&
      (collabSession.status === 'waiting' ||
        collabSession.status === 'active') &&
      collabUser &&
      participantIds?.includes(collabUser.id) &&
      collabRealtimeKey
  )
  const collabConnectionKey =
    isActiveCollabMember && activeSessionId
      ? `${activeSessionId}:${collabRealtimeKey}:${participantKey}`
      : null
  useEffect(() => {
    // null은 provider에서 필터 해제를 뜻한다. 세션이 없거나 회수된
    // 상태에는 빈 목록을 넘겨 인바운드를 기본 거부한다.
    collab?.setAllowedUsers(participantIds ?? [])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [participantKey, collab])

  const undoCount = Math.max(
    0,
    historyIndex + (hasPendingHistory ? 1 : 0)
  )
  const redoCount = hasPendingHistory
    ? 0
    : Math.max(0, historyLength - 1 - historyIndex)
  const canUndoNow = undoCount > 0
  const canRedoNow = redoCount > 0

  // Toast
  const toast = useToast()

  // Sprint 34: 접근성 훅
  useReducedMotion()
  const announce = useAnnounce()

  // Local state
  const [title, setTitle] = useState(initialTitle || '새 작품')
  const [isSaving, setIsSaving] = useState(false)
  const [isStartingCollab, setIsStartingCollab] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [showExportModal, setShowExportModal] = useState(false)
  const [showShortcutsModal, setShowShortcutsModal] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png')
  const [exportScale, setExportScale] = useState(2)
  // 등급 정책: 무료 = 워터마크 · 1배 · 월 횟수 / 프리미엄 = 없음 · 고해상도 · 무제한 (정본 TIER_LIMITS)
  const tier = useSubscriptionStore((s) => s.subscription.tier)
  const exportUsage = useSubscriptionStore((s) => s.usage)
  const incrementExports = useSubscriptionStore((s) => s.incrementExports)
  const policy = exportPolicy(tier)
  const effectiveScale = policy.highRes ? exportScale : 1
  const exportsLeft = remainingExports(tier, exportUsage)
  const [upgradeReason, setUpgradeReason] = useState<string | null>(null)
  const [lastAutoSave, setLastAutoSave] = useState<Date | null>(null)
  const [loadedDocumentKey, setLoadedDocumentKey] = useState<string | null>(null)
  const [autoSaveWorkId, setAutoSaveWorkId] = useState<string | null>(
    workId && UUID_RE.test(workId) ? workId : null
  )

  // Sprint 30: 인라인 텍스트 편집
  const [editingTextId, setEditingTextId] = useState<string | null>(null)
  const [editingValue, setEditingValue] = useState('')
  const inlineInputRef = useRef<HTMLTextAreaElement>(null)

  // 협업 확장: 초대 모달
  const [showInviteModal, setShowInviteModal] = useState(false)
  // 영역 선택 패널 — 선택/닫기 후에는 칩으로 접힘 (이전엔 닫을 방법이 없어 항상 떠 있었음)
  const [showZoneSelector, setShowZoneSelector] = useState(true)

  // 핀치 줌 상태
  const lastTouchDistance = useRef<number | null>(null)
  const lastZoom = useRef(zoom)
  const documentKey = workId
    ? `work-${workId}`
    : draftId
      ? `draft-${draftId}`
      : `template-${templateId}`
  const autoSaveDocumentKey = autoSaveWorkId
    ? `work-${autoSaveWorkId}`
    : documentKey
  const autoSaveKey = `pairy-autosave-${
    activeSessionId ? `session-${activeSessionId}` : autoSaveDocumentKey
  }`
  const editorAssetContext = useMemo<EditorAssetContext | undefined>(() => {
    if (IS_DEMO_MODE || !collabUser) return undefined
    return {
      userId: collabUser.id,
      // 작품 생성 전에도 안정적인 draft/session 범위를 사용한다.
      documentId:
        workId ||
        draftId ||
        activeSessionId ||
        templateConfig?.id ||
        templateId,
    }
  }, [
    activeSessionId,
    collabUser,
    draftId,
    templateConfig?.id,
    templateId,
    workId,
  ])
  const handleAssetError = useCallback(
    (assetError: Error) => {
      toast.error(assetError.message)
    },
    [toast]
  )

  // 복구 토스트 중복 방지
  const recoveryToastShown = useRef(false)
  const initialTemplateConfigRef = useRef<TemplateConfig | null>(null)
  const initialTitleRef = useRef(initialTitle || '새 작품')
  const templateLoadGenerationRef = useRef(0)
  const documentRevisionRef = useRef(0)
  const titleRef = useRef(title)
  const saveInFlightRef = useRef(false)
  const autoSaveGenerationRef = useRef(0)
  const autoCollabStartedRef = useRef(false)
  const savedWorkIdRef = useRef<string | null>(
    workId && UUID_RE.test(workId) ? workId : null
  )
  const editorMountedRef = useRef(true)
  const pasteUploadSequenceRef = useRef(0)
  const latestPasteBySlotRef = useRef<Map<string, number>>(new Map())

  // Sprint 33: 컨텍스트 메뉴
  const contextMenu = useContextMenu()

  // 자동 저장 디바운스
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null)
  const inlineFocusTimerRef = useRef<NodeJS.Timeout | null>(null)

  // 터치 줌 디바운싱
  const touchZoomTimerRef = useRef<NodeJS.Timeout | null>(null)
  const pendingZoomRef = useRef<number | null>(null)

  useEffect(() => {
    setActiveSessionId(sessionId)
    collabConnectionStartedRef.current = null
  }, [sessionId])

  // 템플릿과 서버 참가자 allowlist가 모두 준비된 뒤에만 연결한다.
  // 원격 초기 상태가 늦은 loadTemplate에 덮이는 race와 무허용 초기 창을 막는다.
  useEffect(() => {
    if (!collabConnectionKey) {
      if (collabConnectionStartedRef.current || collabIsConnected) {
        disconnectCollab?.()
        collabConnectionStartedRef.current = null
      }
      return
    }

    if (
      !activeSessionId ||
      !collabUser ||
      !templateConfig ||
      loadedDocumentKey !== documentKey ||
      !connectCollab ||
      collabConnectionStartedRef.current === collabConnectionKey
    ) {
      return
    }

    if (collabConnectionStartedRef.current || collabIsConnected) {
      disconnectCollab?.()
    }

    collabConnectionStartedRef.current = collabConnectionKey
    void connectCollab(
      activeSessionId,
      collabUser,
      collabRealtimeKey
    ).catch((error) => {
      console.error('[CanvasEditor] Collaboration connection failed:', error)
      if (collabConnectionStartedRef.current === collabConnectionKey) {
        collabConnectionStartedRef.current = null
      }
    })
  }, [
    activeSessionId,
    collabUser,
    templateConfig,
    loadedDocumentKey,
    documentKey,
    collabConnectionKey,
    collabRealtimeKey,
    connectCollab,
    disconnectCollab,
    collabIsConnected,
  ])

  useEffect(() => {
    return () => {
      disconnectCollab?.()
    }
  }, [disconnectCollab])

  // 저장 응답이 돌아오는 동안 문서가 바뀌었는지 판별한다.
  useEffect(() => {
    return useCanvasEditorStore.subscribe(
      (state) => ({
        templateConfig: state.templateConfig,
        formData: state.formData,
        images: state.images,
        colors: state.colors,
        slotTransforms: state.slotTransforms,
      }),
      () => {
        documentRevisionRef.current += 1
      },
      {
        equalityFn: (a, b) =>
          a.templateConfig === b.templateConfig &&
          a.formData === b.formData &&
          a.images === b.images &&
          a.colors === b.colors &&
          a.slotTransforms === b.slotTransforms,
      }
    )
  }, [])

  useEffect(() => {
    recoveryToastShown.current = false
  }, [autoSaveKey])

  useEffect(() => {
    titleRef.current = title
  }, [title])

  useEffect(() => {
    if (!isDirty && !isSaving) return

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty, isSaving])

  useEffect(() => {
    const pasteUploads = latestPasteBySlotRef.current
    editorMountedRef.current = true
    return () => {
      editorMountedRef.current = false
      pasteUploads.clear()
      if (inlineFocusTimerRef.current) {
        clearTimeout(inlineFocusTimerRef.current)
      }
      if (touchZoomTimerRef.current) {
        clearTimeout(touchZoomTimerRef.current)
      }
    }
  }, [])

  // ============================================
  // 헬퍼 함수 (useEffect보다 먼저 정의)
  // ============================================

  // 시간 포맷 헬퍼 (유틸리티 함수 래핑)
  const formatTimeAgo = useCallback((date: Date): string => {
    return formatTimeAgoUtil(date)
  }, [])

  // 파일명 sanitization 헬퍼 (유틸리티 함수 래핑)
  const sanitizeFilename = useCallback((filename: string): string => {
    return sanitizeFilenameUtil(filename)
  }, [])

  const handleTitleChange = useCallback(
    (nextTitle: string) => {
      if (nextTitle === titleRef.current) return
      titleRef.current = nextTitle
      documentRevisionRef.current += 1
      setTitle(nextTitle)
      markDirty()
    },
    [markDirty]
  )

  const handleEditorExit = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (!isDirty && !isSaving) return
      if (window.confirm('저장하지 않은 내용이 있어요. 나갈까요?')) {
        return
      }
      event.preventDefault()
    },
    [isDirty, isSaving]
  )

  // 슬롯 클릭 핸들러 (모바일에서 사이드바 자동 열기 + 선택 공유)
  const handleSlotClick = useCallback((slotId: string | null) => {
    selectSlot(slotId)
    // 협업 상태 업데이트
    updateCollabSelection?.(slotId, null)
    // 모바일에서 슬롯 선택 시 사이드바 열기
    if (slotId && window.innerWidth < 768) {
      setIsSidebarOpen(true)
    }
  }, [selectSlot, updateCollabSelection])

  // 텍스트 클릭 핸들러 (모바일에서 사이드바 자동 열기 + 선택 공유)
  const handleTextClick = useCallback((textId: string | null) => {
    selectText(textId)
    // 협업 상태 업데이트
    updateCollabSelection?.(null, textId)
    // 모바일에서 텍스트 선택 시 사이드바 열기
    if (textId && window.innerWidth < 768) {
      setIsSidebarOpen(true)
    }
  }, [selectText, updateCollabSelection])

  // Sprint 31: 스티커 클릭 핸들러
  const handleStickerClick = useCallback((stickerId: string | null) => {
    selectSticker(stickerId)
    // 모바일에서 스티커 선택 시 사이드바 열기
    if (stickerId && window.innerWidth < 768) {
      setIsSidebarOpen(true)
    }
  }, [selectSticker])

  // 오른쪽 누름: 누른 자리의 그림 칸 · 글 · 스티커를 Konva 에서 찾아 고르고 그 메뉴를 연다(빈 곳이면 캔버스 메뉴).
  // 렌더러가 각 묶음에 `slot:` `text:` `sticker:` id 를 붙여 둔다.
  const handleCanvasContextMenu = useCallback(
    (e: React.MouseEvent) => {
      const stage = rendererRef.current?.getStage() as Konva.Stage | null | undefined
      let node: Konva.Node | null = null
      if (stage && stage.container().contains(e.target as Node)) {
        stage.setPointersPositions(e.nativeEvent)
        const pos = stage.getPointerPosition()
        node = pos ? stage.getIntersection(pos) : null
      }
      while (node && !/^(slot|text|sticker):/.test(node.id())) node = node.getParent()

      if (!node) {
        contextMenu.open(e, 'canvas', null)
        return
      }
      const [type, ...rest] = node.id().split(':')
      const id = rest.join(':')
      if (type === 'slot') {
        selectSlot(id)
        updateCollabSelection?.(id, null)
      } else if (type === 'text') {
        selectText(id)
        updateCollabSelection?.(null, id)
      } else {
        selectSticker(id)
      }
      contextMenu.open(e, type as 'slot' | 'text' | 'sticker', id)
    },
    [contextMenu, selectSlot, selectText, selectSticker, updateCollabSelection]
  )

  // 협업: 마우스 커서 위치 업데이트 (throttled)
  const lastCursorUpdate = useRef<number>(0)
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (!collabIsConnected || !updateCollabCursor || !containerRef.current) return

    // 50ms마다만 업데이트 (성능 최적화)
    const now = Date.now()
    if (now - lastCursorUpdate.current < 50) return
    lastCursorUpdate.current = now

    const rect = containerRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / zoom
    const y = (e.clientY - rect.top) / zoom
    updateCollabCursor(x, y)
  }, [collabIsConnected, updateCollabCursor, zoom])

  // Sprint 30: 텍스트 더블클릭 핸들러 (인라인 편집)
  const handleTextDoubleClick = useCallback((textId: string) => {
    if (!templateConfig) return
    const textField = templateConfig.layers.texts.find((t) => t.id === textId)
    if (!textField) return

    // 현재 값 또는 기본값으로 편집 시작
    const currentValue =
      useCanvasEditorStore.getState().formData[textField.dataKey] ||
      textField.defaultValue ||
      ''
    setEditingTextId(textId)
    setEditingValue(currentValue)

    // 포커스를 위한 지연
    if (inlineFocusTimerRef.current) clearTimeout(inlineFocusTimerRef.current)
    inlineFocusTimerRef.current = setTimeout(() => {
      inlineInputRef.current?.focus()
      inlineInputRef.current?.select()
      inlineFocusTimerRef.current = null
    }, 10)
  }, [templateConfig])

  // Sprint 30: 인라인 편집 완료 핸들러
  const handleInlineEditComplete = useCallback(() => {
    if (!editingTextId || !templateConfig) return

    const textField = templateConfig.layers.texts.find((t) => t.id === editingTextId)
    if (textField) {
      updateFormField(textField.dataKey, editingValue)
    }

    setEditingTextId(null)
    setEditingValue('')
  }, [editingTextId, editingValue, templateConfig, updateFormField])

  // Sprint 30: 인라인 편집 취소 핸들러
  const handleInlineEditCancel = useCallback(() => {
    setEditingTextId(null)
    setEditingValue('')
  }, [])

  // 템플릿 로드
  useEffect(() => {
    const generation = ++templateLoadGenerationRef.current
    const controller = new AbortController()
    setLoadedDocumentKey(null)

    const commitDocument = (
      config: TemplateConfig,
      nextTitle: string,
      editorData?: unknown,
      nextWorkId?: string
    ) => {
      const parsedDocument =
        editorData === undefined
          ? null
          : parseWorkEditorData(editorData, config, nextTitle)

      if (parsedDocument && !parsedDocument.success) {
        throw new Error(parsedDocument.error)
      }

      if (
        controller.signal.aborted ||
        generation !== templateLoadGenerationRef.current
      ) {
        return
      }

      initialTemplateConfigRef.current = config
      initialTitleRef.current = nextTitle
      titleRef.current = nextTitle

      if (parsedDocument?.data) {
        loadEditorData({
          templateConfig: mergeTemplateEdits(
            config,
            parsedDocument.data.templateEdits
          ),
          formData: parsedDocument.data.formData,
          images: parsedDocument.data.images || {},
          colors: parsedDocument.data.colors,
          slotTransforms: parsedDocument.data.slotTransforms,
        })
        const savedAt = new Date(parsedDocument.data.timestamp)
        // 초기 seed의 epoch sentinel은 실제 저장 시각처럼 노출하지 않는다.
        setLastAutoSave(savedAt.getTime() > 0 ? savedAt : null)
      } else {
        loadTemplate(config)
        setLastAutoSave(null)
      }

      if (nextWorkId) {
        savedWorkIdRef.current = nextWorkId
        setAutoSaveWorkId(nextWorkId)
      } else {
        savedWorkIdRef.current = null
        setAutoSaveWorkId(null)
      }
      setTitle(nextTitle)
      setLoadedDocumentKey(documentKey)
    }

    const fetchTemplateConfig = async (
      requestedTemplateId: string
    ): Promise<{ config: TemplateConfig; title: string }> => {
      // 데모 모드의 커스텀 템플릿은 localStorage에서 읽는다.
      if (isCustomTemplateId(requestedTemplateId)) {
        const customTemplate = getCustomTemplateById(requestedTemplateId)
        if (!customTemplate) {
          throw new Error('틀을 찾지 못했어요')
        }
        return {
          config: convertToTemplateConfig(customTemplate),
          title: customTemplate.title,
        }
      }

      // UUID 템플릿은 Supabase templates가 정본이다.
      if (UUID_RE.test(requestedTemplateId)) {
        const supabase = createClient()
        const { data, error: templateError } = await supabase
          .from('templates')
          .select(
            'id, title, description, preview_url, editor_data, created_at, updated_at'
          )
          .eq('id', requestedTemplateId)
          .maybeSingle()

        if (templateError) throw new Error('틀을 불러오지 못했어요. 다시 시도해 주세요')
        if (!data) throw new Error('틀을 찾지 못했어요')

        return {
          config: convertDatabaseTemplateToConfig(data),
          title: data.title,
        }
      }

      // 번들 템플릿은 public/templates JSON에서 읽는다.
      const response = await fetch(
        `${BASE_PATH}/templates/${encodeURIComponent(requestedTemplateId)}.json`,
        { signal: controller.signal }
      )
      if (!response.ok) {
        throw new Error('틀을 찾지 못했어요')
      }

      // 내장 틀의 id 는 파일 이름이다(catalog 키 · 주소 · 저장본 templateId 가 모두 이 값).
      // JSON 안의 id(예: couple-magazine-v1)가 달라도 파일 이름으로 맞춘다.
      const bundled = (await response.json()) as TemplateConfig
      return {
        config: { ...bundled, id: requestedTemplateId },
        title: '새 작품',
      }
    }

    const fetchDocument = async () => {
      setLoading(true)
      setError(null)

      try {
        if (workId) {
          if (!UUID_RE.test(workId)) {
            throw new Error('작품 주소가 올바르지 않아요')
          }

          const supabase = createClient()
          const {
            data: { user },
            error: authError,
          } = await supabase.auth.getUser()
          if (authError) throw new Error('작품을 불러오지 못했어요. 다시 시도해 주세요')
          if (!user) throw new Error('로그인하면 열 수 있어요')

          const { data: work, error: workError } = await supabase
            .from('works')
            .select('id, template_id, builtin_template, title, editor_data')
            .eq('id', workId)
            .eq('user_id', user.id)
            .maybeSingle()

          if (workError) throw new Error('작품을 불러오지 못했어요. 다시 시도해 주세요')
          if (!work) throw new Error('작품을 찾지 못했어요')
          if (
            controller.signal.aborted ||
            generation !== templateLoadGenerationRef.current
          ) {
            return
          }

          // 내장 틀 작품은 builtin_template, DB 틀 작품은 template_id 로 틀을 찾는다.
          const sourceTemplateId = workSourceTemplateId(work)
          if (!sourceTemplateId) throw new Error('이 작품의 틀을 찾을 수 없어요')
          const source = await fetchTemplateConfig(sourceTemplateId)
          commitDocument(source.config, work.title, work.editor_data, work.id)
          return
        }

        const source = await fetchTemplateConfig(templateId)

        // 내 서랍의 「이 브라우저」 작품을 열면 저장본을 바로 펼친다(복구 제안 토스트 없이).
        const localDraft =
          draftId && !sessionId ? safeGetAutoSaveData(localDraftKey(draftId)) : null
        if (
          localDraft?.success &&
          localDraft.data &&
          localDraft.data.templateId === source.config.id
        ) {
          recoveryToastShown.current = true
          commitDocument(source.config, localDraft.data.title, localDraft.data)
          return
        }

        commitDocument(source.config, initialTitle || source.title)
      } catch (err) {
        if (
          !controller.signal.aborted &&
          generation === templateLoadGenerationRef.current
        ) {
          setError(err instanceof Error ? err.message : '틀을 불러오지 못했어요')
        }
      } finally {
        if (
          !controller.signal.aborted &&
          generation === templateLoadGenerationRef.current
        ) {
          setLoading(false)
        }
      }
    }

    void fetchDocument()
    return () => controller.abort()
  }, [
    templateId,
    workId,
    draftId,
    sessionId,
    initialTitle,
    documentKey,
    loadTemplate,
    loadEditorData,
    setLoading,
    setError,
  ])

  const promoteTransientAssets = useCallback(
    async (
      currentState: ReturnType<typeof useCanvasEditorStore.getState>,
      expectedRevision: number
    ) => {
      const replacements: Record<string, string> = {}
      const uploadedPaths: string[] = []
      const sources = [
        ...Object.entries(currentState.images).flatMap(([dataKey, url]) =>
          url ? [{ url, assetKey: dataKey }] : []
        ),
        ...(currentState.templateConfig?.layers.stickers || []).map(
          (sticker) => ({
            url: sticker.imageUrl,
            assetKey: `sticker-${sticker.stickerId || sticker.id}`,
          })
        ),
      ].filter(
        ({ url }) => url.startsWith('blob:') || url.startsWith('data:')
      )

      if (sources.length === 0) {
        return {
          replacements,
          promotedRevision: expectedRevision,
        }
      }
      if (!editorAssetContext) {
        throw new Error('그림을 올리지 못했어요. 다시 시도해 주세요')
      }

      let applied = false
      try {
        for (const source of sources) {
          if (replacements[source.url]) continue

          const response = await fetch(source.url)
          if (!response.ok) {
            throw new Error('그림을 올리지 못했어요. 다시 시도해 주세요')
          }

          const uploaded = await uploadEditorImage(
            editorAssetContext.userId,
            editorAssetContext.documentId,
            source.assetKey,
            await response.blob()
          )
          if (uploaded.error || !uploaded.url || !uploaded.path) {
            if (uploaded.path) await deleteEditorImage(uploaded.path)
            throw (
              uploaded.error ||
              new Error('그림을 올리지 못했어요. 다시 시도해 주세요')
            )
          }

          replacements[source.url] = uploaded.url
          uploadedPaths.push(uploaded.path)
        }

        const activeState = useCanvasEditorStore.getState()
        if (
          !editorMountedRef.current ||
          activeState.documentGeneration !== currentState.documentGeneration
        ) {
          throw new Error('작품이 바뀌어 그림 저장을 멈췄어요')
        }

        const wasCurrentBeforePromotion =
          documentRevisionRef.current === expectedRevision
        replaceAssetUrls(replacements)
        applied = true

        return {
          replacements,
          promotedRevision: wasCurrentBeforePromotion
            ? documentRevisionRef.current
            : null,
        }
      } catch (assetError) {
        if (!applied) {
          await Promise.allSettled(
            uploadedPaths.map((path) => deleteEditorImage(path))
          )
        }
        throw assetError
      }
    },
    [editorAssetContext, replaceAssetUrls]
  )

  const createDurableSnapshot = useCallback(async (
    options: { requireRemoteAssets?: boolean } = {}
  ) => {
    const currentState = useCanvasEditorStore.getState()
    if (!currentState.templateConfig) {
      throw new Error('저장할 작품이 없어요')
    }

    const initialRevision = documentRevisionRef.current
    const snapshotTitle = titleRef.current
    const sourceTemplateEdits = extractTemplateEdits(currentState.templateConfig)
    let replacements: Record<string, string> = {}
    let promotedRevision: number | null = initialRevision

    if (editorAssetContext) {
      try {
        const promotion = await promoteTransientAssets(
          currentState,
          initialRevision
        )
        replacements = promotion.replacements
        promotedRevision = promotion.promotedRevision
      } catch (assetError) {
        if (options.requireRemoteAssets) throw assetError
        // 일반 저장은 영구 스토리지 장애 시에도 data URL 복구본으로 보호한다.
        console.warn(
          '[CanvasEditor] Remote asset promotion failed; using durable data URLs:',
          assetError
        )
      }
    } else if (options.requireRemoteAssets) {
      const hasTransientAsset =
        Object.values(currentState.images).some(
          (url) =>
            Boolean(url) &&
            (url!.startsWith('blob:') || url!.startsWith('data:'))
        ) ||
        sourceTemplateEdits.stickers.some(
          (sticker) =>
            sticker.imageUrl.startsWith('blob:') ||
            sticker.imageUrl.startsWith('data:')
        )
      if (hasTransientAsset) {
        throw new Error('그림을 저장하지 못했어요. 다시 시도해 주세요')
      }
    }

    const promotedImages = Object.fromEntries(
      Object.entries(currentState.images).map(([key, url]) => [
        key,
        url ? replacements[url] || url : null,
      ])
    )
    const promotedTemplateEdits = {
      ...sourceTemplateEdits,
      stickers: sourceTemplateEdits.stickers.map((sticker) => ({
        ...sticker,
        imageUrl: replacements[sticker.imageUrl] || sticker.imageUrl,
      })),
    }
    const [durableImages, durableTemplateEdits] = await Promise.all([
      makeImageDataDurable(promotedImages),
      makeTemplateEditsDurable(promotedTemplateEdits),
    ])

    const draft: AutoSaveData = {
      version: 2,
      templateId: currentState.templateConfig.id,
      title: snapshotTitle,
      formData: currentState.formData,
      images: durableImages,
      colors: currentState.colors,
      slotTransforms: currentState.slotTransforms,
      templateEdits: durableTemplateEdits,
      timestamp: new Date().toISOString(),
    }

    return {
      draft,
      revision: promotedRevision ?? initialRevision,
      snapshotTitle,
    }
  }, [editorAssetContext, promoteTransientAssets])

  // 복구 데이터 확인 (템플릿 로드 후) - 안전한 localStorage 접근
  useEffect(() => {
    if (!templateConfig) return

    // 중복 토스트 방지: 이미 표시했으면 스킵
    if (recoveryToastShown.current) return
    recoveryToastShown.current = true

    const result = safeGetAutoSaveData(autoSaveKey)

    if (!result.success) {
      // 에러 발생 시 사용자에게 알림 (단, parse_error는 무시)
      if (result.error.type !== 'parse_error') {
        console.warn('Recovery check failed:', result.error)
      }
      return
    }

    const savedData = result.data
    if (savedData) {
      const savedTime = new Date(savedData.timestamp)
      const timeDiff = Date.now() - savedTime.getTime()

      // 24시간 이내의 데이터만 복구 제안
      if (timeDiff < 24 * 60 * 60 * 1000) {
        const timeAgo = formatTimeAgo(savedTime)
        toast.info(`${timeAgo} 저장본이 있어요`, {
          title: '이전 작업',
          duration: 0, // 수동으로 닫을 때까지 유지
          action: {
            label: '불러오기',
            onClick: () => {
              handleRecoverData()
            },
          },
        })
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateConfig])

  // 자동 저장 (30초 디바운스) - blob URL까지 영속 가능한 형태로 직렬화
  useEffect(() => {
    if (!templateConfig || !isDirty) return

    const generation = ++autoSaveGenerationRef.current

    // 이전 타이머 취소
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
    }

    autoSaveTimerRef.current = setTimeout(() => {
      void (async () => {
        try {
          const { draft, revision } = await createDurableSnapshot()
          if (
            generation !== autoSaveGenerationRef.current &&
            documentRevisionRef.current !== revision
          ) {
            return
          }

          const result = safeSetAutoSaveData(autoSaveKey, draft)
          if (result.success) {
            setLastAutoSave(new Date(draft.timestamp))
          } else {
            toast.warning(getStorageErrorMessage(result.error), {
              title: '자동 저장하지 못했어요',
            })
          }
        } catch (err) {
          if (generation !== autoSaveGenerationRef.current) return
          console.error('[CanvasEditor] Auto-save serialization failed:', err)
          toast.warning('자동 저장하지 못했어요. 저장을 다시 눌러 주세요')
        }
      })()
    }, 30000)

    return () => {
      autoSaveGenerationRef.current += 1
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current)
        autoSaveTimerRef.current = null
      }
    }
  }, [
    templateConfig,
    isDirty,
    title,
    formData,
    images,
    colors,
    slotTransforms,
    autoSaveKey,
    createDurableSnapshot,
    toast,
  ])

  // 복구 데이터 적용 - 안전한 localStorage 접근
  const handleRecoverData = useCallback(() => {
    const result = safeGetAutoSaveData(autoSaveKey)

    if (!result.success) {
      const message = getStorageErrorMessage(result.error)
      toast.error(message, { title: '불러오지 못했어요' })
      return
    }

    const savedData = result.data
    if (!savedData) {
      toast.warning('불러올 저장본이 없어요')
      return
    }

    try {
      const currentConfig = useCanvasEditorStore.getState().templateConfig
      if (!currentConfig) throw new Error('틀이 아직 준비되지 않았어요')

      if (savedData.templateId !== currentConfig.id) {
        throw new Error('다른 틀의 저장본이에요')
      }

      setTitle(savedData.title || initialTitleRef.current)
      documentRevisionRef.current += 1
      restoreEditorData({
        templateConfig: mergeTemplateEdits(currentConfig, savedData.templateEdits),
        formData: savedData.formData,
        images: savedData.images || {},
        colors: savedData.colors,
        slotTransforms: savedData.slotTransforms,
      })
      setLastAutoSave(new Date(savedData.timestamp))
      toast.success('이전 작업을 불러왔어요')
    } catch (e) {
      console.error('Recovery failed:', e)
      toast.error('불러오지 못했어요. 다시 시도해 주세요')
    }
  }, [autoSaveKey, toast, restoreEditorData])

  // 줌 조절 (메모이제이션)
  const handleZoomIn = useCallback(() => setZoom(zoom + 0.1), [zoom, setZoom])
  const handleZoomOut = useCallback(() => setZoom(zoom - 0.1), [zoom, setZoom])
  const handleZoomReset = useCallback(() => setZoom(1), [setZoom])

  // 화면 맞춤 줌 계산 - 안전한 계산 (zero-division 방지)
  const calculateFitZoom = useCallback(() => {
    if (!containerRef.current || !templateConfig) return 1

    const container = containerRef.current

    // 데스크톱은 오른쪽 세로 확대 알약과 겹치지 않게 양옆 88px(안쪽 여백 md:px-[88px])을 비운다
    const pillGutter = window.matchMedia?.('(min-width: 768px)').matches ? 176 - 64 : 0
    return calculateFitZoomUtil(
      container.clientWidth - pillGutter,
      container.clientHeight,
      templateConfig.canvas.width,
      templateConfig.canvas.height,
      64, // 패딩 (p-8 = 32px * 2 = 64px)
      { minZoom: 0.25, maxZoom: 1.5, margin: 0.95 }
    )
  }, [templateConfig])

  // 화면 맞춤 핸들러
  const handleFitToScreen = useCallback(() => {
    const fitZoom = calculateFitZoom()
    setZoom(fitZoom)
  }, [calculateFitZoom, setZoom])

  // 템플릿 로드 후 자동 화면 맞춤 (모바일에서 특히 유용)
  useEffect(() => {
    if (templateConfig && containerRef.current) {
      // 약간의 딜레이로 DOM 렌더링 완료 후 계산
      const timer = setTimeout(() => {
        const fitZoom = calculateFitZoom()
        // 모바일 환경이거나 캔버스가 화면보다 클 때만 자동 맞춤
        if (fitZoom < 1) {
          setZoom(fitZoom)
        }
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [templateConfig, calculateFitZoom, setZoom])

  // 윈도우 리사이즈 시 자동 맞춤 (디바운스)
  useEffect(() => {
    let resizeTimer: NodeJS.Timeout

    const handleResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        if (templateConfig && containerRef.current) {
          const fitZoom = calculateFitZoom()
          // 현재 줌이 화면보다 클 때만 자동 축소
          if (zoom > fitZoom) {
            setZoom(fitZoom)
          }
        }
      }, 150)
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      clearTimeout(resizeTimer)
    }
  }, [templateConfig, calculateFitZoom, zoom, setZoom])

  // 저장된 작품 id (첫 서버 저장 후 이후 저장은 update).
  // collab_sessions.id와 works.id는 다른 엔티티이므로 sessionId를 작품 id로 쓰지 않는다.
  useEffect(() => {
    // 초대 참가자는 호스트 작품을 UPDATE할 수 없으므로 자신의 사본으로 저장한다.
    const nextWorkId = workId || (isHost ? collabSession?.workId : undefined)
    if (nextWorkId && UUID_RE.test(nextWorkId)) {
      savedWorkIdRef.current = nextWorkId
    }
  }, [workId, isHost, collabSession?.workId])

  // 저장 (M5 실배선) — 프로덕션: works.editor_data / 데모·로컬 틀: localStorage 유지
  const handleSave = useCallback(async () => {
    if (saveInFlightRef.current) return
    saveInFlightRef.current = true
    setIsSaving(true)
    let fallbackDraft: AutoSaveData | null = null

    try {
      const { draft, revision, snapshotTitle } = await createDurableSnapshot()
      fallbackDraft = draft
      // DB 틀 → template_id, 내장 틀 → builtin_template, 그 밖(커스텀)은 서버에 둘 수 없다.
      const templateRef = workTemplateRef(draft.templateId)

      const persistLocalDraft = () => {
        const result = safeSetAutoSaveData(autoSaveKey, draft)
        if (!result.success) {
          toast.error(getStorageErrorMessage(result.error), {
            title: '저장하지 못했어요',
          })
          return false
        }

        setLastAutoSave(new Date(draft.timestamp))
        if (documentRevisionRef.current === revision) {
          markSaved()
          toast.success('이 브라우저에 저장했어요')
        } else {
          toast.info('저장하는 사이 바뀐 내용이 있어요. 한 번 더 저장해 주세요')
        }
        return true
      }

      // 커스텀 템플릿은 서버에 틀이 없으므로 브라우저에 즉시 실제 기록한다.
      if (IS_DEMO_MODE || !templateRef) {
        persistLocalDraft()
        return
      }

      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        if (persistLocalDraft()) {
          toast.warning('로그인하지 않아 이 브라우저에만 저장했어요')
        }
        return
      }

      // 작업 상태 전체 직렬화. blob URL은 createDurableSnapshot에서 data URL로 변환된다.
      const editorData = {
        version: draft.version,
        formData: draft.formData,
        images: draft.images,
        colors: draft.colors,
        slotTransforms: draft.slotTransforms,
        templateEdits: draft.templateEdits,
        savedAt: draft.timestamp,
      } as unknown as Json

      if (savedWorkIdRef.current) {
        const { data, error } = await supabase
          .from('works')
          .update({
            title: snapshotTitle,
            editor_data: editorData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', savedWorkIdRef.current)
          .eq('user_id', user.id)
          .select('id')
          .maybeSingle()
        if (error) throw new Error('저장하지 못했어요. 다시 시도해 주세요')
        if (!data) throw new Error('저장할 작품을 찾지 못했어요')
      } else {
        const { data, error } = await supabase
          .from('works')
          .insert({
            user_id: user.id,
            ...templateRef,
            title: snapshotTitle,
            editor_data: editorData,
          })
          .select('id')
          .single()
        if (error) throw new Error('저장하지 못했어요. 다시 시도해 주세요')
        savedWorkIdRef.current = data.id
        setAutoSaveWorkId(data.id)

        // 첫 서버 저장 뒤에도 같은 URL을 새로고침하면 방금 만든 작품을 다시 연다.
        const params = new URLSearchParams(window.location.search)
        params.set('work', data.id)
        params.delete('draft')
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}?${params.toString()}`
        )
      }

      setLastAutoSave(new Date(draft.timestamp))
      if (documentRevisionRef.current === revision) {
        markSaved()
        // 저장한 revision과 현재 문서가 같을 때만 복구본을 정리한다.
        safeRemoveAutoSaveData(autoSaveKey)
        toast.success('저장했어요')
      } else {
        toast.info('저장하는 사이 바뀐 내용이 있어요')
      }
    } catch (err) {
      console.error('[CanvasEditor] Save error:', err)
      const fallbackResult = fallbackDraft
        ? safeSetAutoSaveData(autoSaveKey, fallbackDraft)
        : null
      if (fallbackResult?.success) {
        setLastAutoSave(new Date(fallbackDraft!.timestamp))
        toast.error('저장하지 못해 이 브라우저에 임시로 남겼어요')
      } else {
        toast.error('저장하지 못했어요. 다시 시도해 주세요')
      }
    } finally {
      saveInFlightRef.current = false
      setIsSaving(false)
    }
  }, [markSaved, autoSaveKey, createDurableSnapshot, toast])

  const handleStartCollaboration = useCallback(async () => {
    if (!collabUser) {
      toast.warning('같이 채우려면 먼저 로그인해 주세요')
      return
    }
    if (loadedDocumentKey !== documentKey || !templateConfig) {
      toast.warning('틀을 다 불러온 뒤 다시 눌러 주세요')
      return
    }
    if (isStartingCollab) return

    setIsStartingCollab(true)
    try {
      // blob/data URL은 다른 브라우저에서 해석할 수 없고 Realtime payload도
      // 불필요하게 키운다. 세션을 만들기 전에 모든 사용자 asset을 영속화한다.
      // 브라우저 모드는 같은 브라우저 탭끼리라 그대로 읽힌다(올릴 저장소도 없다).
      await createDurableSnapshot({ requireRemoteAssets: !IS_DEMO_MODE })
      const createdSession = await createSession(collabUser)
      const params = new URLSearchParams(window.location.search)
      params.set('session', createdSession.id)
      window.history.replaceState(
        window.history.state,
        '',
        `${window.location.pathname}?${params.toString()}`
      )
      collabConnectionStartedRef.current = null
      setActiveSessionId(createdSession.id)
      setIsStartingCollab(false)
      // 시작하자마자 초대 코드 · 링크를 보인다.
      setShowInviteModal(true)
    } catch (err) {
      console.error('[CanvasEditor] Collaboration session creation failed:', err)
      toast.error('같이 채우기를 시작하지 못했어요. 다시 시도해 주세요')
      setIsStartingCollab(false)
    }
  }, [
    collabUser,
    loadedDocumentKey,
    documentKey,
    templateConfig,
    createDurableSnapshot,
    createSession,
    isStartingCollab,
    toast,
  ])

  useEffect(() => {
    if (
      !startCollab ||
      activeSessionId ||
      autoCollabStartedRef.current ||
      loadedDocumentKey !== documentKey
    ) {
      return
    }

    autoCollabStartedRef.current = true
    void handleStartCollaboration()
  }, [
    startCollab,
    activeSessionId,
    loadedDocumentKey,
    documentKey,
    handleStartCollaboration,
  ])

  // 선택된 슬롯 이동 (화살표 키)
  // 화살표 키: 끌기와 같은 규칙(칸 좌표 px 를 1:1 로, 빈 곳이 안 드러나는 범위 안에서)
  const moveSelectedSlot = useCallback(async (dx: number, dy: number) => {
    if (!selectedSlotId || !templateConfig) return

    const slot = templateConfig.layers.slots.find(s => s.id === selectedSlotId)
    const src = slot && images[slot.dataKey]
    if (!slot || !src) return

    // 화면에 이미 그려진 그림이라 캐시에서 바로 온다
    const img = await loadImage(src, { timeout: 5000 }).catch(() => null)
    if (!img) return
    // 기다리는 동안 다른 키가 먼저 반영됐을 수 있으니 지금 값을 다시 읽는다
    const current = useCanvasEditorStore.getState().slotTransforms[slot.id] || DEFAULT_SLOT_TRANSFORM
    const range = getSlotPanRange(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      slot.transform.width,
      slot.transform.height,
      slot.imageFit ?? 'cover',
      current.scale
    )
    updateSlotTransform(slot.id, {
      x: nudgeSlotPosition(current.x, dx, range.x, current.flipX),
      y: nudgeSlotPosition(current.y, dy, range.y, current.flipY),
    })
  }, [selectedSlotId, templateConfig, images, updateSlotTransform])

  // 키보드 단축키 (확장)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlOrCmd = e.ctrlKey || e.metaKey
      const hasOpenModal =
        showExportModal || showShortcutsModal || showInviteModal

      // 제목/텍스트 입력 중에도 브라우저의 "페이지 저장" 대신 문서를 저장한다.
      if (!hasOpenModal && isCtrlOrCmd && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
        return
      }

      // 폼 컨트롤/콘텐츠 편집 중에는 캔버스 단축키가 값을 침범하지 않는다.
      const target = e.target instanceof HTMLElement ? e.target : null
      if (
        target?.closest(
          'input, textarea, select, [contenteditable="true"], [role="textbox"]'
        )
      ) {
        return
      }

      // 열린 모달은 자체 키보드 처리를 사용한다.
      if (hasOpenModal) {
        return
      }

      // ? : 단축키 도움말
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault()
        setShowShortcutsModal(true)
        return
      }

      // ESC: 선택 해제 또는 모달 닫기
      // (내보내기 모달은 공유 Modal 프리미티브가 자체 캡처 단계 Escape 핸들러로 처리하고
      //  stopPropagation 하므로 여기까지 도달하지 않는다)
      if (e.key === 'Escape') {
        if (showShortcutsModal) {
          setShowShortcutsModal(false)
        } else {
          selectSlot(null)
          selectText(null)
        }
        return
      }

      // Ctrl/Cmd + Z: Undo
      if (isCtrlOrCmd && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        if (canUndoNow) undo()
        return
      }

      // Ctrl/Cmd + Shift + Z 또는 Ctrl/Cmd + Y: Redo
      if (isCtrlOrCmd && ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y')) {
        e.preventDefault()
        if (canRedoNow) redo()
        return
      }

      // Ctrl/Cmd + E: 내보내기 모달
      if (isCtrlOrCmd && e.key.toLowerCase() === 'e') {
        e.preventDefault()
        setShowExportModal(true)
        return
      }

      // Ctrl/Cmd + 0: 줌 100%
      if (isCtrlOrCmd && e.key === '0') {
        e.preventDefault()
        setZoom(1)
        return
      }

      // Ctrl/Cmd + 1: 화면에 맞춤
      if (isCtrlOrCmd && e.key === '1') {
        e.preventDefault()
        handleFitToScreen()
        return
      }

      // Ctrl/Cmd + +: 확대 (안전한 범위 제한)
      if (isCtrlOrCmd && (e.key === '=' || e.key === '+')) {
        e.preventDefault()
        setZoom(clamp(zoom + 0.1, 0.25, 2))
        return
      }

      // Ctrl/Cmd + -: 축소 (안전한 범위 제한)
      if (isCtrlOrCmd && e.key === '-') {
        e.preventDefault()
        setZoom(clamp(zoom - 0.1, 0.25, 2))
        return
      }

      // 화살표 키: 선택된 슬롯 이동
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        if (selectedSlotId) {
          e.preventDefault()
          const step = e.shiftKey ? 10 : 1 // Shift: 10px, 일반: 1px
          switch (e.key) {
            case 'ArrowUp': void moveSelectedSlot(0, -step); break
            case 'ArrowDown': void moveSelectedSlot(0, step); break
            case 'ArrowLeft': void moveSelectedSlot(-step, 0); break
            case 'ArrowRight': void moveSelectedSlot(step, 0); break
          }
        }
        return
      }

      // Delete/Backspace: 고른 스티커 · 그림 지우기
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedStickerId) {
          e.preventDefault()
          removeSticker(selectedStickerId)
          toast.info('스티커를 지웠어요')
        } else if (selectedSlotId && templateConfig) {
          const slot = templateConfig.layers.slots.find(s => s.id === selectedSlotId)
          if (slot && images[slot.dataKey]) {
            e.preventDefault()
            removeImage(slot.dataKey)
            toast.info('그림을 지웠어요')
          }
        }
        return
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    undo, redo, canUndoNow, canRedoNow, handleSave, handleFitToScreen,
    zoom, setZoom, selectSlot, selectText, selectedSlotId, selectedStickerId,
    templateConfig, images, removeImage, removeSticker, moveSelectedSlot,
    showShortcutsModal, showExportModal,
    showInviteModal, toast
  ])

  // 그림 한 장을 칸에 넣는다(Ctrl+V · 오른쪽 누름 메뉴가 같은 길을 쓴다): 형식 · 크기 검사 → 압축 → (서버면) 올리기
  const pasteImageIntoSlot = useCallback(
    async (file: File, slotId: string) => {
      const targetSlot = templateConfig?.layers.slots.find((s) => s.id === slotId)
      if (!targetSlot) return
      if (!isSupportedImageType(file)) {
        toast.warning('지원하지 않는 그림 형식이에요')
        return
      }
      if (file.size > IMAGE_COMPRESSION_CONFIG.maxSourceFileSize) {
        toast.warning(
          `${IMAGE_COMPRESSION_CONFIG.maxSourceFileSize / 1024 / 1024}MB보다 큰 그림은 올릴 수 없어요`
        )
        return
      }

      const dataKey = targetSlot.dataKey
      const requestId = ++pasteUploadSequenceRef.current
      const requestGeneration = documentGeneration
      const requestAssetContext = editorAssetContext
      latestPasteBySlotRef.current.set(dataKey, requestId)
      let previewUrl: string | null = null

      try {
        const processed = await processImageFile(file)
        previewUrl = processed.url
        const isLatest = () =>
          editorMountedRef.current &&
          useCanvasEditorStore.getState().documentGeneration ===
            requestGeneration &&
          latestPasteBySlotRef.current.get(dataKey) === requestId

        if (!isLatest()) {
          URL.revokeObjectURL(processed.url)
          return
        }

        if (requestAssetContext) {
          const uploaded = await uploadEditorImage(
            requestAssetContext.userId,
            requestAssetContext.documentId,
            slotId,
            processed.blob
          )

          if (!isLatest()) {
            URL.revokeObjectURL(processed.url)
            previewUrl = null
            if (uploaded.path) await deleteEditorImage(uploaded.path)
            return
          }

          URL.revokeObjectURL(processed.url)
          previewUrl = null
          if (uploaded.error || !uploaded.url) {
            if (uploaded.path) await deleteEditorImage(uploaded.path)
            throw (
              uploaded.error ||
              new Error('그림을 붙여넣지 못했어요. 다시 시도해 주세요')
            )
          }
          updateImage(dataKey, uploaded.url)
        } else {
          updateImage(dataKey, processed.url)
          previewUrl = null
        }

        latestPasteBySlotRef.current.delete(dataKey)
        toast.success('그림을 붙여넣었어요')
      } catch (pasteError) {
        if (previewUrl) URL.revokeObjectURL(previewUrl)
        if (latestPasteBySlotRef.current.get(dataKey) === requestId) {
          latestPasteBySlotRef.current.delete(dataKey)
          handleAssetError(
            pasteError instanceof Error
              ? pasteError
              : new Error('그림을 붙여넣지 못했어요. 다시 시도해 주세요')
          )
        }
      }
    },
    [documentGeneration, editorAssetContext, handleAssetError, templateConfig, toast, updateImage]
  )

  // Sprint 29: 클립보드 붙여넣기 핸들러
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items
      if (!items) return

      // 선택된 슬롯이 없으면 첫 번째 슬롯 선택
      let targetSlotId = selectedSlotId
      if (!targetSlotId && templateConfig?.layers.slots.length) {
        targetSlotId = templateConfig.layers.slots[0].id
        selectSlot(targetSlotId)
      }
      if (!targetSlotId) return

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault()
          const file = item.getAsFile()
          if (file) void pasteImageIntoSlot(file, targetSlotId)
          break
        }
      }
    }

    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [pasteImageIntoSlot, selectedSlotId, selectSlot, templateConfig])

  // 핀치 줌 핸들러
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      )
      lastTouchDistance.current = distance
      lastZoom.current = zoom
    }
  }, [zoom])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && lastTouchDistance.current !== null) {
      e.preventDefault()
      const touch1 = e.touches[0]
      const touch2 = e.touches[1]
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      )

      const scale = distance / lastTouchDistance.current
      const newZoom = Math.max(0.25, Math.min(2, lastZoom.current * scale))

      // 디바운싱: 30ms 내 연속 호출 무시 (성능 최적화)
      pendingZoomRef.current = newZoom
      if (!touchZoomTimerRef.current) {
        touchZoomTimerRef.current = setTimeout(() => {
          if (pendingZoomRef.current !== null) {
            setZoom(pendingZoomRef.current)
          }
          touchZoomTimerRef.current = null
        }, 30)
      }
    }
  }, [setZoom])

  const handleTouchEnd = useCallback(() => {
    lastTouchDistance.current = null
    // 남은 줌 업데이트 즉시 적용
    if (touchZoomTimerRef.current) {
      clearTimeout(touchZoomTimerRef.current)
      touchZoomTimerRef.current = null
      if (pendingZoomRef.current !== null) {
        setZoom(pendingZoomRef.current)
        pendingZoomRef.current = null
      }
    }
  }, [setZoom])


  // 이미지 내보내기 (포맷 및 스케일 지원)
  const handleExport = useCallback(async () => {
    const renderer = rendererRef.current
    if (!renderer || !templateConfig) return

    // 이번 달 한도에 닿았으면 내보내기 대신 프리미엄 안내
    if (exportsLeft <= 0) {
      setShowExportModal(false)
      setUpgradeReason('이번 달 내보내기를 다 썼어요')
      return
    }

    setIsExporting(true)
    setExportProgress(0)
    setExportError(null)
    const selectionBeforeExport = {
      slotId: selectedSlotId,
      textId: selectedTextId,
      stickerId: selectedStickerId,
    }
    let selectionHidden = false

    try {
      setExportProgress(20)
      const sources = collectEditorImageSources(templateConfig, images)
      await Promise.all(
        sources.map((source) => loadImage(source, { timeout: 15000 }))
      )

      // 선택선/Transformer는 편집 UI이므로 출력 직전에 렌더 트리에서 제외한다.
      selectSlot(null)
      selectionHidden = true
      await waitForCanvasPaint()

      setExportProgress(50)
      const dataUrl = await renderer.exportToImage(effectiveScale)
      if (!dataUrl) throw new Error('내보내지 못했어요. 다시 시도해 주세요')

      setExportProgress(80)

      // 포맷 변환 (PNG가 아닌 경우)
      let finalDataUrl = dataUrl
      const formatOption = exportFormats.find(f => f.format === exportFormat)

      if ((exportFormat !== 'png' && formatOption) || policy.watermark) {
        const img = new Image()
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve()
          img.onerror = reject
          img.src = dataUrl
        })

        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (ctx) {
          // JPG 는 투명을 못 담아 검게 나온다 → 틀 바탕색(없으면 흰색)을 먼저 깐다
          if (exportFormat === 'jpg') {
            ctx.fillStyle = templateConfig.canvas.backgroundColor || '#FFFFFF'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
          }
          ctx.drawImage(img, 0, 0)
          if (policy.watermark) drawWatermark(ctx, canvas.width, canvas.height)
          // MIME 이름은 image/jpeg 다(image/jpg 는 브라우저가 몰라 PNG 로 떨어진다)
          const mimeType = exportFormat === 'jpg' ? 'image/jpeg' : `image/${exportFormat}`
          finalDataUrl = canvas.toDataURL(mimeType, formatOption?.quality || 1)
        }
      }

      setExportProgress(100)

      // 다운로드
      const extension = exportFormat
      const link = document.createElement('a')
      link.download = `${sanitizeFilename(title)}_${new Date().toISOString().slice(0, 10)}${effectiveScale > 1 ? `@${effectiveScale}x` : ''}.${extension}`
      link.href = finalDataUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      incrementExports()

      setShowExportModal(false)
      toast.success('내보냈어요')
      // Sprint 34: 스크린 리더 알림
      announce('내보냈어요')
    } catch (err) {
      console.error('Export failed:', err)
      setExportError('내보내지 못했어요. 다시 시도해 주세요')
    } finally {
      if (selectionHidden) {
        if (selectionBeforeExport.stickerId) {
          selectSticker(selectionBeforeExport.stickerId)
        } else if (selectionBeforeExport.textId) {
          selectText(selectionBeforeExport.textId)
        } else {
          selectSlot(selectionBeforeExport.slotId)
        }
      }
      setIsExporting(false)
      setExportProgress(0)
    }
  }, [
    templateConfig,
    images,
    selectedSlotId,
    selectedTextId,
    selectedStickerId,
    selectSlot,
    selectText,
    selectSticker,
    title,
    exportFormat,
    effectiveScale,
    exportsLeft,
    policy.watermark,
    incrementExports,
    toast,
    announce,
    sanitizeFilename,
  ])

  // 모달 닫기 핸들러
  // (포커스 트랩/백드롭 클릭/Escape/스크롤 잠금은 공유 Modal 프리미티브가 처리한다)
  const closeExportModal = useCallback(() => {
    if (!isExporting) {
      setShowExportModal(false)
      setExportError(null)
    }
  }, [isExporting])

  // 패널이 열리고 닫히며 캔버스 자리가 줄고 늘면(모바일) 화면에 다시 맞춘다 — 채우는 칸이 패널에 가리지 않게.
  // 데스크톱은 자리가 창 크기로만 바뀌어 위 창 크기 effect 가 맡는다.
  useEffect(() => {
    const container = containerRef.current
    if (!container || !templateConfig || typeof ResizeObserver === 'undefined') return
    let frame = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (window.innerWidth < 768) setZoom(calculateFitZoom())
      })
    })
    observer.observe(container)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [templateConfig, calculateFitZoom, setZoom])

  // 로딩 상태
  if (isLoading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-paper">
        <PairDots size="lg" label="틀 불러오는 중" />
      </div>
    )
  }

  // 에러 상태
  if (error) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-5 bg-paper px-6 text-center">
        <p className="text-[15px] text-ink" role="alert">{error}</p>
        <Button variant="secondary" asChild>
          <Link href="/templates">틀 목록으로</Link>
        </Button>
      </div>
    )
  }

  if (!templateConfig) {
    return null
  }

  const zoomPercent = Math.round(zoom * 100)
  // 변형 핸들은 화면에서 마우스 12px · 터치 22px 로 보이게(캔버스는 CSS 로 확대/축소된다)
  const handlePx =
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 22 : 12
  const menuTarget = contextMenu.state.targetId
  const menuSlot = contextMenu.state.targetType === 'slot'
    ? templateConfig.layers.slots.find((s) => s.id === menuTarget)
    : undefined
  const menuSlotHasImage = Boolean(menuSlot && images[menuSlot.dataKey])
  const menuText = contextMenu.state.targetType === 'text'
    ? templateConfig.layers.texts.find((t) => t.id === menuTarget)
    : undefined
  const menuSticker = contextMenu.state.targetType === 'sticker'
    ? templateConfig.layers.stickers?.find((st) => st.id === menuTarget)
    : undefined
  // 클립보드의 첫 그림을 칸에 넣는다(Ctrl+V 와 같은 처리 길)
  const pasteFromClipboard = async (slotId: string | undefined) => {
    if (!slotId) return
    try {
      for (const item of await navigator.clipboard.read()) {
        const imageType = item.types.find((t) => t.startsWith('image/'))
        if (!imageType) continue
        const blob = await item.getType(imageType)
        await pasteImageIntoSlot(new File([blob], 'paste', { type: imageType }), slotId)
        return
      }
      toast.info('붙여넣을 그림이 없어요')
    } catch {
      toast.error('붙여넣지 못했어요. 다시 시도해 주세요')
    }
  }
  const participantCount = (collab?.remoteUsers?.size ?? 0) + 1
  // 오른쪽 누름 메뉴: 누른 것(그림 칸 · 글 · 스티커 · 빈 곳)마다 항목이 다르다
  const buildMenuItems = () => {
    switch (contextMenu.state.targetType) {
      case 'slot':
        return createContextMenuItems({
          targetType: 'slot',
          targetId: menuTarget,
          onPaste: () => void pasteFromClipboard(menuSlot?.id),
          ...(menuSlot && menuSlotHasImage && {
            onFlipX: () => toggleFlipX(menuSlot.id),
            onFlipY: () => toggleFlipY(menuSlot.id),
            onReset: () => resetSlotTransform(menuSlot.id),
            onDelete: () => removeImage(menuSlot.dataKey),
          }),
        })
      case 'text':
        return createContextMenuItems({
          targetType: 'text',
          targetId: menuTarget,
          ...(menuText && {
            onEdit: () => handleTextDoubleClick(menuText.id),
            onCopy: () => {
              void navigator.clipboard
                .writeText(formData[menuText.dataKey] || '')
                .then(() => toast.success('글을 복사했어요'), () => toast.error('복사하지 못했어요'))
            },
          }),
          ...(menuText?.effects && Object.keys(menuText.effects).length > 0 && {
            onReset: () => clearTextEffects(menuText.id),
          }),
        })
      case 'sticker':
        return createContextMenuItems({
          targetType: 'sticker',
          targetId: menuTarget,
          ...(menuSticker && {
            onCopy: () => addSticker({
              ...menuSticker,
              id: `sticker-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
              transform: { ...menuSticker.transform, x: menuSticker.transform.x + 24, y: menuSticker.transform.y + 24 },
            }),
            onDelete: () => removeSticker(menuSticker.id),
          }),
        })
      default:
        return createContextMenuItems({
          targetType: 'canvas',
          targetId: null,
          onPaste: () => void pasteFromClipboard(selectedSlotId ?? templateConfig.layers.slots[0]?.id),
          onReset: () => {
            // 전체 초기화 — 템플릿을 다시 로드해 처음 상태로 (M6)
            const initialConfig = initialTemplateConfigRef.current
            if (!initialConfig) return
            if (window.confirm('작업 내용을 모두 지우고 처음 상태로 되돌릴까요?')) {
              loadTemplate(initialConfig)
              setTitle(initialTitleRef.current)
              titleRef.current = initialTitleRef.current
              safeRemoveAutoSaveData(autoSaveKey)
              setLastAutoSave(null)
              toast.success('처음 상태로 되돌렸어요')
            }
          },
        })
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-paper text-ink">
      <EditorTopBar
        title={title}
        onTitleChange={handleTitleChange}
        onExit={handleEditorExit}
        isDirty={isDirty}
        isSaving={isSaving}
        lastAutoSave={lastAutoSave}
        formatTimeAgo={formatTimeAgo}
        onSave={handleSave}
        canUndo={canUndoNow}
        canRedo={canRedoNow}
        onUndo={undo}
        onRedo={redo}
        onShowShortcuts={() => setShowShortcutsModal(true)}
        activeSessionId={activeSessionId}
        isCollabConnected={collab?.isConnected ?? false}
        participantCount={participantCount}
        isStartingCollab={isStartingCollab}
        onStartCollab={handleStartCollaboration}
        onOpenInvite={() => setShowInviteModal(true)}
        onExport={() => setShowExportModal(true)}
      />

      {/* 모바일: 캔버스 위 · 도구 줄 아래(패널이 열리면 캔버스 자리가 줄어든다) / 데스크톱: 캔버스 + 오른쪽 패널 */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          {/* 캔버스 영역 - 핀치 줌 지원 */}
          <main
            className="bg-dots min-h-0 flex-1 overflow-auto touch-pan-x touch-pan-y"
            ref={containerRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onMouseMove={handleMouseMove}
          >
            <div
              className="flex min-h-full min-w-full w-max items-center justify-center p-4 md:px-[88px] md:py-8"
              data-tour="canvas-area"
              onContextMenu={handleCanvasContextMenu}
            >
              {/* 줌된 크기를 레이아웃에 반영하는 래퍼 */}
              <div
                style={{
                  width: templateConfig.canvas.width * zoom,
                  height: templateConfig.canvas.height * zoom,
                }}
              >
                <div
                  className="relative overflow-hidden rounded-[6px] bg-card shadow-paper ring-1 ring-line"
                  style={{
                    width: templateConfig.canvas.width,
                    height: templateConfig.canvas.height,
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <TemplateRenderer
                    ref={rendererRef}
                    config={templateConfig}
                    handleSize={handlePx / zoom}
                    formData={formData}
                    images={images}
                    colors={colors}
                    slotTransforms={slotTransforms}
                    selectedSlotId={selectedSlotId}
                    selectedTextId={selectedTextId}
                    selectedStickerId={selectedStickerId}
                    onSlotClick={handleSlotClick}
                    onTextClick={handleTextClick}
                    onTextDoubleClick={handleTextDoubleClick}
                    onSlotTransformChange={updateSlotTransform}
                    onStickerClick={handleStickerClick}
                    onStickerTransformChange={updateStickerTransform}
                  />

                  {/* Sprint 32: 협업 오버레이 */}
                  {collab?.isConnected && (
                    <CollabOverlay
                      canvasWidth={templateConfig.canvas.width}
                      canvasHeight={templateConfig.canvas.height}
                      slots={templateConfig.layers.slots.map((slot, index) => ({
                        id: slot.id,
                        zone: index === 0 ? 'A' : 'B',
                        transform: slot.transform,
                      }))}
                    />
                  )}

                  {/* Sprint 30: 인라인 텍스트 편집 오버레이 */}
                  {editingTextId && templateConfig && (() => {
                    const textField = templateConfig.layers.texts.find((t) => t.id === editingTextId)
                    if (!textField) return null
                    const { transform, style } = textField
                    return (
                      <div
                        className="pointer-events-none absolute"
                        style={{
                          left: transform.x - transform.width / 2,
                          top: transform.y - transform.height / 2,
                          width: transform.width,
                          height: transform.height,
                        }}
                      >
                        <textarea
                          ref={inlineInputRef}
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onBlur={handleInlineEditComplete}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              handleInlineEditComplete()
                            }
                            if (e.key === 'Escape') {
                              handleInlineEditCancel()
                            }
                          }}
                          aria-label="글 고치기"
                          className="pointer-events-auto size-full resize-none rounded-[6px] border-2 border-outline bg-card/90 text-ink focus:outline-none"
                          style={{
                            fontFamily: style.fontFamily,
                            fontSize: style.fontSize,
                            fontWeight: style.fontWeight === 'bold' ? 700 : 400,
                            fontStyle: style.fontStyle === 'italic' ? 'italic' : 'normal',
                            textAlign: style.align || 'center',
                            lineHeight: style.lineHeight || 1.2,
                            letterSpacing: style.letterSpacing,
                            padding: 4,
                          }}
                        />
                      </div>
                    )
                  })()}
                </div>
              </div>
            </div>
          </main>

          {/* 모바일: 캔버스 아래 알약 줄(캔버스 그림 위에 얹지 않는다) / 데스크톱: 확대 알약만 오른쪽 아래에 세로로 */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-line bg-paper px-3 py-1.5 md:contents">
          <div
            className="flex items-center rounded-full border-[1.5px] border-line bg-card md:hidden"
            role="group"
            aria-label="되돌리기 · 다시 하기"
          >
            <button
              type="button"
              onClick={undo}
              disabled={!canUndoNow}
              className={iconButton}
              aria-label="되돌리기"
            >
              <Undo2 className="size-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedoNow}
              className={iconButton}
              aria-label="다시 하기"
            >
              <Redo2 className="size-[18px]" aria-hidden="true" />
            </button>
          </div>

          {/* 확대/축소 알약 */}
          <div
            className="flex items-center rounded-full border-[1.5px] border-line bg-card md:absolute md:bottom-5 md:right-5 md:z-10 md:flex-col md:py-1 md:shadow-paper"
            role="group"
            aria-label="크기 조절"
          >
            <button
              type="button"
              onClick={handleZoomOut}
              className={iconButton}
              title="축소"
              aria-label={`축소 (현재 ${zoomPercent}%)`}
            >
              <ZoomOut className="size-[18px]" aria-hidden="true" />
            </button>
            <span className="min-w-[3.25rem] text-center text-[13px] font-bold tabular-nums text-ink-soft md:order-first md:min-w-0 md:py-2 md:text-[12px]" aria-live="polite">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              className={iconButton}
              title="확대"
              aria-label={`확대 (현재 ${zoomPercent}%)`}
            >
              <ZoomIn className="size-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomReset}
              className={cn(iconButton, 'hidden md:flex')}
              title="처음 크기"
              aria-label="처음 크기"
            >
              <RotateCcw className="size-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleFitToScreen}
              className={iconButton}
              title="화면에 맞춤"
              aria-label="캔버스를 화면에 맞춤"
            >
              <Maximize className="size-[18px]" aria-hidden="true" />
            </button>
          </div>
          </div>

          {/* 같이 채우기: 참여자 · 내 칸 — 캔버스 왼쪽 위 */}
          {activeSessionId && collab && (
            <div className="absolute left-3 top-3 z-10 flex flex-wrap items-start gap-2 md:left-5 md:top-5">
              <ParticipantAvatars
                sessionId={activeSessionId}
                user={collab.localUser}
                remoteUsers={collab.remoteUsers}
                isHost={isHost}
                myZone={collab.myZone}
                maxVisible={6}
              />
              {collab.isConnected && (
                showZoneSelector ? (
                  <ZoneSelector
                    onZoneSelect={() => setShowZoneSelector(false)}
                    onClose={() => setShowZoneSelector(false)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowZoneSelector(true)}
                    aria-label={`내 칸: ${collab.myZone ? `${collab.myZone}칸` : '자유'}. 칸 고르기`}
                    className={cn(
                      'flex h-11 items-center gap-1.5 rounded-full border-[1.5px] border-outline px-4 text-[13px] font-bold text-on-sticker shadow-sticker-sm',
                      collab.myZone === 'A'
                        ? 'bg-sticker-pink'
                        : collab.myZone === 'B'
                          ? 'bg-sticker-mint'
                          : 'bg-sticker-paper'
                    )}
                  >
                    {collab.myZone ? `${collab.myZone}칸` : '자유'}
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {/* 편집 패널 — 한 벌만 마운트: 데스크톱 오른쪽 / 모바일 아래 도구 줄 + 그 위 패널 */}
        <EditorSidebar
          isOpen={isSidebarOpen}
          onOpenChange={setIsSidebarOpen}
          assetContext={editorAssetContext}
          onAssetError={handleAssetError}
        />
      </div>

      <ExportModal
        isOpen={showExportModal}
        onClose={closeExportModal}
        formats={exportFormats}
        format={exportFormat}
        onFormatChange={setExportFormat}
        scale={effectiveScale}
        onScaleChange={setExportScale}
        watermark={policy.watermark}
        highResLocked={!policy.highRes}
        exportsLeft={exportsLeft}
        onLocked={(reason) => {
          setShowExportModal(false)
          setUpgradeReason(reason)
        }}
        canvasWidth={templateConfig.canvas.width}
        canvasHeight={templateConfig.canvas.height}
        isExporting={isExporting}
        progress={exportProgress}
        error={exportError}
        onExport={handleExport}
      />

      <UpgradeModal
        isOpen={upgradeReason !== null}
        onClose={() => setUpgradeReason(null)}
        feature={upgradeReason ?? undefined}
      />

      {/* 단축키 도움말 모달 */}
      <KeyboardShortcutsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
      />

      {/* 첫 방문 안내(OnboardingTour)는 떼어 뒀다 — 이름표만 든 카드 다섯 장이라 처음 온 사람을 막기만 했다. 파일은 남아 있다. */}

      {/* Sprint 33: 컨텍스트 메뉴 */}
      <ContextMenu
        state={contextMenu.state}
        onClose={contextMenu.close}
        items={buildMenuItems()}
      />

      {/* 협업 확장: 연결 끊김 배너 */}
      <ConnectionBanner
        sessionId={activeSessionId || null}
        isConnected={collab?.isConnected ?? false}
        onReconnect={() => {
          if (activeSessionId && collab?.localUser) {
            collab.connect(activeSessionId, collab.localUser)
          }
        }}
      />

      {/* 협업 확장: 초대 공유 모달 */}
      <InviteShareModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        inviteCode={collabSession?.inviteCode || activeSessionId?.slice(-6).toUpperCase() || 'DEMO'}
        sessionId={activeSessionId || ''}
        maxParticipants={collabSession?.maxParticipants || 2}
        currentParticipants={participantCount}
      />
    </div>
  )
}
