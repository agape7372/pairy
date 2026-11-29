/**
 * 자료 상세 주 단추 대상(resourceTarget)과 주소 검사(checkResourceUrl).
 * 파일 > 주소 순서 · http(s) 만 · 이 브라우저 자료만 data: · 줄인 주소 거부.
 */

import { checkResourceUrl, resourceTarget, type Resource } from '@/types/resources'

function makeResource(overrides: Partial<Resource> = {}): Resource {
  return {
    id: 'r1',
    title: '테스트 자료',
    description: '',
    category: 'webgame',
    tags: [],
    creator: { id: 'u1', displayName: '작성자', username: 'author', isVerified: false },
    fileInfo: { format: [], width: 0, height: 0, sizeKB: 0, hasTransparency: false },
    license: 'free',
    stats: { views: 0, downloads: 0, likes: 0, uses: 0 },
    thumbnailUrl: '',
    previewUrls: [],
    createdAt: '2026-11-29',
    updatedAt: '2026-11-29',
    isPremium: false,
    ...overrides,
  }
}

describe('resourceTarget', () => {
  it('파일이 있으면 file', () => {
    const r = makeResource({ downloadUrl: 'https://cdn.example.com/a.zip', externalUrl: 'https://example.com' })
    expect(resourceTarget(r)).toEqual({ kind: 'file', url: 'https://cdn.example.com/a.zip' })
  })

  it('주소만 있으면 link', () => {
    expect(resourceTarget(makeResource({ externalUrl: 'https://game.example.com' }))).toEqual({
      kind: 'link',
      url: 'https://game.example.com',
    })
  })

  it('javascript: 는 열지 않는다', () => {
    expect(resourceTarget(makeResource({ externalUrl: 'javascript:alert(1)' }))).toBeNull()
    expect(resourceTarget(makeResource({ downloadUrl: 'javascript:alert(1)' }))).toBeNull()
  })

  it('data: 는 이 브라우저 자료일 때만', () => {
    const r = makeResource({ downloadUrl: 'data:text/plain;base64,QQ==' })
    expect(resourceTarget(r)).toBeNull()
    expect(resourceTarget(r, true)?.kind).toBe('file')
  })

  it('둘 다 없으면 null', () => {
    expect(resourceTarget(makeResource())).toBeNull()
  })
})

describe('checkResourceUrl', () => {
  it('http(s) 주소는 통과', () => {
    expect(checkResourceUrl('https://example.itch.io/game')).toBe('ok')
    expect(checkResourceUrl('http://example.com')).toBe('ok')
  })

  it('형식 오류 · http(s) 아님은 invalid', () => {
    expect(checkResourceUrl('example.com')).toBe('invalid')
    expect(checkResourceUrl('ftp://example.com')).toBe('invalid')
    expect(checkResourceUrl('javascript:alert(1)')).toBe('invalid')
  })

  it('줄인 주소는 shortener(www. 접두 포함)', () => {
    expect(checkResourceUrl('https://bit.ly/abc')).toBe('shortener')
    expect(checkResourceUrl('https://www.tinyurl.com/abc')).toBe('shortener')
    expect(checkResourceUrl('https://NAVER.ME/x')).toBe('shortener')
  })

  it('정확히 일치할 때만 거부(하위 도메인 · 비슷한 이름은 통과)', () => {
    expect(checkResourceUrl('https://notbit.ly/abc')).toBe('ok')
    expect(checkResourceUrl('https://blog.naver.me.example.com')).toBe('ok')
  })
})
