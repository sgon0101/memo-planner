/**
 * 현재 주소의 검색 파라미터를 히스토리 항목을 늘리지 않고 바꾼다 (replaceState).
 *
 * 탭·열린 시트 같은 화면 상태를 주소에 남겨 두면, 다른 화면에 갔다가 뒤로가기로
 * 돌아왔을 때 그 상태로 복원할 수 있다 (예: AI 인사이트의 관심사 탭 → 메모 → 뒤로).
 * Next App Router는 window.history.replaceState를 라우터와 동기화한다.
 */
export function replaceUrlParams(updates: Record<string, string | null>): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  for (const [key, value] of Object.entries(updates)) {
    if (value === null || value === '') url.searchParams.delete(key)
    else url.searchParams.set(key, value)
  }
  const next = `${url.pathname}${url.search}${url.hash}`
  if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(null, '', next)
  }
}

export function readUrlParam(key: string): string | null {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get(key)
}
