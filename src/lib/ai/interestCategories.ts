/**
 * 관심사 분석 고정 카테고리 — 단일 출처 (서버 프롬프트·클라이언트 표시 공용)
 *
 * 예전엔 AI가 실행마다 카테고리 이름을 지어내서("기술" ↔ "IT/개발") 색·이름이 바뀌었다.
 * 이제 AI는 이 목록 안에서만 고르고, 목록 밖 값은 서버가 '생활'로 보정한다.
 * 색은 이름에 고정 — 분석을 다시 해도 같은 카테고리는 같은 색.
 */

export const INTEREST_CATEGORIES = [
  '업무',
  '공부·지식',
  '투자·경제',
  '개발·기술',
  '건강·운동',
  '관계·마음',
  '취미·문화',
  '생활',
] as const

export type InterestCategory = (typeof INTEREST_CATEGORIES)[number]

/** dot: 막대·점 색 / text: 흰 배경 위 글자색(4.5:1 이상) */
export const CATEGORY_STYLE: Record<InterestCategory, { dot: string; text: string }> = {
  '업무':      { dot: '#2F6FE0', text: '#1D4FB0' },
  '공부·지식': { dot: '#6D5FD3', text: '#4B3FB0' },
  '투자·경제': { dot: '#0E9F6E', text: '#047857' },
  '개발·기술': { dot: '#D97706', text: '#92400E' },
  '건강·운동': { dot: '#E0457B', text: '#B3215A' },
  '관계·마음': { dot: '#0891B2', text: '#0E6377' },
  '취미·문화': { dot: '#A855F7', text: '#7E22CE' },
  '생활':      { dot: '#9CA3AF', text: '#4B5563' },
}

const FALLBACK_STYLE = { dot: '#9CA3AF', text: '#4B5563' }

export function isInterestCategory(v: unknown): v is InterestCategory {
  return typeof v === 'string' && (INTEREST_CATEGORIES as readonly string[]).includes(v)
}

export function categoryStyle(category: string) {
  return isInterestCategory(category) ? CATEGORY_STYLE[category] : FALLBACK_STYLE
}
