/**
 * 다른 화면에서 메모 목록 검색으로 보내기 (관심사 분석 키워드 등 외부 진입점)
 *
 * 예전엔 검색어만 넘겨서, 마지막에 열어 둔 폴더(`memo-folder-selection`, persist)와
 * 태그·위키 칩 스냅샷이 그대로 복원됐다 → 그 폴더 안에서만 검색되고(의미 검색 폴백도 꺼짐)
 * 칩이 결과를 한 번 더 걸러 "관련 메모가 안 뜬다"로 보였다.
 * 그래서 진입 전에 폴더를 '전체'로, 칩·스크롤 스냅샷을 비운다.
 *
 * client-side 라우팅에선 MemoList가 URL 갱신 전에 마운트될 수 있어 검색어를
 * sessionStorage 복원 키에도 먼저 심는다 (?q=는 직접 로드·링크 공유용).
 */

import { useFolderStore } from '@/store/folderStore'

/** MemoList와 같은 키 — 바꾸면 MemoList.tsx도 함께 */
const SEARCH_KEY = 'weave:memo-list-search'
const FILTERS_KEY = 'weave:memo-list-filters'
const LIST_STATE_KEY = 'memo-list-state'

export function memoSearchHref(query: string): string {
  return `/memo?q=${encodeURIComponent(query)}`
}

/** 검색 진입 준비 — router.push / <Link> 직전에 호출 */
export function prepareMemoSearch(query: string): void {
  useFolderStore.getState().selectFolder(null)
  try {
    sessionStorage.setItem(SEARCH_KEY, query)
    sessionStorage.removeItem(FILTERS_KEY)
    sessionStorage.removeItem(LIST_STATE_KEY)
  } catch { /* 저장소 차단 — URL ?q=로 진입은 됨 */ }
}
