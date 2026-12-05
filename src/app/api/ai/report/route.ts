import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { anthropic, MODEL } from '@/lib/ai/claude'
import { retroReportPrompt } from '@/lib/ai/prompts'
import { extractMemoTexts, extractTopTags } from '@/lib/ai/analyzer'
import { checkRateLimit, rateLimitResponse } from '@/lib/security/rateLimit'
import { messageText, parseJsonObject, describeAnthropicError } from '@/lib/source-note/claudeCall'
import { format, subDays, subMonths, subQuarters, subYears } from 'date-fns'

// 리포트 형식을 도구 입력 스키마로 강제 — 자유 텍스트 JSON은 문장 속 따옴표·앞뒤 설명으로 파싱이 깨질 수 있음
const REPORT_TOOL = {
  name: 'save_retro_report',
  description: '회고 리포트를 저장합니다. 모든 문장은 한국어로 작성합니다.',
  input_schema: {
    type: 'object' as const,
    properties: {
      headline: { type: 'string', description: '이 기간을 한 문장으로' },
      achievements: { type: 'array', items: { type: 'string' }, description: '성취 3개' },
      improvements: { type: 'array', items: { type: 'string' }, description: '개선점 2개' },
      nextGoals: { type: 'array', items: { type: 'string' }, description: '다음 목표 3개' },
      encouragement: { type: 'string', description: '격려 메시지 (2~3문장)' },
    },
    required: ['headline', 'achievements', 'improvements', 'nextGoals', 'encouragement'],
  },
}

const PERIOD_LABELS: Record<string, string> = {
  week: '최근 1주일', month: '최근 1개월', quarter: '최근 3개월', year: '최근 1년',
}

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const params = new URL(req.url).searchParams
  const period = (params.get('period') ?? 'week') as 'week' | 'month' | 'quarter' | 'year'
  const cacheOnly = params.get('cache_only') === '1' // 캐시 조회만 — AI 호출·한도 차감 없음
  const force = params.get('force') === '1'          // 캐시 무시하고 재생성

  const now = new Date()
  const start = period === 'week' ? subDays(now, 7)
    : period === 'month' ? subMonths(now, 1)
    : period === 'quarter' ? subQuarters(now, 1)
    : subYears(now, 1)
  const startStr = format(start, 'yyyy-MM-dd')

  // 캐시 확인 (24시간 이내) — force=1이면 건너뜀
  if (!force) {
    const { data: cached } = await supabase
      .from('retro_reports')
      .select('*')
      .eq('user_id', user.id)
      .eq('period', period)
      .gte('created_at', format(subDays(now, 1), "yyyy-MM-dd'T'HH:mm:ssxxx"))
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (cached?.report_json && (cached.report_json as Record<string, unknown>).headline) {
      return Response.json({ ...cached.report_json, cached: true, cachedAt: cached.created_at })
    }
  }

  // cache_only: 캐시 없음을 알리고 종료 (탭 진입 시 의도치 않은 AI 호출 방지)
  if (cacheOnly) {
    return Response.json({ none: true })
  }

  const [{ data: memos }, { data: allPlans }] = await Promise.all([
    // 잠금 메모는 AI 분석에서 제외 (그래프 분석과 동일 규칙)
    supabase.from('memos').select('title,content_text,tags').eq('user_id', user.id).eq('is_deleted', false).eq('is_locked', false).gte('created_at', startStr),
    supabase.from('plans').select('title,is_completed').eq('user_id', user.id).gte('created_at', startStr),
  ])

  const memoTexts = extractMemoTexts(memos ?? [])
  const topTags = extractTopTags(memos ?? [])
  const completed = (allPlans ?? []).filter((p) => p.is_completed).length

  // 데이터가 아예 없으면 AI 호출 없이 안내
  if (memoTexts.length === 0 && (allPlans?.length ?? 0) === 0) {
    return Response.json({ error: 'no_data' })
  }

  const prompt = retroReportPrompt(
    PERIOD_LABELS[period],
    memos?.length ?? 0,
    completed,
    allPlans?.length ?? 0,
    topTags,
    memoTexts,
  )

  // 일일 호출 한도 — 캐시 히트는 위에서 이미 반환됐으므로 실제 AI 호출에만 카운트
  const rate = await checkRateLimit(supabase, 'ai-report')
  if (!rate.ok) return rateLimitResponse(rate.message)

  let message
  try {
    message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 3000,
      tools: [REPORT_TOOL],
      tool_choice: { type: 'tool', name: REPORT_TOOL.name },
      messages: [{ role: 'user', content: prompt }],
    })
  } catch (e) {
    // API 오류가 throw되면 HTML 500이 내려가 클라이언트가 '네트워크 오류'로 오인 — JSON으로 사유 전달
    const { message: msg, status } = describeAnthropicError(e as { status?: number; message: string })
    console.error('[ai/report] Anthropic error:', (e as Error).message)
    return Response.json({ error: msg }, { status })
  }

  let reportJson: Record<string, unknown> | null = null
  let failCode = 'no_tool'
  const toolBlock = message.content.find((b) => b.type === 'tool_use')
  if (toolBlock && toolBlock.type === 'tool_use') {
    reportJson = toolBlock.input as Record<string, unknown>
    failCode = 'bad_input'
  } else {
    // 도구 블록이 없을 때만 텍스트 JSON으로 폴백
    try { reportJson = parseJsonObject(messageText(message)) } catch { reportJson = null }
  }
  if (message.stop_reason === 'max_tokens') failCode = 'max_tokens'

  if (!reportJson || typeof reportJson.headline !== 'string' || !reportJson.headline.trim()) {
    // 실패를 캐시에 저장하면 사용자가 24시간 동안 빈 리포트를 보게 됨 — 저장 금지
    console.error('[ai/report] invalid output:', failCode, message.stop_reason, JSON.stringify(message.content).slice(0, 500))
    const msg = failCode === 'max_tokens'
      ? '리포트가 너무 길어 잘렸어요. 다시 시도해주세요.'
      : '리포트 생성에 실패했어요. 다시 시도해주세요.'
    // 화면에 코드를 남겨 원인을 바로 알 수 있게 (Vercel 로그 없이도 진단)
    return Response.json({ error: `${msg} (${failCode})` }, { status: 500 })
  }

  // 캐시 저장
  await supabase.from('retro_reports').insert({
    user_id: user.id,
    period,
    period_start: startStr,
    report_json: reportJson,
  })

  return Response.json(reportJson)
}
