import { DocShell } from '@/components/docs/DocShell'

export const metadata = { title: '이용약관' }

export default function TermsPage() {
  return (
    <DocShell
      title="이용약관"
      updated="2026-01-02"
      intro={<p>Pairy 서비스 이용약관입니다. 본 서비스를 이용함으로써 아래 약관에 동의하는 것으로 간주됩니다.</p>}
      sections={[
        {
          id: 'use',
          title: '서비스 이용',
          body: <p>Pairy는 커플/친구와 함께 포토카드를 만들 수 있는 서비스입니다.</p>,
        },
        {
          id: 'content',
          title: '사용자 콘텐츠',
          body: <p>사용자가 업로드한 이미지와 콘텐츠의 저작권은 사용자에게 있습니다.</p>,
        },
        {
          id: 'prohibited',
          title: '금지 행위',
          body: <p>불법적인 콘텐츠 업로드, 타인의 권리 침해, 서비스 악용 등은 금지됩니다.</p>,
        },
      ]}
    />
  )
}
