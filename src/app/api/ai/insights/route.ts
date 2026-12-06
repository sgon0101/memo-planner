import { NextRequest } from 'next/server'
import { format, subDays, subHours } from 'date-fns'
import { createClient } from '@/lib/supabase/server'
import { anthropic, HAIKU_MODEL } from '@/lib/ai/claude'
import { gapAnalysisPrompt, interestAnalysisPrompt } from '@/lib/ai/prompts'
import { extractMemoTexts } from '@/lib/ai/analyzer'
import { selectMemosForAnalysis, type MemoSelection } from '@/lib/ai/select'
import { INTEREST_CATEGORIES } from '@/lib/ai/interestCategories'
import { groundInterests, type PromptSource, type TextEntry, type WikiEntry } from '@/lib/ai/interestGrounding'
import { buildCanonicalMap, wikiKey } from '@/lib/wiki/normalize'
import type { SupabaseClient } from '@supabase/supabase-js'
import { checkRateLimit, rateLimitResponse } from '@/lib/security/rateLimit'

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const params = new URL(req.url).searchParams
  const type = params.get('type') ?? 'gap'
  const force = params.get('force') === '1'
  const cacheOnly = params.get('cache_only') === '1' // 캐시 조회만 — AI 호출·한도 차감 없음
  const cacheKey = type === 'interest' ? 'insights_interest' : 'insights_gap'
  const todayStr = format(new Date(), 'yyyy-MM-dd')

  // 24h 캐시 확인 (force=1이면 건너뜀)
  if (!force) {
    const { data: cached } = await supabase
      .from('retro_reports')
      .select('report_json, created_at')
      .eq('user_id', user.id)
      .eq('period', cacheKey)
      .gte('created_at', format(subDays(new Date(), 1), "yyyy-MM-dd'T'HH:mm:ssxxx"))
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    // 관심사: 개편 전(v2 아님) 캐시는 cache_only 조회에만 돌려준다(화면이 재분석 안내) —
    // 분석하기를 누르면 무시하고 새로 분석해야 근거 메모가 생긴다
    const report = cached?.report_json as Record<string, unknown> | undefined
    const staleInterest = type === 'interest' && report?.v !== 2 && !cacheOnly
    if (report && !staleInterest) {
      return Response.json({ ...report, cached: true, cachedAt: cached!.created_at })
    }
  }

  // cache_only: 캐시 없음을 알리고 종료 (탭 진입만으로 AI 호출·한도 차감되던 문제 방지)
  if (cacheOnly) {
    return Response.json({ none: true })
  }

  // 임베딩 기반 선별: 최근 20개(최근성) + 전체 이력 클러스터 대표(주제 커버리지)
  // 임베딩 부족·오류 시 recent-only로 자동 강등 (기존 동작과 동일)
  const [selection, { data: plans }] = await Promise.all([
    selectMemosForAnalysis(supabase, user.id),
    supabase.from('plans').select('title').eq('user_id', user.id).order('created_at', { ascending: false }).limit(30),
  ])

  const memoTexts = extractMemoTexts(
    selection.recent.map((m) => ({ title: m.title, content_text: m.content_text ?? '', tags: m.tags ?? [] }))
  )
  const representativeTexts = selection.representative.map((m) => {
    const preview = (m.content_text ?? '').slice(0, 200)
    const sizeNote = m.clusterSize && m.clusterSize > 1 ? ` (유사 메모 ${m.clusterSize}개 대표)` : ''
    return `${m.title}${preview ? ` — ${preview}` : ''}${sizeNote}`
  })
  const planTitles = (plans ?? []).map((p) => p.title)

  if (memoTexts.length === 0) {
    return Response.json({ error: 'no_data' })
  }

  // 일일 호출 한도 — 캐시 히트는 위에서 이미 반환됐으므로 실제 AI 호출에만 카운트
  const rate = await checkRateLimit(supabase, 'ai-insights')
  if (!rate.ok) return rateLimitResponse(rate.message)

  const scopeOpts = { representativeTexts, totalMemos: selection.totalMemos }

  // 관심사: 메모 번호 ↔ id 대응 + 위키 어휘 (근거 메모 고정용)
  const interestCtx = type === 'interest'
    ? await buildInterestContext(supabase, user.id, selection, memoTexts, representativeTexts)
    : null

  const prompt = interestCtx
    ? interestAnalysisPrompt(interestCtx.recent, interestCtx.representative, interestCtx.vocabulary, INTEREST_CATEGORIES, { totalMemos: selection.totalMemos })
    : gapAnalysisPrompt(memoTexts, planTitles, scopeOpts)

  try {
    const message = await anthropic.messages.create({
      model: HAIKU_MODEL,
      max_tokens: 8192,
      system: 'You must respond with only a valid JSON object. No explanation, no markdown, no code blocks — raw JSON only.',
      messages: [{ role: 'user', content: prompt }],
    })

    const raw = message.content[0].type === 'text' ? message.content[0].text : ''
    let result = extractJSON(raw)

    // 관심사 v2: 근거 메모 id·고정 카테고리·실제 메모 수로 변환 (근거 없는 키워드는 버림)
    if (interestCtx) {
      const grounded = groundInterests(result.interests, interestCtx.sources, interestCtx.wikiIndex, interestCtx.recentIds, interestCtx.texts)
      if (grounded.interests.length === 0) {
        return Response.json({ error: '분석 결과에서 근거 메모를 찾지 못했어요. 다시 시도해주세요.' }, { status: 502 })
      }
      result = { v: 2, ...grounded }
    }

    // 분석 범위 메타 — UI 범위 문구용 (캐시에도 함께 저장)
    result.scope = {
      mode: selection.mode,
      total: selection.totalMemos,
      recent: selection.recent.length,
      representative: selection.representative.length,
      plans: planTitles.length,
    }

    // 관심사 변화 추적 — 직전 분석(20시간 이전 스냅샷)과 키워드 비교
    // count는 실행마다 표현이 달라질 수 있어 "등장/사라짐"만 비교 (안정적)
    if (type === 'interest') {
      const { data: prevRows } = await supabase
        .from('retro_reports')
        .select('report_json, created_at')
        .eq('user_id', user.id)
        .eq('period', cacheKey)
        .lt('created_at', format(subHours(new Date(), 20), "yyyy-MM-dd'T'HH:mm:ssxxx"))
        .order('created_at', { ascending: false })
        .limit(1)
      const prev = prevRows?.[0]?.report_json as { interests?: { keyword: string }[] } | undefined
      const curInterests = result.interests as { keyword: string }[] | undefined
      if (prev?.interests?.length && Array.isArray(curInterests)) {
        const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '')
        const prevSet = new Set(prev.interests.map((i) => norm(i.keyword)))
        const curSet = new Set(curInterests.map((i) => norm(i.keyword)))
        const added = curInterests.filter((i) => !prevSet.has(norm(i.keyword))).map((i) => i.keyword).slice(0, 8)
        const removed = prev.interests.filter((i) => !curSet.has(norm(i.keyword))).map((i) => i.keyword).slice(0, 8)
        if (added.length || removed.length) {
          result.changes = { added, removed, prevAt: prevRows![0].created_at }
        }
      }
    }

    // 캐시 저장
    await supabase.from('retro_reports').insert({
      user_id: user.id,
      period: cacheKey,
      period_start: todayStr,
      report_json: result,
    })

    return Response.json(result)
  } catch (err) {
    const msg = err instanceof Error ? err.message : '알 수 없는 오류'
    return Response.json({ error: `분석 실패: ${msg}` }, { status: 500 })
  }
}

