'use client'

import { FollowList } from '@/components/social'

export default function FollowingClient({ username }: { username: string }) {
  return <FollowList username={username} kind="following" />
}
