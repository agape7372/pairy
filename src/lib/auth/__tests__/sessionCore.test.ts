import {
  sessionStep,
  oauthStep,
  displayNameOf,
  oauthFailureMessage,
} from '../sessionCore'

describe('sessionStep', () => {
  it('설정이 없으면 아무것도 하지 않는다', () => {
    expect(sessionStep({ configured: false, hasSession: false, retryableError: false })).toBe('none')
  })

  it('세션이 있으면(익명 포함) 익명 로그인을 다시 부르지 않는다', () => {
    expect(sessionStep({ configured: true, hasSession: true, retryableError: false })).toBe('keep')
  })

  it('망 오류로 복원이 막혔으면 저장 세션을 덮지 않는다', () => {
    expect(sessionStep({ configured: true, hasSession: false, retryableError: true })).toBe('keep')
  })

  it('세션이 없을 때만 익명으로 시작한다', () => {
    expect(sessionStep({ configured: true, hasSession: false, retryableError: false })).toBe('anonymous')
  })
})

describe('oauthStep', () => {
  it('익명이면 지금 계정에 덧붙인다', () => {
    expect(oauthStep({ is_anonymous: true })).toBe('link')
  })

  it('정식 계정 · 세션 없음은 로그인', () => {
    expect(oauthStep({ is_anonymous: false, email: 'a@b.c' })).toBe('sign-in')
    expect(oauthStep(null)).toBe('sign-in')
  })
})

describe('displayNameOf', () => {
  it('익명 · 계정 없음은 손님', () => {
    expect(displayNameOf({ is_anonymous: true })).toBe('손님')
    expect(displayNameOf(null)).toBe('손님')
  })

  it('프로필 이름이 먼저, 없으면 이메일 앞부분', () => {
    expect(displayNameOf({ email: 'pairy@x.com' }, '페어')).toBe('페어')
    expect(displayNameOf({ email: 'pairy@x.com' })).toBe('pairy')
  })
})

describe('oauthFailureMessage', () => {
  it('이메일 없는 소셜 연결 실패를 알아본다', () => {
    expect(oauthFailureMessage({ error_code: 'email_address_invalid' })).toMatch(/이메일 제공 동의/)
    expect(
      oauthFailureMessage({ error_description: 'Error getting user email from external provider' })
    ).toMatch(/이메일 제공 동의/)
  })

  it('이미 다른 계정에 붙은 소셜은 합치지 않고 알린다', () => {
    expect(oauthFailureMessage({ error_code: 'identity_already_exists' })).toMatch(/이미 다른 계정/)
  })

  it('그 밖은 null', () => {
    expect(oauthFailureMessage({ error_code: 'access_denied' })).toBeNull()
  })
})
