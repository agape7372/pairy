import { DocShell } from '@/components/docs/DocShell'

export const metadata = { title: '개인정보처리방침' }

export default function PrivacyPage() {
  return (
    <DocShell
      title="개인정보처리방침"
      updated="2026-01-02"
      intro={<p>Pairy는 사용자의 개인정보를 소중히 여기며, 관련 법령에 따라 처리합니다.</p>}
      sections={[
        {
          id: 'collect',
          title: '수집하는 정보',
          body: <p>이메일 주소, 프로필 정보(이름, 프로필 사진), 서비스 이용 기록</p>,
        },
        {
          id: 'purpose',
          title: '정보 이용 목적',
          body: <p>서비스 제공, 사용자 인증, 서비스 개선 및 분석</p>,
        },
        {
          id: 'retention',
          title: '정보 보관 기간',
          body: <p>회원 탈퇴 시까지 보관하며, 탈퇴 후 즉시 삭제됩니다.</p>,
        },
        {
          id: 'contact',
          title: '문의',
          body: <p>개인정보 관련 문의는 서비스 내 문의하기를 이용해주세요.</p>,
        },
      ]}
    />
  )
}
