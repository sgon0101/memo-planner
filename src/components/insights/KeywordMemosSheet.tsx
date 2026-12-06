'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Drawer } from 'vaul'
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Loader2, Network, List, X } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { createClient } from '@/lib/supabase/client'
import { LIST_COLS, toMemo } from '@/lib/memos/shared'
import { getSnippet, highlight } from '@/lib/memos/highlight'
import { prepareMemoSearch, memoSearchHref } from '@/lib/memos/openMemoSearch'
import { categoryStyle } from '@/lib/ai/interestCategories'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { cn } from '@/lib/utils'
import type { Memo } from '@/types'

/**
 * 관심사 키워드 → 근거 메모 시트 (모바일 하단 시트 / 데스크톱 모달)
 *
 * 예전엔 키워드를 누르면 메모 검색으로 보내 다시 찾았다 — AI가 만든 단어가 본문에 없거나
 * 폴더·칩 필터가 남아 있으면 "관련 메모가 안 뜬다". 이제 분석이 돌려준 근거 메모 id를 바로 보여준다.
 *  - 근거 메모: AI가 근거로 고른 메모 + 같은 주제 클러스터 + 같은 위키를 쓴 메모
 *  - 비슷한 메모: 키워드 의미 + 근거 메모 묶음의 결을 함께 본 결과 (근거 메모 제외) — 탭을 열 때만 호출
 *    (/api/memos/similar-set, 2026-12-06 검증으로 단어 검색만보다 숨긴 위키 메모를 더 잘 찾음)
 */

export interface SheetInterest {
  keyword: string
  category: string
  count: number
  memoIds: string[]
  isWiki: boolean
}

interface Props {
  interest: SheetInterest
  onClose: () => void
}

type Tab = 'source' | 'similar'

/** 근거 메모 id 조회 묶음 크기 (PostgREST GET URL 길이 여유) */
const ID_CHUNK = 80

export default function KeywordMemosSheet({ interest, onClose }: Props) {
  const isDesktop = useIsDesktop()
  const title = interest.isWiki ? `[[${interest.keyword}]]` : interest.keyword

  if (!isDesktop) {
    return (
      <Drawer.Root open onOpenChange={(o) => { if (!o) onClose() }}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 bg-black/40 z-40" />
          <Drawer.Content className="fixed bottom-0 left-0 right-0 z-50 bg-gray-50 dark:bg-gray-900 rounded-t-2xl shadow-2xl flex flex-col h-[85vh] outline-none">
            <div className="mx-auto mt-2.5 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-gray-300 dark:bg-gray-600" />
            <Drawer.Title className="sr-only">{title} 관련 메모</Drawer.Title>
            <SheetBody interest={interest} onClose={onClose} showClose={false} />
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    )
  }

  return (
    <Modal onClose={onClose} ariaLabel={`${title} 관련 메모`} panelClassName="w-full max-w-xl p-0 overflow-hidden">
      <div className="flex h-[min(80vh,720px)] flex-col bg-gray-50 dark:bg-gray-900">
        <SheetBody interest={interest} onClose={onClose} showClose />
      </div>
    </Modal>
  )
}

