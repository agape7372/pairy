/**
 * 내장 틀 목록 정본.
 * 키(id)는 public/templates/<id>.json 파일 이름이고 에디터 주소 /canvas-editor/<id> 와 같다.
 * 홈 · 틀 목록 · 채우기 시작이 모두 이 목록을 먼저 깔고 DB 틀을 덧붙인다.
 */
export interface CatalogTemplate {
  /** 파일 이름(확장자 없이) */
  id: string
  /** 한국어 이름 */
  title: string
  /** 한 줄 설명 */
  description: string
  /** 분위기 · 용도 꼬리표(목록의 고르기 칩이 여기서 나온다) */
  tags: string[]
  /** 실제 렌더러로 찍은 썸네일 경로. 파일이 아직 없을 수 있다 */
  thumbnail: string
  /** 캔버스 크기(비율 계산용) */
  width: number
  height: number
  /** A칸 · B칸 기본 색(썸네일이 없을 때 자리 표시에 쓴다) */
  palette: [string, string]
  isNew?: boolean
}

/** 모든 내장 틀의 A · B 기본 색(딸기 · 민트) */
const PALETTE: [string, string] = ['#FF9FB1', '#84E2D0']

const thumb = (id: string) => `/templates/thumbnails/${id}.webp`

export const TEMPLATE_CATALOG: CatalogTemplate[] = [
  {
    id: 'pair-polaroid',
    title: '폴라로이드 두 장',
    description: '테이프로 붙인 사진 두 장',
    tags: ['커플', '친구', '사진'],
    thumbnail: thumb('pair-polaroid'),
    width: 1000,
    height: 1000,
    palette: PALETTE,
  },
  {
    id: 'couple-magazine',
    title: '매거진 표지',
    description: '잡지 표지처럼 둘을 나란히',
    tags: ['커플', '표지'],
    thumbnail: thumb('couple-magazine'),
    width: 800,
    height: 1000,
    palette: PALETTE,
  },
  {
    id: 'photo-strip',
    title: '두 컷 사진',
    description: '사진관 띠에 한 컷씩',
    tags: ['친구', '커플', '사진'],
    thumbnail: thumb('photo-strip'),
    width: 800,
    height: 1000,
    palette: PALETTE,
  },
  {
    id: 'pair-profile',
    title: '페어 프로필',
    description: '나이부터 한마디까지 나란히',
    tags: ['프로필', '커플', '친구'],
    thumbnail: thumb('pair-profile'),
    width: 800,
    height: 1000,
    palette: PALETTE,
  },
  {
    id: 'relation-arrows',
    title: '관계 화살표',
    description: '서로를 어떻게 생각하는지',
    tags: ['관계', '커플', '라이벌'],
    thumbnail: thumb('relation-arrows'),
    width: 1000,
    height: 1000,
    palette: PALETTE,
  },
  {
    id: 'versus-card',
    title: '라이벌 대결',
    description: '사선으로 갈라 맞붙는 둘',
    tags: ['라이벌', '친구'],
    thumbnail: thumb('versus-card'),
    width: 1200,
    height: 675,
    palette: PALETTE,
  },
  {
    id: 'exchange-diary',
    title: '교환일기',
    description: '줄 노트에 주고받는 일기',
    tags: ['일기', '친구', '커플'],
    thumbnail: thumb('exchange-diary'),
    width: 800,
    height: 1000,
    palette: PALETTE,
  },
  {
    id: 'ticket-for-two',
    title: '둘이 보는 영화표',
    description: '두 이름이 찍힌 입장권',
    tags: ['커플', '친구', '초대장'],
    thumbnail: thumb('ticket-for-two'),
    width: 1200,
    height: 675,
    palette: PALETTE,
  },
]

export function getCatalogTemplate(id: string): CatalogTemplate | undefined {
  return TEMPLATE_CATALOG.find((t) => t.id === id)
}

export function isCatalogTemplateId(id: string): boolean {
  return TEMPLATE_CATALOG.some((t) => t.id === id)
}
