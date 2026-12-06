'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { ChevronDown, ChevronRight, Layers, Loader2, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categoryStyle } from '@/lib/ai/interestCategories'
import { prepareMemoSearch, memoSearchHref } from '@/lib/memos/openMemoSearch'
import { readUrlParam, replaceUrlParams } from '@/lib/ui/urlParams'
import KeywordMemosSheet, { type SheetInterest } from './KeywordMemosSheet'

/**
 * 관심사 분석 (v2) — 2026-12 개편
 *
 * 이전(BubbleChart): AI가 지은 카테고리·추정 빈도로 버블 + 카드 2단 구성, 키워드를 누르면 메모 검색.
 * 지금: 고정 카테고리 비중 막대 + 카테고리 아코디언, 숫자는 근거 메모 수,
 *       키워드를 누르면 근거 메모 시트(KeywordMemosSheet)가 바로 열린다.
 * 분석 결과 형식: /api/ai/insights?type=interest 의 v: 2 (lib/ai/interestGrounding.ts)
 */

type Trend = 'recent' | 'steady' | null

interface Interest extends SheetInterest {
  trend: Trend
}

interface InterestResult {
  v?: number
  interests: Interest[]
  categories: { name: string; count: number }[]
  topCategory: string | null
  cached?: boolean
  cachedAt?: string
  scope?: { mode: 'diverse' | 'recent-only'; total: number; recent: number; representative: number }
  changes?: { added: string[]; removed: string[]; prevAt?: string }
}

type Filter = 'all' | 'recent' | 'steady'

const FILTERS: { id: Filter; label: string; dot?: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'recent', label: '최근 부상', dot: '#E8590C' },
  { id: 'steady', label: '꾸준히', dot: '#0E9F6E' },
]

