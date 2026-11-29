'use client'

import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { Button, useToast } from '@/components/ui'
import { useFollow } from '@/hooks/useFollow'
import { PopIcon } from './PopIcon'

interface FollowButtonProps {
  userId: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
  onFollowChange?: (isFollowing: boolean) => void
}

/** 팔로우 = 분홍 스티커 · 팔로잉 = 종이 면. 바뀌는 순간 아이콘만 한 번 톡 */
export function FollowButton({ userId, size = 'md', className, onFollowChange }: FollowButtonProps) {
  const { isFollowing, isLoading, toggle } = useFollow(userId)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const handleClick = async () => {
    if (busy) return
    setBusy(true)
    const ok = await toggle()
    setBusy(false)
    if (ok) onFollowChange?.(!isFollowing)
    else toast.error('로그인이 필요해요')
  }

  return (
    <Button
      variant={isFollowing ? 'secondary' : 'primary'}
      size={size}
      onClick={handleClick}
      disabled={isLoading || busy}
      aria-pressed={isFollowing}
      className={className}
    >
      <PopIcon on={isFollowing}>
        {isFollowing ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
      </PopIcon>
      {isFollowing ? '팔로잉' : '팔로우'}
    </Button>
  )
}
