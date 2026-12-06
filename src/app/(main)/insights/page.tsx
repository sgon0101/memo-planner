'use client'

import { useState, useEffect, useSyncExternalStore, Suspense } from 'react'
import dynamic from 'next/dynamic'
import { MessageCircle, TrendingUp, PieChart, BookOpen, UserCircle, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { readUrlParam, replaceUrlParams } from '@/lib/ui/urlParams'
import { InsightsSkeleton } from '@/components/ui/Skeleton'
// AI 대화(기본 탭)는 미리 읽어 두면 처음에도 스켈레톤 없이 바로 그린다 — components/tabs/lazyTabs.tsx
import { AIChatTab } from '@/components/tabs/lazyTabs'

const GapAnalysis  = dynamic(() => import('@/components/insights/GapAnalysis'),  { loading: () => <InsightsSkeleton />, ssr: false })
const InterestAnalysis = dynamic(() => import('@/components/insights/InterestAnalysis'), { loading: () => <InsightsSkeleton />, ssr: false })
const RetroReport  = dynamic(() => import('@/components/insights/RetroReport'),  { loading: () => <InsightsSkeleton />, ssr: false })
const UserProfile  = dynamic(() => import('@/components/insights/UserProfile'),  { loading: () => <InsightsSkeleton />, ssr: false })

const TABS = [
  { id: 'chat',    label: 'AI 대화',     icon: MessageCircle },
  { id: 'profile', label: '나의 프로필', icon: UserCircle },
  { id: 'gap',     label: '갭 분석',     icon: TrendingUp },
  { id: 'bubble',  label: '관심사 분석', icon: PieChart },
  { id: 'retro',   label: '회고 리포트', icon: BookOpen },
] as const

type TabId = (typeof TABS)[number]['id']

interface UsageInfo {
  buckets: Record<string, { used: number; limit: number }>
}

/** 탭과 사용량 버킷 매핑 — 현재 탭 기준으로 오늘 사용량 표시 */
const TAB_BUCKET: Record<TabId, { bucket: string; label: string }> = {
  chat:    { bucket: 'ai-chat',            label: '대화' },
  profile: { bucket: 'ai-analyze-profile', label: '분석' },
  gap:     { bucket: 'ai-insights',        label: '분석' },
  bubble:  { bucket: 'ai-insights',        label: '분석' },
  retro:   { bucket: 'ai-report',          label: '생성' },
}

/**
 * 탭은 주소의 ?tab=에 남긴다 — 관심사 분석에서 메모로 들어갔다가 뒤로가기를 누르면
 * 기본 탭(AI 대화)이 아니라 보던 탭으로 돌아오도록 (2026-12-06 사용자 신고).
 * AI 대화(기본)는 파라미터 없음.
 */
const TAB_PARAM: Record<TabId, string> = {
  chat: '', profile: 'profile', gap: 'gap', bubble: 'interest', retro: 'retro',
}

function tabFromUrl(): TabId | null {
  const p = readUrlParam('tab')
  if (!p) return null
  return (Object.keys(TAB_PARAM) as TabId[]).find((k) => TAB_PARAM[k] === p) ?? null
}

const noopSubscribe = () => () => {}

export default function InsightsPage() {
  // 앱 안 이동(뒤로가기 포함)에선 첫 렌더부터 주소의 탭으로 — 서버 렌더·hydration 땐 null(기본 탭)
  const urlTab = useSyncExternalStore(noopSubscribe, tabFromUrl, () => null)
  const [picked, setPicked] = useState<TabId | null>(null)
  const tab: TabId = picked ?? urlTab ?? 'chat'

  function setTab(id: TabId) {
    setPicked(id)
    // 다른 탭으로 가면 관심사 시트 키워드(kw)도 지운다
    replaceUrlParams({ tab: TAB_PARAM[id] || null, kw: null })
  }
  const [usage, setUsage] = useState<UsageInfo | null>(null)

  // 오늘 AI 사용량 — 한도를 초과하고 나서야 존재를 알게 되지 않도록 미리 표시
  useEffect(() => {
    let mounted = true
    fetch('/api/ai/usage')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (mounted && d?.buckets) setUsage(d) })
      .catch(() => {})
    return () => { mounted = false }
  }, [tab])

  const currentBucket = usage?.buckets[TAB_BUCKET[tab].bucket]
  const nearLimit = currentBucket && currentBucket.used >= currentBucket.limit * 0.8

  return (
    <div className="flex flex-col h-full overflow-hidden bg-white dark:bg-gray-900">
      {/* 탭 헤더 */}
      <div className="flex-shrink-0 border-b border-gray-200 dark:border-gray-800 px-4 pt-2">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors',
                tab === id
                  ? 'border-violet-600 text-violet-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              )}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
          {currentBucket && (
            <span
              className={cn(
                'ml-auto flex-shrink-0 hidden sm:flex items-center gap-1 text-[10px] pb-1.5 pl-2',
                nearLimit ? 'text-amber-500' : 'text-gray-400 dark:text-gray-500'
              )}
              title={`오늘 ${TAB_BUCKET[tab].label} 사용량 (자정에 초기화)`}
            >
              <Zap size={10} />
              오늘 {TAB_BUCKET[tab].label} {currentBucket.used}/{currentBucket.limit}회
            </span>
          )}
        </div>
      </div>

      {/* 탭 콘텐츠 */}
      <div className={cn('flex-1 overflow-hidden', tab !== 'chat' && 'overflow-y-auto')}>
        {/* AI 대화는 Suspense 밖 — 코드가 덜 읽혔을 때 이 경계의 스켈레톤 대신 이전 화면을 유지하게 (lazyTabs 참고) */}
        {tab === 'chat' && <AIChatTab />}
        <Suspense fallback={<InsightsSkeleton />}>
          {tab === 'profile' && <UserProfile />}
          {tab === 'gap'     && <GapAnalysis />}
          {tab === 'bubble'  && <InterestAnalysis />}
          {tab === 'retro'   && <RetroReport />}
        </Suspense>
      </div>
    </div>
  )
}
