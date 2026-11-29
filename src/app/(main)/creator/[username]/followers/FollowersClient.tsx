'use client'

import { FollowList } from '@/components/social'

export default function FollowersClient({ username }: { username: string }) {
  return <FollowList username={username} kind="followers" />
}
