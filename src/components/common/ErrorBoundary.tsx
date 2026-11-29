'use client'

import React, { Component, ErrorInfo, ReactNode } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
}

interface ErrorBoundaryState {
  hasError: boolean
}

/**
 * 렌더 중 오류를 잡아 대체 화면을 보인다 — 말은 app/error.tsx 와 같다(「문제가 생겼어요」 + 다시 시도 · 홈으로).
 * 원인은 콘솔에만 남기고 화면에는 붙이지 않는다.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    this.props.onError?.(error, errorInfo)
  }

  handleReset = (): void => {
    this.setState({ hasError: false })
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback

      return (
        <div role="alert" className="flex min-h-[50vh] flex-col items-center justify-center px-4 text-center">
          <h1 className="text-xl font-bold text-ink md:text-2xl">문제가 생겼어요</h1>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button onClick={this.handleReset}>다시 시도</Button>
            <Button asChild variant="outline">
              <Link href="/">홈으로</Link>
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

/**
 * 구역 하나만 감싸는 작은 판 — 같은 말, 점선 카드 한 칸.
 */
interface SectionErrorBoundaryProps {
  children: ReactNode
  sectionName?: string
}

interface SectionErrorBoundaryState {
  hasError: boolean
}

export class SectionErrorBoundary extends Component<SectionErrorBoundaryProps, SectionErrorBoundaryState> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): Partial<SectionErrorBoundaryState> {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error(`SectionErrorBoundary [${this.props.sectionName}]:`, error, errorInfo)
  }

  handleRetry = (): void => {
    this.setState({ hasError: false })
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div role="alert" className="rounded-[20px] border-[1.5px] border-dashed border-line bg-card p-6 text-center">
          <p className="text-[15px] font-bold text-ink">
            {this.props.sectionName ? `${this.props.sectionName}을(를) 불러오지 못했어요` : '불러오지 못했어요'}
          </p>
          {/* 먹색 글자 + 밑줄(종이 · 카드 위 4.5:1 이상) */}
          <button
            type="button"
            onClick={this.handleRetry}
            className="mt-2 inline-flex min-h-11 items-center px-2 text-sm font-bold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-outline"
          >
            다시 시도
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
