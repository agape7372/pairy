import { MyShell } from '@/components/my/MyShell'

// 내 서랍 뼈대(SCREENS 묶음 3) — 왼쪽 목록 / 위 칩 + 계정 안내는 MyShell 이 맡는다
export default function MyLayout({ children }: { children: React.ReactNode }) {
  return <MyShell>{children}</MyShell>
}
