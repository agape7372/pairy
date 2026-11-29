'use client'

import { ReactNode } from 'react'
import { MotionConfig } from 'framer-motion'
import { ToastProvider } from '@/components/ui'
import { ErrorBoundary } from '@/components/common'
import { useThemeInitializer } from '@/stores/themeStore'

interface ProvidersProps {
  children: ReactNode
}

export function Providers({ children }: ProvidersProps) {
  // 저장된/시스템 테마를 <html> 에 적용(다크모드 실작동). 이전엔 미호출로 초기화 안 됨(F-32).
  useThemeInitializer()

  // 데모 모드 띠는 걷었다(에디터 머리를 가림). 「이 브라우저에만 저장돼요」는 꼬리 한 줄로 옮김.
  return (
    <ErrorBoundary
      onError={(error) => {
        console.error('[App Error]', error.message)
      }}
    >
      <MotionConfig reducedMotion="user">
        <ToastProvider>{children}</ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}
