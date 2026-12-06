/**
 * 관심사 키워드 시트의 '비슷한 메모'
 *
 * POST /api/memos/similar-set  { keyword: string, ids: string[] }
 *   keyword: 시트의 키워드 (예: "다정함")
 *   ids:     그 키워드의 근거 메모 id (결과에서 제외, 근거 메모 묶음의 기준이 됨)
 *
 * 방식 (2026-12-06 검증 — supabase/migrations/0026_similar_to_memo_set.sql 머리말):
 *   키워드 단어 의미 검색 순위 + 근거 메모 중심(공통 성분 제거) 순위를 RRF로 결합.
 *   위키 메모를 20%씩 숨겨 다시 찾는 실험에서 recall@10 0.482(단어 검색만) → 0.587.
 *
 * 0026 RPC가 아직 없거나 실패하면 기존 단어 의미 검색(match_memos)으로 강등한다 — 시트를 막지 않는다.
 * 응답: { results: Memo[], nearest: { [memoId]: 가장 닮은 근거 메모 id }, mode: 'fused' | 'keyword' }
 */

import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { embedText } from '@/lib/ai/embeddings'
import { LIST_COLS, toMemo } from '@/lib/memos/shared'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_IDS = 300
const LIMIT = 30
const KEYWORD_THRESHOLD = 0.3
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 })

    const body = (await req.json().catch(() => null)) as { keyword?: unknown; ids?: unknown } | null
    const keyword = typeof body?.keyword === 'string' ? body.keyword.trim().slice(0, 100) : ''
    const ids = Array.isArray(body?.ids)
      ? [...new Set(body.ids.filter((x): x is string => typeof x === 'string' && UUID.test(x)))].slice(0, MAX_IDS)
      : []
    if (!keyword && ids.length === 0) return Response.json({ results: [], nearest: {}, mode: 'keyword' })

    let queryEmbedding: number[] | null = null
    if (keyword.length >= 2) {
      try { queryEmbedding = await embedText(keyword) } catch (e) {
        console.warn('[memos/similar-set] embed skip:', e instanceof Error ? e.message : e)
      }
    }

    let ranked: { id: string; nearest_id: string | null }[] | null = null
    let mode: 'fused' | 'keyword' = 'fused'

    const { data: fused, error: rpcErr } = await supabase.rpc('similar_to_memo_set', {
      p_ids: ids,
      p_query: queryEmbedding,
      p_limit: LIMIT,
    })
    if (!rpcErr) {
      ranked = (fused ?? []) as { id: string; nearest_id: string | null }[]
    } else {
      // 0026 미적용 등 — 기존 단어 의미 검색으로 강등
      console.warn('[memos/similar-set] fused rpc unavailable, keyword fallback:', rpcErr.message)
      mode = 'keyword'
      if (queryEmbedding) {
        const { data: matches, error: mErr } = await supabase.rpc('match_memos', {
          query_embedding: queryEmbedding,
          match_threshold: KEYWORD_THRESHOLD,
          match_count: LIMIT + ids.length,
          exclude_id: null,
          user_id_filter: user.id,
        })
        if (mErr) console.error('[memos/similar-set] match_memos', mErr)
        const exclude = new Set(ids)
        ranked = ((matches ?? []) as { id: string }[])
          .filter((m) => !exclude.has(m.id))
          .slice(0, LIMIT)
          .map((m) => ({ id: m.id, nearest_id: null }))
      } else {
        ranked = []
      }
    }

    const order = ranked.map((r) => r.id)
    if (order.length === 0) return Response.json({ results: [], nearest: {}, mode })

    const { data: rows, error: rowErr } = await supabase
      .from('memos')
      .select(LIST_COLS)
      .in('id', order)
      .eq('is_deleted', false)
      .eq('is_locked', false)
    if (rowErr) {
      console.error('[memos/similar-set] rows', rowErr)
      return Response.json({ results: [], nearest: {}, mode })
    }

    const pos = new Map(order.map((id, i) => [id, i]))
    const results = (rows ?? [])
      .slice()
      .sort((a, b) => (pos.get((a as { id: string }).id) ?? 99) - (pos.get((b as { id: string }).id) ?? 99))
      .map((r) => toMemo(r as Record<string, unknown>))
    const nearest = Object.fromEntries(ranked.filter((r) => r.nearest_id).map((r) => [r.id, r.nearest_id]))

    return Response.json({ results, nearest, mode })
  } catch (err) {
    console.error('[memos/similar-set] unexpected', err)
    return Response.json({ results: [], nearest: {}, mode: 'keyword' })
  }
}
