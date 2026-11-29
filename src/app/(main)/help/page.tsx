import type { ReactNode } from 'react'
import Link from 'next/link'
import { DocShell } from '@/components/docs/DocShell'

export const metadata = { title: '도움말' }

const link = 'font-bold text-ink underline underline-offset-2'

/** 묻고 답하기 한 묶음 */
function QA({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <dl className="space-y-4">
      {items.map((it) => (
        <div key={it.q}>
          <dt className="font-bold text-ink">{it.q}</dt>
          <dd className="mt-1">{it.a}</dd>
        </div>
      ))}
    </dl>
  )
}

// 본문은 실제 화면 기준(2026-11-29 코드 확인): /editor/new 단계 · 마이 「자캐」 · 초대 코드 · 내보내기 · 저장 · /templates/new
export default function HelpPage() {
  return (
    <DocShell
      title="도움말"
      updated="2026-11-29"
      sections={[
        {
          id: 'template',
          title: '틀 고르기',
          body: (
            <QA
              items={[
                {
                  q: '어디서 시작해요?',
                  a: (
                    <>
                      <Link href="/editor/new" className={link}>틀 채우기</Link>를 누르고 혼자 · 같이 → 틀 → 제목 순서로 골라요.
                    </>
                  ),
                },
                {
                  q: '틀만 먼저 볼 수 있어요?',
                  a: (
                    <>
                      <Link href="/templates" className={link}>틀</Link>에서 둘러보고, 틀 화면에서 바로 채우기를 시작해요.
                    </>
                  ),
                },
              ]}
            />
          ),
        },
        {
          id: 'character',
          title: '자캐 넣기',
          body: (
            <QA
              items={[
                { q: '그림은 어떻게 넣어요?', a: '에디터에서 칸을 고르고 그림 올리기를 눌러요.' },
                {
                  q: '자캐를 저장해 둘 수 있어요?',
                  a: (
                    <>
                      <Link href="/my/characters" className={link}>서랍 · 자캐</Link>에 등록하면 에디터 옆 칸에서 골라 써요.
                    </>
                  ),
                },
              ]}
            />
          ),
        },
        {
          id: 'together',
          title: '같이 채우기',
          body: (
            <QA
              items={[
                { q: '어떻게 초대해요?', a: '같이 채우기로 시작한 뒤 초대 코드 · 링크 · QR 중 하나를 보내요. 두 명까지예요.' },
                { q: '초대를 받았어요', a: '링크를 열거나 홈의 초대 코드 칸에 코드를 넣고 참가를 눌러요.' },
                { q: '계정이 없으면요?', a: '같은 브라우저 안에서만 열려요.' },
              ]}
            />
          ),
        },
        {
          id: 'export',
          title: '내보내기',
          body: (
            <QA
              items={[
                { q: '그림으로 받으려면요?', a: '에디터 위 내보내기에서 PNG · JPG · WebP와 크기(1 · 2 · 3배)를 골라요.' },
                {
                  q: '횟수 제한이 있어요?',
                  a: (
                    <>
                      <Link href="/premium" className={link}>프리미엄</Link>에서 무료 · 프리미엄을 비교해요.
                    </>
                  ),
                },
              ]}
            />
          ),
        },
        {
          id: 'save',
          title: '저장',
          body: (
            <QA
              items={[
                { q: '따로 저장해야 해요?', a: '채우는 동안 자동으로 저장돼요. 위쪽 저장 단추로 바로 저장할 수도 있어요.' },
                {
                  q: '어디에 저장돼요?',
                  a: '로그인하면 계정에, 아니면 이 브라우저에만 남아요(기록을 지우면 함께 지워져요).',
                },
                {
                  q: '만든 작품은 어디서 봐요?',
                  a: (
                    <>
                      <Link href="/my/works" className={link}>서랍 · 작품</Link>에서 봐요.
                    </>
                  ),
                },
              ]}
            />
          ),
        },
        {
          id: 'upload',
          title: '틀 올리기',
          body: (
            <QA
              items={[
                {
                  q: '내 틀을 올릴 수 있어요?',
                  a: (
                    <>
                      <Link href="/templates/new" className={link}>틀 올리기</Link>에서 PSD(50MB까지)를 넣고 칸 · 글 자리 → 정보 → 확인 순서로 마쳐요.
                    </>
                  ),
                },
              ]}
            />
          ),
        },
      ]}
    />
  )
}
