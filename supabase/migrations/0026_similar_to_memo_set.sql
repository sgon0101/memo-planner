-- 0026_similar_to_memo_set.sql
--
-- 관심사 분석 키워드 시트의 '비슷한 메모' — 근거 메모 묶음 + 키워드 의미를 함께 쓰는 RPC.
--
-- 배경 (2026-12-06 검증, 메모 610개 · 메모 5개 이상 위키 34개 · 위키별 5-fold로 20%씩 숨겨 다시 찾기):
--   recall@10 / MRR / hit@10
--   ① 키워드 단어 의미 검색(기존)            0.482 / 0.473 / 0.676
--   ② 근거 메모 중심(공통 성분 제거)          0.519 / 0.526 / 0.741
--   ③ ①+② 순위 결합(RRF 1:1)               0.587 / 0.526 / 0.776   ← 채택
--   (가까운 근거 3개 평균·최근접 1개·2-중심은 ②보다 낮았다)
--
-- 점수:
--   centroid: 사용자 전체 메모 임베딩 평균 g를 빼고(공통 문체·형식 성분 제거) 근거 메모 합 방향과의 코사인
--   keyword : 키워드 임베딩과의 코사인 — 기존 의미 검색과 같은 규칙(0.3 이상, 상위 50개만 순위 인정)
--   fused   : 1/(60+centroid 순위) + 1/(60+keyword 순위)   (keyword 순위가 없으면 앞 항만)
-- 표시 기준: keyword 상위 50 안이거나, centroid 점수가 근거 메모 응집도 하위 25%
--   (각 근거 메모 vs 나머지 근거 중심의 유사도 25번째 백분위) 이상일 때만 — 위키 폭에 따라 자동 조절.
-- 근거 메모가 3개 미만이면 centroid를 쓰지 않는다(키워드만). p_query가 NULL이면 centroid만.
--
-- 보안: SECURITY INVOKER(기본) + user_id = auth.uid(). 잠금·삭제·임베딩 없는 메모 제외.
-- 비용: 메모 수에 비례(610개 ≈ 0.3초, 대부분 임베딩 압축 해제).

CREATE OR REPLACE FUNCTION public.similar_to_memo_set(
  p_ids uuid[],
  p_query vector(1536) DEFAULT NULL,
  p_limit int DEFAULT 30
)
RETURNS TABLE (id uuid, score float, nearest_id uuid)
LANGUAGE sql
STABLE
SET search_path = public, extensions
AS $$
  WITH base AS MATERIALIZED (
    SELECT m.id, (m.embedding::real[])::vector(1536) AS e
    FROM memos m
    WHERE m.user_id = auth.uid()
      AND m.is_deleted = false
      AND m.is_locked = false
      AND m.embedding IS NOT NULL
  ),
  g AS (SELECT avg(e) AS v FROM base),
  src AS MATERIALIZED (
    SELECT b.id, b.e - g.v AS c FROM base b, g WHERE b.id = ANY(p_ids)
  ),
  agg AS (SELECT sum(c) AS s, count(*) AS n FROM src),
  th AS (
    SELECT percentile_cont(0.25) WITHIN GROUP (ORDER BY 1 - (src.c <=> (agg.s - src.c))) AS v
    FROM src, agg WHERE agg.n >= 3
  ),
  cand AS (
    SELECT b.id, b.e - g.v AS c,
      CASE WHEN agg.n >= 3 THEN 1 - ((b.e - g.v) <=> agg.s) END AS cs,
      CASE WHEN p_query IS NOT NULL THEN 1 - (b.e <=> p_query) END AS ks
    FROM base b, g, agg
    WHERE NOT (b.id = ANY(p_ids))
  ),
  ranked AS (
    SELECT c.*,
      CASE WHEN c.cs IS NOT NULL THEN row_number() OVER (ORDER BY c.cs DESC NULLS LAST) END AS cr,
      CASE WHEN c.ks >= 0.3 THEN row_number() OVER (ORDER BY CASE WHEN c.ks >= 0.3 THEN c.ks END DESC NULLS LAST) END AS kr
    FROM cand c
  ),
  picked AS (
    SELECT r.id, r.c,
      COALESCE(1.0 / (60 + r.cr), 0)
        + COALESCE(1.0 / (60 + CASE WHEN r.kr <= 50 THEN r.kr END), 0) AS score
    FROM ranked r
    LEFT JOIN th ON true
    WHERE r.kr <= 50 OR (r.cs IS NOT NULL AND th.v IS NOT NULL AND r.cs >= th.v)
    ORDER BY score DESC
    LIMIT LEAST(GREATEST(p_limit, 1), 50)
  )
  SELECT p.id, p.score::float,
    (SELECT s.id FROM src s ORDER BY s.c <=> p.c LIMIT 1) AS nearest_id
  FROM picked p
  ORDER BY p.score DESC;
$$;

REVOKE ALL ON FUNCTION public.similar_to_memo_set(uuid[], vector, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.similar_to_memo_set(uuid[], vector, int) TO authenticated;
