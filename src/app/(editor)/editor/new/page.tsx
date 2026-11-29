'use client'

import { Suspense } from 'react'
import { PairDots } from '@/components/ui'
import { EditorEntryFlow } from '@/components/editor/entry'

function LoadingFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper">
      <PairDots size="lg" />
    </div>
  )
}

export default function NewEditorPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <EditorEntryFlow />
    </Suspense>
  )
}
