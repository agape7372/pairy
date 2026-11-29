'use client'

import React, { Component, ErrorInfo, ReactNode } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { StatusBlock } from '@/components/docs/StatusBlock'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

/**
 * 에디터용 에러 바운더리 — 앱 오류 화면(StatusBlock)과 같은 꼴: 한 줄 + 「다시 시도」 「홈으로」.
 * 「다시 시도」는 새로 불러온다(자동 저장본은 다시 열 때 복구 안내가 뜬다).
 */
export class EditorErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('EditorErrorBoundary caught an error:', error, errorInfo)

    // 로컬 스토리지에 에러 정보 저장 (디버깅용, 최대 10개)
    try {
      const existingLogs = JSON.parse(localStorage.getItem('pairy_error_logs') || '[]')
      existingLogs.push({
        timestamp: new Date().toISOString(),
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
      })
      localStorage.setItem('pairy_error_logs', JSON.stringify(existingLogs.slice(-10)))
    } catch {
      // 로컬 스토리지 접근 실패 무시
    }
  }

  handleReload = (): void => {
    window.location.reload()
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children
    if (this.props.fallback) return this.props.fallback

    return (
      <>
        <StatusBlock
          title="에디터에 문제가 생겼어요"
          action={
            <>
              <Button size="lg" onClick={this.handleReload}>
                다시 시도
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/">홈으로</Link>
              </Button>
            </>
          }
        />
        {/* 개발 중에만 오류 글을 아래에 */}
        {process.env.NODE_ENV === 'development' && this.state.error && (
          <pre className="fixed inset-x-4 bottom-4 max-h-40 overflow-auto rounded-[14px] border-[1.5px] border-line bg-card p-3 text-[11px] text-error-dark">
            {this.state.error.message}
          </pre>
        )}
      </>
    )
  }
}