function extractJSON(text: string): Record<string, unknown> {
  try { return JSON.parse(text.trim()) } catch {}

  const codeBlock = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (codeBlock) {
    try { return JSON.parse(codeBlock[1].trim()) } catch {}
  }

  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start !== -1 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)) } catch {}
  }

  throw new Error('응답에서 JSON을 찾을 수 없습니다.')
}

/** 위키 어휘 상한 — 프롬프트에 넣는 대표 표기 수 (메모 수 많은 순) */
const VOCAB_LIMIT = 80

/**
 * 관심사 분석 컨텍스트: 프롬프트용 번호 메모, 번호 → 메모 id, 위키 인덱스·어휘, 본문 일치용 텍스트.
 * 조회가 실패해도 분석은 진행한다 (어휘·위키·본문 일치 확장만 빠짐).
 */
async function buildInterestContext(
  supabase: SupabaseClient,
  userId: string,
  selection: MemoSelection,
  recentTexts: string[],
  representativeTexts: string[],
) {
  const sources = new Map<number, PromptSource>()
  const recent = selection.recent.map((m, i) => {
    sources.set(i + 1, { ids: [m.id], kind: 'recent' })
    return { no: i + 1, text: recentTexts[i] ?? m.title }
  })
  const offset = recent.length
  const representative = selection.representative.map((m, i) => {
    const no = offset + i + 1
    sources.set(no, { ids: [m.id], kind: 'rep', clusterSize: m.clusterSize })
    return { no, text: representativeTexts[i] ?? m.title }
  })
  const recentIds = new Set(selection.recent.map((m) => m.id))

  const wikiIndex = new Map<string, WikiEntry>()
  const texts: TextEntry[] = []
  let vocabulary: string[] = []
  // 위키 인덱스 + 본문 일치용 텍스트 (잠금·삭제 제외). 메모 수천 개 규모까지는 한 번에 받아 메모리에서 검사
  const { data: rows, error } = await supabase
    .from('memos')
    .select('id, title, content_text, wiki_links')
    .eq('user_id', userId)
    .eq('is_deleted', false)
    .eq('is_locked', false)
    .limit(5000)
  if (error) {
    console.warn('[ai/insights] wiki/text index skip:', error.message)
  } else {
    for (const r of rows ?? []) {
      texts.push({ id: r.id as string, hay: wikiKey(`${r.title ?? ''} ${r.content_text ?? ''}`) })
    }
    const entries: { label: string; count: number }[] = []
    for (const r of rows ?? []) for (const w of (r.wiki_links as string[] | null) ?? []) entries.push({ label: w, count: 1 })
    const canonical = buildCanonicalMap(entries, wikiKey)
    for (const r of rows ?? []) {
      for (const w of (r.wiki_links as string[] | null) ?? []) {
        const key = wikiKey(w.trim())
        const label = canonical.get(key)
        if (!key || !label) continue
        let entry = wikiIndex.get(key)
        if (!entry) { entry = { label, memoIds: [] }; wikiIndex.set(key, entry) }
        if (!entry.memoIds.includes(r.id as string)) entry.memoIds.push(r.id as string)
      }
    }
    vocabulary = [...wikiIndex.values()]
      .sort((a, b) => b.memoIds.length - a.memoIds.length)
      .slice(0, VOCAB_LIMIT)
      .map((e) => e.label)
  }

  return { recent, representative, sources, recentIds, wikiIndex, texts, vocabulary }
}
