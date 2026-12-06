/**
 * 관심사 분석 결과를 실제 메모에 고정(grounding)한다 — 순수 함수 (DB·AI 호출 없음)
 *
 * AI 응답의 sources(프롬프트 메모 번호)를 메모 id로 바꾸고,
 *  - 키워드가 사용자의 위키와 같은 개념이면 대표 표기로 맞추고, 그 위키를 쓴 메모를 모두 더한다
 *  - 위키가 아니면 제목·본문에 그 단어가 그대로 들어간 메모를 더한다 (공백 무시)
 *  - 근거 메모가 0개인 키워드는 버린다 (환각 키워드 제거)
 *
 * 대표 메모의 클러스터 전체로 넓히지 않는다 — 실측(2026-12-06) 클러스터가 넓어
 * [[인생]]에 고양이·드라마 메모까지 섞였다. 위키는 사용자가 직접 단 표시라 정확하고,
 * 본문 일치는 실제로 그 단어를 쓴 메모라 근거로 설명 가능하다.
 * count는 AI 추정치가 아니라 근거 메모 수다.
 */

import { wikiKey } from '@/lib/wiki/normalize'
import { INTEREST_CATEGORIES, isInterestCategory, type InterestCategory } from './interestCategories'

/** 메모 id를 캐시에 너무 많이 넣지 않도록 키워드당 상한 (count는 전체 수 유지) */
const MAX_IDS_PER_KEYWORD = 300
/** 본문 일치 검사 최소 길이 (정규화 키 기준) — 한 글자 키워드의 과잉 매칭 방지 */
const MIN_TEXT_MATCH_LEN = 2
/** '꾸준' 판정: 이 크기 이상의 클러스터 대표가 근거일 때 */
const STEADY_CLUSTER_MIN = 3
/** '최근' 판정: 최근 메모 밖의 근거가 이 수 미만일 때 */
const RECENT_OUTSIDE_MAX = 3

export interface PromptSource {
  /** 이 번호가 가리키는 메모 id */
  ids: string[]
  kind: 'recent' | 'rep'
  clusterSize?: number
}

/** 본문 일치 검사용 — hay는 wikiKey(제목 + 본문)와 같은 방식으로 정규화된 문자열 */
export interface TextEntry {
  id: string
  hay: string
}

export interface WikiEntry {
  /** 대표 표기 */
  label: string
  memoIds: string[]
}

export type InterestTrend = 'recent' | 'steady' | null

export interface GroundedInterest {
  keyword: string
  category: InterestCategory
  /** 근거 메모 수 (memoIds가 상한으로 잘려도 전체 수) */
  count: number
  memoIds: string[]
  /** 사용자의 기존 [[위키]]와 같은 개념 */
  isWiki: boolean
  trend: InterestTrend
}

export interface GroundingResult {
  interests: GroundedInterest[]
  /** 카테고리별 근거 메모 수 (중복 메모는 1번만) — 많은 순 */
  categories: { name: InterestCategory; count: number }[]
  topCategory: InterestCategory | null
  /** 근거가 없어 버린 키워드 수 (디버그·품질 확인용) */
  dropped: number
}

interface Acc {
  keyword: string
  category: InterestCategory
  ids: Set<string>
  isWiki: boolean
  hasRecent: boolean
  hasSteadyRep: boolean
}

export function groundInterests(
  raw: unknown,
  sources: Map<number, PromptSource>,
  wikiIndex: Map<string, WikiEntry>,
  recentIds: Set<string>,
  texts: TextEntry[] = [],
): GroundingResult {
  const list = Array.isArray(raw) ? raw : []
  const byKey = new Map<string, Acc>()
  let dropped = 0

  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const r = item as Record<string, unknown>
    let keyword = typeof r.keyword === 'string' ? r.keyword.trim() : ''
    if (!keyword) continue
    const category: InterestCategory = isInterestCategory(r.category) ? r.category : '생활'

    const ids = new Set<string>()
    let hasRecent = false
    let hasSteadyRep = false
    const nos = Array.isArray(r.sources) ? r.sources : []
    for (const n of nos) {
      const no = typeof n === 'number' ? n : Number(n)
      const src = Number.isInteger(no) ? sources.get(no) : undefined
      if (!src) continue
      for (const id of src.ids) ids.add(id)
      if (src.kind === 'recent') hasRecent = true
      else if ((src.clusterSize ?? 1) >= STEADY_CLUSTER_MIN) hasSteadyRep = true
    }

    const key = wikiKey(keyword)
    if (!key) continue
    const wiki = wikiIndex.get(key)
    if (wiki) {
      keyword = wiki.label
      for (const id of wiki.memoIds) ids.add(id)
    } else if (key.length >= MIN_TEXT_MATCH_LEN) {
      for (const t of texts) if (t.hay.includes(key)) ids.add(t.id)
    }

    const prev = byKey.get(key)
    if (prev) {
      for (const id of ids) prev.ids.add(id)
      prev.hasRecent ||= hasRecent
      prev.hasSteadyRep ||= hasSteadyRep
      continue
    }
    byKey.set(key, { keyword, category, ids, isWiki: !!wiki, hasRecent, hasSteadyRep })
  }

  const interests: GroundedInterest[] = []
  const catIds = new Map<InterestCategory, Set<string>>()
  for (const acc of byKey.values()) {
    if (acc.ids.size === 0) { dropped++; continue }
    let outside = 0
    for (const id of acc.ids) if (!recentIds.has(id)) outside++
    const trend: InterestTrend = acc.hasSteadyRep
      ? 'steady'
      : acc.hasRecent && outside < RECENT_OUTSIDE_MAX
        ? 'recent'
        : null
    interests.push({
      keyword: acc.keyword,
      category: acc.category,
      count: acc.ids.size,
      memoIds: [...acc.ids].slice(0, MAX_IDS_PER_KEYWORD),
      isWiki: acc.isWiki,
      trend,
    })
    let set = catIds.get(acc.category)
    if (!set) { set = new Set(); catIds.set(acc.category, set) }
    for (const id of acc.ids) set.add(id)
  }

  interests.sort((a, b) => b.count - a.count || a.keyword.localeCompare(b.keyword, 'ko'))
  const categories = INTEREST_CATEGORIES
    .map((name) => ({ name, count: catIds.get(name)?.size ?? 0 }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)

  return { interests, categories, topCategory: categories[0]?.name ?? null, dropped }
}