export default function InterestAnalysis() {
  const router = useRouter()
  const [result, setResult] = useState<InterestResult | null>(null)
  const [legacy, setLegacy] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  /** 펼친 카테고리 — null이면 기본값(첫 카테고리만 펼침) */
  const [openCats, setOpenCats] = useState<Set<string> | null>(null)
  const [showChanges, setShowChanges] = useState(false)
  const [selected, setSelectedState] = useState<Interest | null>(null)

  /** 시트 열림 상태를 주소(?kw=)에 남긴다 — 근거 메모로 들어갔다 뒤로 오면 시트를 다시 연다 */
  const setSelected = useCallback((it: Interest | null) => {
    setSelectedState(it)
    replaceUrlParams({ kw: it ? it.keyword : null })
  }, [])

  const load = useCallback(async (mode: 'cache_only' | 'generate' | 'force' = 'generate') => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ type: 'interest' })
      if (mode === 'cache_only') params.set('cache_only', '1')
      if (mode === 'force') params.set('force', '1')
      const res = await fetch(`/api/ai/insights?${params}`)
      const data = await res.json()
      if (data.none) return // 캐시 없음 — 빈 상태 유지 (AI 호출 안 함)
      if (!res.ok || data.error) {
        if (data.error === 'no_data') setError('분석할 메모가 없습니다. 먼저 메모를 작성해보세요!')
        else setError(data.error ?? `분석 중 오류가 발생했어요. (${res.status})`)
        return
      }
      // 개편 전 캐시(근거 메모 없음) — 화면만 비우고 재분석 안내 (자동 AI 호출 없음)
      if (data.v !== 2 || !Array.isArray(data.interests)) {
        if (mode === 'cache_only') { setLegacy(true); return }
        setError('AI 응답 형식이 올바르지 않습니다. 다시 시도해주세요.')
        return
      }
      setLegacy(false)
      setOpenCats(null)
      setShowChanges(false)
      setResult(data)
      // 뒤로가기로 돌아온 경우: 보던 키워드 시트 복원 (첫 캐시 로드 때만)
      if (mode === 'cache_only') {
        const kw = readUrlParam('kw')
        const hit = kw ? (data as InterestResult).interests.find((i) => i.keyword === kw) : undefined
        if (hit) setSelectedState(hit)
        else if (kw) replaceUrlParams({ kw: null })
      }
    } catch {
      setError('네트워크 오류가 발생했어요. 연결 상태를 확인하고 다시 시도해주세요.')
    } finally {
      setLoading(false)
    }
  }, [])

  // 마운트 시 캐시 결과만 자동 로드 (AI 호출·한도 차감 없음)
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 마운트 시 캐시 로더 (loading 상태 동기 설정)
  useEffect(() => { load('cache_only') }, [load])

  const interests = useMemo(() => result?.interests ?? [], [result])
  const visible = useMemo(
    () => (filter === 'all' ? interests : interests.filter((i) => i.trend === filter)),
    [interests, filter],
  )
  const groups = useMemo(() => {
    const byCat = new Map<string, Interest[]>()
    for (const it of visible) {
      const list = byCat.get(it.category) ?? []
      list.push(it)
      byCat.set(it.category, list)
    }
    // 카테고리 순서 = 서버의 근거 메모 수 순
    return (result?.categories ?? [])
      .filter((c) => byCat.has(c.name))
      .map((c) => ({ ...c, items: byCat.get(c.name)! }))
  }, [visible, result])

  const totalCatCount = (result?.categories ?? []).reduce((s, c) => s + c.count, 0)
  const top = result?.categories[0]
  const effectiveOpen = openCats ?? new Set(groups[0] ? [groups[0].name] : [])

  function toggleCat(name: string) {
    const next = new Set(effectiveOpen)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    setOpenCats(next)
  }

  function openKeyword(keyword: string) {
    const hit = interests.find((i) => i.keyword === keyword)
    if (hit) { setSelected(hit); return }
    // 뜸해진 관심사 등 이번 결과에 없는 키워드 → 메모 검색
    prepareMemoSearch(keyword)
    router.push(memoSearchHref(keyword))
  }

  const analyzedAt = result?.cachedAt ? parseISO(result.cachedAt) : result ? new Date() : null

  return (
    <div className="mx-auto w-full max-w-2xl p-4 md:p-6 space-y-4">
      {/* 헤더 */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">관심사 분석</h3>
          <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
            {result?.scope
              ? `메모 ${result.scope.total}개 기준${analyzedAt ? ` · ${format(analyzedAt, 'M월 d일', { locale: ko })} 분석` : ''}`
              : 'AI가 메모에서 관심사를 찾고, 근거가 된 메모까지 연결해드려요'}
          </p>
        </div>
        <button
          onClick={() => load(result ? 'force' : 'generate')}
          disabled={loading}
          className="flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {loading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
          {result || legacy ? '재분석' : '분석하기'}
        </button>
      </div>

      {error && <p className="text-sm text-red-500" role="alert">{error}</p>}

      {/* 빈 상태 / 개편 전 캐시 */}
      {!result && !loading && !error && (
        <div className="flex h-48 flex-col items-center justify-center gap-3 text-center text-gray-500">
          <Layers size={36} className="opacity-30" />
          <p className="text-sm">
            {legacy
              ? <>분석 방식이 바뀌었어요.<br />다시 분석하면 키워드마다 근거 메모까지 보여드려요.</>
              : '분석하기 버튼을 눌러 관심사를 확인해보세요'}
          </p>
        </div>
      )}

      {/* 로딩 */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          <div className="h-36 rounded-2xl bg-gray-100 dark:bg-gray-800" />
          <div className="h-12 rounded-xl bg-gray-100 dark:bg-gray-800" />
          <div className="h-64 rounded-2xl bg-gray-100 dark:bg-gray-800" />
        </div>
      )}

      {result && !loading && (
        <>
          {/* 카테고리 비중 */}
          {top && totalCatCount > 0 && (
            <section className="rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
              <p className="text-xs text-gray-600 dark:text-gray-400">가장 많이 다룬 주제</p>
              <p className="mt-1 mb-3.5 text-lg font-bold text-gray-900 dark:text-white">
                {top.name}{' '}
                <span className="text-sm font-semibold text-violet-600 dark:text-violet-400">
                  {Math.round((top.count / totalCatCount) * 100)}%
                </span>
              </p>
              <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="카테고리별 근거 메모 비중">
                {result.categories.map((c) => (
                  <div key={c.name} style={{ flex: c.count, backgroundColor: categoryStyle(c.name).dot }} />
                ))}
              </div>
              <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-2 text-xs text-gray-700 dark:text-gray-300">
                {result.categories.map((c) => (
                  <span key={c.name} className="flex items-center gap-1.5">
                    <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ backgroundColor: categoryStyle(c.name).dot }} aria-hidden="true" />
                    {c.name} <span className="text-gray-500">{c.count}</span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* 지난 분석 대비 변화 — 한 줄 요약, 눌러서 펼침 */}
          {result.changes && (result.changes.added.length > 0 || result.changes.removed.length > 0) && (
            <section className="rounded-xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900">
              <button
                type="button"
                onClick={() => setShowChanges((v) => !v)}
                aria-expanded={showChanges}
                className="flex w-full items-center gap-2 px-4 py-3 text-left text-[12.5px]"
              >
                <span className="font-semibold text-gray-900 dark:text-white">지난 분석 대비</span>
                {result.changes.added.length > 0 && (
                  <span className="text-emerald-700 dark:text-emerald-400">새로 등장 {result.changes.added.length}</span>
                )}
                {result.changes.added.length > 0 && result.changes.removed.length > 0 && <span className="text-gray-400">·</span>}
                {result.changes.removed.length > 0 && (
                  <span className="text-gray-600 dark:text-gray-400">뜸해짐 {result.changes.removed.length}</span>
                )}
                {showChanges
                  ? <ChevronDown size={15} className="ml-auto text-gray-400" />
                  : <ChevronRight size={15} className="ml-auto text-gray-400" />}
              </button>
              {showChanges && (
                <div className="space-y-2.5 border-t border-gray-100 dark:border-gray-800 px-4 py-3">
                  {result.changes.prevAt && (
                    <p className="text-[11px] text-gray-500">{format(parseISO(result.changes.prevAt), 'M월 d일', { locale: ko })} 분석과 비교</p>
                  )}
                  {result.changes.added.length > 0 && (
                    <ChangeChips label="새로 등장" tone="added" keywords={result.changes.added} onPick={openKeyword} />
                  )}
                  {result.changes.removed.length > 0 && (
                    <ChangeChips label="뜸해짐" tone="removed" keywords={result.changes.removed} onPick={openKeyword} />
                  )}
                </div>
              )}
            </section>
          )}

          {/* 필터 */}
          <div className="flex gap-1.5 pt-1" role="group" aria-label="키워드 필터">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  'flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] transition-colors',
                  filter === f.id
                    ? 'bg-gray-900 font-semibold text-white dark:bg-white dark:text-gray-900'
                    : 'border border-gray-200 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300',
                )}
              >
                {f.dot && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: f.dot }} aria-hidden="true" />}
                {f.label}
              </button>
            ))}
          </div>

          {/* 카테고리 아코디언 */}
          {groups.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">이 조건에 맞는 키워드가 없어요.</p>
          ) : (
            <section className="overflow-hidden rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-800">
              {groups.map((g) => {
                const open = effectiveOpen.has(g.name)
                const st = categoryStyle(g.name)
                return (
                  <div key={g.name} className={cn(open && 'bg-violet-50/40 dark:bg-violet-950/10')}>
                    <button
                      type="button"
                      onClick={() => toggleCat(g.name)}
                      aria-expanded={open}
                      className="flex w-full items-center gap-2.5 px-4 py-3.5 text-left"
                    >
                      <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: st.dot }} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-bold text-gray-900 dark:text-white">{g.name}</span>
                        {!open && (
                          <span className="block truncate text-xs text-gray-600 dark:text-gray-400">
                            {g.items.slice(0, 3).map((i) => i.keyword).join(' · ')}
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-gray-600 dark:text-gray-400">메모 {g.count}개</span>
                      <ChevronDown size={16} className={cn('text-gray-500 transition-transform', open && 'rotate-180')} />
                    </button>
                    {open && (
                      <div className="flex flex-wrap gap-2 px-4 pb-4">
                        {g.items.map((it) => (
                          <button
                            key={it.keyword}
                            type="button"
                            onClick={() => setSelected(it)}
                            title={`'${it.keyword}' 근거 메모 ${it.count}개 보기`}
                            className={cn(
                              'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-transform hover:scale-[1.03]',
                              it.isWiki
                                ? 'border-violet-200 bg-violet-100/70 text-violet-800 dark:border-violet-800 dark:bg-violet-900/40 dark:text-violet-200'
                                : 'border-gray-200 bg-gray-50 text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200',
                            )}
                          >
                            {it.isWiki && <span className="text-[10.5px] font-bold text-violet-600 dark:text-violet-300" aria-label="위키">[[ ]]</span>}
                            {it.keyword}
                            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{it.count}</span>
                            {it.trend === 'recent' && (
                              <span className="rounded-md bg-orange-50 px-1.5 text-[10.5px] font-semibold text-orange-700 dark:bg-orange-950/40 dark:text-orange-300">최근</span>
                            )}
                            {it.trend === 'steady' && (
                              <span className="rounded-md bg-emerald-50 px-1.5 text-[10.5px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">꾸준</span>
                            )}
                          </button>
                        ))}
                        <p className="mt-1 w-full text-[11.5px] text-gray-500">숫자는 근거 메모 수 · 키워드를 누르면 메모가 바로 열려요</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </section>
          )}

          {result.scope && (
            <p className="pb-4 text-[11.5px] leading-relaxed text-gray-500">
              {result.scope.mode === 'diverse'
                ? `분석 범위: 최근 메모 ${result.scope.recent}개 + 주제별 대표 메모 ${result.scope.representative}개(전체 ${result.scope.total}개 요약).`
                : `분석 범위: 최근 메모 ${result.scope.recent}개.`}
              {' '}근거 메모에는 같은 주제로 묶인 메모와 같은 위키를 쓴 메모가 함께 들어가요.
            </p>
          )}
        </>
      )}

      {selected && <KeywordMemosSheet interest={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

function ChangeChips({ label, tone, keywords, onPick }: {
  label: string
  tone: 'added' | 'removed'
  keywords: string[]
  onPick: (k: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={cn('mr-1 text-[11.5px] font-semibold', tone === 'added' ? 'text-emerald-700 dark:text-emerald-400' : 'text-gray-600 dark:text-gray-400')}>
        {label}
      </span>
      {keywords.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onPick(k)}
          className={cn(
            'rounded-full border px-2.5 py-1 text-xs',
            tone === 'added'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
              : 'border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-300',
          )}
        >
          {k}
        </button>
      ))}
    </div>
  )
}
