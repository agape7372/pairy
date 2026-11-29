import {
  Bell,
  BookHeart,
  Crown,
  Images,
  MessageCircle,
  Settings,
  ShoppingBag,
  Archive,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

export interface MyNavItem {
  href: string
  label: string
  icon: LucideIcon
  /** 계정이 있어야 쓰는 칸(브라우저 모드 · 익명이면 안내로 바뀐다) */
  needsAccount?: boolean
}

export interface MyNavGroup {
  label: string
  items: MyNavItem[]
}

// 내 서랍 목록(SCREENS 묶음 3). 왼쪽 목록 · 위 칩이 같은 순서를 쓴다
export const MY_NAV: MyNavGroup[] = [
  {
    label: '내 것',
    items: [
      { href: '/my', label: '서랍', icon: Archive },
      { href: '/my/works', label: '작품', icon: Images },
      { href: '/my/characters', label: '자캐', icon: Users },
      { href: '/my/library', label: '서재', icon: BookHeart },
    ],
  },
  {
    label: '소식',
    items: [
      { href: '/my/notifications', label: '알림', icon: Bell, needsAccount: true },
      { href: '/my/whispers', label: '위스퍼', icon: MessageCircle, needsAccount: true },
    ],
  },
  {
    label: '작가',
    items: [{ href: '/my/creator', label: '수익', icon: Wallet, needsAccount: true }],
  },
  {
    label: '계정',
    items: [
      { href: '/my/subscription', label: '구독', icon: Crown, needsAccount: true },
      { href: '/my/purchases', label: '구매 내역', icon: ShoppingBag, needsAccount: true },
      { href: '/my/settings', label: '설정', icon: Settings },
    ],
  },
]

/** 지금 주소에 맞는 목록 칸. /my 는 정확히 같을 때만 */
export function activeNavItem(pathname: string): MyNavItem | undefined {
  const items = MY_NAV.flatMap((g) => g.items)
  return items.find((i) => (i.href === '/my' ? pathname === '/my' : pathname === i.href || pathname.startsWith(i.href + '/')))
}
