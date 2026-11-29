import { Suspense } from 'react'
import TemplatesBrowser from '@/components/templates/TemplatesBrowser'

// useSearchParams 를 읽는 화면 — 정적 미리 그리기에서 Suspense 경계가 필요하다
export default function TemplatesPage() {
  return (
    <Suspense>
      <TemplatesBrowser />
    </Suspense>
  )
}