function SheetBody({ interest, onClose, showClose }: Props & { showClose: boolean }) {
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('source')
  const [sourceMemos, setSourceMemos] = useState<Memo[] | null>(null)
  const [similarMemos, setSimilarMemos] = useState<Memo[] | null>(null)
  /** 비슷한 메모 id → 가장 닮은 근거 메모 id (이유 표시용) */
  const [nearest, setNearest] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const style = categoryStyle(interest.category)
  const query = interest.keyword

  // 근거 메모 — id로 직접 조회 (삭제·잠금 메모는 제외, 최근 수정 순)
  // id가 수백 개일 수 있어 URL 길이 한도를 피해 ID_CHUNK개씩 나눠 조회
  useEffect(() => {
    let alive = true
    const ids = interest.memoIds
    if (ids.length === 0) return
    const supabase = createClient()
    const chunks: string[][] = []
    for (let i = 0; i < ids.length; i += ID_CHUNK) chunks.push(ids.slice(i, i + ID_CHUNK))
    Promise.all(chunks.map((c) => supabase
      .from('memos')
      .select(LIST_COLS)
      .in('id', c)
      .eq('is_deleted', false)
      .eq('is_locked', false)))
      .then((results) => {
        if (!alive) return
        if (results.some((r) => r.error)) {
          setError('메모를 불러오지 못했어요. 잠시 후 다시 시도해주세요.')
          setSourceMemos([])
          return
        }
        const memos = results.flatMap((r) => (r.data ?? []).map((row) => toMemo(row as Record<string, unknown>)))
        memos.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        setSourceMemos(memos)
      })
    return () => { alive = false }
  }, [interest.memoIds])

  // 비슷한 메모 — 탭을 처음 열 때만 조회
  useEffect(() => {
    if (tab !== 'similar' || similarMemos !== null) return
    let alive = true
    fetch('/api/memos/similar-set', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword: query, ids: interest.memoIds }),
    })
      .then((r) => (r.ok ? r.json() : { results: [] }))
      .then((d: { results?: Memo[]; nearest?: Record<string, string> }) => {
        if (!alive) return
        const exclude = new Set(interest.memoIds)
        setSimilarMemos((d.results ?? []).filter((m) => !exclude.has(m.id)))
        setNearest(d.nearest ?? {})
      })
      .catch(() => { if (alive) setSimilarMemos([]) })
    return () => { alive = false }
  }, [tab, similarMemos, query, interest.memoIds])

  const sourceList = interest.memoIds.length === 0 ? [] : sourceMemos
  // 이유 표시용 근거 메모 제목 (길면 줄임)
  const sourceTitle = new Map((sourceList ?? []).map((m) => [m.id, m.title.length > 18 ? `${m.title.slice(0, 18)}…` : m.title]))
  const list = tab === 'source' ? sourceList : similarMemos
  // 분석 이후 삭제·잠금된 메모는 빠지므로 불러온 수가 분석 때 수보다 적을 수 있다
  const visibleCount = sourceList?.length ?? interest.count

  // 다른 화면으로 이동할 때는 onClose를 부르지 않는다 — 부르면 주소의 ?kw=가 지워져
  // 뒤로가기로 돌아왔을 때 시트가 다시 열리지 않는다. 시트는 화면 이동으로 함께 사라진다.
  function openInList() {
    const q = interest.isWiki ? `[[${interest.keyword}]]` : interest.keyword
    prepareMemoSearch(q)
    router.push(memoSearchHref(q))
  }

  function openInGraph() {
    router.push(`/graph?highlight=${encodeURIComponent(`wiki:${interest.keyword}`)}`)
  }

  return (
    <>
      {/* 헤더 */}
      <div className="px-5 pt-3 pb-3 flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
            {interest.isWiki && (
              <span className="rounded-md bg-violet-600 px-1.5 py-0.5 text-[11px] font-bold text-white">위키</span>
            )}
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: style.dot }} aria-hidden="true" />
            {interest.category}
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white break-keep">
            {interest.isWiki ? `[[${interest.keyword}]]` : interest.keyword}
          </h2>
          <p className="text-[13px] text-gray-600 dark:text-gray-400">근거 메모 {visibleCount}개</p>
        </div>
        {showClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-200/60 dark:hover:bg-gray-800"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* 탭 */}
      <div className="mx-5 flex rounded-xl bg-gray-200/70 dark:bg-gray-800 p-1" role="tablist">
        {([['source', `근거 메모 ${visibleCount}`], ['similar', '비슷한 메모']] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'flex-1 rounded-lg py-2 text-[13px] transition-colors',
              tab === id
                ? 'bg-white dark:bg-gray-700 font-semibold text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-400',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 목록 */}
      <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5" data-vaul-no-drag>
        {error && tab === 'source' && <p className="text-sm text-red-500">{error}</p>}
        {list === null && (
          <div className="flex justify-center py-10 text-gray-400">
            <Loader2 size={20} className="animate-spin" />
          </div>
        )}
        {list !== null && list.length === 0 && !error && (
          <p className="py-10 text-center text-sm text-gray-500">
            {tab === 'source' ? '근거 메모가 삭제됐거나 잠겨 있어요.' : '의미가 비슷한 메모를 찾지 못했어요.'}
          </p>
        )}
        {list?.map((m) => (
          <Link
            key={m.id}
            href={`/memo/${m.id}`}
            className="block rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-950 px-3.5 py-3 hover:border-violet-300 dark:hover:border-violet-700 transition-colors"
          >
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 line-clamp-1">
              {m.title ? highlight(m.title, query) : '제목 없음'}
            </p>
            {m.contentText && (
              <p className="mt-1 text-[12.5px] leading-relaxed text-gray-600 dark:text-gray-400 line-clamp-2">
                {highlight(getSnippet(m.contentText, query, 40), query)}
              </p>
            )}
            <p className="mt-1.5 text-[11.5px] text-gray-500">
              {format(parseISO(m.updatedAt), 'yyyy년 M월 d일', { locale: ko })}
              {tab === 'similar' && nearest[m.id] && sourceTitle.get(nearest[m.id]) && (
                <span className="text-violet-600 dark:text-violet-400"> · ‘{sourceTitle.get(nearest[m.id])}’와 비슷해요</span>
              )}
            </p>
          </Link>
        ))}
      </div>

      {/* 하단 버튼 */}
      <div className="flex gap-2 border-t border-gray-200 dark:border-gray-800 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {interest.isWiki && (
          <button
            type="button"
            onClick={openInGraph}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-[13.5px] font-semibold text-gray-800 dark:text-gray-200"
          >
            <Network size={15} /> 그래프에서 보기
          </button>
        )}
        <button
          type="button"
          onClick={openInList}
          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-[13.5px] font-semibold text-white"
        >
          <List size={15} /> 메모 목록에서 보기
        </button>
      </div>
    </>
  )
}
