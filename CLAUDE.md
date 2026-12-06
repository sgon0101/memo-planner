# CLAUDE.md — 메모 플래너 프로젝트 컨텍스트

> 이 파일은 Claude Code가 매 세션 시작 시 자동으로 읽는 파일입니다.
> 프로젝트 전반의 컨텍스트, 규칙, 스펙을 담고 있습니다.

---

## ⛔ dev 서버 규칙 (최우선)
- dev 서버는 사용자가 별도 창에서 관리한다. 종료·재시작·새 실행·.next 삭제를 절대 직접 하지 않는다.
- 재시작이나 .next 삭제가 필요하면 이유와 명령어를 보고하고, 사용자가 실행할 때까지 멈춘다.
- 코드 변경이 브라우저에 안 보이면 순서대로 의심한다: ① 전체 새로고침 안 함(Tiptap extension은 에디터 인스턴스를 새로 만들어야 반영됨) ② SW 캐시 ③ 서버 재시작 필요.
- 디버그용 console.log를 넣었다면 작업 종료 전 반드시 제거하고 보고한다.

---

## 프로젝트 개요

**앱 이름**: 나만의 메모 플래너 (가칭)
**목적**: 메모장 + 플래너 통합 시스템. AI가 메모·플랜 데이터를 분석해 인사이트를 제공하고 인생 설계를 도와주는 개인용 도구.
**현재 단계**: 초기 개발 단계

---

## 기술 스택

| 영역 | 기술 | 버전 |
|---|---|---|
| 프레임워크 | Next.js (App Router) | 14+ |
| 언어 | TypeScript | 5+ |
| 스타일 | Tailwind CSS | 3+ |
| 에디터 | Tiptap | 2+ |
| DB / 백엔드 | Supabase (PostgreSQL + Auth + Storage) | - |
| AI | Claude API | claude-sonnet-4-5 |
| 캘린더 | Google Calendar API | v3 |
| 상태관리 | Zustand | - |
| 날짜 처리 | date-fns | - |
| 배포 | Vercel | - |

---

## 프로젝트 폴더 구조

```
memo-planner/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   ├── signup/
│   │   ├── forgot-password/        # 재설정 메일 요청 (?error=link면 만료 안내)
│   │   └── reset-password/         # 새 비밀번호 설정 (세션 필요 — proxy 인증 라우트 아님)
│   ├── (main)/
│   │   ├── layout.tsx          # 사이드바 + 헤더 공통 레이아웃
│   │   ├── memo/
│   │   │   ├── page.tsx        # 메모 목록
│   │   │   └── [id]/
│   │   │       └── page.tsx    # 메모 에디터
│   │   ├── planner/
│   │   │   ├── page.tsx        # 플래너 (캘린더)
│   │   │   └── review/page.tsx # 돌아보기 주/월/직접 지정 + 1년 스트릭 (WeeklyReview, ssr:false)
│   │   ├── insights/
│   │   │   └── page.tsx        # AI 인사이트
│   │   └── settings/
│   │       └── page.tsx        # 설정
│   ├── api/
│   │   ├── ai/
│   │   │   ├── chat/route.ts       # AI 대화
│   │   │   ├── insights/route.ts   # 갭 분석 / 관심사 분석
│   │   │   └── report/route.ts     # 회고 리포트 생성
│   │   ├── calendar/
│   │   │   └── sync/route.ts       # Google Calendar 동기화
│   │   └── export/
│   │       └── route.ts            # PDF / MD / JSON 내보내기
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   ├── MobileNav.tsx
│   │   ├── KeyboardShortcuts.tsx       # 글로벌 단축키 + 안내 모달
│   │   └── NotificationScheduler.tsx   # 브라우저 알림 백그라운드 스케줄러
│   ├── memo/
│   │   ├── FolderPanel.tsx         # 폴더 목록 + 색상 관리
│   │   ├── ColorWheelModal.tsx     # 컬러 휠 UI
│   │   ├── MemoList.tsx            # 카드/리스트/타임라인 뷰
│   │   ├── MemoCard.tsx            # 메모 카드 (제목 + 미리보기)
│   │   ├── MemoEditor.tsx          # Tiptap 에디터 래퍼
│   │   ├── EditorToolbar.tsx       # 서식 툴바
│   │   ├── LockModal.tsx           # 잠금 비밀번호 모달
│   │   ├── VersionHistory.tsx      # 버전 이력
│   │   ├── SourceFileBar.tsx       # 노트에 묶인 원본(PDF/이미지) 카드 — 열기·다운로드·전체 받기 (세로 2만px↑는 다운로드 권장)
│   │   └── SourceNoteModal.tsx     # 파일로 노트: select→precheck→arrange→upload→analyze→review→create (모바일 vaul 시트)
│   ├── planner/
│   │   ├── CalendarView.tsx        # 월/주/일 캘린더
│   │   ├── PlanPanel.tsx           # 날짜별 플랜 패널
│   │   ├── PlanForm.tsx            # 플랜 작성 폼
│   │   ├── RangeBar.tsx            # 범위 플랜 바
│   │   ├── TemplateChip.tsx        # 즐겨찾기 칩 (선택·삭제 버튼 분리, 32px 클릭 영역)
│   │   ├── TimePicker.tsx          # 시간 설정
│   │   ├── InboxPanel.tsx          # 인박스/오늘 탭 — 빠른 추가(자연어 파싱)·드래그로 일정 배치·지난 미완료·하루 마감 버튼
│   │   ├── ScheduleSheet.tsx       # 인박스 항목 시간 고르기 (빈 시간 추천·내일 9시·다음 월요일·날짜 지정)
│   │   ├── PlanQuickEdit.tsx       # 블록 클릭 빠른 편집 팝오버/시트 (제목·메모·길이 칩·인박스로·삭제)
│   │   ├── DayCloseModal.tsx       # 하루 마감 → '일지' 폴더에 날짜별 일지 메모 (재마감은 이어 붙이기)
│   │   ├── PlannerGuide.tsx        # 첫 사용 안내 (실제 행동 기반 3단계, 연습 데이터 없음)
│   │   ├── PlanTitle.tsx           # 제목의 [[위키]]·#태그 + 위키 칩(wikis)을 칩/평문으로 표시
│   │   ├── PlanWikiChips.tsx       # 플랜 위키 칩 편집 (메모 위키 자동완성, 최대 5개)
│   │   └── WeeklyReview.tsx        # 돌아보기 (주/월/직접 지정 · 완료·집중 시간대·위키별 시간·1년 스트릭·일지)
│   ├── auth/
│   │   ├── AuthControls.tsx        # 인증 폼 공용 — label 연결 입력·비밀번호 표시 토글·role="alert" 오류
│   │   └── GoogleSignIn.tsx        # Google 원탭+공식 버튼(GIS) → signInWithIdToken(nonce), 미준비·미렌더·실패 시 리디렉트 버튼 폴백
│   ├── settings/
│   │   ├── StartupTraceList.tsx    # 시작 속도 기록 표시·복사 (임시 진단)
│   │   └── DeleteAccountModal.tsx  # 계정 삭제 확인 (삭제/미삭제 안내·확인 문구 입력·REAUTH 안내·진행 중 닫기 불가)
│   ├── insights/
│   │   ├── GapAnalysis.tsx         # 생각-행동 갭 분석
│   │   ├── InterestAnalysis.tsx    # 관심사 분석 v2 — 고정 카테고리 비중 막대·아코디언·최근/꾸준 필터 (구 BubbleChart)
│   │   ├── KeywordMemosSheet.tsx   # 키워드 → 근거 메모 시트(모바일 vaul / 데스크톱 Modal) · 비슷한 메모 탭 · 목록/그래프 이동
│   │   ├── MindMap.tsx             # 관심사 마인드맵
│   │   ├── RetroReport.tsx         # 회고 리포트
│   │   └── AIChat.tsx              # AI 대화
│   └── ui/
│       ├── Button.tsx
│       ├── Modal.tsx
│       ├── Tooltip.tsx
│       └── Badge.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # 브라우저 클라이언트
│   │   ├── server.ts               # 서버 클라이언트
│   │   ├── admin.ts                # 서비스 롤 클라이언트 (server-only — 쓰는 쪽이 user_id 조건 필수)
│   │   └── schema.sql              # 테이블 스키마 전체
│   ├── ai/
│   │   ├── claude.ts               # Claude API 래퍼
│   │   ├── prompts.ts              # 프롬프트 모음
│   │   └── analyzer.ts             # 메모·플랜 분석 로직
│   ├── auth/
│   │   └── googleAutoSelect.ts     # 로그아웃 시 원탭 자동 로그인 끄기(로그아웃 루프 방지)·Google 직접 로그인 시 해제
│   ├── account/
│   │   ├── reauth.ts               # 계정 삭제 최근 로그인(24h) 판정
│   │   └── clearLocalData.ts       # 계정 삭제 후 브라우저 정리 (LS 네임스페이스·오프라인 큐·SW 캐시·푸시 구독)
│   ├── r2/
│   │   └── deletePrefix.ts         # 사용자 R2 객체 전체 삭제 — UUID 검증 prefix만 (빈 prefix = 버킷 전체 삭제 방지)
│   ├── crypto/
│   │   ├── lock.ts                 # AES-256 암호화/복호화
│   │   └── tokenCipher.ts          # OAuth 토큰 AES-256-GCM (v1:iv:tag:ct, 평문은 통과 — 마이그레이션 호환)
│   ├── google/
│   │   └── integrationTokens.ts    # user_integrations 토큰 읽기·쓰기 단일 출처 (서비스 롤 + 암복호화)
│   ├── notifications/
│   │   └── scheduler.ts            # 브라우저 Notification + setTimeout 스케줄러
│   ├── graph/
│   │   └── colors.ts               # 그래프 노드 색상 단일 출처
│   ├── wiki/
│   │   └── normalize.ts            # 위키·태그 정규화 키 단일 출처 (읽는 쪽 허브 병합용)
│   ├── source-note/                # 소스(PDF·이미지 묶음) → 요약 노트 (가공물은 분석 순간 메모리에서만, 저장 X)
│   │   ├── types.ts                # SourceNoteAnalysis 등 공용 타입
│   │   ├── computeTiles.ts         # 타일 좌표·청크 범위 (순수 — 서버/클라 한도 판정 공용, 150/40/30)
│   │   ├── cropMargins.ts          # 좌우 여백 자동 크롭 (sharp, 세트 ±10% 합집합 통일)
│   │   ├── tileImage.ts            # 크롭→축소→세로 타일 JPEG q85 (25MB 초과 시 q70)
│   │   ├── pdfInput.ts             # unpdf 텍스트 판정(30자/쪽) + pdf-lib DCT 페이지 JPEG 추출
│   │   ├── chunkedExtract.ts       # 타일 40개 초과: 10조각 청크 압축 전사(반분할·인용 후보) + 종합
│   │   ├── extractRounds.ts        # 추출 차수 관리 순수 로직 (요청 1개 = 최대 5청크, 누적 병합·진행 표기)
│   │   ├── sourceTiles.ts          # 원본 → 타일 준비 (/analyze·/extract 공용, 결정적 계산)
│   │   ├── clientFlow.ts           # analyze → extract 반복 → synthesize 클라이언트 루프 (요청 함수 주입)
│   │   ├── routeErrors.ts          # 소스 노트 라우트 공통 오류 응답
│   │   ├── claudeCall.ts           # Sonnet 호출·usage 기록·JSON 파싱·API 오류 원인별 메시지
│   │   ├── postprocess.ts          # 어휘 목록(wiki 300/tag 150)·위키/태그 교정·이웃(neighbor) 추천
│   │   ├── buildNoteDoc.ts         # Tiptap JSON 직접 생성 + 에디터와 동일 정규식으로 wiki/tags 추출
│   │   └── imageHeader.ts          # PNG/JPEG/WebP 헤더만 읽어 치수 (디코딩 금지 — 긴 캡처 모바일 대응)
│   ├── files/
│   │   ├── sourceLimits.ts         # 소스 파일 한도·형식 단일 출처
│   │   └── uploadSources.ts        # 브라우저→R2 presigned 직접 업로드
│   ├── planner/
│   │   ├── expandRecurringPlans.ts # rrule 기반 인스턴스 전개 (+legacy fallback)
│   │   ├── rrulePresets.ts         # RRULE preset/parser/한국어 라벨러
│   │   ├── planCache.ts            # 플랜 RQ+LS 캐시 헬퍼 (planKeys, patch/add/remove/swap/find)
│   │   ├── dragHelpers.ts          # 드래그/리사이즈 공용 상수·헬퍼 (HOUR_H, snap, ...)
│   │   ├── rangeBars.ts            # 범위 플랜 바 슬롯 레이아웃 (월뷰 그리드·주뷰 종일 레인 공용)
│   │   ├── templateUndo.ts         # 즐겨찾기 삭제 되돌리기 (즉시 숨김 → 6.5초 후 서버 삭제, 실패 시 복원)
│   │   ├── inbox.ts                # 인박스 판정(date·start_date·repeat 모두 null)·INBOX_RESET_FIELDS·빈 시간 추천
│   │   ├── quickAdd.ts             # 빠른 추가 자연어 파싱 (오늘/내일/요일/M월D일·오후 3시·1시간 반)
│   │   ├── planUndo.ts             # 플랜 되돌리기 스택 (토스트 '되돌리기'·⌘/Ctrl+Z 30초, 단일 사용)
│   │   ├── dropTarget.ts           # 인박스 드래그 drop 대상 판정 (data-drop-kind/day, 15분 snap)
│   │   ├── templates.ts            # 즐겨찾기 dedupe·upsertTemplate (같은 키 행 일괄 갱신)
│   │   ├── titleTokens.ts          # 제목 [[위키]] 분리·plainTitle·위키 칩 정리(cleanWikiList·planWikiNames·splitWikisFromText)
│   │   ├── journal.ts              # 일지 Tiptap JSON 생성 (회고·완료·미룬 일·오늘 메모·위키)
│   │   ├── journalSave.ts          # '일지' 폴더 보장 + 일지 저장/이어 붙이기 (updated_at 조건부 갱신)
│   │   ├── guide.ts                # 첫 사용 안내 진행도 (사용자별 LS)
│   │   ├── review.ts               # 기간 요약·집중 시간대·기간 계산·1년 스트릭 그리드
│   │   ├── dayCloses.ts            # 하루 마감 기록 (0024 plan_day_closes — 저장/건너뛰기)
│   │   └── planHints.ts            # 위키·색상 추천 (지난 플랜의 위키별 색, 제목 낱말 겹침)
│   ├── perf/
│   │   └── startupTrace.ts         # 앱 시작 속도 측정 (임시 진단 — 원인 확인 후 제거)
│   ├── pwa/
│   │   └── homeShell.ts            # 화면 셸 캐시(sw.js SHELL_CACHE·SHELL_PATHS와 같아야 함) 삭제·빌드 시각·셸 갱신(refreshShell)
│   ├── ui/
│   │   └── reportSaveError.ts      # 저장 실패 공용 catch 핸들러 (Sentry + 오프라인 문구 + '다시 시도' 토스트 10초)
│   ├── tiptap/
│   │   ├── CustomEnterExtension.ts # Enter=hardBreak 규칙
│   │   ├── isolateSelectedLines.ts # 선택 줄만 독립 문단화 (헤딩 적용용)
│   │   ├── adaptiveTextColor.ts    # 인라인 글자색 테마 자동 대비 (globals.css와 한 쌍)
│   │   ├── headingBoundary.ts      # 제목↔문단 Delete/Backspace 판정 (순수 함수, 단위 테스트 대상)
│   │   └── HeadingBoundaryGuard.ts # 위 판정을 쓰는 extension (제목에 문단이 흡수되는 병합 차단)
│   ├── export/
│   │   ├── pdf.ts                  # PDF 내보내기
│   │   └── markdown.ts             # Markdown 내보내기
│   └── utils.ts
├── components/tabs/
│   └── lazyTabs.tsx                # 탭 본체(달력·그래프·AI 대화) 지연 컴포넌트 — preload() 해 두면 처음 열 때도 스켈레톤 없이 바로 그림 (next/dynamic 대체)
├── components/providers/
│   ├── TabWarmup.tsx               # 탭 이동 대기 줄이기 — 한가할 때 주요 탭 RSC 전체 미리 받기·탭 셸 HTML과 코드 파일 미리 받기·본체 코드 import (복귀 시 5분 지났으면 다시)
│   ├── ActivityPing.tsx            # 리텐션 측정 '앱 열기' — 하루(KST) 1회 track_open RPC (쓰기는 DB 트리거가 수집)
│   └── AppShellWatcher.tsx         # 홈 셸 뒤처리 — 로그인 끊김 → /login, 새 버전 자동 새로고침·안내, ChunkLoadError 1회 복구
├── store/
│   ├── memoStore.ts                # 메모 UI 신호만 (서버 상태는 RQ — 이중화 정리 1단계)
│   ├── plannerStore.ts             # 캘린더 UI 상태만 (서버 상태는 RQ — 이중화 정리 2단계)
│   ├── folderStore.ts              # 폴더 상태
│   ├── sourceNoteStore.ts          # 파일로 노트 모달 + 분석 요청 (모달을 닫아도 요청 유지)
│   └── uiStore.ts                  # UI 상태 (다크모드 등)
├── types/
│   └── index.ts                    # 전체 타입 정의
├── hooks/
│   ├── useMemos.ts
│   ├── usePlanner.ts               # 플랜 RQ 쿼리(usePlansQuery/useRecurringCompletionsQuery) + 뮤테이션
│   ├── useExpandedPlans.ts         # 반복 플랜 전개 파생 훅 (RQ plans+completions → expandRecurringPlans)
│   ├── useSwipeGesture.ts          # swipe 제스처 통합 훅 (pointer+touch)
│   ├── useMediaQuery.ts            # 미디어쿼리 구독 (useSyncExternalStore — hydration 안전, useIsDesktop=768px↑)
│   ├── useAI.ts
│   └── useOfflineSync.ts
├── public/
│   ├── manifest.json               # PWA 설정
│   └── icons/
├── CLAUDE.md                       # ← 이 파일
├── .env.local                      # 환경 변수 (git 제외)
├── .env.example                    # 환경 변수 예시
└── README.md
```

---

## Supabase 테이블 스키마

```sql
-- 폴더
create table folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  color_h integer default 260,   -- HSL 색상 (Hue)
  color_s integer default 60,    -- HSL 채도 (Saturation)
  color_l integer default 80,    -- HSL 명도 (Lightness)
  parent_id uuid references folders(id), -- 서브폴더
  order_index integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 메모
create table memos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  folder_id uuid references folders(id),
  title text default '',
  content jsonb,                  -- Tiptap JSON
  content_text text,              -- 전문 검색용 plain text
  is_pinned boolean default false,
  is_starred boolean default false,
  is_locked boolean default false,
  locked_content text,            -- AES-256 암호화 내용
  is_deleted boolean default false,
  deleted_at timestamptz,
  tags text[] default '{}',
  linked_plan_ids uuid[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 메모 버전 이력
create table memo_versions (
  id uuid primary key default gen_random_uuid(),
  memo_id uuid references memos(id) on delete cascade,
  content jsonb,
  content_text text,
  title text,
  created_at timestamptz default now()
);

-- 플랜
create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  description text,
  color text default '#7F77DD',
  date date,
  start_date date,               -- 범위 플랜 시작일
  end_date date,                 -- 범위 플랜 종료일
  start_time time,               -- null = 온종일
  end_time time,
  is_all_day boolean default true,
  is_completed boolean default false,
  repeat_type text,              -- null / daily / weekly / monthly
  dday_target date,
  google_event_id text,          -- Google Calendar 동기화 ID
  linked_memo_ids uuid[] default '{}',
  wiki_links text[] not null default '{}', -- 플랜 위키 칩 (0023, 제목과 별개 — 하루 마감·돌아보기 집계 기준)
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 즐겨찾기 플랜 제목
create table plan_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  color text not null,
  created_at timestamptz default now()
);

-- AI 대화 기록
create table ai_chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  role text not null,            -- 'user' | 'assistant'
  content text not null,
  created_at timestamptz default now()
);

-- 회고 리포트 캐시
create table retro_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  period text not null,          -- 'week' | 'month' | 'quarter' | 'year'
  period_start date not null,
  report_json jsonb,
  created_at timestamptz default now()
);

-- Google Calendar 등 외부 서비스 OAuth 토큰
create table user_integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  provider text not null,        -- 'google_calendar'
  access_token text,
  refresh_token text,
  token_expiry timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, provider)
);
```

---

## 환경 변수 목록

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# AI
ANTHROPIC_API_KEY=

# Google
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Auth
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000

# 암호화
ENCRYPTION_SECRET=           # AES-256 키 (32자 이상 랜덤 문자열)
TOKEN_ENCRYPTION_KEY=        # Google OAuth 토큰 암호화 (32바이트 base64) — 운영·로컬이 같은 DB를 쓰면 같은 키여야 함

# Cloudflare R2
CLOUDFLARE_R2_ACCOUNT_ID=
CLOUDFLARE_R2_ACCESS_KEY_ID=
CLOUDFLARE_R2_SECRET_ACCESS_KEY=
CLOUDFLARE_R2_BUCKET_NAME=
CLOUDFLARE_R2_PUBLIC_URL=

# Google Drive 백업
GOOGLE_DRIVE_BACKUP_FOLDER_ID=

# Sentry 에러 모니터링 (선택 — 없으면 no-op)
NEXT_PUBLIC_SENTRY_DSN=
```

---

## 핵심 타입 정의 (types/index.ts)

```typescript
export interface Folder {
  id: string;
  userId: string;
  name: string;
  colorH: number;
  colorS: number;
  colorL: number;
  parentId: string | null;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface Memo {
  id: string;
  userId: string;
  folderId: string | null;
  title: string;
  content: Record<string, any>; // Tiptap JSON
  contentText: string;
  isPinned: boolean;
  isStarred: boolean;
  isLocked: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  tags: string[];
  linkedPlanIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Plan {
  id: string;
  userId: string;
  title: string;
  description: string;
  color: string;
  date: string | null;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  isAllDay: boolean;
  isCompleted: boolean;
  repeatType: 'daily' | 'weekly' | 'monthly' | null;  // legacy
  repeatEndDate: string | null;
  rruleStr: string | null;                              // RFC 5545 RRULE (신규, 우선)
  ddayTarget: string | null;
  googleEventId: string | null;
  linkedMemoIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PlanTemplate {
  id: string;
  userId: string;
  title: string;
  color: string;
}
```

---

## 코딩 컨벤션

- **컴포넌트**: PascalCase, 파일당 1개
- **훅**: camelCase, `use` 접두사
- **타입**: interface 우선, 필요 시 type
- **API Route**: `/app/api/` 하위, `route.ts`
- **에러 처리**: try-catch 필수, 사용자에게 toast 알림
- **토스트 원칙**: 토스트는 **화면이 스스로 보여주지 못하는 결과**에만 쓴다
  - 넣는다: 서버/외부 작업의 완료·실패(백업, 복원, 동기화, 업로드, 내보내기), 화면에 흔적이 안 남는 실패
  - 넣지 않는다: 결과가 UI에 즉시 반영되는 동작 (연결 해제 → 상태 배지가 바뀜, 정책 저장 → 선택이 그대로 남음, 메모 삭제 → 목록에서 사라짐)
  - 예외: UI 변화만으로 구분 불가능한 정보가 있을 때는 넣는다. 단, 실패를 토스트로 알리는 경우엔 성공은 조용히 둔다(침묵 = 성공 — 2026-11-08 알림 토글·연결 성공 토스트 제거)
  - 되돌리기·열기 같은 **버튼이 붙은** 토스트는 유지한다. 결과가 바로 보이는 플랜 조작은 `pushPlanUndo(..., { silent: true })`로 토스트 없이 ⌘/Ctrl+Z만 남긴다
  - 유실·되돌릴 수 없는 실패는 토스트만으로 부족 — 3.5초 후 사라지므로 **지속 표시와 함께** 쓴다 (예: 이미지 업로드 give-up = 토스트 + 본문 placeholder)
  - 토스트를 띄우려면 `ToastProvider`가 마운트돼 있어야 한다 — 배선이 끊기면 모든 호출이 조용히 무시된다
- **주석**: 복잡한 로직에만, 한국어 가능
- **import 순서**: React → 외부 라이브러리 → 내부 모듈 → 타입
- **Tailwind**: 인라인 클래스 사용, 복잡한 스타일은 `cn()` 유틸 활용
- **상태**: 서버 상태는 Supabase 실시간 구독, 클라이언트 UI 상태는 Zustand

---

## AI 프롬프트 원칙 (lib/ai/prompts.ts)

- 모든 AI 분석은 사용자의 **실제 메모·플랜 데이터**를 컨텍스트로 주입
- 응답은 **한국어**로
- 개인정보 보호: AI API 호출 시 사용자 ID만 참조, 개인 식별 정보 최소화
- 갭 분석 프롬프트: 메모 키워드 ↔ 플랜 제목 교차 비교
- 회고 리포트: 기간 내 메모 수 / 플랜 완료율 / 자주 쓴 태그 기반 생성

---

## 개발 진행 상태

- [x] 1. 프로젝트 초기 세팅 (Next.js + memo-planner 생성 완료)
- [x] 2. Supabase 스키마 생성 (테이블 7개 + RLS 정책 적용 완료)
- [x] 3. 인증 (Supabase Auth)
- [x] 4. 레이아웃 (헤더 + 사이드바)
- [x] 5. 메모장 — 폴더 CRUD + Color Wheel
- [x] 6. 메모장 — Tiptap 에디터
- [x] 7. 메모장 — 메모 CRUD + 잠금/중요/고정
- [x] 8. 메모장 — 버전 이력 + 휴지통
- [x] 9. 플래너 — 캘린더 UI + 범위 플랜
- [x] 10. 플래너 — 플랜 CRUD + 시간 + 반복
- [x] 11. 플래너 — Google Calendar 연동
- [x] 12. AI 인사이트 — Claude API + 4개 탭
- [x] 13. 설정 페이지
- [x] 14. 내보내기 / 가져오기 / 백업
- [x] 15. PWA + 다크모드 + 반응형
- [x] 16. 배포 (Vercel)

---

## 작업 시 주의사항

1. 각 단계 완료 시 `개발 진행 상태` 체크박스를 업데이트해줘
2. 새로운 컴포넌트나 훅을 만들면 위 폴더 구조에 반영해줘
3. Supabase 스키마가 변경되면 `schema.sql` 섹션을 업데이트해줘
4. 환경 변수가 추가되면 `.env.example`과 이 파일의 환경 변수 목록에 추가해줘
5. 막히는 부분은 바로 물어봐. 혼자 해결하려다 방향 틀어지지 않도록

### 멀티 세션 동시 작업 금지 (필수)

Cowork 세션과 Claude Code 세션(또는 여러 세션)이 같은 워킹트리를 공유하므로,
**교차 수정 시 한쪽의 미커밋 변경이 다른 쪽의 파일 덮어쓰기로 유실**될 수 있다.
실제 사고: 2026-07-05 GraphView.tsx — Cowork 세션의 검색 카운트 복원 effect가
Claude Code 세션의 설정 패널 저장 작업에 덮어써져 유실됨 (CLAUDE.md 기록과 코드 불일치 발생).

1. **같은 파일·같은 기능 작업은 반드시 한 세션에서만** 진행한다
2. **세션 전환은 커밋을 경계로**: 미커밋 변경이 있는 상태에서 다른 세션 작업을 시작하지 않는다
   (전환 전 `git status`로 clean 확인 → 커밋 or stash 후 전환)
3. 작업 시작 전 `git status`+`git log -1`로 워킹트리 상태를 확인하고,
   예상 밖의 미커밋 변경이 있으면 **어느 세션의 것인지 파악 후 진행** (커밋 메시지·CLAUDE.md 기록과 실제 diff 대조)
4. 커밋 직전 커밋 메시지·CLAUDE.md 이력이 **실제 diff와 일치하는지** 검증한다
   (기록에 있는 변경이 diff에 없으면 유실 신호 — 즉시 복구)

---

## GAP 분석 및 작업 원칙 (필수 준수)

### 기본 원칙
모든 설계 및 구현 과정에서 **항상 GAP 분석을 먼저 수행**한다.
GAP 분석 없이 다음 단계로 넘어가거나 새로운 기능을 추가하지 않는다.

### GAP 분석 방법

매 작업 단계마다 아래 형식으로 스스로 점검한다:

```
## GAP 분석 — [현재 단계명]

### 설계 기준 (CLAUDE.md 스펙)
- [ ] 항목 1
- [ ] 항목 2
- [ ] 항목 3

### 구현 현황
- [x] 항목 1 — 완료
- [x] 항목 2 — 완료
- [ ] 항목 3 — 미구현 (이유: ...)

### 누락/불일치 항목
- 항목 3: 아직 구현되지 않음 → 이번 작업에서 처리 예정

### GAP 충족률
완료: 2 / 전체: 3 = 66.7% ← 아직 다음 단계 진행 불가

### 판정
❌ 미충족 — 누락 항목 처리 후 재검증 필요
```

### 다음 단계 진행 기준

| 조건 | 판정 | 행동 |
|---|---|---|
| GAP 충족률 < 99% | ❌ 미충족 | 누락 항목 처리 후 재검증 |
| GAP 충족률 ≥ 99% | ✅ 충족 | 다음 단계 진행 가능 |

> **GAP 충족률이 99% 이상일 때만** 아래 행동을 허용한다:
> - 새로운 기능 추가 또는 검증
> - 다음 개발 단계로 이동
> - 배포 (Vercel)

### 메모리 저장 및 지속 작업 원칙

1. **각 단계 완료 후 반드시 메모리 저장**
   - CLAUDE.md의 `개발 진행 상태` 체크박스 업데이트
   - 변경된 스키마, 폴더 구조, 환경 변수를 CLAUDE.md에 즉시 반영
   - 작업 로그를 `## 작업 이력` 섹션에 날짜와 함께 기록

2. **메모리 저장 후 수정·디버깅 지속**
   - 저장 완료 후 바로 다음 미완료 항목으로 이어서 작업
   - 세션이 끊겨도 CLAUDE.md를 읽으면 이전 상태 그대로 재개 가능
   - 버그 발견 시 즉시 수정 후 해당 단계 GAP 분석 재수행

3. **디버깅 우선순위**
   - 빌드 에러 → 런타임 에러 → 기능 오작동 → UI 이슈 순으로 처리
   - 에러 수정 후 영향 범위 확인 (관련 컴포넌트·훅·API 모두 점검)

---

## 개선 후보 (백로그)

- **그래프 허브 500개 제한(HUB_LIMIT) UX**: 현재 위키+태그 허브가 500개 초과 시 연결 수 상위 500개만 남기고 침묵 누락(사용자 알림 없음, 동률 정렬 불안정, 잘린 링크와 노드 색 미세 불일치). 현 데이터(위키 239)로는 미발동이라 보류 — 허브 ~400개 도달 시 착수: 상태바 "허브 상위 500개 표시 중" 배지 + 설정에서 한도 조절 슬라이더. (2026-07-05 논의)
- **vitest 도입**: `weave-local-tests`의 heading boundary 18케이스 **이관** + isolateSelectedLines는 **재작성 필요(원본 유실 — 당시 세션 스크래치패드에만 있었고 지금은 어디에도 남아 있지 않음)** + `npm test` + CI 연결. 현재 레포엔 테스트 러너가 없어 node로 직접 돌리는 절대경로 스크립트를 레포 밖에 보관 중(프로젝트 폴더 이동 시 경로 수정 필요). 별도 PR. (2026-09-24 논의)
- **R2 변형 CacheControl 버전 키**: 이미지 변형(full/md/thumb)이 `md_{uuid}` 같은 **가변 키**에 저장되는데 `Cache-Control: max-age=31536000`(1년)이 걸려, 재생성·백필로 같은 키에 덮어써도 브라우저는 강력 새로고침 전까지 옛 저화질 바이트를 서빙(엣지 r2.dev는 cf-cache=none이라 문제없음, 브라우저 디스크 캐시가 원인). 근본 해결: ①변형 키에 콘텐츠 해시/버전 suffix를 넣어 내용 변경=새 URL(immutable 캐시 유지 가능, 단 메모 content src·uploaded_files 동시 갱신 필요) 또는 ②가변 키엔 `max-age`를 짧게+`must-revalidate`(ETag 재검증). 현재는 재생성 후 사용자에게 강력 새로고침 안내로 우회 중. (2026-07-11 논의)
- **100쪽 초과 PDF 분할 요약**: 현재 1차 한도 100쪽(Claude PDF 한도와 동일)에서 업로드 전 차단. 쪽 범위로 나눠 추출→종합(이미지 세트의 chunkedExtract와 같은 2단계)으로 확장. (2026-09-24)
- **위키 동의어(alias) 병합 제안**: 정규화 키는 표기 차이만 합친다(`행동경제학`↔`행동 경제학`). `UX`↔`사용자경험` 같은 동의어는 별개 허브 — 임베딩 유사도로 병합 후보를 제안하고 사용자가 승인하는 흐름. (2026-09-24)
- **메모 목록 '소스 노트' 필터**: memo_sources가 있는 메모만 보기 (칩 또는 정렬 옆 토글). (2026-09-24)
- **PDF+이미지 혼합 세트**: 현재 presign·analyze 모두 혼합 금지. PDF 페이지를 이미지 어댑터로 보내는 경로가 이미 있으므로 "PDF 페이지 + 추가 캡처"를 한 세트로 묶는 확장이 가능. (2026-09-24)

---

## 작업 이력

| 날짜 | 단계 | 내용 | GAP 충족률 |
|---|---|---|---|
| 2026-12-06 | 회고 리포트 2차 — 도구 출력 강제 (`fix/retro-report-tool`) | 1차 배포(파싱 견고화) 후에도 모바일에서 실패 재현 — api_usage `ai-report`가 08:51 KST까지 3회 증가했는데 retro_reports 저장 0건 = AI 호출 후 출력 검증에서 실패. 1개월은 메모가 많아 응답 문장 속 따옴표(메모 제목 인용 등)로 JSON 자체가 깨지는 것으로 추정(Vercel 로그 미접근). 수정: `save_retro_report` 도구 + `tool_choice` 강제로 스키마 형태 입력을 받음(문자열 JSON 파싱 제거, 도구 블록이 없을 때만 텍스트 폴백). 실패 시 오류 문구에 원인 코드(`no_tool`·`bad_input`·`max_tokens`)를 붙여 화면만으로 진단 가능하게. tsc·ESLint 통과 | 100% |
| 2026-12-06 | 회고 리포트 생성 실패 수정 (`fix/retro-report-parse`) | 사용자 신고: 1개월 회고 리포트가 '리포트 생성에 실패했어요'. 이 문구는 JSON 파싱 실패 분기에서만 나옴 — 11/19 이후 배포 없음·같은 시각 관심사 분석은 정상 저장(API 키·크레딧 정상) → Sonnet 응답에 JSON 앞뒤 설명 문장이 붙어 코드펜스만 지우던 파서가 실패한 것으로 추정(Vercel 로그 접근 불가로 원문 미확인). 수정: `parseJsonObject`(첫 { ~ 마지막 })로 파싱 + headline 검증, max_tokens 1500→3000, stop_reason 로그·잘림 전용 문구, Anthropic 오류를 `describeAnthropicError`로 JSON 응답(기존엔 HTML 500 → 클라이언트가 '네트워크 오류'로 오표시). tsc 통과 | 100% |
| 2026-11-19 | 첫 탭 전환 후속 — 코드 미리 읽기 앞당김·덜 읽혔으면 이전 화면 유지·PC 호버 미리 받기 (`perf/first-tab-2`) | PR #399 배포 후 **운영 PC 실측**(새 문서 iframe으로 앱을 새로 열고 n초 뒤 사이드바 탭 클릭, 스켈레톤 노출 감시): 5초 뒤 클릭은 플래너·AI 모두 스켈레톤 0 — lazyTabs 동작 확인. 그러나 1.5초 뒤 클릭은 플래너 0.16초·AI 0.07초 스켈레톤 — 클릭 전 코드 파일 29개 → 클릭 후 33개로, **미리 읽기(한가할 때 800ms+idle)가 아직 시작 전**이었음. 또 발견: 배포 직후 첫 실행은 저장된 셸의 **이전 빌드**로 열림(stale-while-revalidate 설계 — 다음 실행부터 새 코드). **수정** ①TabWarmup: 플래너·AI 대화 코드는 마운트 직후 바로(데이터 절약 모드여도 — 서비스워커 캐시에서 읽음), 무거운 그래프·셸 저장은 한가할 때 ②lazyTabs: 탭 이동(클라이언트 렌더)인데 코드가 아직이면 `use()`로 렌더를 멈춤 → Next 화면 이동은 전환이라 React가 **스켈레톤 대신 이전 화면을 유지**했다가 코드가 오면 바로 교체(실패해도 거부하지 않는 약속 — 오류 화면 대신 스켈레톤+재시도). 그 주소로 앱을 연 경우(하이드레이션 중 첫 렌더)는 기존대로 스켈레톤. `TAB_PRELOAD` 공용 맵 export ③insights: AI 대화를 Suspense 밖으로(새 경계의 스켈레톤이 뜨지 않게) ④Sidebar(PC·모바일 드로어): 마우스가 올라갈 때·포커스·pointerdown에 RSC prefetch + 본체 코드 preload. 검증: tsc 0·변경 파일 ESLint 클린·next build 통과 | 100% |
| 2026-11-19 | 첫 오픈 직후 탭 전환 — 스켈레톤 노출·탭 무반응 (`perf/first-tab`) | 사용자 신고: 앱을 처음 열고 바로 메모 탭을 누르면 안 눌린 것처럼 넘어가지 않음, 첫 플래너·AI 진입 시 화면이 짜이는 과정(스켈레톤)이 보임(두 번째부터는 없음). **원인** ①스크린샷의 회색 격자는 `CalendarSkeleton` = next/dynamic 코드 로딩 대체 화면(서버 대기 아님 — 탭·헤더는 이미 플래너). next/dynamic(ssr:false)은 코드를 미리 받아 둬도 첫 마운트에 Suspense 대체 화면을 한 번 거치고, React 19는 대체 화면을 띄운 뒤 본 화면 공개를 최소 300ms 묶음 ②홈은 저장된 셸로 서버 없이 뜨므로 처음 누른 탭이 잠든 Vercel 서버를 깨우는 첫 요청이 됨 — TabWarmup은 2.5초 뒤에야 RSC 미리 받기 시작, 그동안 탭에 시각 변화 없음 ③탭 이동 RSC 요청(`?_rsc=`)이 sw.js의 HTML 처리로 떨어져 서비스워커 기동을 기다리고 사용자 데이터가 든 응답이 정적 파일 캐시에 쌓임. **수정** ①`components/tabs/lazyTabs.tsx` — 코드를 다 읽었으면 Suspense 없이 바로 그림(하이드레이션 중에만 스켈레톤 — useSyncExternalStore로 서버 HTML과 일치), 플래너·그래프·AI 대화 페이지 적용 ②TabWarmup: RSC 미리 받기는 마운트 직후 바로(서버 깨우기), 코드 읽기·셸 저장은 800ms 뒤 한가할 때, 코드 읽기는 lazyTabs.preload ③MobileNav: 누르는 즉시 탭 활성 표시(주소가 바뀌면 자동 해제), pointerdown에 router.prefetch + 해당 탭 코드 preload ④sw.js: `?_rsc=` 요청은 정적 라우팅 `source: network`(서비스워커 기동 대기 없음, 규칙 따로 등록) + fetch 처리에서 통과, activate 때 정적 캐시의 옛 RSC 응답 정리(캐시 이름 유지 — 앱 코드 캐시 보존). 검증: tsc 0·변경 파일 ESLint 클린·next build 통과. 한계: 앱을 열고 1초 안에 누르면 코드 읽기가 덜 끝나 스켈레톤이 잠깐 보일 수 있음 | 100% |
| 2026-12-06 | 관심사 시트 '비슷한 메모' 방식 개선 — 키워드 의미 + 근거 메모 결 결합 (`feat/similar-memos-fused`, 0026 운영 적용) | 기존: 키워드 단어 하나를 임베딩해 의미 검색(0.3↑, 30개)한 뒤 근거 메모 제외 → '그 단어와 뜻이 가까운 메모'일 뿐 위키 메모들의 결은 반영 안 됨. **오프라인 검증**(`scripts/eval-similar/` — gitignore, 로컬 전용): 메인 계정 메모 610개·메모 5개↑ 위키 34개, 위키별 5-fold로 20%씩 숨기고 다시 찾기(recall@10 / MRR / hit@10). 키워드 의미 검색(운영 API 순위) 0.482/0.473/0.676, 근거 중심 0.394, **가까운 근거 3개 평균 0.282(처음 추천안 — 기각)**, 최근접 1개 0.236, 2-중심 0.358, **공통 성분 제거(전체 메모 임베딩 평균을 뺌)**가 모든 방식을 끌어올림 — 중심+제거 0.519/0.526/0.741, **키워드 순위와 중심+제거 순위 RRF 1:1 결합 0.587/0.526/0.776(채택)**. 표시 기준: 키워드 상위 50(0.3↑) 또는 중심 점수 ≥ 근거 메모 응집도(각 근거 vs 나머지 중심) 하위 25%(고정 상위 20과 재현율 같고 정밀도 0.083→0.101, 위키 폭 따라 자동 조절). **구현**: `0026_similar_to_memo_set(p_ids, p_query, p_limit)` SQL RPC(SECURITY INVOKER + auth.uid(), anon 실행 불가 확인, 610개 약 0.3초 — MATERIALIZED 압축 해제 1회), 근거 3개 미만이면 키워드만·p_query NULL이면 중심만, 결과마다 가장 닮은 근거 메모 id. `POST /api/memos/similar-set`(키워드 임베딩 실패 시 중심만, RPC 실패 시 기존 match_memos로 강등). 시트에 '‘근거 메모 제목’와 비슷해요' 이유 표시. 로컬 확인(임베딩 키 없어 중심만): [[다정함]] 비슷한 메모 + 이유 표시. 0026은 사용자 승인 후 운영 DB에 적용(로컬과 같은 DB). tsc 0·ESLint 클린 | 100% |
| 2026-12-06 | 관심사 뒤로가기 탭 복원 + 검색 정확 일치 우선 (`fix/insights-back-search-order`) | ①**배포 기록(#406)**: #406 → dev(`4f97581`), #407 dev → main(`348c1d6`) CI·Vercel 통과 후 병합, Production success. 미리보기에선 의미 검색이 0건(잘 되던 쿼리도 0 — 미리보기 환경에 OPENAI_API_KEY 없음으로 판단) → 운영에서 확인: `[[다정함]]` 비슷한 메모 17·`[[인생]]` 28, 메모 목록 '블랙다이아몬드'(FTS 1건)에 보충 배지. ②**사용자 신고: 관심사에서 메모로 들어갔다 뒤로가기 하면 AI 대화 탭으로 돌아감** — 인사이트 탭이 `useState('chat')`뿐이라 다시 마운트되면 기본 탭. 수정: 탭을 `?tab=`(profile·gap·interest·retro, 대화는 없음)에, 열린 키워드 시트를 `?kw=`에 replaceState로 기록(`lib/ui/urlParams.ts`). 페이지는 `useSyncExternalStore`로 첫 렌더부터 주소의 탭(서버·hydration은 기본 탭), 관심사는 첫 캐시 로드 때 `kw`와 같은 키워드면 시트 복원. 시트에서 메모·목록·그래프로 이동할 땐 onClose를 부르지 않아 `kw` 유지, 사용자가 닫을 때만 지움, 다른 탭으로 가면 `kw` 삭제. ③**검색 정확 일치 우선**: FTS 1~2건에 의미 검색을 덧붙일 때 최신순 정렬이 섞여 정확히 일치한 메모가 아래로 밀리던 것 — 정렬 후 의미 검색으로만 찾은 메모를 뒤로 분리. **로컬 검증**: 데스크톱·390px(iframe) 모두 시트 → 메모 → 뒤로 = 관심사 탭 + 같은 키워드 시트, 메모 화면 body 스크롤 잠금 잔존 없음, 시트 닫기 시 kw 제거, 갭 분석 전환 시 tab=gap·kw 제거. 검색 순서는 로컬에 임베딩 키가 없어 운영에서 확인. tsc 0·변경 파일 ESLint 신규 경고 0 | 100% |
| 2026-12-06 | 관심사 분석 개편 — 근거 메모·고정 카테고리 (`feat/interest-grounded`) | 사용자 신고: 키워드를 눌러도 관련 메모가 안 뜨는 경우가 많고 카테고리 표시가 아쉬움. **원인**: ①AI가 만든 키워드(요약어)가 본문에 없어 FTS 미일치 ②분석 때 메모 id를 버리고 검색으로 다시 찾는 구조 ③의미 검색 폴백이 'FTS 0건 + 전체 폴더'일 때만 ④`goToMemoSearch`가 persist된 폴더 선택·칩 스냅샷을 그대로 둬 그 폴더 안에서만 검색(폴백도 꺼짐) ⑤여러 단어 키워드 AND. **수정(DB 변경 없음)**: 서버 — 프롬프트 메모에 [번호] → 키워드별 sources, `lib/ai/interestGrounding.ts`(순수 함수)가 id로 변환·위키와 같은 개념이면 대표 표기로 맞추고 그 위키 메모 합집합, 위키가 아니면 제목·본문에 그 단어가 그대로 든 메모(공백 무시, 2자 이상) 합집합·근거 0건 키워드 제거. **클러스터 확장은 1차 구현 후 실측에서 뺌**(대표 메모의 k-means 클러스터 전체를 넣었더니 [[인생]] 160개에 고양이·드라마 메모가 섞임 → 위키·본문 일치만 쓰자 [[인생]] 9·[[잘사는인생]] 37 등 그래프 허브 수와 일치)·count = 실제 근거 메모 수·trend(최근/꾸준)·카테고리별 고유 메모 수. 카테고리는 `lib/ai/interestCategories.ts` 고정 8개(목록 밖은 '생활'), 색은 이름에 고정. 위키 어휘 상위 80개를 프롬프트에 전달. 응답 `v: 2`(개편 전 캐시는 cache_only에만 돌려 재분석 안내, 분석하기를 누르면 무시하고 새로 분석 — 1차 구현에서 옛 캐시가 반환돼 '응답 형식 오류'가 나던 것 수정). 화면 — `InterestAnalysis`(비중 막대+범례, 지난 분석 대비 한 줄 요약(펼침), 전체/최근 부상/꾸준히 필터, 카테고리 아코디언, `[[ ]]` 위키 칩) + `KeywordMemosSheet`(근거 메모 id 직접 조회·비슷한 메모 탭은 열 때만 의미 검색·위키면 그래프 `?highlight=wiki:` 이동·메모 목록 이동). 검색 — `lib/memos/openMemoSearch.ts`(폴더 '전체'·칩/스크롤 스냅샷 초기화 후 이동), `useMemoSearch` FTS 3건 미만이면 의미 검색 결과를 뒤에 덧붙임(`ftsCount`, MemoList 안내 배지). 시안: Design 캔버스 'Weave 관심사 분석 개선 시안'. 근거 메모 id는 키워드당 300개 상한, 시트는 80개씩 나눠 조회. 검증: grounding 단위 10케이스·tsc 0·변경 파일 ESLint 신규 경고 0·`npm run build` 통과. **로컬 라이브(메인 계정, 실제 분석 2회)**: 키워드 25개 전부 근거 있음(24개 위키 일치), 카테고리 8개 비중 막대, [[인생]] 시트 근거 9개·하이라이트, ME 폴더 선택 상태에서 키워드 → 메모 목록 이동 시 '전체 메모'+`[[사랑]]` 검색(폴더 선택 null로 초기화 확인), 그래프 이동 시 `wiki:다정함` 허브 강조, 390px 폭 화면·하단 시트 확인. 로컬엔 OPENAI_API_KEY가 없어 '비슷한 메모' 탭은 빈 결과(운영에서 확인 필요). 콘솔 오류는 브라우저 확장이 body에 넣는 속성의 hydration 경고 1건(기존) | 100% |
| 2026-11-17 | 탭 이동 대기 줄이기 (`perf/tab-prefetch`, PR #396) | 사용자 신고: 앱을 처음 열고 플래너·그래프·AI 탭으로 가면 잠시 로딩 후 화면이 뜸, 특히 AI가 느림. **실측(운영)**: 탭을 누르면 Next가 서버에 화면 정보(RSC)를 물은 뒤에야 전환(서버 깨어 있을 때도 0.21초, 잠들어 있으면 콜드 스타트만큼) — 내비 Link가 `prefetch={false}`. 처음 누르는 탭은 그 화면 코드 파일 다운로드(0.26~0.3초), AI 탭은 대화 목록을 서버 함수(`/api/ai/chat-rooms`, getUser 왕복 포함)로 받아 0.94~1.5초 스켈레톤. **수정**: ①`TabWarmup`(layout 마운트, 운영만·데이터 절약/오프라인 제외) — 2.5초 뒤 한가할 때 6개 탭 `router.prefetch(kind FULL)`(잠든 서버를 먼저 깨우는 효과), 앱 복귀 시 5분 지났으면 다시, CalendarView·GraphView·AIChatLayout import, 탭 셸 HTML이 없거나 옛 빌드면 받아 저장 후 그 HTML의 `_next/static/chunks/*.js`를 미리 받음(`preloadShellChunks`, SW가 캐시 — 배포당 1회, 방문 안 한 탭도 셸 저장) ②`next.config` `experimental.staleTimes.dynamic: 300` — 앱을 처음 연 화면은 prefetch가 덮지 못해 매번 RSC 재요청하던 것 해소(탭 화면은 모두 클라이언트 컴포넌트라 RSC가 사실상 불변) ③AI 대화 목록을 사용자별 LS(`chat-rooms-cache`)로 즉시 표시 + 목록·메시지 읽기를 Supabase 직접 조회로(RLS `auth.uid() = user_id` 확인, 생성·삭제·대화는 API 유지). **미리보기 실측**: 탭 전환 0.21~0.3초 → 0.03~0.13초(서버 재요청 0), 처음 여는 탭도 코드 대기 없음(플래너 0.08·그래프 0.09초), AI 목록 캐시 없을 때 1.52초 → 0.35~0.54초, 캐시 있으면 0.03초. 참고: 그래프의 깜빡이는 점은 시뮬레이션 진행 표시라 로딩 아님. tsc 0·ESLint 클린 | 100% |
| 2026-11-17 | 주요 화면 전체를 저장된 셸에서 바로 열기 (`perf/shell-all-pages`, PR #394) | **폰 실측으로 홈 정적 라우팅 검증**: 11/17 08:55 홈 새로 시작 → 서비스워커 안 거치고 바로 꺼냄·화면 틀 0.02초·저장 메모 0.39초. 그러나 11/16 09:10(설정 1.96초)·11/15 22:22(메모 2.69초)처럼 **안드로이드는 앱을 메모리에서 지운 뒤에도 마지막에 보던 주소로 다시 열어**, 홈 외 화면은 서비스워커 깨우기+서버(network-first) 대기로 느렸음. 수정: `SHELL_PATHS = ['/home','/memo','/planner','/graph','/insights','/settings']`(sw.js·lib/pwa/homeShell.ts 동일 유지) — 정적 라우팅 경로별 등록, fetch 처리 `serveShell(event, path)`(검색 파라미터 없는 navigate만, `/memo/[id]` 제외), 로그인 끊김이면 셸 캐시 전체 삭제. `refreshHomeShell` → `refreshShell(path)`, `shellNeedsRefresh(path)`(없거나 옛 빌드). `AppShellWatcher`: 콜드 시작(`workerStart 0`) 시 현재 화면 셸 갱신 + **앱 안 화면 이동 시 그 화면 셸이 없거나 옛 빌드면 3초 뒤 한 번 받아 둠**(usePathname, dev 제외). 각 화면은 한 번 방문해야 저장됨. **미리보기 검증**: 설정·메모 이동 후 셸 3개(/home·/settings·/memo) 저장, 80초 대기 후 `/settings` 직접 진입 → workerStart 0·화면 틀 0.04초·FCP 0.55초·로그인 유지 | 100% |
| 2026-11-15 | 서비스워커가 꺼져 있을 때 홈 셸·앱 코드 바로 열기 (`perf/sw-static-route`, PR #390) | **폰 실측(시작 속도 기록)**: 몇 시간 뒤 첫 실행 화면 틀 도착 1.64초 vs 직후 0.33초, 그 뒤 단계(앱 준비·저장 메모·로그인 확인)는 둘 다 약 0.3초 → 차이는 폰이 내려 둔 **서비스워커를 다시 깨우는 시간**(메모 600개 받기는 2.8초에 끝나 화면과 무관). 수정: sw.js install에서 **정적 라우팅**(`event.addRoutes`, Chrome 123+, 미지원·오류면 무시) — `runningStatus: 'not-running'`일 때만 `/home`(navigate·검색 파라미터 없음)은 `weave-shell-v1`, `/_next/static/*`은 `memo-planner-v5` 캐시에서 브라우저가 바로 꺼냄(캐시에 없으면 네트워크), 깨어 있을 땐 기존 fetch 처리 그대로. 이 경로에선 sw.js의 뒤 갱신이 안 돌므로 `AppShellWatcher`가 탐색 `workerStart === 0`이면 5초 뒤 `refreshHomeShell()`(lib/pwa/homeShell.ts — redirect manual, 리디렉트·401이면 셸 삭제+로그인 화면)로 대신 갱신. 셸 저장 시 `Vary` 제거(정적 라우팅은 실제 탐색 요청으로 매칭하므로 RSC·Accept-Encoding Vary로 빗나가지 않게, sw.js·페이지 둘 다). 시작 기록에 '서비스워커 깨우기'(fetchStart−workerStart) 추가. 알려진 차이: 서비스워커가 꺼진 경로에선 셸 7일 만료 판정이 없음(매 실행 페이지가 갱신하므로 실질 영향 없음). **미리보기 검증**: 다른 사이트로 나가 75초 대기 후 재진입 → workerStart 0·화면 틀 0.02초·FCP 0.44초·JS 19개 모두 캐시·5초 뒤 셸 재저장(Vary 없음)·로그인 유지 | 100% |
| 2026-11-15 | 앱 시작 속도 측정 — 임시 진단 (`perf/startup-trace`, PR #388) | 홈 캐시 즉시 표시 배포 후에도 '몇 시간 뒤 첫 실행이 두 번째보다 느림' — 추측 수정 대신 폰 실측부터. `lib/perf/startupTrace.ts`(시작 후 10초간 HTML 도착·FCP·hydrated·userId·home(저장 메모 표시)·homeFresh(서버 메모)·token·prefetch(메모 전체)·longtask 합·읽은 JS 크기/네트워크 파일 수·navType·SW 응답·wasDiscarded, 백그라운드 복귀는 resume+숨어 있던 분) → LS `weave:startup-trace` 최근 8개, 설정 맨 아래 '시작 속도 기록'(표시·복사·지우기, `components/settings/StartupTraceList.tsx`). 시간 숫자만 저장. **원인 확인 후 제거할 것**. 미리보기 PC 실측(같은 기기 두 번째 로드): 셸 0.03초·FCP 0.28·준비 0.49·저장 메모 0.80·로그인 확인 0.87·최신 메모 0.85, JS 19파일 1,287KB(모두 캐시), 멈춤 0.12초. **발견**: 메모 전체 받기(MemoListPrefetch)가 9.2초 걸림(첫 로드 5.4초) — 화면을 막지는 않으나 오래 회선을 씀, 후속 확인 대상 | 100% |
| 2026-11-15 | 홈 캐시를 토큰 갱신 전에 표시 (`perf/instant-user-id`, PR #386) | 앱 셸 배포 후에도 '몇 시간 뒤엔 바로 안 뜸' 신고. 그래프 뷰는 그래프 탭에서만 로드돼 무관. 원인: `initCurrentUser`가 `getSession()`을 기다린 뒤 userId를 알리는데, 액세스 토큰(1시간)이 만료되면 getSession이 Supabase 토큰 갱신 왕복을 기다림 → 그동안 userId가 없어 사용자별 LS 캐시(`weave-<uid>-…`)를 못 읽어 홈 최근 메모·이번 주 플랜이 비어 있었음(1시간 안에 다시 열면 빠른 이유). 수정: 로그인 쿠키(`sb-*-auth-token`, `.0/.1` 청크, `base64-` 접두)에서 user.id를 네트워크 없이 읽어 즉시 notify, getSession 결과가 다르면 쿠키 쪽 네임스페이스 정리, 일시 오류면 쿠키 값 유지. hydration 불일치 방지 위해 렌더 중이 아니라 SyncBootstrap effect에서 설정. **미리보기 검증**(쿠키 expires_at을 2시간 전으로): 최근 메모 표시 0.54초 < 토큰 갱신 완료 0.93초 < 서버 메모 응답 1.69초, 갱신 후 로그인 유지. 다음 후보: MemoListPrefetch(메모 약 600개)를 몇 초 늦추기. tsc 0·ESLint 클린 | 100% |
| 2026-11-15 | 홈 화면 앱 셸 — 콜드 스타트 대기 없이 바로 열기 (`perf/home-shell`, PR #384) | 사용자 신고: 몇 시간 뒤 첫 실행만 3초 이상. 운영 실측으로 원인 확정 — 함수 지역은 sin1(Supabase 싱가포르와 같음)이라 문제없고, **Vercel 함수 콜드 스타트**(첫 요청 `/home` 0.70초·API 1.83초 vs 직후 0.22·0.35초) + 1시간 지난 토큰 갱신이 겹침. 사용자 결정: 상업 공개 후에도 유효한 1안(앱 셸), 2안(주기적 깨우기)은 미적용 — Hobby는 비상업 전용이라 공개 시 Pro 전환 필요(Skew Protection·콜드 스타트 방지 포함). ①**sw.js**: `/home`(검색 파라미터 없는 navigate)만 stale-while-revalidate — 저장된 셸(`weave-shell-v1`, `x-weave-cached-at`)을 즉시 반환하고 뒤에서 갱신, 7일 넘으면 서버 대기. 리디렉트(opaqueredirect)·401이면 셸 삭제 + `weave-auth-lost` 알림 ②**로그인 끊김**: (main) 레이아웃 인라인 스크립트가 로그인 쿠키(`sb-*-auth-token`) 없으면 첫 페인트 전 `/login`, `AppShellWatcher`가 시작 시 `getSession()` 직접 확인(세션 없고 오류 없음/4xx면 `/login`, 일시 오류는 유지 — proxy와 같은 규칙) + SW 알림 + SIGNED_OUT ③**셸 삭제**: 로그인 화면 진입·헤더/설정 로그아웃(이름·이메일 포함 HTML) ④**새 버전**: `NEXT_PUBLIC_BUILD_TIME`(next.config, 빌드 시각) + 루트 `<meta name="weave-build">` — 셸이 더 새 빌드면 백그라운드 복귀 시 편집 중(`/memo/[id]`·입력 포커스) 아니면 자동 새로고침(같은 빌드엔 1회만 — 배포 되돌리기 반복 방지), 그 외 '새 버전이 있어요 · 새로고침' 토스트 ⑤**ChunkLoadError**: 셸 삭제 후 1회 새로고침(1분 내 반복 금지). **미리보기 검증**: 셸 응답 TTFB 33ms(서버 경유 `/planner` 366ms, 서버가 깨어 있을 때 기준), 새 배포 후 셸이 새 빌드로 교체됨, 셸 빌드를 인위로 올리자 토스트 → 탭 복귀 시 자동 새로고침, 로그인 쿠키 삭제 → `/login`·셸 삭제, 가짜 만료 세션(Supabase 400) → 3초 안에 `/login`·셸 삭제(1차 구현은 SW 알림을 페이지가 놓쳐 `/home`에 머묾 → 시작 시 직접 확인 추가로 해결), 로그아웃 버튼 → `/login`·셸 삭제. 테스트용으로 세션 쿠키를 미리보기 sessionStorage에 잠시 보관 후 삭제. 알려진 한계: 서버에서만 폐기된 토큰은 액세스 토큰 만료(최대 1시간) 전까지 감지 불가(JWT 특성, 기존과 동일). tsc 0·ESLint 클린 | 100% |
| 2026-11-14 | 일시 오류로 로그인 판정 실패 시 로그인 화면으로 보내지 않기 (`fix/auth-transient`, PR #382) | 예방 조치. proxy의 `getClaims()`가 모바일 네트워크 순간 끊김·Supabase 5xx·JWKS 조회 실패로 실패하면, 세션 쿠키가 남아 있는데도(auth-js는 재시도 가능한 오류에선 세션을 지우지 않음) `/login`으로 보내 '갑자기 로그아웃'처럼 보이던 경로(getUser 시절부터 있던 동작 + JWKS 조회 실패는 getClaims로 새로 생긴 경로). **오류 status가 4xx(갱신 토큰 폐기·잘못된 토큰)일 때만 확실한 로그아웃**, 그 외(status 없음·5xx·예외)는 리디렉트 없이 통과 + `[weave:auth]` 로그(Vercel 런타임 로그로 빈도 확인). 데이터는 RLS가 막고 API 라우트는 자체 getUser. JWKS는 auth-js가 서버 인스턴스 전역에 10분 캐시. **미리보기 검증**: 로그아웃 `/home`→`/login`, 로그아웃 `/` 소개 페이지, 가짜 만료 세션 쿠키 → Supabase 400 → `/login` + 쿠키 삭제(확실한 로그아웃 경로 정상). 일시 오류 경로는 네트워크 장애 재현이 어려워 코드로만 확인. tsc 0·ESLint 클린 | 100% |
| 2026-11-14 | 모바일 첫 진입 속도 — 시작 주소 /home + proxy getClaims (`perf/fast-start`, PR #380) | ①`manifest.json` start_url `/` → `/home`(로그인 사용자가 `/` 렌더 → `/home` 이동을 거치지 않게), **`id: "/"` 명시**(id가 없으면 Chrome이 start_url을 앱 식별자로 써서 설치 앱이 다른 앱으로 인식될 수 있음) ②proxy 로그인 판정 `getUser()` → `getClaims()` — 프로젝트 서명키가 **ES256 비대칭**(JWKS 확인)이라 매 요청 Auth 서버 왕복 없이 서명만 검증, 토큰 갱신·쿠키 저장은 내부 `getSession()`이 그대로 처리 ③로그인 사용자의 `/`는 proxy에서 바로 `/home`, 로그아웃 상태 `/`는 소개 페이지 유지 ④리디렉트 응답(`/home`·`/login`·`/memo`)에 갱신된 세션 쿠키 복사 ⑤`page.tsx` 예비 판단도 getClaims, API 라우트는 getUser 유지(계정 삭제 등 최신 상태 필요). 알려진 차이: 다른 기기 로그아웃·계정 삭제 후에도 이미 받은 토큰 만료(최대 1시간)까지 화면 진입 가능 — 데이터는 RLS·CASCADE로 보호. **미리보기 검증**: 로그아웃 `/home`→`/login`, 로그아웃 `/` 소개 페이지, Google 로그인, 로그인 `/`→`/home`(리디렉트 1회·TTFB 577ms), **토큰 만료 시뮬레이션**(쿠키 expires_at을 과거로) 후 `/` 진입 → 로그아웃 없이 새 토큰(60분)으로 `/home`, 로그아웃 → `/login`·`/home` 재진입 차단. tsc 0·ESLint 클린 | 100% |
| 2026-11-14 | 그래프 모바일 탭 후 다른 노드로 넘어가 보이던 문제 (`fix/graph-touch-hover`, PR #376) | 코드상 '활성 중 탭 = 해제만'은 이미 구현돼 있었으나, 터치 후 브라우저가 보내는 synthetic mousemove가 탭한 노드에 호버 강조를 켜고 남겨 그 노드로 넘어간 것처럼 보였음(React touchstart는 passive라 preventDefault로 호환 마우스 이벤트 차단 불가 — 기존 주석 '터치는 mousemove 미발생' 전제 오류, mousedown·mouseup만 600ms 가드). mousemove에도 같은 가드 + 터치 시작 시 호버·툴팁 정리. PC 호버·검색 중 메모 탭 즉시 이동(사용자 결정 A안)은 유지. tsc 0·verify-changes 통과, 사용자 휴대폰 미리보기 확인 후 배포 | 100% |
| 2026-11-14 | Google 원탭 로그인 + 미리보기 로그인 리디렉트 (`feat/google-one-tap`, PR #374) | **①미리보기 로그인 2번 문제 원인**: 앱 코드가 아니라 Supabase Auth Redirect URLs에 Vercel 미리보기 주소가 없어 Google 로그인 후 Site URL(운영)로 돌려보냄 — `auth.flow_state.referrer`로 확인(12:06·12:08 실제 로그인 둘 다 운영 주소, 재현 12:32 동일). 사용자가 `https://memo-planner-*-sgon0101s-projects.vercel.app/**` 추가 → 12:44 재확인 시 미리보기 주소 그대로 저장. **②원탭 로그인**: Google 계정 선택 화면에 `xxx.supabase.co로 이동`이 노출되던 것을 GIS(원탭 + 공식 버튼) → `signInWithIdToken`(nonce 원문은 메모리, Google엔 SHA-256)으로 교체 — 페이지 이동 없음. `components/auth/GoogleSignIn.tsx`(login·signup 공용), 클라이언트 ID는 `next.config` env로 서버 `GOOGLE_CLIENT_ID`를 빌드 시 주입(공개 값, Vercel 신규 env 없음) — Supabase Google provider와 같은 클라이언트임을 해시로 확인(`28bdefa26fdc`). **폴백 3겹**: 클라이언트 ID 없음·GIS 4초 미준비·**버튼 미렌더(3.5초 후 iframe 0×0 = 승인된 JS 원본 누락, 미리보기에서 실제 발생)**·토큰 로그인 실패 → 기존 리디렉트 버튼. 리디렉트 방식의 `prompt:'consent'`·`access_type:'offline'` 제거(매번 동의 화면 강제, provider_token은 앱 어디서도 미사용). **③로그아웃 루프 방지** `lib/auth/googleAutoSelect.ts`: auto_select가 로그인 화면에서 즉시 재로그인시킴(Chrome은 자동 로그인 후 10분만 막음) → 헤더·설정·계정 삭제 로그아웃 시 플래그+`disableAutoSelect`, Google 직접 로그인 성공 시 해제. **사용자 설정**: Google Cloud OAuth 클라이언트 '승인된 JavaScript 원본'에 운영·`http://localhost:3000`·`http://localhost`·브랜치 미리보기 추가(와일드카드 불가 → 다른 미리보기는 폴백 버튼). **검증(미리보기, 사용자 승인)**: 원탭 자동 로그인 13:05(`grant_type id_token`, `oidc`) / 로그아웃 → 15초간 재로그인 없음·플래그 1·버튼 44px / 공식 버튼 → Google 계정 선택 → 13:21 로그인·플래그 해제. 13:18 1차 시도는 로그인 미완료(FedCM AbortError — 클릭 직후 자동화 스크립트 실행이 겹친 것으로 추정, 재시도 정상). tsc 0·변경 파일 ESLint 클린. **배포**: #374 → dev(`3af1374`), #375 → main(`d809bf0`) CI·Vercel 통과 후 병합, Production success. 운영 확인(쿠키 없는 iframe으로 비로그인 `/login`): GIS 공식 버튼 44px 렌더·폴백 미노출·번들 클라이언트 ID 해시 일치 | 100% |
| 2026-11-14 | 그래프 유사도 링크 임베딩 전환 (`feat/graph-similarity`, 0025 운영 적용) | **진단**(운영 DB 재현): 메모 600개 중앙 뭉침의 주범은 유사도 링크 — 키워드 방식(메모별 빈출 단어 상위 10개 중 2개↑ 겹침) 링크 1,274개(위키 링크 약 730개보다 많음) 중 **1,081개(85%)가 '있는·내가·그리고·너무' 같은 일상어로만 생긴 링크**, 유사도 링크 7개↑ 메모 106개·최대 66개 → 주제 무관 그물이 전체를 중앙으로 당김. **①토글**: 설정 '의미가 비슷한 메모끼리 연결'(`showSimilarity`, 기본 켬) — 끄면 위키·태그 허브만 ②**0025 `graph_similarity_links(p_k=5, p_min_sim=0.5)`**(SECURITY INVOKER + `auth.uid()`, 잠금·삭제·임베딩 없는 메모 제외, anon 실행 불가): **상호 최근접** — 서로가 서로의 상위 5개 안 + 코사인 0.5↑일 때만 연결 → 링크 420개·연결 메모 361개·**메모당 최대 5개**(단방향 top-k는 최대 28~40개 허브 발생해 기각). 임베딩 TOAST 압축 해제가 쌍마다 반복돼 6.4초 → `MATERIALIZED` + `::real[]` 왕복으로 **0.78초**(authenticated 역할로 실측). 메모 수 제곱 비례라 수천 개 규모에선 임베딩 저장 시 이웃 사전 계산으로 전환 필요. `/api/graph/analyze`는 RPC 호출로 교체(실패 시 500 — 빈 링크 위장 금지), 링크에 `similarity` 점수 포함. useGraphData: 캐시 형식 `emb-v1`로 구분해 옛 키워드 캐시 자동 폐기 + **실패 응답을 '링크 0개'로 받아 캐시를 비우던 기존 결함 수정**(throw → 기존 표시 유지) ③**링크 종류별 물리**: 유사도 링크 거리 ×1.8·힘 ×0.3(유사도 0.75↑면 ×0.6), 선 투명도도 유사도 비례 — 위키·태그 링크는 무변경. ④**반발력 조정은 적용 안 함**: 실데이터 오프라인 d3 시뮬레이션(동일 물리 재현, PNG 비교)으로 distanceMax 500→800/1500/무제한, 허브 반발 강화, 잎 메모 거리 단축, 태그 약화, Louvain 커뮤니티 끌림까지 비교 — 눈에 띄는 개선 없음(무제한은 악화). **남은 한계(데이터 구조)**: 메모 273개(45%)가 허브 2개↑에 걸친 다리 메모, `#일상`(36)·`#롱블랙`(22)·`#독서`(18) 같은 넓은 태그가 모든 주제와 함께 쓰임, 허브 352개 중 246개가 메모 1개짜리 → 레퍼런스(옵시디언)처럼 허브별 섬으로 갈라지려면 물리가 아니라 연결 구조 쪽 접근 필요. **후속 시뮬레이션(같은 날)**: 넓은 태그 숨기기(`#일상`·`#롱블랙`·`#독서`)와 자동 감지(메모 8개↑·서로 다른 위키 허브 15개↑·한 위키가 절반 미만 → `#클리핑` 추가 4개)도 모양 변화 거의 없음(링크 1,373→1,286, 다리 메모 273→247) — 진짜 접착제는 `[[잘사는인생]]`(35)·`[[심리학]]`·`[[마케팅]]`(27)·`[[인간심리]]`(22) 같은 넓은 위키 개념이라 **두 기능 모두 만들지 않기로 결정**. 중앙 덩어리 = 서로 이어진 핵심 관심사(데이터의 정직한 모습)로 받아들이고, 특정 주제는 걸러 보는 방식으로 접근. 검증: verify-changes.sh(tsc 0)·변경 파일 ESLint 신규 경고 0. **배포**: PR #372 → dev(`2d418d7`), #373 → main(`21488bf`) CI·Vercel 통과 후 병합, Production success. 운영 확인: `/api/graph/analyze` 200·링크 420개(similarity 포함), 상태바 링크 1,373, 설정 토글 노출. 로컬에서 토글 끔 시 953 확인 | 100% |
| 2026-11-07 | 돌아보기 집계·마감 기록 묶기 (`feat/public-pages`) | ①**올해 기록 집계에 기간·반복 플랜 포함**(사용자 결정): 하루짜리 = 그 날 1개, **기간 플랜 = 끝나는 날(end_date)에 한 번만 1개**(기간 일수만큼 더하지 않음), 반복 = 완료한 회차 날(recurring_plan_completions). 하루 마감은 지금처럼 하루짜리 기준. 운영 데이터 기준 완료한 기간 플랜 24개가 새로 반영 ②**마감 기록 묶기** `groupCloseRecords`(review.ts, 순수 함수·테스트 7건): 일지 있는 날은 하루 한 카드(회고·메모 링크), 일지 없이 마감한 날은 끝낸 플랜 제목별로 묶어 '경제 공부 — 10/9 · 10/5 · 2일'처럼 날짜를 모음(제목은 공백·대소문자 무시), 끝낸 플랜 없는 날은 한 카드로. ③Google Cloud Data Access 확인: `calendar` 범위는 애초에 등록돼 있지 않았음(drive.file만) → 사용자 결정으로 `calendar.events.owned`도 **지금은 등록하지 않음**(브랜드 인증을 가볍게 먼저, Calendar는 베타 선택 기능으로 두고 나중에 앱 인증). ④dev 서버가 로그인 상태 (main) 전 라우트 404를 재시작으로도 못 벗어남 → **사용자 승인 후 `.next` 삭제**·재시작으로 해소(Turbopack 캐시 손상 추정, 재시작을 반복하며 압축 중 종료된 탓으로 보임) | 100% |
| 2026-11-07 | 공개 페이지(랜딩·처리방침·약관) + 폰트 통일 + 돌아보기 다듬기 (`feat/public-pages`) | ①**폰트 Noto Sans KR 통일**: Pretendard CDN을 받아 놓고도 next/font 변수(`--font-sans`)가 globals의 같은 이름 변수를 덮어써 실제로는 Noto만 쓰이던 상태(실측 computed font = Noto Sans KR) → CDN 제거, next/font 변수명을 `--font-noto`/`--font-jetbrains`로 바꿔 `@theme`의 `--font-sans`가 참조 ②**공개 페이지**(Google 브랜드 인증·앱스토어용, 기획: 프로젝트 문서 public-pages-and-google-branding-2026-10-18): `/`는 비로그인에게 랜딩(Weave 이름·목적·핵심 기능 4개·Google 데이터 사용 3항목), 로그인 사용자는 `/home`. `/privacy`(코드 기준: 수집 항목·목적·보유 기간(탈퇴 즉시·휴지통 30일·Drive 백업은 사용자 소유)·위탁/국외 이전 8곳 표(Supabase 싱가포르 ap-southeast-1 확인)·Google Limited Use 고지·권리·안전조치·쿠키·보호책임자), `/terms`(베타 약관). `lib/site.ts`(이름·문의·시행일·SITE_URL = NEXT_PUBLIC_SITE_URL → VERCEL_PROJECT_PRODUCTION_URL), `components/public/PublicShell.tsx`. proxy: 공개 3페이지 통과 + public 정적 파일(svg·png·js·html 등) 통과(예전엔 `/weave-logo.svg`·`/sw.js`도 비로그인 시 /login 307). `robots.ts`(공개 3페이지만 허용)·`sitemap.ts`. 검증: 비로그인 `/`·`/privacy`·`/terms`·로고·sw.js·robots·sitemap 200, `/memo` 307, 로그인 `/` → `/home`, HTML의 title·h1 = Weave, 375px·다크모드 확인(처리방침 표는 모바일에서 카드). **참고**: Calendar가 `calendar` 전체 권한(민감 범위)을 요청 — 실제로는 기본 캘린더에 일정 추가만 하므로 브랜드 인증·앱 인증 전에 `calendar.events` 등 좁은 범위로 줄일지 검토 필요 → 사용자 승인으로 `calendar.events.owned`(내가 소유한 캘린더의 일정 보기·생성·수정·삭제)로 축소(lib/google/calendar.ts). **Google Cloud 콘솔 Data Access에서 `calendar` 제거·`calendar.events.owned` 추가는 사용자 작업**. 기존 연결 토큰은 재연결 전까지 옛 범위 유지(현재 Calendar 연결 사용자 없음) ③**돌아보기**: '스트릭' → '올해 기록', 문구 '플랜을 끝낸 날 N일 · 하루를 마감한 날 N일', 마감 테두리 제거(완료 0개로 마감만 한 날은 가장 옅은 색). '이번 주 일지' → '마감 기록': 일지 없이 마감(건너뛰기·일괄 채움 76일)한 날도 그날 끝낸 플랜으로 표시, 일지가 있으면 한 줄 회고 + 메모로 이동 | 100% |
| 2026-11-07 | 플래너 개선 모바일 점검 (390px) | 같은 출처 iframe 390px로 확인: 주뷰 헤더(인박스·목록·돌아보기 아이콘·뷰 드롭다운) 한 줄, 월뷰 날짜 탭 → 목록 시트·바깥 탭으로 닫힘, 기간 바 탭 → 빠른 편집 바텀시트, 인박스 시트 빠른 추가·항목 탭 → 일정 시트·'오늘 할 일로', 토스트가 하단 내비 위, 오늘 할 일 완료 → 하루 마감 자동 열림·건너뛰기 → 돌아보기 '하루 마감 1일', 빠른 캡처 위키 추천. **수정 1건**: 돌아보기 스트릭 머리줄이 좁은 화면에서 줄바꿈돼 '다음 해' 화살표가 두 번째 줄로 밀림 → 집계 문구를 모바일에서만 아랫줄로. 한계: iframe 클릭은 마우스 이벤트라 터치 길게 누르기·스와이프는 미검증(이번 변경은 터치 경로를 바꾸지 않음). 테스트 데이터·오늘 마감 기록·LS 정리 후 기준값 일치 | 100% |
| 2026-11-07 | 플래너 개선 4차 — 하루 마감 기록 테이블·과거 76일 채움·위키별 색상·위키/색상 추천 (`feat/planner-inbox`, 0024 운영 적용) | ①**0024 `plan_day_closes`**(user_id·day PK, journaled, RLS 본인만, auth.users CASCADE — 사용자 승인): '건너뛰기'가 브라우저에만 남아 스트릭에 안 잡히던 문제. 일지 저장 → journaled=true(upsert), '오늘은 건너뛰기' → false(ignoreDuplicates — 일지 마감을 덮지 않음). 돌아보기·스트릭의 '마감한 날' = 일지 날짜 ∪ 이 기록 ②**과거 76일 채움**(사용자 승인 규칙: 그날 단일일 플랜을 모두 완료한 날, 4/19~10/31, 10/28은 미완료라 제외) — journaled=false, 일지 메모 0 ③**위키별 색상 일괄 적용**(사용자 승인): 운동=파랑·투자/영어=노랑·콘텐츠기획=빨강·커리어=초록·Weave=보라·여행/모임=분홍 → 다른 색이던 10개만 변경 ④**위키·색상 추천** `lib/planner/planHints.ts`(순수 함수) + `usePlanHints`(위키 달린 지난 플랜 500개): 색 = 그 위키에 가장 많이 쓴 색, 위키 = 같은 제목(정규화) 또는 겹치는 낱말(2글자↑ 접두 일치, '준비·정리·업로드' 등 흔한 말 제외)의 최고 점수 위키. 플랜 폼·빠른 캡처는 추천 칩 + 위키를 달면 색 자동(새 플랜이고 색을 직접 고르기 전까지만, 기존 플랜 색은 안 바꿈), 빠른 편집은 추천 칩, 인박스 빠른 추가는 추천 칩(누르면 `[[위키]]` 붙임) + 적은 위키의 색으로 저장. 위키/색 저장 시 추천 캐시 무효화 ⑤스트릭 마감 표시를 2px→1px 테두리(진하기가 가려지던 문제). 검증: 단위 테스트 8묶음(추천 13건 추가) 통과·tsc 0·변경 파일 ESLint 신규 경고 0(usePlanner 기존 5건). 라이브: 스트릭 '완료한 날 76일 · 마감한 날 76일', 빠른 추가 '크로스핏 저녁반' → '운동' 추천 → 저장 시 wiki_links ['운동']·파랑, 빠른 캡처 '경제 뉴스 읽기' → '투자' 추천 → 색 노랑 자동. 정리 후 plans 117·해시 동일·closes 76·memos 601·templates 10. 참고: dev 재시작 직후 (main) 라우트 404가 또 재현 — 한 번 더 재시작하면 해소(재현 2회, .next 미삭제) | 100% |
| 2026-11-07 | 플래너 개선 3차 — 기존 플랜 위키 일괄 적용·기간 플랜 시간 블록 빠른 편집·돌아보기 주/월/직접 지정·1년 스트릭 (`feat/planner-inbox`) | ①**기존 플랜 위키 칩 일괄 적용**(사용자 승인 묶음안, 제목은 무변경): 운동(크로스핏·달리기·맨몸운동·트레일런·수영·철인3종)·투자(경제 공부·투자 대시보드)·커리어(이직·경력서·면접·커리어 토크)·콘텐츠기획(인스타&쓰레드·쓰레드 계정)·여행·모임(누보타운)·Weave(weave 개선·[메모+플래너])·영어(영어 쉐도잉) → 104행. 되돌리기: 해당 행 `wiki_links='{}'`(적용 전 전 행이 빈 배열이었음). 메모장 위키 이름을 최대한 재사용 ②**주/일뷰에서 시간 있는 기간 플랜의 하루치 시간 블록 클릭 시 빠른 편집이 안 열리고 '새 플랜' 폼이 뜨던 문제**: 끌 수 없는 블록(isDraggable=false)의 pointerdown이 뒤 컬럼으로 새어 컬럼의 '빈 칸 클릭' 흐름이 돌았음 → 끌 수 없는 블록은 pointerdown stopPropagation + click에서 onEditPlan(WeekView·DayView). 종일 레인 기간 바는 원래 정상 ③**돌아보기 기간 3종**: 주·월(이전/다음)·직접 지정(시작~종료 입력 후 '보기', 순서·최대 1년 검증). '집중이 잘 되는 때'는 4주 미만이면 기간 끝 기준 최근 8주로 넓힘(`focusWindow`), 문구 '이 주/이 달/이 기간', 일지는 최근 12개. 순수 함수 `periodOf`·`shiftAnchor`·`validCustomRange`·`focusWindow`·`yearGrid`·`streakLevel`(review.ts) ④**스트릭 = 1년 고정(1~12월, 연도만 넘김)**: 기간 선택과 무관, 칸 색 = 그날 완료한 단일일 플랜 수(0~4+), 테두리 = 하루 마감한 날, 월 라벨·적음~많음 범례, 좁은 화면은 이번 달로 자동 스크롤. 검증: 단위 테스트 7묶음(기간·연도 그리드 18건 추가) 통과·tsc 0·ESLint 클린. 라이브: 월 보기 10월(완료 7·투자/모임 5시간·운동 1시간 20분), 직접 지정 8/1~10/31(39개 중 97%), 스트릭 2026(완료한 날 76일), 주뷰 기간 플랜 시간 블록 → 빠른 편집(767px 창에서 바텀시트). 데이터: plans 117·해시 동일·위키 104행·memos 601. 참고: dev 서버 재시작 직후 (main) 전 라우트가 로그인 상태에서 404 — 한 번 더 재시작으로 해소(.next 미삭제, Turbopack 캐시 압축 중 종료 추정) | 100% |
| 2026-11-07 | 플래너 개선 2차 — 위키 칩·캘린더→인박스 드래그·목록 패널 숨김·마감 건너뛰기 (`feat/planner-inbox`, 0023 운영 적용) | 사용자 배포 전 점검 8건 반영. ①**위키를 제목이 아닌 별도 칩으로**(사용자 결정): 0023 `plans.wiki_links`·`plan_templates.wiki_links` 추가(추가만, 117행 모두 빈 배열 확인). `PlanWikiChips`(메모 위키 사용순 자동완성·표기만 다른 입력은 기존 대표 표기로·최대 5개)를 플랜 폼·빠른 캡처·빠른 편집에, 빠른 추가는 `[[위키]]`를 칩으로 떼어 냄(`splitWikisFromText`), 즐겨찾기도 칩 저장. 하루 마감·돌아보기 집계는 `planWikiNames`(칩 + 예전 제목 속 [[ ]] 합집합) 하나로, 돌아보기는 wikiKey로 표기 차이 병합 ②**월뷰 칩·기간 바 클릭 → 빠른 편집**(이전엔 날짜 선택만, 기간 플랜은 빠른 편집으로 갈 길이 없었음) ③**캘린더 → 인박스 드래그**: 주/일 시간 블록을 인박스 패널에 놓으면 인박스로, 월뷰 칩·기간 바·주뷰 종일 칩은 다른 날짜(기간은 길이 유지 이동)·시간 칸·인박스로(마우스만, 반복 제외, 되돌리기, 끈 뒤 click 1회 삼킴). 드래그 스토어에 `source`·`overInbox`·`{kind:'inbox'}` 추가 ④**우측 목록 패널 기본 숨김**: 헤더 '목록' 버튼(PC는 열림 상태 기억 `weave:planner-list-open`), 1280px 미만 PC는 인박스와 목록 중 하나만, 모바일 월뷰는 날짜 탭으로 그 날 목록 열기(사용자 결정), 홈 `?focus=` 진입은 열린 채 시작. 목록 표시가 selectedDate와 분리(panelDismissed 제거) ⑤**하루 마감 '오늘은 건너뛰기'**(일지 안 남김, 오늘 자동 열림 끔). 검증: 단위 테스트 6묶음(위키 9건 추가) 통과·tsc 0·변경 파일 ESLint 클린. 라이브(로컬·메인 계정·`[테스트]`): 빠른 추가 `[[운동]]` → DB wiki_links ['운동']·제목 깨끗, 월뷰 칩 클릭 → 빠른 편집에서 위키 자동완성 추가, 칩 → 인박스 드래그, 인박스 → 날짜, 칩 → 다른 날짜(새 플랜 폼 안 뜸), 기간 바 → 빠른 편집, 목록 버튼, 주뷰 종일 칩 → 시간 칸(19:30–20:30) → 시간 블록 → 인박스, 마감 건너뛰기(일지 0). 정리 후 기준값 일치(plans 117·해시 동일·templates 10·folders 16·memos 601). 미검증: 모바일 실기기(창 크기 조절 불가). 참고: dev 서버가 VM에서 고친 파일을 감지하지 못해 재시작 필요(.next 미삭제) | 100% |
| 2026-11-07 | 플래너 개선 (ArchCalendar 벤치마크, 브랜치 `feat/planner-inbox`) | **DB 스키마 변경 없음**. 인박스 = date·start_date·repeat_type·rrule_str 모두 null인 플랜(기존 해당 행 0개). ①**인박스·오늘 패널**(좌측, 모바일 시트): 빠른 추가 자연어 파싱(Enter 저장·Shift+Enter 원문 그대로·IME 가드), 캘린더로 포인터 드래그해 일정 배치(월=종일, 주/일=15분 snap), 지난 미완료 '오늘로', 하루 마감 버튼 ②**되돌리기**: 이동·리사이즈·배치·인박스로·삭제에 토스트 '되돌리기'+⌘/Ctrl+Z(30초, 입력 중·모달 열림 시 무시), 삭제는 6.5초 지연 삭제로 ID 보존(메모 연결 유지) ③**빠른 편집 팝오버**(주/일 블록 클릭): 제목·메모·길이 칩·인박스로·삭제·전체 편집, 닫을 때 저장 ④**옵션 정리**: D-day UI 제거(값 보존), 알림 '10분 전' 단일 토글(기존 다른 값은 그대로 표시), 반복 프리셋 축소(현재 값은 유지), 설명→'메모', 즐겨찾기 칩 줄 → 제목 자동완성으로 통합, 즐겨찾기 저장 중복 방지(`upsertTemplate`) ⑤**Google Calendar 기본 미연동**(설정에서 선택 연결, 연결 시에만 동기화 버튼·'바쁨만 보내기' 토글) + 기존 버그 수정: 시간 형식 'HH:MM:SS'로 시간 플랜이 동기화 안 되던 문제, 완료·반복·지난·인박스 플랜 제외 ⑥**하루 마감 → 일지**: 오늘 할 일을 완료로 다 비우면 자동으로 열림(하루 1회), '일지' 폴더 자동 생성, `YYYY-MM-DD 일지` 메모 1개/일(재마감은 이어 붙이기·위키/태그 합집합·updated_at 조건부 갱신) ⑦**첫 사용 안내**: 연습 플랜을 넣으면 리텐션 트리거가 '첫 플랜'으로 기록해 지표가 오염되므로 실제 행동 3단계로 대체 ⑧**주간 돌아보기** `/planner/review`('계획 vs 실제'는 실제 시간 데이터가 없어 보류). **라이브 검증(로컬, 메인 계정, `[테스트]` 데이터)**: 빠른 추가→월뷰 드래그(11/9 종일)→주뷰 빠른 편집 '인박스로'→주뷰 시간 칸 드래그(11/10 19:45–20:45)→토스트 되돌리기로 인박스 복귀, 오늘 탭 추가→완료 시 하루 마감 자동 열림→일지 저장(DB: '일지' 폴더·#일지·회고·완료 항목, 메모 화면 렌더 정상)→돌아보기에 일지 표시, 설정 Google 행 미연결 표시. **라이브에서 발견해 고친 것**: 체크박스 `border-[1.5px]` 미생성으로 다크모드에서 안 보임 → `border-2` / 패널이 열려 좁아지면 헤더 버튼 줄바꿈·잘림 → 캘린더 폭 기준 `@container` 라벨 숨김+`flex-wrap` / 안내가 userId 확정 전 0/3으로 보이거나 닫은 안내가 다시 뜸 → userId 확정 후 렌더 / 토스트 '되돌리기'·'열기'가 빠른 기록 FAB에 가려짐 → 토스트를 FAB 위로(`bottom-36 md:bottom-24`, 앱 전체 공통) / 일지 첫 줄이 인용 블록이라 따옴표가 붙음 → 일반 문단 / 위키 없을 때도 '위 위키들과 연결돼요' 문구 → 조건부. **SW dev 캐시 재발 방지**: 코드 수정이 브라우저에 안 보이던 원인이 또 `sw.js` cache-first(dev 청크명 고정, 2026-09-24 교훈과 동일) → `ServiceWorkerRegister`가 dev에서는 등록하지 않고 기존 SW·캐시를 정리(운영 동작 무변경). 테스트 후 정리: 테스트 플랜 2·일지 메모 1·'일지' 폴더(테스트로 생성) 삭제, 브라우저 안내·마감 LS 키 삭제 → DB 기준값과 일치(plans 117·완료 108·해시 동일·templates 10·folders 16·memos 601). 검증: 단위 테스트(quickAdd 등 31·캐시 9·일지·돌아보기·gcal) 통과, tsc 0, 변경 파일 ESLint 클린 | 100% |
| 2026-11-07 | 기간 플랜 '매일 하루씩' + 반복 인스턴스 저장 오류 수정 (브랜치 `fix/range-daily`) | **DB 스키마 변경 없음**. ①**버그**: 반복 플랜의 하루치(가상 행 id `원본id_날짜`)를 전체 편집·빠른 편집에서 저장하면 그 id로 PATCH → 400 '저장 중 오류가 발생했습니다'. `seriesOf()`로 원본 시리즈를 편집(인스턴스에 `seriesDate` 추가), 빠른 편집도 원본 id로 저장 ②**기간 표시 방식**: 기간 모드에서 반복 칩을 숨기고 [한 덩어리 / 매일 하루씩] 칩(`RangeDisplayChips`, 전체 편집·빠른 캡처 공용). 매일 하루씩 = date 시작일 + `FREQ=DAILY;UNTIL=종료일`(기존 반복 구조 재사용, 날마다 따로 완료). 다시 열면 기간 모드로 복원(`readDailySpan`). 기간+반복이 섞여 저장되던 경로 차단 ③사용자 데이터: '이직 준비'(10/26~10/30)가 기간+매일 반복으로 섞여 저장된 것을 사용자 선택대로 원래 기간 플랜(완료)으로 되돌림. 라이브 검증(로컬, `[테스트]`): 빠른 캡처로 11/9~11/11 매일 하루씩 저장(DB 행 확인) → 주 보기 하루 플랜 3개 → 하루치에서 전체 편집이 기간·매일 하루씩으로 열림 → 종료일 11/12 저장 성공 → 한 덩어리로 바꾸면 막대 1개. 테스트 후 삭제(plans 117). 단위 테스트(span 9) 통과, tsc 0, 변경 파일 ESLint 클린 | 100% |
| 2026-11-08 | 빠른 캡처 + 버튼을 화면별로 (브랜치 `feat/context-fab`) | **DB 변경 없음**. 설정 대신 화면별 기본값: 홈 = 메모/플랜 선택(현행), 플래너 = 바로 새 플랜(`uiStore.requestNewPlan` → `CalendarView`가 구독해 고른 날짜로 플래너의 플랜 창을 연다 — 빠른 캡처 창은 오늘로만 열렸다), 메모 목록·편집·그래프·AI·설정 = 숨김(메모 목록엔 '새 메모' 버튼, 편집에선 본문을 가림). 빠른 캡처 단축키는 그대로 어디서나. tsc 0, 변경 파일 ESLint 클린. 로컬 화면 확인은 브라우저 권한 문제로 못 함 |
| 2026-11-08 | 토스트 정리 (브랜치 `chore/toast-cleanup`, 클라우드 세션 작업) | **DB 변경 없음**. 성공·안내 토스트 32곳을 사용자와 분류해 결과가 화면에 바로 보이는 14곳 + 추천 결정 4곳 제거: 메모 중요 표시·폴더 이동(FolderPanel), 이미지 업로드·압축률·붙여넣은 이미지 이주(MemoEditor — 오프라인 임시 저장 안내는 유지), 노트 생성(SourceNoteModal), 그래프 갱신, 즐겨찾기 저장(→ 저장 버튼이 채워진 북마크 '저장됨'으로 바뀜, 제목이 같을 때만), '되돌렸어요', 설정의 별명·자동 백업·알림 켜기/끄기(실패만 알림)·Calendar/Drive 연결 성공·내보내기, AI 프로필 분석 완료, 빠른 편집 길이·종일과 인박스 완료(`pushPlanUndo` silent — 토스트 없이 ⌘/Ctrl+Z만). 유지: 되돌리기·열기·확인하기 버튼이 붙은 토스트, 백업·복원·동기화 결과 개수, 새로고침 필요 안내, 재분석 대기, 오프라인 이미지, 테스트 알림, 가져오기·임베딩, 모든 오류·경고. 토스트 원칙에 '실패를 알리면 성공은 침묵' 추가. tsc 0, 변경 파일 ESLint 에러 0(기존 경고만), verify-changes.sh 통과. 화면 확인은 PC가 꺼져 있어 다음에 | 100% |
| 2026-11-14 | 모바일 주·일 뷰 스크롤이 가끔 멈추던 문제 (브랜치 `fix/mobile-timegrid-scroll`) | **DB 변경 없음**. 사용자 신고: 모바일 주·일 뷰에서 아래로 쓸어내리다 17시 이후쯤에서 멈췄다가 다음 쓸어내림에 풀림. 코드 분석으로 찾은 원인 2개(터치 실기기 재현은 못 함): ①**`touch-action: pan-y`** — 주뷰 시간 칸·주/일뷰 플랜 블록에 pan-y만 허용돼, 손가락이 살짝 비스듬히(가로 우세로) 출발한 제스처는 손을 뗄 때까지 아예 스크롤되지 않음. 저녁 시간대엔 매일 플랜 블록이 깔려 있어 그 구간에서 자주 걸림 → `pan-x pan-y`로(가로 스와이프 주 이동은 브라우저가 제스처를 가져가도 useSwipeGesture touch 파이프라인이 받음) ②**리사이즈 핸들(블록 위·아래 8px)**이 `touch-action: none` + 터치 즉시 리사이즈 시작이라, 스크롤하던 손가락이 핸들에 걸리면 스크롤이 잠기고 플랜 길이가 바뀔 수 있었음 → 터치는 블록 이동과 같은 long-press(450ms) 뒤에만, 핸들도 `pan-x pan-y`. 마우스 동작은 무변경. tsc 0, 변경 파일 ESLint 클린. 실기기 확인은 배포 후 사용자 | 100% |
| 2026-10-18 | 후속 정리 — .agents/ 무시·문서 배포(PR #354 → main `06010d3`)·auto mode 병합 규칙·중복 메모 확인 | ①**`.agents/` 정체 확인 후 `.gitignore` 추가**(`01a55e3`): `.agents/skills/ui-ux-pro-max/`(31파일·648KB, 2026-10-11 생성)는 이미 커밋된 `.claude/skills/ui-ux-pro-max/`와 내용 동일(`__pycache__` 제외)한 다른 AI 에이전트 도구용 사본 — 홈에도 `~/.agents/skills/`가 `~/.claude/skills/` 목록과 같아 스킬 동기화 도구가 만든 것으로 추정(도구 미확정). 폴더는 삭제하지 않음 ②**dev → main PR #354**(`CLAUDE.md`·`.gitignore` 2파일 +4줄, 앱 코드 무변경): CI·Vercel 미리보기 통과 → 사용자 병합 → Production success(13:23 UTC, Redeploy 없이 1회), `/login` 200 ③**`gh pr merge` 자동 병합 규칙**: `Bash(gh pr *)` allow가 이미 있었는데도 auto mode 분류기가 '리뷰 없는 병합'으로 차단 → 일반 allow 규칙으로는 해결 불가, `autoMode.allow`가 필요. Claude의 설정 파일 직접 수정은 'Self-Modification'으로 차단돼 사용자가 `.claude/settings.local.json`(git 제외, 커밋 없음)에 직접 추가: `$defaults` + **dev 병합만** 허용(CI 통과·사용자 요청 시), main 병합은 계속 사용자 실행. **주의**: 처음 붙여넣을 때 블록이 최상위 `}` 바깥, 다음엔 `},` 중복으로 JSON이 깨져 **파일 전체(allow 52개 포함)가 무시되던 상태** — 두 번 수정 후 파싱 OK(최상위 permissions·autoMode·worktree, allow 52) 확인. 실제 병합에서 규칙이 통하는지는 미검증(다음 dev 병합 때 확인, 막히면 `/hooks` 열기 또는 세션 재시작) ④**중복 메모 정리 요청**: 버그 수정 전 생긴 중복(`1765806e…` 26.10.18_일요일 일상 빈 본문, `f46e3b51…` 자동차보험 갱신 문의 LIST 짧은 쪽)을 휴지통 처리하려 했으나 두 id 모두 memos·memo_versions·memo_sources에 없음 — 사용자가 이미 앱에서 직접 삭제한 것으로 확인, DB 변경 없음. 남은 쪽 `bc0cd80f…`(517자)·`0af7ad00…`(1,177자) 정상, 각 제목 1개씩만 존재 ⑤**이 기록의 main 반영**: PR #355(`CLAUDE.md` +1줄, 앱 코드 무변경) CI·Vercel 미리보기 통과 → 사용자 병합(main `f0f99dd`) → Production success(13:40 UTC, Redeploy 없이 1회, `memo-planner-ti33xny89-sgon0101s-projects.vercel.app`), `/login` 200 | 100% |
| 2026-10-18 | 새 메모 중복 INSERT 방지 (PR #352 → dev `0fe66f0`, #353 → main `5eab505`) | 첫 INSERT 진행 중 자동저장·탭 전환·Ctrl+S가 겹치면 `createdIdRef`가 아직 비어 있어 두 번째 `save()`도 INSERT 분기로 들어가 **메모가 2개 생성될 수 있던 경쟁 조건**. `MemoEditor.tsx` 1파일: `createInFlightRef`(진행 중 INSERT Promise) 추가 → `save()` 시작 시 id가 없고 INSERT가 진행 중이면 그 결과 id를 기다린 뒤 UPDATE 분기로(뒤에 들어온 save의 최신 내용도 저장). 진행 중 INSERT가 실패하면 `.catch(() => null)`로 받아 뒤쪽 save가 직접 INSERT 재시도, `finally`에서 자기 Promise일 때만 ref 해제. 기존 INSERT 분기 로직은 무변경(async IIFE로 감싸 들여쓰기만 — `git diff -w` 기준 실변경 두 군데). 검증: verify-changes.sh(null byte 0·파일 끝 정상·tsc 0에러)·ESLint 에러 0(기존 `triggerAutoEmbed` exhaustive-deps 경고 1건만), #352·#353 CI(lint·tsc)·Vercel 미리보기 통과. 병합은 auto mode 분류기가 '리뷰 없는 병합'으로 차단해 사용자가 `! gh pr merge`로 직접 실행. **운영 배포 성공**: main `5eab505` Vercel Production success(2026-10-18 13:09 UTC, `memo-planner-9cd4aqy6a-sgon0101s-projects.vercel.app`, Redeploy 없이 1회). **운영 라이브 검증 통과**: SW 해제+`memo-planner-v5` 캐시 삭제 후 `/memo/new`에서 제목 입력 → Ctrl+S keydown 3회를 같은 tick에 디스패치(셋 다 id 없는 상태로 `save()` 진입) → fetch 훅 기록 memos POST 1회 + PATCH(뒤쪽 save가 INSERT 결과를 기다려 UPDATE로), DB 해당 제목 1행만(`1f09cc99…`), URL `/memo/1f09cc99-…`로 교체. 테스트 메모는 휴지통 이동(soft delete). 한계: 수정 전 코드로 2행 생성되는 대조 재현은 미수행, PATCH 3회 중 1회의 출처는 미확인(중복 생성과 무관) | 100% |
| 2026-10-18 | 리텐션 측정 (PR #349 → dev, #350 → main `a625d2a`, 0022 운영 적용) | 베타 초대 전 측정 장치. **1st-party**(외부 분석 도구·쿠키 동의 없음), 내용 없이 횟수·날짜만, 활성일은 KST. 쓰기는 트리거(클라이언트 직접 insert·오프라인 큐 flush 경로까지 누락 없음), 열기는 `ActivityPing`(하루 1회 `track_open`, 키 `weave-<uid>-last-open-day`라 계정 삭제 시 정리, 화면·온라인 복귀 시 날짜 재확인, 실패 무시). 과거 백필 안 함(네이버 이관분 created_at이 원래 날짜라 '앱 쓴 날'이 아님). 설계 보강 2건: ①트리거 함수도 자체 예외 처리(bump 자체가 깨져도 저장 성공) ②트리거 함수 SECURITY DEFINER(authenticated는 analytics 권한이 없어 호출자 권한이면 매번 조용히 실패). 메모 UPDATE는 제목·content_hash·wiki_links 변경 시에만 발화(고정·임베딩 저장 등 메타 변경은 '수정' 아님). `v_weekly_retention`은 eligible(그 주차가 시작된 사용자)을 분모로 써 미래 주차가 %를 깎지 않음. **리허설**(운영 DB, 단일 트랜잭션 + 마지막 예외로 전체 롤백, COMMIT 없음): 메인으로 메모 insert·본문 변경·고정만·위키만·플랜·track_open → opens/created/edited/plans 각 1, 마일스톤 3종, 뷰 5개 0행, bump를 예외 던지게 바꿔도 메모 저장 성공·카운트 불변, authenticated의 analytics 조회·bump 호출 거부, anon track_open·조회 거부 → 롤백 후 스키마·함수·트리거·리허설 데이터 0 확인. **운영 확인**: 메인 계정 열기·새 메모·기존 메모 수정 → 오늘(KST) 행 opens 1·memos_created 1·memos_edited 1(새 메모 직후 임베딩 저장 update는 수정으로 안 셈 — 의도대로), 뷰 5개 0행(내부 계정 제외). 테스트 계정 `d0d6838d…`(+weavetest): 메모 1 → activity 행·first_memo 생성, v_users에서 제외 → 사용자가 계정 삭제 → analytics activity·milestones 0행(CASCADE), auth.users 메인 1명. 보안 어드바이저 신규 항목은 `track_open` SECURITY DEFINER 실행 가능(의도, increment_api_usage와 동일)뿐. 운영 배포는 Redeploy 없이 1회 성공. 다음: 주간 리포트 예약 작업, 베타 2주 후 `v_first_week_behavior`로 잔존/이탈 비교 | 100% |
| 2026-10-18 | 계정 삭제 프로덕션 배포 (PR #346 → dev `a169e45`, #347 → main `18e1628`) | 두 PR 모두 CI(lint·tsc·null byte)·Vercel 미리보기 통과 후 병합. **운영 첫 배포(`dpl_C8PFNwUULcicvFih5vyQTUfwBY1T`)는 시작 약 75초 만에 실패** — main 트리가 미리보기 2회 성공한 dev와 동일(`64ff9cc`)해 코드 원인은 아닌 것으로 판단, Vercel MCP 403·CLI 미설치로 로그 미확인, 사용자가 대시보드 Redeploy로 같은 커밋 재배포 성공(원인 미확정). **운영 E2E(테스트 계정 `392adbd1…`, 메인 `9fcfaa5e…`와 id·세션 대조 후 사용자 확인 받고 진행)**: 메모 1+이미지 1 생성 → 설정에서 삭제 → 20개 테이블 전부 0행(삭제 전 memos 1·versions 1·uploaded_files 1)·auth.users/sessions/identities 0, R2 prefix 3→0, 공개 URL 3개(원본·md·thumb) 200→404, `/login?deleted=1` 배너, LS 네임스페이스 5→0·IDB 3 store 0·푸시 구독 없음·SW 캐시엔 공개 페이지(`/login`·`/signup`·`/forgot-password`)와 정적 파일만, `/memo` 접근 시 `/login`. **메인 무손상**: memos 597·versions 1,268·uploaded_files 55·R2 835 전후 동일(versions는 운영 테스트 직전 메인 메모 편집으로 1,267→1,268 — 삭제 작업과 무관, 1,268을 기준값으로 사용), 나머지 테이블도 동일. auth.users는 메인 1명만 남음 | 100% |
| 2026-10-18 | 계정 삭제 실제 구현 (브랜치 `feat/account-delete` → PR #346) | 설정의 '계정 삭제'가 로그아웃만 하던 것을 실제 삭제로. `POST /api/account/delete`: getUser 401 → 확인 문구 `계정 삭제` 불일치 400 → `last_sign_in_at` 24h 초과 403 `REAUTH_REQUIRED` → ①Google 토큰 철회(Drive·Calendar, best effort, 토큰 값 로그 금지) ②R2 `${userId}/` 전체 삭제(`lib/r2/deletePrefix.ts`, UUID 정규식+끝 `/` 강제, DeleteObjects 실패 시 개별 삭제, **실패하면 500·DB 보존**) ③`auth.admin.deleteUser` — public 20개 테이블 CASCADE(0021로 api_usage FK 추가), user not found는 성공 처리. R2를 DB보다 먼저 지우는 이유: 반대면 R2 실패 시 주인 없는 공개 파일이 영구 잔존(r2-gc는 uploaded_files 기준). 클라이언트: `DeleteAccountModal`(삭제/미삭제 항목·내보내기 이동·확인 문구 입력·진행 중 닫기 불가·실패 시 reportSaveError 토스트+모달 유지·REAUTH 시 '로그아웃하고 다시 로그인'→`/login?reauth=delete`), 성공 시 `clearLocalAccountData`(`weave-<uuid>-` 키 전체·사용자 데이터성 키·sessionStorage·IndexedDB 3 store·Cache Storage·푸시 구독) → `signOut({scope:'local'})` → `/login?deleted=1` 배너. 참고: 미인증 요청은 proxy가 라우트 전에 `/login` 307(앱 전체 API 공통) — 라우트 401은 2차 방어. 검증: tsc 0·`npm run build`·변경 파일 ESLint 클린, deletePrefix 입력 검증 12케이스(빈 값·undefined·null·비UUID·`/` 포함·대문자·공백 등 전부 throw, 가짜 자격증명으로 R2 무호출)+needsReauth 5케이스. **로컬 E2E(테스트 계정 `b314f8aa…`, 메인 `9fcfaa5e…`와 id 대조 후 진행)**: 메모 2(이미지 1)·플랜 1·텍스트 PDF 노트 1 생성 → 400(문구 불일치·빈 body) → 테스트 행만 `last_sign_in_at` 25h 전으로 바꿔 API 403·모달 REAUTH 문구 확인 후 원복 → 삭제: 테스트 20개 테이블 전부 0행(삭제 전 memos 3·versions 1·plans 1·templates 1·uploaded_files 2·memo_sources 1·source_analyses 1·api_usage 1)·auth.users/sessions/identities 0, R2 prefix 4→0, 공개 URL 4개(원본·md·thumb·PDF) 200→404, `/login?deleted=1` 배너, LS 네임스페이스 19→0·IDB 3 store 0·푸시 구독 없음·SW 캐시는 `/login`+정적 파일만, `/memo` 접근 시 `/login`으로. **메인 계정 무손상**: 20개 테이블 수치 전후 동일(memos 597·versions 1,267·plans 108·uploaded_files 55 등), R2 835→835. 남은 것: PR(dev→main) 배포 후 운영에서 테스트 계정 1개로 재확인 | 100% |
| 2026-10-11 | UX 1·2차 프로덕션 배포 (PR #345 dev → main) | 병합 커밋 `b581923`, Vercel Production 배포 success. 배포 전: CI(lint·tsc·null byte)·Vercel 미리보기 통과, Supabase Auth Redirect URLs에 `/auth/callback**` 추가(사용자 확인). 배포 직후 스모크(운영 URL HTTP 요청): `/login`·`/forgot-password` 200, 미인증 `/reset-password` → `/login` 307(세션 필요 라우트 — 의도), `/auth/callback?next=/reset-password` → `/auth/confirm?next=%2Freset-password` 307, `next=//evil.com`은 버리고 `/auth/confirm?code=x`로(오픈 리다이렉트 차단). 미검증: 운영에서 실제 재설정 메일 링크 E2E(사용자 확인 대기) | 100% |
| 2026-10-11 | UX 2차 — 모바일 터치 영역·즐겨찾기 되돌리기·사이드바 접근성 (PR #344 → dev, 병합 `49ff24d`) | 커밋 `2825336`, 7파일. ①**터치 영역 44px**(모바일만, 데스크톱 밀도 유지) — 헤더 햄버거·다크모드·로그아웃 `w-11 h-11 md:w-9 md:h-9`, 사이드바 닫기 버튼·메뉴 항목 `py-3 md:py-2`, PlanFormModal·QuickCaptureModal 색상·요일 버튼 확대 + `aria-label`/`aria-pressed` 라벨 ②**즐겨찾기 삭제 되돌리기** — `TemplateChip.tsx` 신규(선택 버튼과 삭제 버튼 분리, 삭제는 시각 24px 유지·`before:` 의사요소로 클릭 영역 32px), `lib/planner/templateUndo.ts` 신규: 즉시 화면에서 숨기고 6.5초 '되돌리기' 토스트 → 시간 경과 시 서버 delete, 되돌리기는 서버 무접촉 복원, delete 실패 시 복원 + `reportSaveError` ③**사이드바 접근성** — `hooks/useMediaQuery.ts` 신규(`useSyncExternalStore`, SSR 기본값 false라 hydration 불일치 없음) + `useIsDesktop`. `role="dialog"`/`aria-modal`은 **모바일에서 열렸을 때만**(기존엔 데스크톱 상시 사이드바도 dialog로 노출), 모바일 닫힘 상태는 `inert`(화면 밖 링크로 Tab 이동·스크린리더 노출 차단), 열리면 닫기 버튼으로 포커스·닫히면 햄버거로 복귀(링크 이동으로 버튼이 사라진 경우는 생략), Tab 순환 가두기, ESC 닫기도 모바일 드로어일 때만, 햄버거에 `aria-controls="app-sidebar"`. 1차 브랜치 위에 쌓은 PR이라 #343 머지 후 base를 dev로 변경. 검증: tsc 0·`npm run build` 통과·ESLint 에러 0(PlanFormModal 기존 경고 2건: 미사용 `ALL_BYDAY`, effect `supabase` 의존성), CI(lint·tsc·null byte)·Vercel 미리보기 통과. 375px/1280px 확인은 사용자 수행. 미배포(dev만) | 100% |
| 2026-10-11 | UX 1차 — 비밀번호 재설정·인증 폼 접근성·저장 실패 피드백 (PR #343 → dev, 병합 `37cfd0e`) | 커밋 `6999b5e`·`1aeacf2`·`c4a3c29`·`f4b1a53`, 22파일. ①**비밀번호 재설정 플로우 신규** — `/forgot-password`(`resetPasswordForEmail`, redirectTo `/auth/callback?next=/reset-password`) → callback이 `/auth/confirm?code&next`로 넘김(`next`는 `/`로 시작·`//` 아님만 허용) → confirm이 `exchangeCodeForSession` 후 이동, 실패 시 `/forgot-password?error=link`(만료 안내) → `/reset-password`에서 `updateUser({password})` 후 1.2초 뒤 `/memo`. `proxy.ts` 인증 라우트에 `/forgot-password` 추가(`/reset-password`는 세션이 필요해 제외), `PASSWORD_RECOVERY` 이벤트 처리. **경쟁 조건 수정**(`c4a3c29`): Supabase 클라이언트의 `detectSessionInUrl` 자동 교환이 먼저 코드를 써버리면 confirm의 교환이 실패해 재설정 링크가 `/memo`로 새던 문제 → 교환 실패 시 `getSession()`으로 세션이 이미 있으면 successPath로 진행 ②**인증 폼 접근성** — `components/auth/AuthControls.tsx` 신규(label↔input `htmlFor`/`id` 연결·비밀번호 표시 토글 44px `aria-pressed`·오류 `role="alert"`+입력 `aria-invalid`/`aria-describedby`), login·signup 적용, 재설정 완료 화면은 `role="status"` ③**이메일 링크 오류 문구**(`f4b1a53`) — 만료 링크에도 "Google 로그인 실패"가 뜨던 것을 URL 파라미터별로 분기: `error_code=otp_expired` → "인증 링크가 만료되었거나 이미 사용됐어요…", `access_denied` → 취소 안내, 재설정 흐름 오류는 `/forgot-password?error=link` ④**저장 실패 피드백** — `lib/ui/reportSaveError.ts` 신규: `reportSaveError(message, retry?)`가 catch 핸들러를 반환(`[weave:save]` 로그 + Sentry + 오프라인이면 "인터넷 연결을 확인해주세요." 덧붙임 + `toast.error` '다시 시도'). 재시도 실패 시 같은 핸들러를 다시 걸어 **반복 재시도 가능**, 재시도 토스트 10초(`1aeacf2`). usePlanner·useMemos·useFolders·PlanPanel·PlanDetailPanel·MemoList·FolderPanel·HomeClient·ConfirmModal(실패 시 모달 유지) 등에 연결. 반복 인스턴스 경로는 `originalPlanId`/`date`를 지역 const로 구조분해해 클로저 안 타입 좁히기 문제(빌드 에러) 해결. 검증: tsc 0·`npm run build` 통과·CI·Vercel 미리보기 통과. **로컬 라이브**(SW 해제+캐시 삭제 후): 오프라인 플랜 삭제 → 오류 토스트·'다시 시도' 표시, 오프라인 재시도 → 다시 실패 토스트(재시도 버튼 유지), 온라인 복귀 후 재시도 → 삭제·새로고침 후에도 서버에서 사라짐 확인. 재설정 링크는 서버 로그(callback 307 → confirm 200)로 확인, 가입 인증·Google 로그인은 사용자 확인. **운영 배포 전 필수**: Supabase Auth Redirect URLs에 `/auth/callback**` 추가(없으면 운영에서 재설정 링크 실패). 남은 이슈: 이미 로그인된 브라우저에서 만료 링크를 열면 만료 안내 대신 `/reset-password`로 감, `otp_expired` 문구는 Supabase가 `error_code`를 hash가 아닌 query로 줄 때만 동작(미확인). 미배포(dev만) | 100% |
| 2026-10-09 | 보안 2단계 프로덕션 배포 (PR #341 → dev, #342 → main) | 병합 커밋 `1e6bafd`, Vercel Production 배포 success(10:55 UTC). 배포 전 확인: CI(lint·tsc)·미리보기 빌드 통과, Vercel Production·로컬 `.env.local`에 같은 `TOKEN_ENCRYPTION_KEY`(사용자 확인, 로컬 32바이트 검증). 배포 직후 스모크: /login 200, 미인증 source-note 라우트 307(프록시 정상). **기존 행 암호화 완료(같은 날 사용자 요청으로 실행)**: dry-run 대상 1행(google_drive) → `--apply` 성공 1·실패 0 → 재실행 dry-run 대상 0(멱등, 키 불일치 경고 없음), DB 확인 access/refresh 모두 `v1:` 4파트. 운영에서 복호화 확인: 설정 Drive 연결됨 + 복원 목록 200(11개). 백업 1회 재확인은 미실행(복원 목록이 같은 복호화·Drive 인증 경로). 이후 DB 단계(토큰 컬럼 SELECT 회수·source_analyses SELECT 전용) 대기 | 100% |
| 2026-10-09 | 보안 2단계 — Drive 토큰 암호화 + source_analyses 쓰기 서버 전용화 (코드만, DB 정책 무변경) | 감사(2026-09-25) 🔴 2건. **A. 토큰**: `lib/crypto/tokenCipher.ts`(AES-256-GCM, `TOKEN_ENCRYPTION_KEY` 호출 시점 검사, `v1:` 없으면 평문 통과) + `lib/supabase/admin.ts` + `lib/google/integrationTokens.ts`(get/save — 서비스 롤·암복호화 단일 출처). 교체: drive/calendar callback(서명 state의 userId로 암호화 저장), backup/google-drive·backup/images·restore(GET·POST)·calendar/sync(`select('*')` 제거)·cron/backup(목록은 `user_id, metadata`만 select, 대상 사용자만 복호화). 설정 페이지는 `select('provider')` 행 존재로 연결 판단(브라우저가 토큰 컬럼을 읽지 않음). backup/settings·google-drive GET·disconnect는 토큰 컬럼 미사용이라 유지. 참고: 감사 문서의 'cron 토큰 갱신 update 2곳'은 실제로는 metadata(lastBackupAt/nextBackupAt) update라 토큰 쓰기가 아님 — 갱신된 access_token을 저장하는 코드는 원래 없음(googleapis가 refresh_token으로 매번 메모리 갱신). `scripts/encrypt-existing-tokens.cjs`(멱등, 기본 dry-run, `--apply`로 실행, 토큰 값 미출력, 읽은 평문 그대로일 때만 update). **B. source_analyses**: analyze(reset update·upsert)·extract(update)·synthesize 쓰기를 admin + `.eq('user_id', user.id)`, 읽기는 세션 클라이언트(RLS) 유지. synthesize는 AI 호출 전 `analysis->>phase` 조건부 update로 `synthesizing` 선점(+`synthStartedAt`, 6분 지나면 재선점 가능), 저장도 내 선점일 때만, 실패 시 `extracted`로 복원. analyze/create는 `synthesizing`을 종합 대기와 동일 취급. 검증: tsc 0·next build 통과·변경 파일 ESLint 클린·`grep access_token src/app/(main)` 0건·cipher 왕복/변조 감지/키 누락·길이 오류 단위 확인. **로컬 라이브**: 설정 Drive 연결됨(요청이 `select=provider`만), 복원 목록 200(10개), 폴더별 백업 성공(메모 589/589, 이미지 279/289 — 실패 10장은 07월 R2 사고 영구 소실분), 이소정 PDF analyze(phase extracted 5/5청크, admin upsert) → extract(이미 끝남, 쓰기 없음) → **synthesize 동시 2건: 1건만 AI(113초), 다른 1건은 3초 만에 409** → 재호출 2.8초 캐시 → create 200. DB 행 calls 6(추출 5+종합 1 = 중복 종합 0), synthStartedAt 잔존 없음, 비용 $0.772. 미검증: 캘린더 sync(Calendar 미연결 — 연동 행 없음), extract의 update 경로(5청크 PDF라 1차수에 끝남), '단일 파일 백업'(combined)은 500 '통합 백업 파일 업로드 실패' — Drive에 `전체백업` 파일이 한 번도 없어 이번 변경과 무관한 기존 결함으로 판단(토큰 값은 평문 통과라 이전과 동일), 후속 조사 필요. dry-run: 대상 1행(google_drive). 테스트 노트 `796ff015` 생성됨(사용자 정리) | 100% |
| 2026-09-25 | 플래너 월뷰 날짜 클릭 → 바로 새 플랜 폼 (웹만, 배포 완료 PR #340) | 기존엔 날짜 셀 클릭이 날짜 선택(패널 열기)·재클릭 시 해제만 해서 새 플랜은 패널의 버튼을 한 번 더 눌러야 했음 → **데스크탑(md↑, `matchMedia('(min-width: 768px)')` — 칩/dot 레이아웃 분기와 같은 기준)**에서만 셀 클릭 시 `selectDate(dayStr)` + `setFormState({ open, date })`로 폼 즉시 오픈(주뷰 종일 레인과 동일 동작). **모바일은 기존 선택 토글 유지**(dot은 개별 탭 불가라 폼을 띄우면 목록 확인 경로가 사라짐 — 사용자 요청으로 앱은 그대로). 날짜도 선택해 두어 폼을 닫으면 그 날 플랜 패널이 남음. 기존 플랜 확인 경로는 유지: 데스크탑 플랜 칩·범위 바 클릭(stopPropagation) + '+N 더보기'도 stopPropagation으로 패널만 열기. 스와이프 직후 click 차단(onClickCapture)은 그대로라 월 넘김 스와이프가 폼을 열지 않음. 데스크탑은 재클릭 해제 토글 대신 폼이 열림(패널 닫기는 ✕). 검증: verify-changes.sh(tsc 0)·ESLint 클린 + 로컬 라이브(SW·캐시 삭제 후) — 1920px: 빈 날짜 클릭 시 해당 날짜로 폼 오픈·닫으면 선택 유지, 플랜 칩 클릭은 폼 없음 / 416px(iframe): 첫 탭 패널만(폼 없음)·재탭 선택 해제로 기존 동작 유지 | 100% |
| 2026-09-24 | 메모 검색 — #태그·[[위키]] 정확 필터 + 칩 필터 복귀 유지 | ①**태그/위키 검색이 본문 텍스트 검색이던 문제** — 서버·클라이언트 모두 prefix(#, [[)만 떼고 본문 검색 → `[[사랑` 79건(실제 위키 21건), `#일상` 90건(실제 34건). `lib/memos/searchQuery.ts` 신규(`parseSearchQuery`: #태그/[[위키]] 토큰 vs 자유 텍스트 분리, 미완성 `[[x` 허용, `C#` 등 단어 중간 # 무시) → 토큰은 tags/wiki_links에 대한 정규화 키(wikiKey/tagKey) 필터(AND, 등록 라벨과 정확 일치 시 정확 일치·아니면 접두 일치), 서버 FTS·시맨틱 폴백엔 텍스트만 전달. search 라우트도 토큰 정확 후필터, highlight 토큰에 태그/위키 라벨 포함 ②**자동완성 클릭 무반응** — pick이 검색어를 동일 값(`[[사랑`)으로 재set+포커스 유지라 변화 없음 → 선택 시 위키/태그 칩(activeWiki/activeTag) 적용+검색어 비움+드롭다운 닫기, Enter는 미선택 시 첫 후보 ③**칩 필터 복귀 리셋** — 칩 상태가 memo-list-state(스크롤 이벤트·scrollY>0일 때만 저장)에만 실려 스크롤 없이 메모 진입 시 유실 → `weave:memo-list-filters`에 변경마다 저장, mount 시 스냅샷 ref로 읽어 folderId 일치 시 1회 적용(store 동기화로 folderId가 늦게 확정돼도 커버), 사용자 폴더 변경 시 폐기. 검증: tsc 0·변경 파일 ESLint 클린·파서 단위 케이스 node 확인 | 100% |
| 2026-09-24 | [PDF 노트 1~3단계] 프로덕션 배포 | PR #338(dev → main, 병합 커밋 `0744593`) — CI(lint·tsc·null byte) 2건·Vercel 미리보기 빌드 통과 후 병합, Vercel 운영 배포 success. 배포 전 점검: main 전용 커밋은 PR 병합 커밋뿐(내용 차이 없음), DB 0017·0018 적용 완료, 신규 환경변수 없음, R2 CORS 운영 출처 preflight(PUT·content-type) 204 허용. 배포 후 확인: 운영 /memo에 `파일로 노트` 버튼 반영, `/api/ai/source-note/{analyze,extract,synthesize}` 로그인 상태에서 입력 검증 400 응답(라우트 존재, AI 미호출). 남은 확인: 운영에서 실제 PDF 1건 E2E, 모바일 바텀시트, 테스트 노트 `7cf4d5a2` 정리(사용자) | 100% |
| 2026-09-24 | [PDF 노트 3/3 후속] 추출도 차수별 요청으로 분리 | 추출 단계 300초 위험: 한 요청 안에서 청크 5개를 넘으면 병렬 차수가 늘어 54조각(6청크) ≈ 260초, 150조각(17청크) ≈ 390초 이상. **요청 하나 = 병렬 1차수(최대 5청크)**로 분리 — `/analyze`(첫 요청, 한도 1회 차감)가 1차수를 추출해 phase `extracting`(남음)/`extracted`(끝)로 청크 단위 누적 캐시(`extracted` + `chunkTotal`), 신규 `/extract`가 남은 청크 중 다음 5개만 처리해 누적(phase `extracting`일 때만 AI → 추가 차감 없음), 끝나면 `/synthesize`. 이어 받기는 원본에서 타일을 다시 만든다(가공물 저장 금지 원칙 유지, 결정적 계산 — meta.tileCount·청크 수와 다르면 409). 차수 중 일부가 실패해도 성공분은 먼저 저장 → 재시도 시 `/analyze` 캐시 히트(차감 없음)로 남은 청크만. 모달은 `clientFlow.runSourceNoteFlow`(요청 함수 주입 루프, 진행 없음·요청 12회 초과 시 중단, 다른 분석 시작 시 중단)로 자동 연속 호출, 진행 문구 `추출 k/n → 종합`. 신규 `extractRounds.ts`(nextRoundIndexes·mergeExtracts·extractionProgress·advanceExtraction·toPhaseResponse), `sourceTiles.ts`(타일 준비 공용), `routeErrors.ts`, `chunkedExtract.extractChunkAt`(청크 1개: 반분할·재시도). 검증(AI 호출 없음): 단위 14건 + 가짜 서버(실제 advanceExtraction·toPhaseResponse·runSourceNoteFlow, 메모리 캐시) 흐름 19건 — 12청크 요청 순서 analyze→extract→extract→synthesize·진행 `추출 2/3→3/3→종합`·차감 1회·청크당 1회 추출 / 2차수 중 청크 실패 → 성공분 캐시·재시도는 남은 [7,10,11]만·차감 그대로 1회 / 정확히 5청크는 analyze→synthesize / 무한루프 방지 / 150조각 = 추출 요청 4개, 요청당 최장 175초(가정: 준비 40+청크 135) vs 미분리 580초. 실제 이소정 PDF로 타일 2회 생성 → 43조각 라벨·바이트 해시 동일(결정성, 준비 약 18초). `.claude/settings.local.json`에 `worktree.bgIsolation: none`(커밋 대상 아님) | 100% |
| 2026-09-24 | [PDF 노트 3/3 후속] 분석 2요청 분리 + 개념 새 위키 + 인용 강조·위치 | `6d60fc3`: ①`/analyze`는 분할 경로에서 추출만 하고 phase `extracted`로 캐시, ②`/synthesize`(신규)가 캐시된 extracted만 종합 — 모달이 ① 완료 후 ② 자동 호출, 진행 문구 2/2단계. 한도 차감은 ①에서 1회(②는 extracted일 때만 AI). 종합 출력 상한 섹션당 불릿 6·불릿당 2문장(프롬프트+서버). 개념 이름을 위키용 명사로 정리(괄호 제거·가운뎃점 쌍은 앞쪽·붙여쓰기) + 기존 어휘에 없으면 새 위키 후보 승격(총 3, 개념 출신 우선, 서버 승격분 fromConcept=모달 기본 해제). 인용 후보에 하이라이트·굵은 글씨·인용 박스·도입부 강조 명시 + 형식 지시를 추출 마지막 user 턴에도 반복. 위치 밀림 원인 = 추출문 라벨이 소제목 단위뿐이고 회수 로직이 직전 소제목 라벨을 물려받음 → 인용마다 자기 조각 라벨(범위 금지), 같은 줄 라벨 우선. **실측(이소정 PDF, 추출 1회+종합 1회 $0.793)**: ① 추출 5청크 최장 132초(클라이언트 관측 약 2분), ② 종합 AI 109초·요청 약 122초 — 각각 300초 한도 안. 인용 후보 44개(이전 0), 기억할 문장 5개 전부 원문 글자·위치 일치(p.2 카르마 문장 포함, 이전 p.2로 밀리던 문장은 p.3), 새 위키 3(매출곱셈공식·ANSVA구조·선행지표)+기존 4, 섹션 최대 불릿 4. **사고**: 이전 워크트리를 `git worktree remove --force`로 지울 때 node_modules junction을 따라 메인 node_modules 약 170개 패키지 삭제 → dev 서버 종료. npm install로 복원(빈 껍데기 4개 `@aws-sdk/client-s3`·`sharp`·`import-in-the-middle`·`require-in-the-middle`는 삭제 후 재설치, `npm ls` 정상, lock 무변경). 이후 이 작업은 워크트리 미사용 | 100% |
| 2026-09-24 | [PDF 노트 3/3 후속] 이소정 캡처 PDF 실측 + 수정 4건 | 실제 jsPDF 캡처 PDF(`월부 콘텐츠 기획방법.pdf`, 20쪽·23.4MB, 텍스트 0자)로 실측. **수정** ①(`430ba02`) jsPDF는 20쪽이 이미지 20장이 든 리소스 사전 하나를 공유하고 쪽마다 1장만 `/Ik Do`로 그림 → 리소스 전체의 최대 이미지를 고르던 로직이 전 쪽을 '여러 이미지 조합'으로 오판해 폴백. 콘텐츠 스트림을 풀어 실제 그리는 XObject만 봄 → 20쪽 JPEG 원본 추출, 본문 쪽 크롭 596–1324(1쪽 헤더 0–1324, 19·20쪽 배너 336–1584·327–1920 — 폭 ≤1568이라 해상도 손실 없음), 43조각 ②(`fda1d6b`) 15조각 청크 압축 전사가 6000토큰에 잘림 → 10조각·병렬 6·8000토큰·청크당 1,200단어 + 잘리면 반분할 재추출 ③(`6b8a022`) 실측 중 크레딧 부족이 "AI 분석에 실패했어요"로만 보임 → `describeAnthropicError` 원인별 메시지(크레딧 402·키·과부하·크기), 분할 추출 API 오류를 감싸지 않음 ④(`8b2a394`) 모델이 `===인용 후보===` 구획을 5구간 모두 빼먹고 본문 `> "…"` 블록으로만 인용 → 구획 없으면 인용 블록을 후보로 회수(직전 위치 라벨 부착), 저장된 추출문에도 적용해 [다시 분석] 시 종합만 재호출. **결과**: 분석 268초($0.721: 추출 5구간 최장 119초 + 종합 127초) + 종합 재호출 157초($0.192) = $0.913. 위키 8·태그 4 전부 기존 표기 재사용(새 0, 이웃은 로컬 OPENAI 키 없음). 인용 5개 중 4개 원문 글자 일치, 1개는 끝 '다' 누락(추출 전사 오류), 위치 3/5 정확·2개는 한 쪽 앞으로 표기. **남은 이슈**: 종합 출력이 6~8천 토큰이라 전체가 Vercel 300초 한도에 근접(268초) — 종합 출력 축소 또는 스트리밍 필요, 인용 후보를 본문 회수에 의존하면 위치가 거칠고 전사 오류가 그대로 들어감(구획 준수율 개선 필요), 본문 '내용 정리'의 따옴표 문장은 원문 보장 대상이 아님. 테스트 노트 `7cf4d5a2` 사용자 확인 후 삭제 예정 | 95% |
| 2026-09-24 | [PDF 노트 3/3 후속] 분할 추출 인용 원문 보존 | 분할 추출을 압축 전사로 바꾸면서 종합 단계가 압축 본문에서 "기억할 문장"을 뽑으면 원문이 아니게 되는 문제. 추출 프롬프트에 `===인용 후보===`(QUOTE_MARKER) 구획 — 따옴표·강조·결론 문장을 **압축하지 않고 원문 그대로** `- "문장" (위치)`로 따로 받는다(구간당 ≤10). `ChunkExtract.quoteCandidates`로 저장(재분석 시 재사용). 종합 입력 끝에 `[Q1] "…"` 번호 목록을 붙이고 quotes는 `{id:"Q3"}`로만 고르게 한 뒤, 서버(`resolveChunkQuotes`)가 번호를 **후보 원문+위치로 치환** — 모델이 문장을 고쳐 써도 저장되는 건 원문, 후보에 없는 문장(지어낸 인용)은 버림(공백·따옴표·문장부호 차이만 동일 취급). 청크 경계 겹침으로 같은 후보가 두 번 나오면 1개로. 비분할 경로(이미지 ≤40조각·PDF)는 모델이 원본을 직접 보므로 기존 방식 유지. 검증: 파싱·중복 제거·번호/텍스트 치환·지어낸 문장 제거 9케이스 통과, tsc·ESLint·next build 통과 | 100% |
| 2026-09-24 | [PDF 노트 3/3] 소스 → 요약 노트 자동 생성 | **소스 1세트(PDF 1개 또는 이미지 1~20장) → 요약 노트 1개**. 개념 노트는 만들지 않는다(`[[개념]]` 허브가 곧 개념 노드). 파이프라인 하나 + 입력 어댑터 2개: ①텍스트형 PDF(unpdf 평균 30자/쪽 이상) → Claude document URL(실패 시 1회 base64 ≤31MB) ②이미지형 PDF(jsPDF 웹 캡처·스캔) → pdf-lib로 페이지마다 가장 큰 이미지 XObject가 DCTDecode면 스트림 바이트 = JPEG 원본 추출 → 이미지 경로, 실패(Flate/JBIG2/다중 이미지/Form 중첩)면 URL 폴백 + `image-pdf-fallback` 로그 ③이미지 → **여백 자동 크롭**(행 4px 샘플·양끝 16px 중앙값 배경·차이>20·열 비율>1.5%·패딩 24·85%↓/320px↑일 때만, 세트 안 ±10%면 합집합 통일, 세로 크롭 없음) → 가로>1568 축소 → 타일 높이 min(1568, 1.15MP/가로)·겹침 80px → JPEG q85(요청 25MB 초과 시 q70). 크롭·축소한 결과를 raw로 1회 디코딩 후 잘라 O(n²) 회피. **가공물은 저장하지 않는다**(R2 원본·uploaded_files 무변경). 한도: PDF 100쪽 / 세트 타일 150(서버·클라 같은 `computeTiles`·같은 원본 치수로 판정) / **타일 40 초과 → 30개씩(경계 1타일 공유) 병렬 3 전사 → 텍스트 종합**, 청크 1회 재시도 후 실패면 전체 에러(부분 요약 금지), 전사문은 `analysis.extracted`에 저장해 [다시 분석] 시 종합만 재호출. `source_analyses`(0018) 캐시 — 히트는 AI·한도 차감 없음, `ai-source-note` 20회/일. 컨텍스트: 전체 메모(삭제·**잠금 제외**) 위키 300/태그 150을 대표 표기+횟수로. **서버 후처리**: 문법 기호 제거→`resolveToCanonical`→있으면 existing 교정, 새 위키 공백 제거·3개 상한, 태그 `[\w가-힣]`만, 키 중복 제거, 요약 임베딩→`match_memos`(0.4) 상위 5개(잠금 제외)의 위키가 2개↑ 메모에 있거나 개념과 겹치면 `neighbor`(기본 해제). 생성(`/create`)은 AI 재호출 없음 — `buildNoteDoc`이 Tiptap JSON 직접 생성(원본 정보 인용·한 줄 요약·핵심 요약·내용 정리·핵심 개념(확정 위키만 `[[ ]]`)·기억할 문장·연결된 메모·`연결: [[..]]`·`#태그`), **wiki_links/tags는 에디터와 같은 정규식으로 본문에서 추출해 저장**(첫 편집 후 불변) + AI 문장 속 우발적 `#단어`/`[[`는 `＃`/`[ [`로 무력화(원치 않는 태그·허브 방지) → memo_sources(position) → uploaded_files.memo_id 호환 채움 → 임베딩 즉시. UI: MemoList `파일로 노트` 버튼 + 파일 드롭 오버레이(`Files` 타입일 때만 — 메모 이동 드롭과 분리), `SourceNoteModal`(헤더만 읽는 치수 파싱·파일명 자연 정렬·드래그 재정렬·중복(같은 노트·같은 순서)·분석 중 닫아도 유지→토스트 [확인하기]·칩 기존/새로/비슷한 메모·길게/우클릭 이름 수정·자동완성 재사용·폴더·연결된 메모 토글·[다시 분석] 한도 안내), 모바일 vaul 시트. presign `linkedMemos`에 position 추가(순서만 바꾼 세트는 새 분석). SourceFileBar: 세로 2만px↑ 이미지는 탭=다운로드 + 안내 문구. 로그는 `removeConsole` 때문에 `console.error` 채널. 검증: computeTiles 7케이스 기대값 일치(20/34/62/74), 크롭(데스크톱 597–1214·배너 페이지 배너 무시·모바일/사진/카드 미크롭), PDF 분기(합성 jsPDF→이미지형 6쪽 12타일 / Flate 스캔→폴백 / 세제개편안→텍스트형), buildNoteDoc·정규화·헤더 파싱 18케이스 통과, verify-changes.sh·ESLint 클린·`next build` 통과. **E2E(로컬 dev, 실제 Anthropic 호출)**: 사진 1장 low 경고 $0.041 / 카드뉴스 6장 $0.060(수정 후) / 긴 캡처 1080×16000 13조각 $0.113·최하단까지 반영 / 1:18+1:31 묶음 44조각 분할 4청크 $0.313·67초 / 합성 jsPDF 캡처 PDF 6쪽 image-pdf 12조각 $0.099 / 텍스트 PDF 30쪽 $0.244 / Flate 스캔 PDF 폴백 $0.058 / 표 많은 PDF 20쪽 $0.209(수치 정확). 위키 제안 49개 중 기존 재사용 31(63%), 새 위키 ≤3, 띄어쓴 위키 0. **생성 노트 본문 1글자 수정 후 저장 → wiki_links·tags 순서까지 불변(DB 확인)**, 그래프에서 기존 허브 연결, 다운로드 SHA-256 원본 일치, 같은 세트 재업로드 duplicate·순서만 바꾼 세트 새 분석·101쪽/조각 160개 업로드 전 차단·캐시 히트(3초, AI 0회)·분석 중 닫기→완료 토스트 [확인하기]. **E2E 수정 5건**: ①1080×1080 카드가 1.15MP를 살짝 넘어 장마다 2조각 → 타일 높이 15% 이내 초과는 살짝 축소해 1장(카드뉴스 비용 30%↓) ②분할 추출 30조각·충실 전사가 빽빽한 캡처에서 출력 한도에 잘려 실패 → 15조각·병렬 5·**압축 전사**(요점·예시·수치 모두, 문장만 짧게)·잘림은 재시도 안 함(결정적이라 비용만 2배), 실패 시에도 usage 콘솔 기록 ③인용 위치에서 조각 번호를 이미지 번호로 오인("이미지 3") → 라벨 그대로 "이미지 1 · 조각 5" ④뜻이 다른 기존 태그 억지 재사용(`토스`) 금지 문구 ⑤완료 토스트가 사라진 뒤 버튼으로 다시 열면 결과·오류가 초기화 → 파일 없이 열면 유지 + 검토 화면 "다른 파일로". **로컬 전용 주의**: `.env.local`에 `OPENAI_API_KEY`가 없어 로컬에선 생성 노트 임베딩·이웃 추천이 fail-open(빈 결과) — 이웃 로직은 기존 메모 저장 임베딩을 주입해 실데이터 검증(유사 5·잠금 0·`마케팅` neighbor). SW가 dev 청크를 cache-first로 잡아 클라이언트 수정이 안 보이는 현상 2회 재현(서버 CSS엔 있음) — SW 해제+캐시 삭제로 해결. 미검증: 실제 이소정 캡처 PDF(경로 미지정), 모바일 vaul 시트(창 크기 조절 불가). 테스트 데이터(노트 3·파일 14·R2 24객체·분석 9) 정리 완료. 총 AI 비용 ≈$2.1(저장된 9건 $1.22 + 실패한 첫 분할 시도 추정 ≤$0.9) | 99% |
| 2026-09-24 | [PDF 노트 1/3] 위키·태그 어휘 정규화 | 그래프에서 `[[키워드]]`는 메모→메모 링크가 아니라 **키워드 허브 노드**(`wiki:키워드`)라, `[[행동경제학]]`과 `[[행동 경제학]]`이 서로 다른 허브가 되어 연결이 끊긴다(`#AI`/`#ai`도 동일). 현재 DB는 깨끗하지만(실측: wiki 252 라벨 = 252 키, tag 103 = 103, **병합 후보 0건**) AI가 띄어쓴 표기를 넣기 시작하면 깨지는 구조라 **예방 작업**. `lib/wiki/normalize.ts` 신규(단일 출처) — `wikiKey`(NFC→소문자→공백·_·-·가운뎃점 제거) / `tagKey`(NFC→소문자) / `buildCanonicalMap`(대표 선정: ①사용 횟수 ②공백 없는 표기 ③localeCompare('ko') — 입력 순서 무관 결정적) / `resolveToCanonical`. **정규화는 읽는 쪽에서만** — ①`useGraphData` 허브를 키 기준으로 병합(노드 id는 `wiki:${대표표기}` 유지해 허브 클릭→목록 필터 호환, 한 메모가 변형을 둘 다 가져도 메모별 Set으로 링크 중복 차단) ②`useAllMemosMeta` 대표 표기 dedupe + **사용 횟수 내림차순**(자주 쓰는 허브가 자동완성 위로) + `wikiCanonical`/`tagCanonical` Map 반환(3단계 재사용) ③`WikiSuggest`/`TagSuggest` 키 비교 필터("행동 경" → `행동경제학` 제안) + **같은 키가 이미 있으면 '새로 만들기' 숨김**(변형이 새 허브로 갈라지는 경로 차단) ④`MemoList` 칩 목록 dedupe·`activeWiki`/`activeTag` 필터·검색창 `[[`/`#` 자동완성 키 비교 ⑤`QuickCaptureModal`·`PlanFormModal` 위키/태그 검색과 매칭 힌트 키 비교. **`MemoEditor`의 추출·저장 로직과 DB 원본 표기는 무변경**(본문에서 재추출되므로 건드리면 되돌릴 수 없음), 데이터 마이그레이션 없음. 포함 관계(`마케팅`↔`마케팅전략`, `성장`↔`성장형사고방식`)는 상하위 개념이라 **키가 완전히 같을 때만** 병합. 검증: 정규화 단위 테스트 15케이스 통과(포함관계 비병합·NFC·결정성 50회 셔플 포함), Supabase 병합 후보 리포트 0건, verify-changes.sh(null 0·파일끝 정상·tsc 0)·`next build` 통과·ESLint 신규 경고 0(기존 5건만). 미검증: 그래프 허브 1개 병합 수동 시나리오(dev 서버 필요 — 사용자 확인 대기) | 100% |
| 2026-09-24 | 에디터 제목(H1~H3) 간격 통일 + 제목↔문단 병합 방지 | ①**제목 아래 간격이 문단 간격보다 크던 문제** — 원인은 빈 paragraph가 아니라 `prose-sm` 기본 마진이었다(헤딩 마진을 앱이 한 번도 덮지 않아 typography 기본값 그대로: h1 mb 0.8em=27.4px, h2 18.3px, h3 9.1px vs 문단 사이 16px). globals.css의 `.tiptap p` 규칙 **뒤에** 3규칙 추가 — 헤딩 `margin 0 !important` + `:is(h1~h6) + *:not(.react-renderer)`에 16px + `* + :is(h1~h6)`에 24px. em이 아니라 px인 이유는 em이 제목 자신의 font-size 기준이라 레벨마다 간격이 달라지기 때문(1.6em이면 h1 55px·h2 37px). 이미지 래퍼는 자체 간격 규칙이 있어 제외, 특이도 동률이라 p 규칙 뒤 배치가 필수 ②**제목 끝 Delete / 제목 아래 문단 맨 앞 Backspace가 문단을 제목으로 흡수하던 문제**(ProseMirror joinForward/joinBackward 기본 동작) — `lib/tiptap/HeadingBoundaryGuard.ts`(Extension, priority 1000) 신규 + 판정 로직을 `lib/tiptap/headingBoundary.ts` 순수 함수로 분리(에디터 의존 없음 → 단위 테스트 가능). 빈 줄이면 그 줄만 삭제, 내용이 있으면 병합하지 않고 커서만 제목 끝으로. 목록/인용 안쪽은 `depth !== 1`과 "앞 형제가 heading" 조건으로 자동 제외. 검증: prosemirror-model/state 실제 인스턴스로 **18케이스 단위 테스트 전부 통과** + 로컬 라이브 검증(간격 H1→P 27→16px·P→H2 24px, Delete 차단 `del:block`, 빈 줄 Delete `del:tr`, Backspace 커서 이동 `bs:tr`, 문단끼리 병합·목록 안 Backspace는 `bs:pass`로 기본 동작 유지, 저장→새로고침 후 콘텐츠·간격 동일). **진단 교훈 3건**: ⓐ dev에서 `/_next/static/` 청크는 SW가 **cache-first**(`sw.js:31`)로 잡는데 dev 청크명은 콘텐츠 해시가 아니라 고정이라 수정이 영원히 안 보인다 → 브라우저 밖 curl로 서버 응답을 먼저 대조할 것 ⓑ `next.config.ts`의 `removeConsole`이 **dev에서도** `console.log`를 제거한다(디버그는 `console.error`나 window 변수로) ⓒ 합성 키 입력의 `Home`/`End`는 문서 처음/끝으로 점프해 커서 위치 전제가 깨진다 — 화살표 키로 위치시키고 클릭 후 1초 대기해야 PM 선택이 동기화됨 | 100% |
| 2026-08-13 | 프로젝트 경로 이동 + dev 리로드 루프 해소 + 홈 hydration mismatch 수정 | 프로젝트 폴더를 `Desktop/memo-planner` → `Desktop/AI/memo-planner`로 이동한 뒤 발생한 문제 2건 처리. ① **로컬 dev 페이지가 4~6초마다 스스로 리로드되던 루프** — `performance.timeOrigin`이 계속 바뀌고 uptime이 리셋(3.8s→1.3s), `[HMR] connected` 무한 반복, 그 부작용으로 `/memo`로 이동해도 `/home`으로 튕김. 배제한 것: 앱·SW 코드에 `location.reload()` 없음 / 소스 파일 변경 0건(30분) / **SW 캐시 삭제해도 지속(이번엔 원인 아님 — CLAUDE.md 2026-08-02의 그 함정을 먼저 의심했으나 기각)** / `next dev` 프로세스 중복 없음. 실제 원인은 **옛 경로에서 만들어진 `.next` dev 빌드 상태를 그대로 들고 온 것**(감시 결과 `.next/dev/server/instrumentation.js`·`middleware-manifest.json`이 반복 재작성 = instrumentation.ts(Sentry)+proxy.ts 재컴파일 루프, Next 16.2.4 Turbopack). 조치: dev 서버 프로세스 트리 종료(5개) → `.next` 삭제 → 재기동. 검증: `navType` reload→navigate, timeOrigin 고정 채로 uptime 11s→32s 증가, 메모장(폴더 트리 549개·R2 썸네일)·플래너(8월 월 뷰·범위 바·기간 패널) 정상, 콘솔 에러 0건, dev 오버레이 이슈 배지 소멸. **교훈: 프로젝트 폴더를 옮기면 `.next`는 반드시 삭제하고 재기동할 것**(서버 HTTP 응답만 보고 "지울 이유 없다"고 판단한 초기 진단이 틀렸음) ② **홈 빠른메모 입력창 hydration mismatch**(폴더 이동과 무관한 기존 버그, 프로덕션에도 존재) — `HomeClient.tsx`가 `autoComplete="new-password"`로 렌더하는데 전역 `AutofillBlocker`가 `data-autofill-preset="1"` 표식 없는 입력을 `autocomplete="off"`로 덮어써 SSR HTML ↔ 클라 속성 불일치(DOM 실측 `ac:"off"`, `preset:null`). 앱 표준(2026-07-05 규칙: 실제 autofill 차단은 `type="search"`가 담당)대로 **`autoComplete="off"`로 통일** + 사유 주석. 같은 `new-password` 패턴이 `FolderPanel.tsx`·`ColorWheelModal.tsx`에도 있으나 SSR 대상이 아니라 hydration 에러는 없음(미수정). 검증: verify-changes.sh(null byte 0·파일 끝 정상·tsc 0에러)+ESLint 클린. **⚠️ 그러나 이 수정만으로는 에러가 사라지지 않았다** — 당시 "hydration 에러 0건" 판정은 콘솔을 `clear` 직후 짧은 창에서 읽어 그 로드가 아예 캡처되지 않은 상태를 "없음"으로 해석한 오판이었다(불일치 항목 하나를 실제로 없앴고 앱 표준과도 맞지만, 근본 원인은 아니었음). **진짜 원인**: `AutofillBlocker`의 `useEffect`가 이 입력이 속한 `<Suspense>` 경계보다 먼저 실행돼, 서버 HTML에 없는 속성(`data-autofill-blocked`·`type`·`name`)을 hydration 전에 DOM에 주입 → React가 "DOM엔 있는데 클라 렌더엔 없는 속성"으로 보고 mismatch. 라이브 대조로 확정 — SSR HTML엔 0개인데 DOM엔 존재, React diff가 `<form>`·`<input>` 두 곳을 정확히 지목. **최종 수정**: 완료 표식을 서버 렌더 단계에 직접 포함(`HomeClient`의 `<form>`·`<input>`에 `data-autofill-blocked="1"`) — `harden()`/`hardenForm()`이 표식을 보면 즉시 return하므로 DOM 변조 자체가 사라지고 서버·클라 트리가 일치(해당 입력은 이미 `type="search"`+차단 속성을 다 갖춰 blocker가 더 할 일이 없음). before/after 대조: 수정 전 4회 로드 전부 에러 ↔ SW 캐시·콘솔 clear 후 4회 독립 로드 전부 **에러 0건**, 각 로드마다 DevTools·HMR·Supabase 로그가 함께 기록돼 캡처가 살아 있는 상태에서의 0건. **교훈: "콘솔에 에러 없음"은 같은 로드의 다른 로그가 함께 잡혔을 때만 유효한 판정이다** | 100% |
| 2026-08-09 | 메모 에디터 모바일 좌우 여백 확대 | 모바일에서 에디터 화면이 텍스트로 가득 차 보여 가독성이 떨어진다는 피드백(네이버 메모 대비) — 본문(.tiptap editorProps class)·상단 바·폴더 행·제목·태그 행·하단 상태 바 6곳의 모바일 좌우 패딩을 `px-3`(12px) → `px-5`(20px)로 통일 확대(데스크탑 md:px-8 유지, 콘텐츠·크롬 좌측 라인 정렬 유지). 검증: tsc 0·verify-changes.sh 통과 (MemoEditor 420행 exhaustive-deps 경고는 기존 코드의 것 — 이번 변경과 무관, 미수정) | 100% |
| 2026-08-09 | 플래너 후속 픽스 3건 (backdrop 첫 탭·패널 스크롤·일뷰 라벨) | ① **모바일 바텀시트 backdrop이 헤더 첫 탭을 삼키던 문제** — 주/월 뷰 backdrop이 `fixed inset-0`이라 <768px에서 헤더(뷰 전환·이전/다음·오늘·동기화)까지 덮어 첫 클릭이 패널 닫기로 소비됨(640~767px에선 셀렉터가 보이는데 첫 탭 불가, 일뷰는 chevron 가림 문제로 이미 제외돼 있던 상태). 헤더 높이 하드코딩(top 오프셋) 대신 **그리드 영역 래퍼(relative) 안의 absolute**로 이동 — 헤더가 래퍼 밖이라 구조적으로 제외, 바깥 탭 닫기+딤은 유지 ② **주/월 기간 패널 스크롤 불가** — 데스크탑에서 패널 루트에 높이 기준이 없어(`h-full` 부재, 사이드 래퍼도 동일) 목록이 길면 루트가 내용만큼 늘어나 `flex-1 overflow-y-auto`가 작동할 기준이 없었음(기간 패널 도입으로 표면화) → 사이드 래퍼·패널 루트에 `md:h-full` ③ **일뷰 '종일' 라벨 세로 중앙** — 행마다 라벨 칸을 두던 구조를 주뷰 레인과 동일하게 좌측 라벨 컬럼(flex items-center) + 우측 목록 컬럼으로 재구성. 검증: tsc 0·ESLint 클린·verify-changes.sh 통과·렌더 하니스(플랜 17개+480px 뷰포트로 스크롤 바운드, 일뷰 라벨 중앙) 확인 | 100% |
| 2026-08-09 | 플래너 추가 개선 2건 (주뷰 레인 라벨·기간 패널) | ① **주뷰 '종일' 라벨 세로 중앙 정렬** — 기존 paddingTop 밀어내기(범위 바 줄 수에 비례)로 라벨이 레인 바닥까지 밀렸음 → flex items-center로 레인 전체 높이 기준 중앙. 헤더 좌측 스페이서 두 칸은 캘린더 관례대로 공백 유지 ② **주/월 뷰 우측 패널 기간 전체 플랜 모드** — 기존엔 뷰와 무관하게 선택일 하루치만 표시(주/월에서 '일요일/1일 플랜'에 그침) → PlanPanel에 periodStart/End/Label props 추가: 범위 플랜은 '기간 플랜' 섹션에 1회만(날짜 그룹마다 반복 방지), 단일일·반복 인스턴스는 날짜별 그룹(종일 우선+시작시간순, 선택일 그룹 보라 강조), 스크롤. 일뷰는 기존 하루치 유지. CalendarView가 주(currentWeek~+6)/월(startOfMonth~endOfMonth) 기간·라벨 전달. 미사용 DeleteMode 타입 제거(ESLint 경고) 검증: tsc 0·ESLint 클린·verify-changes.sh 통과·렌더 하니스(PlanPanel period 모드 340px, 주뷰 1400px) 스크린샷 확인 | 100% |
| 2026-08-09 | 플래너 UX 개선 5건 (뷰 정비 후속) | ① **DayView '오늘' 판정 UTC 버그** — `toISOString()`(UTC) 기반이라 KST 오전 9시 전엔 현재시각 선·오늘 강조가 어제로 판정 → `format(new Date(),'yyyy-MM-dd')` 로컬 기준 통일 ② **범위 바 주 경계 이어짐 신호** — `computeRangeBars`에 continuesLeft/Right 추가, 이어지는 쪽 끝단 flat + 시작 마커(3px 보더)는 실제 시작 주에서만(월뷰 RangeBar·주뷰 레인 공통, 기존 startCol/endCol 판정은 일요일 시작·토요일 종료를 이어짐으로 오판+인라인 borderLeft가 클래스 무력화) + 주뷰 바에 실제 전체 기간 라벨(M/d – M/d, 3칸 이상일 때) + title에 기간 포함 ③ **뷰 모드 전환 시 기간 동기화** — `changeViewMode`: 선택일(없으면 현재 기간 기준점)이 새 뷰에서도 보이도록 currentMonth/currentWeek 정렬(기존엔 10월 보다 주로 바꾸면 마지막 보던 주가 뜸). 일뷰 전환은 기존 selectedDate||today 유지 ④ **주뷰 종일 레인 탭 생성** — 빈 셀 클릭 시 해당 날짜 종일 플랜 폼(initialTime 없으면 폼 종일 기본 on, 칩/바는 stopPropagation이라 충돌 없음) ⑤ **주뷰 초기 스크롤 현재 시각 부근**(일뷰 패턴) + **Google 동기화 버튼 title에 마지막 성공 시각**(localStorage `weave:planner-last-sync`). 검증: tsc 0·ESLint 클린·verify-changes.sh 통과·렌더 하니스 스크린샷 재확인(이어짐 flat/기간 라벨/스크롤 위치) | 100% |
| 2026-08-09 | 플래너 월/주/일 뷰 버그·디자인 정비 (5파일+1신규) | ① **주뷰 종일 레인 슬롯 로직 단일 출처화** — 월뷰만 고쳐진 2026-08 "자리가 남는데도 누락" 패턴(정렬 없음+개수 slice(0,6))이 주뷰 종일 레인에 잔존 → `lib/planner/rangeBars.ts` 신규(`computeRangeBars`: 시작일 정렬+줄 수 기준 상한+hidden 카운트)로 월뷰·주뷰 공용화, 주뷰에도 +N 배지 추가 ② **일뷰 종일 영역 재설계** — flex-wrap 칩(폭=텍스트 길이)이 PC에선 여러 플랜이 한 줄에 뭉개지고 모바일에선 상단 요일 행 아래서 칩 폭이 기간으로 오독됨("8/1~8/31 플랜이 수요일에서 끊김" 증상의 실체 — 주뷰 바 폭 계산은 %기반이라 원래 정상) → 플랜당 한 줄·전체 폭 바 + 범위 플랜 우측에 M/d – M/d 기간 명시 + 완료 시 취소선 ③ **주/월 네비 시 우측 플랜 패널 미갱신** — 일뷰 네비만 selectedDate를 갱신하고 주/월 네비는 currentWeek/currentMonth만 갱신하는 구조 → `syncPanelToPeriod`: 패널이 열려 있을 때만 새 기간 첫날(오늘이 기간 내면 오늘)로 동기화, 닫혀 있으면 열지 않음 ④ **TimePicker 모바일 autofill 바** — type="text"+전역 AutofillBlocker 사후 변환(MutationObserver) 의존이라 React 재렌더 경로에서 원복 여지 + 모바일은 autocomplete=off 무시 → 앱 표준 패턴(2026-07-05 규칙)대로 JSX에 type="search"+autoComplete="off"+data-form-type 직접 선언, inputMode="numeric" 유지 ⑤ **주뷰 헤더 요일/날짜 정렬** — CalendarView 전역 요일 행이 시간 열(w-14) 오프셋을 모른 채 화면을 7등분해 컬럼과 어긋남 → 요일 행을 WeekView 내부로 이동(w-14 스페이서+스크롤바 padding, 월뷰 요일 헤더와 동일 타이포), 날짜 행은 숫자만 남김, 전역 요일 행은 월뷰 전용화 ⑥ **일뷰 상단 요일 행 제거** — 단일 날짜 뷰에 7요일 행은 정보 가치가 없고 오독만 유발(②의 원인 일부), 헤더 'M/d (요일)' 표기가 요일 담당 ⑦ **모바일 헤더 컨트롤 통일** — Google 동기화 버튼 2줄(10px) 스택 → 한 줄 '동기화'+font-medium으로 뷰 셀렉터와 높이·radius·border 톤 통일(MASTER.md Secondary 버튼 토큰). 검증: tsc --noEmit 0·변경 파일 ESLint 클린·verify-changes.sh 통과 + 격리 렌더 하니스(esbuild+Playwright, 390px/1400px × 주뷰/일뷰 4종 스크린샷)로 레이아웃 확인. 미배포 — dev 커밋만, main PR은 사용자 승인 후 | 100% |
| 2026-09-08 | 다크모드 글자색 가독성 + 흰색 팔레트 | 사용자 신고(메모 `4a2133d6`, "외부 복붙 텍스트가 야간모드에서 어둡다") 라이브 진단 후 **원인 2개**를 각각 수정. ① **prose 변수 다크 미적용(신고 메모의 실제 원인)** — globals.css의 `.prose { --tw-prose-*: 라이트값 }` 블록이 `@import "tailwindcss"` **뒤의 unlayered CSS**라 typography 플러그인이 layer 안에서 만드는 `dark:prose-invert`보다 우선. 그 결과 다크모드에서도 `--tw-prose-quotes: #1E293B`가 남아 **blockquote 텍스트가 rgb(30,41,59)로 렌더**(프로덕션 DOM 실측). 신고 메모는 인용구가 본문의 핵심이라 "복붙 텍스트가 어둡다"로 보였음(해당 메모엔 인라인 color mark가 0개 — DB 확인). 링크·코드·불릿·hr·표 테두리도 같이 라이트값이었음. 수정: `.dark .prose`로 같은 변수 재정의(specificity 0,2,0). ② **붙여넣은 인라인 near-black** — 앱 규칙이 "사용자 글자색은 존중"(2026-07-05)이라 `rgb(48,48,56)`(노션류, 41개 메모·65 mark)·`rgb(55,53,47)`·`#000000` 등이 다크모드에서 그대로 렌더돼 안 보였음. `lib/tiptap/adaptiveTextColor.ts` 신규 — `@tiptap/extension-color`를 `.extend()`해 renderHTML만 감싸고, WCAG 상대휘도로 배경 대비를 계산해 **읽을 수 없는 색에만** `data-color-tone`(dark/light)+보정색(`--tc-adapt`)+원본(`--tc`)을 함께 출력. globals.css가 테마가 맞을 때만 보정색으로 교체. 임계값은 실측 대비로 고정 — 다크: 붙여넣기 `rgb(6,95,212)` 3.06 < **3.4** < 팔레트 최저 `#64748B` 3.75 / 라이트: `#FFFFFF` 1.00 < **1.5** < 팔레트 최저 `#EAB308` 1.92 → **팔레트 10색은 전부 원본 유지**. 무채색은 테마 기본색(#F1F5F9/#1E293B), 유채색은 hue·채도 유지한 채 명도만 이동(`rgb(6,95,212)`→`#74aefb`). 형광펜 위 글자는 `--tc`로 원본 복원(배경이 밝으므로 보정이 역효과). **content JSONB 무수정** — 렌더 시점 보정이라 기존 메모 즉시 적용, 마이그레이션 불필요 ③ **흰색 팔레트 추가**(요청) — EditorToolbar `TEXT_COLORS`에 #FFFFFF 추가(9색, grid-cols-4→5), 스와치 테두리 gray-300/600으로 한 단계 진하게(흰·검정이 드롭다운 배경에 묻힘 방지), EditorBubbleMenu `QUICK_COLORS`에도 #FFFFFF. ①②에 의해 흰색/검정은 **테마 자동 대비 쌍**으로 동작. 검증: verify-changes.sh(null 0·파일끝 정상·tsc 0)+ESLint 클린(기존 경고 3건만)+로컬 dev 라이브 대조 — 다크: blockquote #1E293B→#CBD5E1, 붙여넣기 near-black→rgb(241,245,249), 흰글자 유지, 형광펜 위 검정 유지 / 라이트: 붙여넣기 색 원본 그대로, 흰글자→#1E293B, prose 변수 회귀 없음 + 색상 피커 5×2 그리드 양 테마 스크린샷. **주의: 로컬 검증 중 SW 캐시(memo-planner-v5)가 옛 CSS를 서빙해 "수정 미반영"으로 보였음 — 2026-08-02 교훈 재확인.** 미커밋·미배포 (`npm run build`는 다른 세션 dev 서버가 `.next` 점유 중이라 미실행 — push 전 필요) | 100% |
| 2026-04-17 | 초기 설정 | CLAUDE.md 생성, 프로젝트 구조 정의 | - |
| 2026-04-17 | 1단계 완료 | Next.js memo-planner 프로젝트 생성, 패키지 설치 | 100% |
| 2026-04-17 | 2단계 완료 | Supabase 프로젝트 생성, 테이블 7개 + RLS 정책 적용 | 100% |
| 2026-04-17 | 3~8단계 완료 | Auth, 레이아웃, 메모 CRUD, 에디터, 잠금, 버전이력, 휴지통 | 100% |
| 2026-04-17 | 9단계 완료 | 플래너 캘린더 UI (월/주/일 뷰), 범위 플랜 바, PlanPanel, PlanFormModal | 100% |
| 2026-04-17 | 10단계 완료 | 플랜 CRUD 고도화 — 반복 설정(daily/weekly/monthly), TimePicker 컴포넌트, PlanPanel 수정 버튼, editPlan 흐름 연결 | 100% |
| 2026-04-18 | 11단계 완료 | Google Calendar 연동 — OAuth 흐름(auth/callback/disconnect), sync API, lib/google/calendar.ts, user_integrations 테이블, CalendarView 동기화 버튼 | 100% |
| 2026-04-18 | 12단계 완료 | AI 인사이트 — AIChat(스트리밍), GapAnalysis, BubbleChart, MindMap, RetroReport(캐시), 5탭 레이아웃, lib/ai/* 3파일, API 3개 | 100% |
| 2026-04-18 | 13단계 완료 | 설정 페이지 — 프로필, 다크모드 토글, Google Calendar 연결/해제, 로그아웃, 계정삭제, toast 알림 | 100% |
| 2026-04-18 | 14단계 완료 | 내보내기/가져오기/백업 — Markdown 내보내기, JSON 전체 백업, PDF 인쇄, JSON 가져오기(복원), /api/export GET/POST | 100% |
| 2026-04-18 | 15단계 완료 | PWA + 다크모드 + 반응형 — manifest.json, SVG 아이콘, sw.js(Service Worker), ServiceWorkerRegister, PWA 메타태그, 모바일 PlanPanel 바텀시트, turbopack 설정 | 100% |
| 2026-04-18 | 16단계 완료 | Vercel 배포 — dev→main PR merge, 환경변수 설정 안내 | 100% |
| 2026-04-18 | 추가 기능 | Google 소셜 로그인/회원가입, 로그인 상태 유지 체크박스, Google Cloud Console OAuth 리디렉션 URI 4개 + Calendar 스코프 설정 완료 | 100% |
| 2026-04-18 | 최종 완료 | 전체 16단계 + 추가 기능 완성. 프로덕션 URL: https://memo-planner.vercel.app | 100% |
| 2026-04-17 | 3단계 완료 | Supabase Auth 인증 — 로그인/회원가입 페이지, proxy.ts 미들웨어, auth/callback 라우트, lib/supabase client/server | 100% |
| 2026-04-17 | 4단계 완료 | 레이아웃 — Sidebar/Header/MobileNav/DarkModeProvider/SidebarSpacer 컴포넌트, (main) 레이아웃, placeholder 페이지 4개, uiStore | 100% |
| 2026-04-17 | 5단계 완료 | 폴더 CRUD + Color Wheel — FolderPanel, ColorWheelModal, useFolders 훅, folderStore, types/index.ts | 100% |
| 2026-04-17 | 6단계 완료 | Tiptap 에디터 — MemoEditor(자동저장 1.5s debounce), EditorToolbar(전체 서식), memo/[id] 페이지, memoStore, typography 플러그인 | 100% |
| 2026-04-17 | 7단계 완료 | 메모 CRUD — MemoList(카드/리스트뷰, 검색, 정렬), MemoCard(고정/중요/잠금/삭제), LockModal(AES-256), lib/crypto/lock.ts, useMemos 훅 | 100% |
| 2026-04-17 | 8단계 완료 | 버전 이력 + 휴지통 — VersionHistory 패널, useVersions 훅(5분 쿨다운, 최대 20개), MemoEditor 이력 버튼, FolderPanel 휴지통, 복원/영구삭제/비우기 | 100% |
| 2026-04-18 | 버그 수정 1 | 새 메모 저장 시 목록 미노출 — user_id 추가, handleBackToList await save, skipNavigate 옵션 | 100% |
| 2026-04-18 | 버그 수정 2 | 플래너 플랜 저장 오류 — createPlan에 user_id 추가, 실제 에러 메시지 노출 | 100% |
| 2026-04-18 | 기능 개선 3 | 오늘 버튼 — 뷰별 isViewingToday, 비활성(회색)/미오늘(violet) 스타일, plannerStore currentWeek 추가 | 100% |
| 2026-04-18 | 기능 구현 4 | 주 뷰(WeekView) + 일 뷰(DayView) — 시간 그리드, 플랜 블록, 현재 시각 표시, 뷰별 헤더 네비게이션 | 100% |
| 2026-04-18 | 9개 기능 개선 #1 | 폴더 추가 버그 수정 — createFolder에 user_id 추가 | 100% |
| 2026-04-18 | 9개 기능 개선 #2 | 메모 카드 이미지 썸네일 — Tiptap JSON 트리 순회로 첫 이미지 추출, aspect-video 표시 | 100% |
| 2026-04-18 | 9개 기능 개선 #3~4 | 에디터 별표 버튼 + 목록 이동 다이얼로그 — isStarred 토글, 미저장 확인 dialog, pendingMemoId | 100% |
| 2026-04-18 | 9개 기능 개선 #5 | 메모 목록 — 타임라인 뷰, 정렬 칩(5종), 태그 필터 칩 | 100% |
| 2026-04-18 | 9개 기능 개선 #6 | 에디터 우측 메모 목록 패널 — MemoSidePanel(220px), 검색, 선택 네비게이션 | 100% |
| 2026-04-18 | 9개 기능 개선 #7 | 오늘 버튼 활성화 조건 수정 — selectedDate 기준으로 단순화 | 100% |
| 2026-04-18 | 9개 기능 개선 #8 | 플랜 상세 작성 — 설명 textarea, 즐겨찾기 템플릿 CRUD, 메모 연결 팝업, 고급 설정 토글 | 100% |
| 2026-04-18 | 9개 기능 개선 #9 | 메인 홈 화면 — HomeClient, 인사말, 통계 3종, 빠른 메모 입력, 최근 메모 5개, 이번 주 플랜, Sidebar/MobileNav 홈 링크 추가 | 100% |
| 2026-04-18 | 11개 기능 2차 #1 | 폴더 추가 모달(이름+색상) — ColorWheelModal showNameInput/만들기 버튼, FolderPanel "+" 클릭 시 모달 오픈 | 100% |
| 2026-04-18 | 11개 기능 2차 #2 | 폴더 이름 편집 버그 수정 — FolderItem 외부 컴포넌트 분리로 리마운트 방지, ESC 취소 지원 | 100% |
| 2026-04-18 | 11개 기능 2차 #4 | 에디터 고정(📌) 버튼 추가 — isPinned 상태, handleTogglePin, 즉시 Supabase 저장 | 100% |
| 2026-04-18 | 11개 기능 2차 #6 | 메모 목록 월별 필터 칩 — 월 클릭 시 해당 월 메모만 표시, 복수 월 있을 때만 노출 | 100% |
| 2026-04-18 | 11개 기능 2차 #7 | 폴더 정보 표시 + 폴더 이동 — 카드 하단 폴더명/색상, 에디터 폴더 선택 드롭다운, 카드 메뉴 폴더 이동 | 100% |
| 2026-04-18 | 11개 기능 2차 #10 | 플랜 상세 패널 — PlanDetailPanel 슬라이드 오버레이, 날짜/시간/설명/연결메모/반복 표시, 수정/삭제 버튼 | 100% |
| 2026-04-18 | 그래프 뷰 완성 | GraphView D3 Canvas + 슬리핑 시뮬, GraphSettings/Tooltip, useGraphData, /api/graph/analyze, /graph 라우팅, Sidebar/MobileNav 메뉴, from=graph 버튼, [[ 위키 자동완성, wiki_links 저장 | 100% |
| 2026-04-18 | 3개 기능 추가 #1 | 메모 사이드 패널 기본값 열림 — localStorage 저장/복원, 기본값 true | 100% |
| 2026-04-18 | 3개 기능 추가 #2 | 메모 카드 드래그 앤 드랍 폴더 그룹핑 — HTML5 DnD + 터치 지원, dragStore, FolderPanel 드랍존, ★중요 드랍, 토스트 알림 | 100% |
| 2026-04-18 | 3개 기능 추가 #3 | 타임라인 뷰 기간 필터링 — CalendarPicker(범위 하이라이트), TimelineFilter(2탭), 월별 칩, 날짜별 2단계 그룹핑 | 100% |
| 2026-04-18 | 그래프 줌 연동 라벨 | 줌 레벨 연동 노드 라벨 페이드 인/아웃 — getLabelOpacity(lerp), drawRef 패턴, 허브 최소 0.4, 텍스트 외곽선(strokeText), 12자 truncation | 100% |
| 2026-04-19 | R2 이미지 압축 | Cloudflare R2 연동 + 이미지 자동 압축 — aws-sdk/sharp, WebP(85%)/1920px, /api/upload, 드래그앤드랍/붙여넣기, 압축률 토스트, 설정 스토리지 현황, 마이그레이션 스크립트 | 100% |
| 2026-04-19 | Google Drive 백업 | Tiptap→Markdown 변환(전체 노드 타입), drive.file OAuth, /api/drive/auth+callback, /api/backup/google-drive(individual/combined), 설정 Drive 섹션 | 100% |
| 2026-04-19 | 성능 최적화 | React Query 캐싱(staleTime 30s), LIST_COLS 경량 쿼리(content 제외), 무한 스크롤(20개씩 IntersectionObserver), dynamic import 코드 스플리팅(CalendarView/GraphView/AI탭 5종), Skeleton UI 6종, next.config.ts 이미지도메인+removeConsole, Memo 타입 wikiLinks 추가 | 100% |
| 2026-04-19 | 디자인 시스템 | ui-ux-pro-max 스킬 기반 — design-system/MASTER.md + 페이지별 오버라이드 6개, Sidebar active 인디케이터, MobileNav active dot, HomeClient StatCard/플랜 컬러스트립, Button/Toast/Input 공통 컴포넌트, EditorToolbar 통일, globals.css cursor-pointer 전역 | 100% |
| 2026-04-19 | 버그 수정 | 전체 메모 폴더 전환 버그 — useQuery data useEffect로 Zustand 동기화, 캐시 히트 시 stale data 방지 | 100% |
| 2026-04-19 | 수동 처리 #1 | 반복 플랜 인스턴스 전개 — expandRecurringPlans(), plannerStore(expandedPlans/recurringCompletions), usePlanner(toggleRecurringComplete/skipRecurringInstance/stopRecurringFromDate), CalendarView/PlanPanel/PlanDetailPanel 적용 | 100% |
| 2026-04-19 | 수동 처리 #2 | 휴지통 자동 삭제 — /api/cron/cleanup-trash(CRON_SECRET 인증), vercel.json 매일 자정 Cron, MemoCard 남은 일수 배지(7일 이하 빨강/초과 노랑) | 100% |
| 2026-04-19 | 버그 수정 | 설정 페이지 연결 상태 버그 — user_integrations 직접 조회(access_token 검증), Drive/Calendar 3상태 UI, 이메일 표시, Drive 해제 버튼, 콜백 ?connected= 파라미터 통일, searchParams 변경 시 재조회 | 100% |
| 2026-04-19 | 버그 수정 | OAuth 콜백 307 리다이렉트 버그 — proxy.ts(Next.js 16 미들웨어)에서 /api/drive, /api/calendar, /api/cron 인증 제외 + 콜백에서 서비스 롤 클라이언트로 교체(RLS 우회) | 100% |
| 2026-04-19 | 버그 수정 | Google Drive 백업 "Unexpected end of JSON" — route.ts 전체 try-catch, ROOT_FOLDER_ID 옵셔널, drive.ts parentId 타입 수정, 프론트 response.text() 우선 파싱 | 100% |
| 2026-04-19 | 기능 추가 | Drive 이미지 백업 + 메모 카드 썸네일 노출 — extractImageUrls/uploadImageToDrive, images/ 폴더 자동 생성, LIST_COLS에 content 추가, MemoCard onError 처리 | 100% |
| 2026-04-19 | 전체 자동 디버깅 | ESLint 에러 14→0개 수정, 폴더 삭제 FK 버그, Date.now 순수성, ref-during-render, 미사용 import 7개, 빌드 ✅ | 100% |
| 2026-04-19 | 그래프 태그/위키 개선 | 태그허브 클릭 좌측 패널(슬라이드인, 메모목록+날짜), 태그필터 하이라이트(dim), [[]] 위키노드명 제거, GraphSettings ✕ 버튼 | 100% |
| 2026-04-19 | 그래프 물리 시뮬 수정 | buildSim dep 분리(nodes/links/size만), force in-place 업데이트, toStrength/toCharge/toDistance 변환함수, 옵시디언 기본값, 슬라이더 1~10 통일, 방향 힌트 레이블 | 100% |
| 2026-04-19 | 마인드맵 탭 통합 | 마인드맵 탭 제거, 관심사 탭 → "관심사 분석"으로 통합, 버블+카드 2단계 UX, 버블/범례/카드 클릭 시 카테고리 강조+스크롤, 로딩 스켈레톤 | 100% |
| 2026-04-19 | 그래프 물리 슬라이더 개선 | "장력" → "중심 장력"(forceCenter.strength 제어), 링크 장력 0.3 고정, 충돌 반경 20px 고정, "라벨 최소 링크 수" 슬라이더 제거 | 100% |
| 2026-04-19 | 플래너 버그+기능 | 날짜 클릭 시 플랜 미표시 버그 수정(CalendarView→store expandedPlans 동기화), TimePicker 드롭다운 재작성(시 0~23, 분 0/10/20/30/40/50), 종일 토글 스위치, 소요 시간 표시, 유효성 검사 | 100% |
| 2026-04-19 | 미들웨어 정적파일 차단 수정 | proxy.ts matcher + SKIP_PATHS에 manifest.json/icons/images/robots.txt/sitemap.xml 추가 → PWA 307 리다이렉트 해결 | 100% |
| 2026-04-19 | 메모장+그래프 다기능 | 메모카드 태그칩(카드·리스트뷰), ResizableImageView(드래그·프리셋), TagSuggest(# 자동완성), 폴더 진입 시 신규 메모 폴더 자동지정, useGraphData folderStore 동기화(폴더필터) | 100% |
| 2026-04-24 | 태그 필터 드롭다운 | 필터바 태그 칩 → TagDropdown 통합(검색, ✓ 선택, ✕ 해제, Esc·외부클릭 닫힘, 다크모드 대응) | 100% |
| 2026-04-24 | 버그 수정 | 태그 드롭다운 overflow clip — TagDropdown을 overflow-x-auto 영역 밖으로 분리(CSS spec: overflow-x:auto → 양 축 clipping context 생성으로 absolute 패널 잘림) | 100% |
| 2026-04-24 | AI 2트랙 구현 | Track1 대화 히스토리(chat_rooms/chat_messages, 자동 요약) + Track2 user_profile(분석/편집/제안카드/이력) + AIChatLayout + UserProfile 탭 + 5개 API 신규 | 100% |
| 2026-04-24 | 버그 수정 | 폴더 삭제 시 메모 소프트 삭제(휴지통 이동) + 삭제 전 메모 수 경고 모달 + 메인 필터바 날짜 탭 제거(타임라인 뷰 전용) | 100% |
| 2026-05-24 | UX 패키지 1차 | (#3 죽은 코드 정리, #4 검색 #태그/[[위키/공백 AND, #2 D-day 활성화, #5 모바일 캘린더 스와이프, #1 글로벌 단축키, #6-A 브라우저 알림) — dev push + main merge + Vercel 배포 완료 | 100% |
| 2026-05-24 | UX 패키지 2차 | 모바일 PlanPanel swipe-down 닫기(그립 핸들 + 드래그 따라옴 + spring back) + 메모 검색 placeholder 반응형 + 도움 칩(#/[[ prefix 자동 입력) + 데스크탑 `/` 키 뱃지 | 100% |
| 2026-05-24 | #8 RRULE 확장 | `rrule@^2.8.1` 도입 · `plans.rrule_str` 컬럼 추가 · `expandRecurringPlans`를 rrule 기반(UTC 정오 dtstart, DST 안전) + legacy `repeat_type` fallback로 교체 · `lib/planner/rrulePresets.ts`(preset 9개/parser/한국어 라벨러) · PlanFormModal 빠른 프리셋 9종(없음/매일/평일/매주/격주/매월같은날/매월같은요일/매년/맞춤) + 맞춤 빌더(단위·간격·요일 다중) + 종료조건(끝없음/N회/날짜) · PlanDetailPanel·PlanPanel 한국어 RRULE 라벨 표시 · usePlanner/notifications 쿼리도 `rrule_str.not.is.null` OR 추가 | 100% |
| 2026-05-24 | #8 후속 픽스 | 반복 인스턴스 완료 해제 시 인스턴스 사라지던 버그(`is_completed=false`가 skip과 의미 충돌) — `toggleRecurringComplete`를 완료시 row delete 패턴으로 · `PlanDetailPanel` stale prop 픽스(zustand 직접 구독으로 fresh isCompleted) · `stopRecurringFromDate`가 `rrule_str` 내부 UNTIL도 갱신(`setUntilOnRRule` 헬퍼) · "이 일정 및 이후 모두 삭제" → "이 일정부터 반복 종료" 라벨 변경 · PlanFormModal autofill bar 차단(data-1p-ignore/form-type/name) | 100% |
| 2026-05-24 | #7 캘린더 드래그 | WeekView/DayView 블록을 Pointer Events로 드래그 — 시간 이동(15분 snap) + 요일 이동(WeekView) + 상하단 8px 핸들 리사이즈(`resize-top`/`resize-bottom`, 최소 15분) · 데스크탑 즉시, 모바일 long-press 450ms 후 진동 · document 레벨 pointer listener(setPointerCapture 모바일 실패 대응) · drag 중 body+scrollRef overflow lock + touchmove preventDefault · Android long-press contextmenu/selection 차단(`e.preventDefault`, `WebkitTouchCallout`, `onContextMenu`) · 시각 피드백: top+height 동적, translateX(요일), violet ring · `lib/planner/dragHelpers.ts` 신규 | 100% |
| 2026-05-24 | #9 Postgres FTS 검색 | `memos.search_vec` tsvector 컬럼 + GIN 인덱스 + 자동 갱신 트리거(title/content_text/tags/wiki_links를 weight A/B로) · `/api/memos/search` route(websearch_to_tsquery, 폴더 필터) · `useMemoSearch` hook(debounce 300ms + React Query 30s 캐시) · MemoList 검색을 client substring → 서버 FTS로 교체 · 검색 중 Search 아이콘 violet pulse · prefix(#태그/[[위키)는 서버에서 정리해 본문 매칭 | 100% |
| 2026-06-11 | 개선 1단계 | `useSwipeGesture` 통합 훅 — Sidebar/PlanPanel/CalendarView swipe를 pointer+touch 단일 파이프라인으로 통합(200ms dedupe, 축 잠금 후 capture), 파일 끝 null 바이트 정리 | 100% |
| 2026-06-11 | 개선 2단계 | 홈 캐시 — home-stats staleTime 0→5분, usePlanner mutation들이 home-stats/home-dday invalidate, AI chat user 메시지 insert 비동기화(스트림 시작 지연 제거) | 100% |
| 2026-06-11 | 개선 3단계 | 공통 `ui/Modal`(포커스 트랩+Escape+portal+body 스크롤 잠금) — Lock/ColorWheel/PlanForm/QuickCapture/KeyboardShortcuts 모달 마이그레이션, z-index 토큰 실사용 값으로 재정의(modal 100/toast 300), Toast 토큰 적용 | 100% |
| 2026-06-11 | 개선 4단계 | useMemos.softDelete 버그 수정 — 캐시 제거 후 folderId 조회로 폴더 카운트가 null 버킷에서 차감되던 문제(제거 전 확보로 변경) | 100% |
| 2026-06-11 | 개선 5단계 | `lib/graph/colors.ts` 색상 단일 출처 — GraphView/GraphCanvas/GraphSettings의 중복 nodeColor/hex 제거 | 100% |
| 2026-06-11 | 개선 6단계 | useGraphData O(n²) 제거 — simLink 검증 memos.some→Set, 허브 linkCount links.filter→사전 집계 Map | 100% |
| 2026-06-11 | lint 정리 | ESLint react-hooks 에러 26→0 — 실수정 4건(useId/dragX 파생/useLayoutEffect 2건) + 의도 패턴은 사유 명시 disable, Modal aria-hidden 버그·CalendarView import 누락·ResizableImageView 타입도 수정 | 100% |
| 2026-06-11 | 버그 수정 | 모바일 주/일 뷰 시간대 탭 시 키보드 깜빡임 반복 — Modal 포커스 트랩 effect가 inline onClose 의존으로 재실행되며 cleanup 포커스 복원이 input을 blur시키던 루프, 콜백 ref화 + mount 1회 고정으로 해결 | 100% |
| 2026-06-28 | 버그 수정 | 홈 진입 0.5s 빈 화면 회귀 — userId가 async로 늦게 들어와 mount 시점 useState/useQuery initialData가 null 캐시 키로 localStorage를 못 읽던 문제, `subscribeUserId`로 userId 도착 즉시 prevCount setState + queryClient.setQueryData(home-memos/home-stats/memos-all) 직접 복원 (#257 후속) | 100% |
| 2026-06-28 | PR-M1-A 오프라인 큐 | 오프라인 write queue (단순 액션) — `idb@8.0.3` 도입, `lib/sync/queueDB.ts`(IndexedDB write 큐) + `withQueue.ts`(오프라인 적재/온라인 flush 래퍼), `useOnlineStatus`/`useQueueStatus` 훅, `OfflineBanner`(상태 배너), `(main)/layout`·`SyncBootstrap` 연결, `useMemos`/`usePlanner` 단순 액션 큐 경유 처리 — dev push + PR #258 main merge (9be88b7) 배포 | 100% |
| 2026-06-28 | PR-M1-B 작성+본문 큐 | 오프라인 작성+본문 큐 — 임시 ID + ID 매핑 + 본문 overwrite. `queueDB` v2(op 4종 + id_map store) · `withQueue` v2(insert·body 헬퍼 + flush op별 분기) · `memoStore.swapId`/`plannerStore.swapPlanId` · `SyncBootstrap` flush 후 zustand+RQ 캐시 swap + URL silent 교체 + broadcast · `useMemos.createMemo`/`usePlanner.createPlan`/`MemoEditor.save`(insert+update) 큐 경유 · 이미지 첨부 오프라인 차단 토스트(R2 큐화는 M1-C) | 100% |
| 2026-06-28 | PR-M1-B 핫픽스 | `getUser()`→`getSession()` (오프라인 user_id 누락) — `getUser()`는 offline에서 토큰 refresh fetch fail로 throw → `user_id=''`로 큐 적재 → 복귀 시 RLS 400 → 5회 retry 후 give-up → UI 영구 고착. `getSession()`은 cookie sync 읽기라 offline-safe. `useMemos.createMemo`/`usePlanner.createPlan`/`MemoEditor.save`(insert) 동일 패턴 + 세션 없으면 throw. `flushQueue`: 400/401/403/PGRST 등 영구 실패는 즉시 give-up | 100% |
| 2026-06-28 | 오프라인 정리1+2 | `flushQueue` 영구실패 검출 강화 + `getUser→getSession` 클라이언트 일괄 — `withQueue.extractErrorSignature`로 PostgrestError 같은 plain object 에러의 code/status/details/hint 추출(‘unknown’으로 잡혀 무한 retry되던 케이스 차단) + 영구 fail 정규식 보강(invalid input syntax/null value/not null) · 클라이언트 12개 파일(home/_client·settings·HomeClient·PlanDetailPanel·PlanFormModal·QuickCaptureModal·useFolders·useGraphData·usePlanner·currentUser·scheduler 등) `getUser()`→`getSession()` 일괄 전환(서버 라우트는 보안상 유지) · ※편집 중 `usePlanner.ts` truncation 손상 발생 → HEAD 원본으로 복원 후 빌드 검증 | 100% |
| 2026-06-28 | 오프라인 후속 정리 | `emptyTrash` getUser→getSession(정리 잔여) + flush idMap swap을 LS 캐시까지 전파 + give-up 시 stale 정리 — `lib/sync/cacheCleanup.ts` 신규(`applyIdSwapToLocalStorage`/`removeTempIdsFromCaches`) · `broadcast` SyncEvent `queue-giveup` 추가 · `withQueue` GaveUpEntry · `SyncBootstrap` applyGaveUp + LS swap · `useBroadcastListener` queue-giveup case (dev 커밋 9cd2c83·f683d3b) | 100% |
| 2026-06-28 | PR-M1-C 이미지 큐화 | 이미지 첨부 R2 오프라인 큐화 — `queueDB` v3(image-upload op + image_blobs store + 6 helpers) · `withQueue` v3(`uploadImageOrQueue` + flushQueue 2-라운드: image→content swap→나머지) · `imageSwap.ts` 신규(`swapImageNodesInContent`) · `broadcast` image-swap 이벤트 · `cacheCleanup.applyImageSwapToCaches` + `memoStore.lastImageSwap` notify · `ResizableImageView` localBlobId 시 IDB blob URL 표시 · `MemoEditor` Image addAttributes localBlobId + uploadImageOrQueue + lastImageSwap 구독해 Tiptap attrs 갱신 · `EditorToolbar` 차단 토스트 제거 + uploadImageOrQueue (dev 커밋 b3c1c60) | 100% |
| 2026-06-28 | truncation 방지 도구 | `scripts/verify-changes.sh` 추가(null/끝/큰deletion/tsc 4단계 자동 검증, force-add) + CLAUDE.md §6 검증 스크립트 사용법 추가 — Edit/Write 도구로 큰 파일 편집 시 끝부분 잘림 재발 방지 (`docs/pr-m1c-apply-guide.md`는 /docs/ gitignore로 로컬 유지) | 100% |
| 2026-06-29 | 홈 stale 메모 race fix | 메모 삭제 후 홈 최근 메모 stale — `softDelete`의 `home-memos` invalidate가 supabase read-after-write replication lag(~1초)와 만나 stale 5개 fetch→setQueryData→useEffect→LS stale write→F5 후에도 잔존(오프라인 작성 메모 삭제 시 flush+swap 직후라 노출 빈도↑). `useMemos.softDelete` invalidate 제거(setQueryData+LS 청소만) + `useBroadcastListener` memo-delete도 같은 패턴으로 보강(cross-tab race 차단) | 100% |
| 2026-06-28 | PR-M1-B 오프라인 작성+본문 | queueDB v2 (op 4종 `update`/`memo-insert`/`plan-insert`/`memo-body-update` + `id_map` store + `makeTempId`/`isTempId`/`recordIdMapping`/`resolveTempId`/`enqueueBodyOverwrite`), withQueue v2 (`createMemoOrQueue`/`createPlanOrQueue`/`updateMemoBodyOrQueue` + `flushQueue` op별 분기 + tempId→realId 자동 매핑), memoStore.swapId / plannerStore.swapPlanId, SyncBootstrap `applyIdMappings` (zustand+RQ 캐시 swap + URL silent 교체 + 멀티탭 broadcast invalidate), `useMemos.createMemo`/`usePlanner.createPlan`/`MemoEditor.save`(insert+update 분기) 큐 경유, 이미지 첨부 오프라인 차단 토스트(MemoEditor·EditorToolbar) — tsc+ESLint 통과 | 100% |
| 2026-07-04 | 그래프 물리 쏠림 수정 | 노드·링크 증가 시 한쪽 쏠림 원인 4종 제거 — ①forceCenter(무게중심 평행이동)+고정노드(fx/fy) 조합의 tick당 편향 누적 → 노드별 개별 인력 forceX/forceY로 교체(`setCenterForceStrength` 헬퍼) ②시뮬 sleep 시 위키/태그 허브 자동 fx/fy 핀 3곳 제거 ③드래그 후 영구 핀 → 놓으면 해제(`releaseDragNode`, 옵시디언 방식) ④charge 허브 배율 무한비례 → sqrt+상한 3배+`distanceMax(500)`. 링크 strength `1/min(deg)` d3 표준형, alphaDecay 0.1→0.03, velocityDecay 0.55→0.45, collide 반경 (+4) 통일, 기존 forceCenter 무게중심 정렬 보정 로직 삭제(불필요). verify-changes.sh+tsc+ESLint 통과 | 100% |
| 2026-07-04 | 그래프 월드중심 고정 | 프리셋/캐시발 잔여 쏠림 제거 — 물리 월드 중심을 (0,0)으로 완전 고정하고 화면 정렬은 카메라(transform)가 담당(Obsidian 방식): forceX/Y(0) 고정 + 시뮬 마운트 1회 생성(리사이즈 재생성 제거), ResizeObserver 첫 실측 시 카메라 원점 중앙 정렬(`cameraInitRef`), 프리셋 재배치를 뷰포트 중심 → 월드 원점 기준으로 + 카메라 재조준(줌 유지) — 기존엔 배치점과 중심력 목표점이 어긋나 전체가 한 방향으로 흘렀음, 레이아웃 캐시 v1→v2(구 코드의 쏠린 좌표 무효화), 리셋도 원점 기준. verify-changes.sh+tsc+ESLint+next build 통과 | 100% |
| 2026-07-04 | 프리셋 배치 각도 편향 제거 | 프리셋 재배치의 단일 회전 나선(angle=i/N·2π)이 linkCount 정렬과 결합해 허브가 전부 동쪽(각도 0 부근)에 심어짐 → 링크 인력이 연결 덩어리를 북동으로 끌던 방향성 몰림 + 저연결 노드 초승달 호 잔상. 황금각 phyllotaxis 배치로 교체(`GOLDEN_ANGLE=π(3-√5)`, r=R·√(i/N)) — 각도 편향 0, 허브 안쪽·leaf 바깥 균등 밀도 disc. 프리셋 effect + nodes 업데이트 초기 링 배치 2곳 적용. verify-changes.sh+tsc+next build 통과 | 100% |
| 2026-07-04 | fit-to-view + 응집형 튜닝 | 프리셋/리셋 후 시뮬 안정 시 전체 노드 bbox가 화면에 들어오도록 자동 카메라 이동+줌(`fitToView`, ease-out 30f, k 0.08~2.5, 패딩 15%) — `fitPendingRef` 예약 후 RAF sleep 분기 3곳에서 발동, `fitToViewRef` 패턴으로 stale closure 회피. 응집형 프리셋 체감 조밀도 강화(centerTension 5→6, repulsion 3→2, linkDistance 3→2). tsc+ESLint(신규 0)+next build 통과 | 100% |
| 2026-07-04 | 그래프 UX — 호버/검색 하이라이트 | 호버 노드+이웃 강조·나머지 디밍(hoveredNodeIdRef, mousemove 리렌더 없음), 호버 링(옅은 보라), 포커스 노드·이웃 라벨 줌 무관 표시, 검색 비매칭 디밍 + 현재 매칭 앰버 링. PR #281 프로덕션 라이브 검증 완료 | 100% |
| 2026-07-04 | 보안 P0 — OAuth state 서명 | `lib/security/oauthState.ts` (HMAC-SHA256 서명 + 10분 만료 + timingSafeEqual), calendar/drive auth 라우트에서 서명 state 발급, callback에서 검증 후 내부 user_id만 사용 — state 평문 user_id 무검증 신뢰로 인한 연동 탈취(임의 user_id로 토큰 등록) 차단 | 100% |
| 2026-07-04 | 보안 P0 — AI rate limiting | `lib/security/rateLimit.ts` + `supabase/migrations/0016_api_rate_limit.sql` (api_usage 테이블 + increment_api_usage SECURITY DEFINER RPC, 원자적 upsert). AI 5개 라우트 일일 한도: chat 300 / insights 40 / report 40 / analyze-profile 30 / profile-insight 60. 캐시 히트는 미카운트(실제 Anthropic 호출 직전 검사), RPC 미배포 시 fail-open. chat 메시지 4,000자 제한. **Supabase에 0016 마이그레이션 실행 필요** | 100% |
| 2026-07-04 | CI 파이프라인 | `.github/workflows/ci.yml` — PR(main/dev)·push(dev) 시 npm ci + null byte 무결성 검사 + `npm run lint` + `tsc --noEmit`. next build는 Vercel preview 빌드가 담당(중복 제거) | 100% |
| 2026-07-04 | 보안 P1 — cron timing-safe + magic bytes | `lib/security/cronAuth.ts`(HMAC 고정길이 후 timingSafeEqual — 타이밍 어택 차단, cron 4개 라우트 적용) · `lib/security/magicBytes.ts`(jpeg/png/gif/webp/svg/mp4/webm/ogg/pdf 시그니처 검증, /api/upload에 적용 — Content-Type 위조 차단) | 100% |
| 2026-07-04 | 상태 이중화 정리 1단계 — memoStore | 메모 서버 상태를 React Query 단일 출처로 (PR #286). memoStore는 lastImageSwap 신호만 잔류, memos[]/currentMemo+액션 7종 제거. useMemos 거울 쓰기 12곳 제거, useBroadcastListener/SyncBootstrap/cacheCleanup store 갱신 제거, 읽기 5곳 전환(PlanFormModal/PlanDetailPanel/QuickCapture→useMemos, MemoEditor knownUpdatedAt→RQ 조회). 부수 개선: 에디터 별표/고정/폴더변경·FolderPanel 드랍·홈 빠른메모가 목록 RQ 캐시 직접 패치(기존 잠복 불일치 해소). 라이브 검증: 빠른메모 작성→에디터 별표→목록 반영(star 표시)→삭제 즉시 소멸→홈 유령 없음→휴지통 영구삭제 전부 통과 | 100% |
| 2026-07-04 | MemoList 분리 1단계 | `MemoListParts.tsx` 신규 — TagDropdown/WikiDropdown/SortChip/TitleSortDropdown/MemoSection/useFloatingDropdown 순수 이동(로직 변경 0, 이동 블록 바이트 동일 검증), SortKey/TitleDir 타입 export. 1,764줄 → 1,386+391줄. 프로덕션에서 정렬 칩·제목 정렬·태그 드롭다운·카드 그리드 라이브 검증 완료 (PR #285) | 100% |
| 2026-07-04 | P2 경량 — 죽은 코드+렌더 최적화 | `GraphCanvas.tsx` 삭제(미사용 legacy — GraphView로 대체) · `MemoCard`에 `React.memo` 적용 + `MemoList.cardActions`를 `useMemo`로 참조 안정화(useMemos 뮤테이션들은 기존 useCallback) — 검색 타이핑/정렬 변경 시 변경 없는 카드 리렌더 스킵 | 100% |
| 2026-07-04 | Sentry 에러 모니터링 | `@sentry/nextjs` — `src/instrumentation.ts`(서버, onRequestError) + `src/instrumentation-client.ts`(클라이언트, 리플레이 비활성=프라이버시) + `app/global-error.tsx`(최후 폴백 UI+보고). withSentryConfig 미사용(Turbopack 리스크 회피). `NEXT_PUBLIC_SENTRY_DSN` 없으면 완전 no-op — **Vercel에 DSN 환경변수 추가 필요** | 100% |
| 2026-07-04 | 상태 이중화 정리 2단계 — plannerStore | 플랜 서버 상태를 React Query 단일 출처로. usePlanner를 useQuery 2개로 전환 — `usePlansQuery`(범위 키 `['plans','range',calStart,calEnd]`, single+range+recurring 3쿼리 병합) + `useRecurringCompletionsQuery`, LS 캐시(`lsPlansCache`) initialData 즉시 페인트(구 zustand persist(plans) 대체) · `lib/planner/planCache.ts` 신규(planKeys + RQ setQueriesData·LS 동시 패치: patch/add/remove/swapPlanId/find + completions set/delete) · `hooks/useExpandedPlans.ts` 신규 — CalendarView가 계산해 store에 밀어넣고 PlanPanel이 읽던 expandedPlans 이중 파생 미러 제거 · 소비처 전환: CalendarView(`load`→`refresh`=invalidate)/PlanPanel/PlanDetailPanel(RQ 구독), useBroadcastListener plan-* 3케이스, SyncBootstrap swapPlanId→`swapPlanIdInCaches`, cacheCleanup→`removePlanFromCaches` · plannerStore는 selectedDate/viewMode/currentMonth/currentWeek 4종만 잔류 · 부수 복구: package.json/lock truncation(HEAD 복원) + 수정 파일 8개 trailing null byte 제거 · tsc+ESLint 통과 · 프로덕션 라이브 검증 통과: 플랜 생성→캘린더+패널 즉시 반영→완료 토글(취소선)→월/주/일 뷰 전환 유지→반복 인스턴스(크로스핏) 완료 해제 시 인스턴스 유지(회귀 없음)→재완료→F5 후 상태 유지(서버 반영+LS 즉시 페인트)→삭제 즉시 소멸. 참고: React #418 hydration 경고가 페이지 최초 로드마다 1회 발생(기능 영향 없음, 원인 미확정 — 시간 기반 초기값 or RQ initialData/LS 패턴 추정, 추후 조사) | 100% |
| 2026-07-04 | #418 hydration mismatch 수정 | 원인 확정(프로덕션 SSR HTML vs DOM 직접 대조): `Header.tsx` 다크모드 아이콘 `{darkMode ? Sun : Moon}` — zustand persist가 클라에서 동기 rehydrate되어 SSR(false→Moon) ↔ 클라 첫 렌더(true→Sun) 불일치, 다크모드 사용자 매 로드 발생. 수정: ①Header 아이콘 CSS 듀얼(`hidden dark:block`/`dark:hidden`, 트리 동일) ②`uiStore.useDarkModeValue()` 신규(useSyncExternalStore 서버 스냅샷 false) — settings 페이지 darkMode 렌더 2곳 전환 ③root layout pre-paint 인라인 스크립트(persist 읽어 dark 클래스 선적용, 다크모드 라이트 플래시 FOUC 제거) + `<html suppressHydrationWarning>`. 규칙: persist된 상태를 렌더 출력에 쓸 때는 useDarkModeValue 패턴 필수. tsc 통과 | 100% |
| 2026-07-04 | #418 두 번째 원인 — OfflineBanner SSR | 1차 수정(Header 아이콘) 배포 후에도 #418 잔존 → iframe hydration 프로브(SSR HTML vs 에러 시점 DOM 태그 시퀀스 diff)로 재추적: SSR HTML에 `lucide-wifi-off` 오프라인 배너가 포함됨. 원인: `useOnlineStatus` 초기값 `typeof navigator !== 'undefined' ? navigator.onLine : true` — Node 21+/Vercel 서버 런타임에 navigator 글로벌이 존재해 서버에서 `navigator.onLine`(undefined)→false로 평가, SSR이 오프라인 배너를 렌더 ↔ 클라(온라인)는 미렌더 → 매 로드 mismatch. 수정: 초기값 `true` 고정(SSR/첫 클라 렌더 일치), 실값은 기존 mount effect의 `setOnline(navigator.onLine)`이 동기화. 교훈: 서버 글로벌 존재 검사(`typeof navigator`)는 Node 신버전에서 무력화될 수 있음 — hydration 민감 초기값은 환경 스니핑 대신 고정값+effect 동기화. 프로덕션 라이브 검증 통과: /planner·/home·/settings 로드 #418 0건, SSR에서 오프라인 배너 제거 확인, 다크모드 토글 왕복(라이트↔다크, 헤더 CSS 듀얼 아이콘 + settings useDarkModeValue 동기화) 정상, FOUC 제거 | 100% |
| 2026-07-14 | 묶음B-후속 — 크론 백업 견고화 3종 (배포 완료) | 묶음B 배포 후 전수 점검에서 발견한 P1/P2 3건, `cron/backup/route.ts` 단일 파일: ①**P1 부분 페치 침묵 제거** — 크론의 fetchAllMemos가 에러 시 `break`하고 부분 데이터로 백업 계속(수동 라우트는 묶음A에서 고쳤으나 크론에 동일 결함 잔존) → 수동과 동일하게 배치 1000→200 + 에러 throw + count 대조 가드. throw 시 해당 유저 skip → nextBackupAt 미갱신으로 다음 주기 자동 재시도 ②**P2 잠금/버전 이미지 미백업** — 이미지 URL 소스가 content 스캔뿐이라 잠금 메모(암호화)·버전 이력 전용 이미지 누락(r2-gc는 memo_id 연결 파일 무조건 보존이라 R2엔 살아있는데 백업엔 없는 비대칭) → `backupImagesIncremental`에 supabase/userId 전달, **uploaded_files.public_url 병합**(조회 실패 시 content 스캔분만으로 degrade) ③**P2 fetch 무한 대기** — R2 fetch에 `AbortSignal.timeout(15s)`(hang 1건이 deadline 240s 통째 소모 방지). 부수: CLAUDE.md 묶음B 항목 "02시 KST" 오기 정정(Vercel 크론은 UTC — 실제 KST 11시). 검증: verify-changes.sh 통과(null byte 0 + 파일끝 정상 + full tsc 에러 0 — Cowork 세션 미완주분 Claude Code 터미널에서 재확인 완료), AbortSignal.timeout 타이핑 lib.dom 존재 확인. **커밋·배포 완료(2026-07-17, dev push→main PR merge→Vercel 배포)** | 100% |
| 2026-07-13 | 묶음B — 자동 백업 이미지 포함 (배포 완료) | 이미지 백업이 수동 '폴더별 백업' 전용이라 생긴 공백(4/26~7/1 — 영구 소실 19장의 배경) 해소: `cron/backup`에 `backupImagesIncremental()` — ①날짜 스냅샷이 아닌 고정 공유 폴더 **'Weave_이미지'**에 저장(retention prefix '메모플래너_' 비대상, 삭제 안전) ②파일명(R2 키 uuid) dedupe로 **증분**(매 주기 신규만) ③원본만 백업(변형 md/thumb는 backfill 스크립트로 재생성 가능) ④R2 404(기소실)는 skip, 개별 실패가 md 백업을 막지 않음 ⑤deadline 가드(시작+240s, maxDuration 300s 마진) — 초과 시 중단하고 다음 주기에 자동 이어짐 ⑥`meta.backupImages !== false` 기본 활성. tsc+ESLint+verify-changes.sh 통과. **커밋·배포 완료(2026-07-13, dev push→main PR merge→Vercel 배포)**. 배포 전 r2-gc 첫 실전 dryRun 재검증 통과(checked:3 deleted:0 kept:3 errorCount:0 — 라이브 이미지 오판 삭제 0건). 다음 자동 백업(`0 2 * * *` — **UTC 기준 = KST 11시**, Vercel 크론은 UTC) 주기 후 확인 대기: Weave_이미지 폴더 생성+원본 업로드, 크론 로그 `이미지 — 신규 N, 기존 N` 출력, 이후 설정 ME 폴더별 재백업으로 images 채워지는지 | 100% |
| 2026-07-12 | 묶음A — base64 근절 + 백업 신뢰성 | 16MB base64 메모(1ffeaea4)가 유발한 사고 체인(로딩 7초→r2-gc 오판 삭제→**export API가 메모 0개짜리 빈 백업을 정상처럼 생성**→Drive 백업 페치 리스크) 종합 대응 4종: ①`scripts/migrate-base64-images.ts` 신규 — content+memo_versions의 data:image를 앱과 동일 3변형(폭 기준)으로 R2 이주, SHA-256 유니크 업로드, uploaded_files 등록, thumbnail_url 재계산(srcMd 우선), dryRun/`--apply` ②export API 견고화 — memos/memo_versions 200행 배치+에러 시 명시적 500(빈 백업 위장 금지, 기존엔 error 무시로 counts.memos:0 백업이 5회 연속 재현됨) ③Drive 백업 fetchAllMemos BATCH 1000→200 + 에러 throw + count 대조 가드(부분 페치로 폴더 통째 누락 방지 — ME/images 빈 폴더 원인 중 하나) ④MemoEditor `migrateInlineBase64()` — onUpdate에서 data: 이미지 노드 감지 즉시 uploadImageOrQueue로 R2 이주+attrs 교체(오프라인은 IDB 큐), 매회 fresh 스캔으로 pos 변동 안전, 유입 원천 차단. tsc 통과. 이주 실행(로컬, 배치 25/버전 1행 조정) 후 프로덕션 라이브 검증 통과: 1ffeaea4 메모 API **7,229ms→514ms(14배)**, 에디터 이미지 전부 R2 정상 로드, export **544메모+948버전 2회 연속 안정 반환**(0개 위장 해소), 전수 스캔 base64 잔존 메모 0·버전 0, 우유곽/광복절 메모 R2 URL 3종 정상. 남은 것: 묶음B(자동 백업에 이미지 포함 + ME 재백업) | 100% |
| 2026-07-11 | 썸네일 저화질 2차 원인 — 업로드 dedupe 변형 고착 | 폭 기준 압축 배포 후에도 재첨부 시 저화질 지속 — 라이브 추적: 재첨부된 이미지의 uuid가 기존과 동일(`82c2d74f`) = `/api/upload`의 SHA-256 dedupe가 **구버전 로직 시절 변형 URL을 그대로 반환**해 새 압축이 영원히 안 탐. 수정: dedupe 응답 전에 `regenerateVariants()`(lib/r2/upload.ts 신규) — 요청의 원본 버퍼로 md/thumb를 새 로직으로 재생성해 **같은 변형 키에 덮어쓰기**(원본 재사용·스토리지 절약 유지, 실패해도 dedupe 응답 유효). 부가 발견: 에디터 소형 표시 시 본문 src가 thumb(96px)로 저장되나 카드 썸네일은 extractFirstImage의 srcMd 우선이라 md 폭 개선으로 해소 | 100% |
| 2026-07-12 | base64 인라인 이미지 근절 — 사고 체인 근원 치유 | 외부 앱 서식 붙여넣기로 유입된 인라인 base64 이미지가 R2 경로를 우회해 content JSONB에 그대로 저장(예 1ffeaea4=16MB PNG) → 로딩 7초·r2-gc 페치 실패 오판삭제·JSON 백업 0개 위장·Drive 백업 위험의 공통 근원. 3중 조치: ①**유입 차단** `MemoEditor.migrateInlineBase64()` — onUpdate에서 data:image 노드 감지 즉시 `uploadImageOrQueue`로 R2 이주 후 attrs를 URL로 교체(ref 가드로 중복 실행 방지, fresh-scan 루프 guard 20, 오프라인은 localBlobId 큐) ②**export 견고화** `/api/export` 메모·버전 풀-select→200행 배치 + 에러 시 500 반환(빈 백업 생성 차단) ③**Drive 백업 견고화** `fetchAllMemos` 배치 1000→200 + 페치 에러 throw + count 대조(부분 페치로 인한 "성공 위장 불완전 백업" 차단). ④**기존분 이주** `scripts/migrate-base64-images.ts`(로컬, dryRun/`--apply`) — 전체 메모+버전 스캔, SHA-256 dedupe, 앱과 동일 3변형(1920/960/480 webp) 압축→R2 업로드→uploaded_files 등록→content·thumbnail_url·버전 교체, 잠금 메모 제외. tsc(코드 3파일)+ESLint 통과. 이주 스크립트는 restore/backfill과 동일 로컬 보관(gitignore, CI tsc 대상 제외) | 100% |
| 2026-07-12 | 디자인 리뷰 6항목 일괄 적용 (codemod) | `apply-design-refinements.mjs`(원자적 codemod, 미매칭 시 전체 중단)로 className/CSS 값만 교체(로직·핸들러 무수정) 5개 파일 28건: `layout.tsx`(Pretendard CDN link, Noto Sans KR 폴백 유지) · `globals.css`(폰트 스택 Pretendard 우선 + body line-height 1.75→1.6 밀도↑) · `HomeClient.tsx`(인사말 26px/자간, 통계 24px+tabular-nums, 아이콘 타일 9→8, D-day 카드 전면 틴트→중립 카드+라벨 필 배지에만 긴급도 색, 카드 radius/border 톤 통일) · `MemoListParts.tsx`(필터 칩 액센트 cyan/emerald→violet 통일, 칩 py-1→1.5, 드롭다운 shadow-2xl→lg MASTER 안티패턴 준수) · `Sidebar.tsx`(액티브 이중표시 정리: 좌측 2px 바 제거 + 배경 필 반톤↑ font-semibold). Pretendard는 CDN 장애 시 폴백 degrade. codemod .mjs는 루트 로컬 보관(커밋 제외). tsc(5파일)+ESLint 통과 | 100% |
| 2026-07-11 | r2-gc 크론 재활성화 (가드 dryRun 검증 후) | 사고(2026-07-05) 원래 발단이던 r2-gc 크론을 가드 3종 검증 후 재활성화. 프로덕션 실데이터 dryRun(`GET /api/cron/r2-gc?dryRun=1`, Bearer CRON_SECRET) 결과 `checked:3 deleted:0 kept:3 users:1 errorCount:0` — 라이브 이미지 오판 삭제 0건, 메모 페치 에러 0(가드 ② count 대조 정상 통과=부분 페치로 인한 fail-safe 스킵도 에러도 없음, 배치 200 축소로 대용량 메모 있어도 페치 완결). 최근 업로드분은 7일 안전창(SAFE_WINDOW_DAYS) 보호. 방금 배포한 `?cv=` 캐시버전은 렌더 시점에만 붙고 DB content·public_url은 순수 URL이라 GC 매칭 불변(오판 없음). vercel.json에 `{path:/api/cron/r2-gc, schedule:0 3 * * *}` 재추가(원래 매일 03시로 복원). 참고: 고아 파일 272791ff는 현재 7일 안전창 내라 미삭제, 이후 정당 삭제 예정 | 100% |
| 2026-07-11 | 썸네일 저화질 4차 — 설치형 PWA 캐시 우회(cv 쿼리) | 서버·CDN·URL 모두 고화질(라이브 확인: 크로스핏 메모의 thumbnail_url=md 960×4762, content src/srcMd/srcSm 전부 고해상, `?v=9` 직접 URL 모바일에서 선명)인데도 모바일 카드/에디터만 저화질 지속 — 원인: **홈 화면 설치형 PWA의 HTTP 캐시**가 쿼리 없는 옛 저화질 URL을 max-age 1년으로 붙잡음(안드로이드 PWA는 앱 "캐시삭제"로도 안 비워짐, 재첨부는 dedupe로 같은 URL 반환이라 계속 stale). `?v=9`가 선명한 건 다른 URL이라 캐시 우회. 수정: `lib/utils.ts`에 `IMG_CACHE_VERSION`(날짜 문자열)+`withImgCacheVersion(url)`(R2 이미지 URL에 `?cv=` 부착, data:/blob: 제외) 신규 — `MemoCard`(카드 썸네일)·`ResizableImageView`(에디터 표시) `<img src>` 렌더 시점에만 래핑(상태·onError 폴백 정규식은 순수 URL 유지). 대규모 재생성/백필 후 이 상수만 올리면 전 기기 즉시 갱신. 한계: 재생성 시마다 상수 수동 bump 필요(근본 종결은 콘텐츠 해시 키=백로그 B안). tsc+ESLint 통과 | 100% |
| 2026-07-11 | 썸네일 저화질 3차(근본) — compressImage 폭 버그 + 백필 | 앞선 두 수정(compressMedium/Thumbnail, dedupe 재생성) 후에도 잔존 — 실측(uploaded_files 12개 full-res HeadObject+sharp)으로 근본 규명: `compressImage`(full 변형)도 `resize(1920,1920,fit:inside)`(긴 변 기준)이라 세로 긴 스크린샷은 **full-res 원본조차 폭 387px로 저장** → md/thumb 재생성해도 폭 상한, 레거시 노드(srcMd 없음)는 카드가 `src`(387폭 full)로 폴백해 흐림. 조치 3종: ①`compressImage` 폭 기준(`resize(1920,9600,inside)`) — 향후 업로드 full 폭 보존 ②`regenerateVariants`에 **full 재생성 추가**(`compressImage(buffer)`→`existing.r2_key` 덮어쓰기, `{fullCompressedSize}` 반환) + route dedupe 분기가 `uploaded_files.compressed_size`/`saved_percent` 갱신 — dedupe가 폭 387 옛 full 재사용해 ①을 무력화하던 것 차단 ③`scripts/backfill-image-variants.ts` 신규(dryRun/`--apply`) — R2 남은 full에서 md/thumb 폭 기준 재생성, **8개 개선(md 518/640/771/778/760→960)** 적용. 한계: full 원본이 이미 폭<700인 것(387×1920 크로스핏 등 4~5개)은 재생성 불가 → 진짜 원본 재첨부만이 복구. 재첨부 안내 대상: 26.05.14_크로스핏을 하는 이유(387×1920, 단 md는 재첨부로 이미 960), 26.07.10_설탕물을 파는 법(582/592폭), 26.05.01_마지막 경험 설계의 힘(589폭). 캐시: 변형은 같은 키 덮어쓰기+max-age 1년이라 사용자 강력 새로고침(Ctrl+Shift+R) 필요 → 버전 키는 백로그 등재. verify+tsc 통과 | 100% |
| 2026-07-11 | R2 복구 라이브 검증 + 썸네일 저화질 원인 수정 | Drive 복구 30개 라이브 검증 통과(1ffeaea4 R2 이미지 1200×826 정상 로드, 목록 R2 썸네일 5/5 로드). 크로스핏 메모 새 첨부 썸네일 저화질 재발 원인: 카드 썸네일이 쓰는 md 변형이 `resize(960,960,fit:inside)` — **긴 변 기준**이라 세로로 긴 스크린샷(1:5)은 폭 193px로 축소 → 카드 폭 277px(+dpr)로 확대 표시돼 저화질. 수정: `compressMedium`을 폭 960 보장(`resize(960,4800)`), `compressThumbnail`도 폭 480 보장(`resize(480,2400)`) — 카드/에디터는 가로 폭이 화질을 결정. 기존 저화질 md는 재첨부 시 새 로직 적용(신규 업로드부터 유효) | 100% |
| 2026-07-05 | 🚨 R2 이미지 소실 사고 — r2-gc 크론 결함 | 크로스핏 메모(8833cb26) 이미지 미표시 신고 → 진단: 이미지 객체가 R2 버킷에 없음(404, 버킷 public access는 정상). 원인: `/api/cron/r2-gc`(매일 03시)가 ①메모 배치 페치(content 포함 1000행) 에러 시 그대로 GC 진행 — 16MB base64 메모(1ffeaea4)가 배치를 터뜨림 → 이후 배치 미페치 → 그 메모들이 참조하는 살아있는 이미지를 orphan 오판·삭제 ②잠금 메모는 content 암호화로 URL 스캔 불가한데 미고려. 조치: vercel.json에서 r2-gc 크론 제거(즉시 중지), GC 로직 가드 3종(페치 에러 시 사용자 스킵 + count 대조 + memo_id 연결 파일 무조건 보존) 추가, 배치 1000→200. 크로스핏 메모 content(이미지 노드)는 버전 이력 복원으로 회복. 남은 것: 소실 이미지 전수 파악(content 내 R2 URL 404 스캔) + Google Drive 이미지 백업에서 복구 + 크론 재활성화는 dryRun 검증 후 | 100% |
| 2026-07-05 | R2 사고 후속 — 피해 전수조사 + 복구 스크립트 | 프로덕션 라이브 스캔(export JSON→R2 URL 178개 추출→Image 로드 테스트): **50개 소실, 메모 39개 영향**. Drive 백업 확인: 이미지 백업 최종 4/26(7/1 백업은 md만) → 4/26 이전 업로드분만 복구 가능, 이후(크로스핏 5/14 포함)는 영구 소실. `scripts/restore-images-from-drive.ts` 신규 — S3 HeadObject로 소실 키 자체 스캔 → Drive 파일명(키 uuid 앞 8자) 매칭 → 다운로드 → **원래 키 그대로 R2 재업로드**(메모 본문 무수정, 매직바이트로 ContentType 판별), 기본 dryRun/`--apply` 실행, user_integrations의 Drive OAuth 토큰 재사용 | 100% |
| 2026-07-11 | R2 사고 후속 — Drive 복구 실행 완료 | `restore-images-from-drive.ts` dryRun→`--apply` 실행. 최신 스캔 기준 메모 내 R2 URL 180개 중 **소실 49개** 재확인 → **30개 복구 완료**(Drive 백업 존재분, 원래 키 그대로 R2 재업로드 — 메모 본문 무수정이라 캐시 갱신 시 자동 표시), **19개 영구 소실**(Drive 백업 없음, 원본 재첨부 필요). 영구 소실 내역: 26.06.14_프레임을 바꾸는 법 w.궤도,이지영(9장), cd1453f4-…611090 무제목(3장), 26.05.01_기대를 낮추고 다정해야 할 이유(2장), 26.05.03_한국인의 손실회피성향/26.05.05_모자무짜 감상평 w.김영사/26.05.16_엔카 잔존가치 캠페인/26.06.07_피터틸처럼 생각하기/26.06.20_독립적인 사람의 뒷 면(각 1장) — 대부분 Drive 이미지 백업 최종(4/26) 이후 업로드분. 남은 것: 영구 소실 19장 원본 재첨부 + r2-gc 크론 재활성화는 가드 3종 dryRun 검증 후 | 100% |
| 2026-07-05 | 그래프 유사도 캐시 LS 승격 | 첫 진입 시 고연결(보라) 노드가 유사도 분석(/api/graph/analyze, 수 초) 완료 후에야 승격되던 문제 — 캐시를 sessionStorage(5분 TTL) → localStorage(buildUserCacheKey 네임스페이스, clearUserNamespace 자동 청소)로 승격하고 **표시/재검증 분리**: 캐시는 나이 무관 즉시 표시, 재분석은 마지막 분석 후 5분 경과 시에만(API 호출 빈도 기존 동일). 재분석 결과 동일 시 그래프 갱신 스킵(시뮬 재가열 흔들림 방지, ts는 갱신), 링크 5,000개 초과 시 저장 생략+캐시 제거(LS 용량 가드), 새로고침 버튼 bustAnalyzeCache를 LS 키로 교체(+구 sessionStorage 키 마이그레이션 청소). 한계: 세션 간 신규 메모의 유사도 연결은 재분석 도착까지 미표시(변경분 한정). 프로덕션 라이브 검증 통과: 1차 진입 시 네임스페이스 LS 키 생성(링크 813개 저장) → 재진입 시 보라(고연결) 노드 즉시 완전체 렌더 + analyze API 호출 0건(5분 억제 작동) → 새로고침 버튼 시 analyze GET 200 재호출 + 캐시 재생성 + 결과 동일 스킵으로 화면 흔들림 없음 | 100% |
| 2026-07-05 | 모바일 주뷰 스크롤 충돌 + 홈 주간플랜 즉시 반영 | ①WeekView 빈 시간대가 `touchAction:'none'`+즉시 rangeSelect라 세로 스크롤 불가(스크롤보다 드래그-생성이 우선) — 터치는 long-press(450ms, 진동) 후에만 드래그-생성 시작(플랜 블록 이동과 동일 게이트), 대기 중 8px 이동 시 취소, 컬럼 `touchAction:'pan-y'`로 스크롤은 브라우저 위임, 선택 시작 후엔 `lockScrollForRangeSelect`(document touchmove preventDefault+overflow lock)로 차단, 마우스는 기존 즉시 시작 유지 ②플랜 생성/완료가 홈 '이번 주 플랜'에 바로 반영 안 됨 — 원인 2중: (a)home/_client subscribeUserId LS 복원 setQueryData가 dataUpdatedAt을 now로 찍어 invalidate 무력화(staleTime 5분 고정) → `{ updatedAt: LS ts }` 지정(home-memos/home-stats/memos-all 3곳) (b)invalidate 의존은 replication lag에 취약 → planCache에 `patchHomeStatsOnPlanCreate/Update/Delete` 신규(RQ+LS 동시, 이번 주 판정 월요일 시작=쿼리와 동일, 정렬+limit10, completedPlans delta 조정), usePlanner create/edit/toggleComplete/remove 4곳 연결(invalidate는 백업 유지) · 프로덕션 라이브 검증 통과: 주뷰 마우스 드래그-생성 회귀 없음(10:00 폼 오픈) → 플랜 생성 직후 홈 이동 시 '이번 주 플랜' 즉시 표시 → 플래너 완료 토글 → 홈 취소선 즉시 반영 → 삭제 → 홈 즉시 소멸. 실기기 후속: 스크롤 정상이나 long-press 진동 후 Android Chrome 기본 동작(텍스트 선택+Touch to Search 구글 패널)이 드래그-생성을 가로챔 → 컬럼에 플랜 블록과 동일 차단 적용(터치 pointerdown `e.preventDefault()` + `onContextMenu` 차단 + `select-none`/`WebkitTouchCallout`/`WebkitUserSelect` none) — pointerdown preventDefault는 touch-action(pan-y) 스크롤은 막지 않음 | 100% |
| 2026-07-05 | 그래프 새로고침 버튼 개선 | "눌러도 아무 일 없어 보이던" 새로고침 버튼 — 실제로는 동작했으나 ①피드백 전무 ②유사도 링크는 5분 sessionStorage 캐시 유지 ③Realtime 자동 갱신으로 변화가 없어 고장으로 인식. 개선(범위 ②안): `useGraphData.fetchRawData`에 `bustAnalyzeCache` 옵션 — 수동 reload 시 analyze 캐시 제거 후 재분석(마운트/Realtime 경로는 캐시 유지) · GraphView `handleRefresh` — 스피너(RefreshCw animate-spin + disabled) + 완료/실패 토스트 · 검색 매치 재계산 effect의 1회 가드(searchRestoredRef) 제거 → `[nodes, search]` 의존으로 새로고침 후에도 카운트 최신화. 노드 위치/줌/검색 상태는 유지(리셋은 설정 패널 버튼 소관 — 역할 분리) | 100% |
| 2026-07-05 | 그래프 검색 인덱스 복원 | 카운트 복원(전 항목) 배포 후 후속 — 복귀 시 검색어·총 개수는 살지만 인덱스가 3/11→1/11로 원복. 원인: search만 sessionStorage 저장, searchMatchIdx는 useState(0)이라 리마운트 리셋(복원 effect는 클램프만). 수정: searchMatchIdx도 sessionStorage(weave:graph-search-idx) 저장/복원, 기존 복원 effect 클램프가 범위 보장. 프로덕션 라이브 재현(3/11→복귀→1/11 확인) 후 수정, 배포 후 라이브 검증 통과(3/11→메모 진입→복귀→3/11 유지, 현재 매치 앰버 링 정상) | 100% |
| 2026-07-05 | 그래프 검색 카운트 복원 버그 | 그래프 검색 → 매치 노드 순회 → 메모 진입 → 복귀 시 검색어는 남는데 카운트가 "없음"으로 표시 — search는 sessionStorage(weave:graph-search)로 복원되지만 searchMatches/searchMatchIdx는 리마운트로 초기화되고 재계산 경로가 handleSearch(입력 이벤트)뿐이었음. 수정: GraphView에 `[nodes, search]` 의존 effect 추가 — 노드 로드 시 복원된 검색어의 매치 재계산(카운트·하이라이트 복원), matchIdx는 범위 클램프, 카메라 이동(animateTo)은 하지 않음(보던 위치 유지). tsc 통과 | 100% |
| 2026-07-05 | 모바일 autofill 전수 차단 | 메모 제목에서 삼성 키보드 autofill 바(키/카드/위치) 재노출 — 원인: 직전 수정의 `autoComplete="new-password"`가 크롬 팝업은 막지만 삼성 키보드에 password 힌트를 전달해 Samsung Pass 바를 오히려 소환. 앱의 기존 성공 패턴은 `type="search"`(QuickCapture/PlanForm/FolderPanel/HomeClient 등 이미 적용)였음. 수정: ①MemoEditor 제목 `type="search"`+`autoComplete="off"`로 통일(readOnly 토글 유지) ②AutofillBlocker에 전역 안전망 — text/무타입 input을 type="search"로 일괄 전환(email/url/password 등 제외, 잔여 노출 지점 MemoList 인라인 편집·MemoSidePanel·GraphSettings·EditorToolbar·AIChat 등 자동 커버) ③globals.css에 `input[type=search]` 웹킷 장식(취소 버튼 등) 전역 제거. 규칙: 새 텍스트 input은 type="search" 패턴 사용, new-password 금지 | 100% |
| 2026-07-17 | AI UX 개선 1차 (17파일) | AI 기능 UX 전수 점검 후 1차 개선 — **채팅**: ①서버 에러(429 한도/400 길이) 문구를 클라이언트가 그대로 노출(기존엔 일괄 "다시 시도" 오안내) ②스트리밍 Stop 버튼(AbortController, 부분 응답 유지) ③경량 마크다운 렌더러 `ui/Markdown.tsx` 신규(의존성 0, bold/제목/목록/코드) ④추천 칩 즉시 전송 ⑤4,000자 카운터 ⑥`api/ai/chat`에 이번 주 플랜(월요일 시작)+최근 플랜 컨텍스트 추가(기존엔 플랜 데이터 전무 — "플랜 달성률" 추천 질문에 답 불가) ⑦**RAG**: 질문 embedText→match_memos 상위 4개 메모 본문 500자 주입(캐시 블록과 분리로 prompt cache 히트 유지, fail-open) — **인사이트 정확성**: ⑧갭 분석 마운트 자동 로드를 `cache_only=1`로 분리(기존엔 캐시 미스 시 탭 진입만으로 AI 호출·한도 차감) ⑨회고 리포트 에러 구분(모든 실패가 "데이터 없음"으로 표시되던 것) + JSON 파싱 실패 시 24h 캐시 저장 금지(빈 리포트 하루 고착 방지) + cache_only/force 지원 + 기간 선택 시 캐시 자동 표시 ⑩프로필 재분석 cached 응답 시 "완료" 대신 "24h 이내 결과, N시간 후 가능" 토스트 ⑪관심사 분석을 갭 분석과 동일 패턴 통일(cache_only 자동 로드+force 재분석+캐시 배지) + 두 탭에 분석 범위 문구("최근 메모 20개 기준") — **프라이버시**: ⑫chat/insights/report/analyze-profile 4개 라우트 잠금 메모 제외(`is_locked=false`, 그래프 분석과 규칙 통일) + analyze-profile 메모 상한 300개 — **검색/기타**: ⑬`api/memos/search-semantic` 신규 + useMemoSearch FTS 0건 시 시맨틱 폴백(전체 검색만, 폴더/휴지통 제외) + MemoList 안내 배지 ⑭RelatedMemosPanel 임베딩 대기 폴링(2.5s×3, stale memoId 가드)으로 "분석 안 됐어요" 오탐 해소 + 수동 생성 후 즉시 조회 ⑮`api/ai/usage` 신규(서비스 롤로 api_usage 조회) + 인사이트 탭 헤더에 "오늘 사용량 N/M회"(80% 이상 앰버) — 검증: 클라우드 tsc --noEmit 에러 0 + 변경 파일 ESLint 클린(react-hooks 컴파일러 오탐 3건은 프로젝트 선례대로 사유 명시 disable), null byte 0, 파일 끝 정상. 다음 묶음(중기): 메모→플랜 추출, 에디터 슬래시 AI, 주간 회고 푸시, 퀵캡처 자동 분류, 구조화 출력 전환, 그래프 링크 임베딩화, 피드백 루프. **프로덕션 라이브 검증 통과(2026-07-17 배포 후)**: ①인사이트 헤더 사용량 표시(대화 0/300·분석 1/40·생성 0/40, 탭별 버킷 전환) ②추천 칩 즉시 전송→실제 플랜 데이터로 달성률 67%(3중 2) 답변+미완료 항목 지목+RAG로 24.06.19 메모 본문 인용 ③스트리밍 중 Stop 버튼 표시·마크다운(제목/굵게/불릿/구분선) 정상 렌더 ④갭 분석 캐시 자동 표시+캐시됨 배지+범위 문구 ⑤관심사/회고 탭 마운트 시 `cache_only=1` 요청만 발생(네트워크 확인, AI 호출 0)→분석하기로 정상 생성 ⑥검색 '몸을 단련해야 하는 이유'(FTS 0건)→search-semantic 폴백 200+보라 안내 배지+의미 유사 결과 표시 ⑦관련 메모 패널 즉시 로드(유사도 표시, 오탐 없음) ⑧콘솔 에러 0건. 참고: 사용량 카운터는 탭 전환 시점에 갱신(전송 직후 실시간 아님 — 의도된 동작) | 100% |
| 2026-07-31 | 이미지 후속: placeholder UX + give-up 본문 정리 | 네이버 이미지 수정 때 발견한 구조 이슈 2건 처리 — ①ResizableImageView에 깨진 이미지 placeholder: blob 미발견(src=''+localBlobId, 업로드 미완 원본 유실)·로드 실패(onError) 시 브라우저 기본 깨짐 아이콘 대신 원인별 안내 문구 + '다시 시도'(loadError) + 편집 시 '본문에서 제거'(deleteNode). src 변경 시 에러 리셋(업로드 완료 swap 대응) ②`imageSwap.stripImageNodesInContent` 신규(순수 함수, 단위 테스트: 중첩/최상위 제거·no-match 원본 유지·입력 불변) + flushQueue가 give-up된 localBlobId를 수집해 큐 안 memo-insert/body-update 본문에서 깨진 노드를 서버 저장 전 제거 — blob·큐 삭제 후 본문에 영구 깨진 노드가 남던 경로 차단 ③SyncBootstrap: 이미지 give-up 사용자 토스트(기존엔 console.warn만). 한계: 이미 서버에 저장된 깨진 노드는 자동 정리하지 않음 — placeholder의 '본문에서 제거'로 수동 정리(자동 일괄 정리는 데이터 삭제라 의도적으로 보수적 접근). 검증: tsc 0에러+ESLint 클린+strip 단위 테스트 통과 | 100% |
| 2026-07-31 | 네이버 가져오기 메모 이미지 깨짐 수정 | 사용자 신고(모바일 캡처: 깨진 아이콘+alt)를 프로덕션 라이브 진단으로 원인 확정 — 해당 메모 img src가 phinf.pstatic.net(네이버 CDN) 핫링크였고, `withImgCacheVersion`(2026-07-11 PWA 캐시 우회용 ?cv=)이 **모든** 이미지에 무조건 부착되어 네이버 CDN이 예상 밖 쿼리를 거부한 것. 실측: cv 부착 FAIL/원본 URL 정상(1080px)/no-referrer 무관. 오프라인 큐(localBlobId) 가설은 기각. 저장 데이터 무손상(cv는 렌더 시 부착) → utils.ts에서 hostname .r2.dev일 때만 cv 부착하도록 한정(케이스 7종 검증, MemoCard·ResizableImageView 공통 헬퍼라 동시 해결). 참고: 커스텀 도메인 이전 시 판별에 추가 필요. 별도 발견(후속 후보): 업로드 큐 give-up 시 본문의 image node를 정리하지 않아 src=''+localBlobId 노드가 영구 잔존할 수 있는 구조 + 깨진 이미지 placeholder UX 부재. 커밋은 아래 참조 | 100% |
| 2026-07-30 | 관심사 분석 행동 연결·변화 추적 + 슬래시 제목 줄 분리 | ①관심사 분석 '읽고 끝나는 화면' 개선 — 키워드 칩 클릭 시 `/memo?q=키워드` 이동(MemoList가 URL ?q= 초기 검색어 지원, sessionStorage 복원보다 우선. FTS 미일치 시 기존 시맨틱 폴백이 자동 발동) ②변화 추적 — insights 라우트가 type=interest 생성 시 직전(20시간 이전) retro_reports 스냅샷과 키워드 비교(공백 제거·소문자 정규화, count는 실행별 표현 변동이 커서 등장/사라짐만, 각 8개 상한)해 changes{added,removed,prevAt} 저장, BubbleChart '지난 분석 대비 변화' 섹션(새로 등장 emerald/뜸해진 gray, 칩 클릭 시 관련 메모 검색) ③/제목1~3 슬래시 명령도 applyHeadingBlock(삭제→isolateSelectedLines→setNode)으로 현재 줄만 제목 적용(툴바와 규칙 통일). 검증: tsc 0에러+ESLint 클린(기존 경고 3건만). **주의(세션 노하우)**: device_stage_files로 같은 경로를 재스테이징하면 mount 캐시가 이전 사본을 줄 수 있음 — 고유 경로로 복사 후 스테이징하면 우회됨. 커밋 d872401, acc9342 | 100% |
| 2026-07-30 | 플래너 시간·에디터 제목 버그 수정 (7파일) | ①TimePicker 45/15분이 '00'으로 표시되던 버그 — 분 파싱의 10분 단위 반올림(45→50)이 옵션 목록[00,15,30,45]에 없는 값을 만들어 fallback(options[0]) 표시가 원인. 반올림 제거+입력창이 실제 값 표시 ②시/분 필드를 직접 타이핑 가능한 콤보(입력+드롭다운 quick pick, ↑/↓ 증감, blur/Enter 정규화)로 개편 ③종료 시간 자정 지원 — allowMidnight prop으로 24시 옵션(분 00 고정), PlanFormModal·QuickCaptureModal 적용. dragHelpers/뷰/검증은 이미 1440분 지원이라 픽커만 개방. Google Calendar 동기화는 24:00→익일 00:00 변환 ④에디터 H1~H3가 드래그한 줄 주변까지 적용되던 버그 — Enter 1회=hardBreak라 여러 줄이 한 문단이고 toggleHeading이 블록 전체를 바꾸는 구조가 원인. `lib/tiptap/isolateSelectedLines.ts` 신규: 적용 전 선택 줄 앞뒤 hardBreak 제거+split으로 해당 줄만 독립 문단화 후 선택 복원(실제 prosemirror-model/state 단위 테스트 6케이스 통과, EditorToolbar.applyHeading에 연결. SlashCommand의 setNode heading 경로는 미적용 — 후속 후보) ⑤dev HEAD 빌드 깨짐 수정 — 직전 이미지 커밋에서 EditorToolbar에 필수 onImageUpload prop 추가 후 MemoEditor 호출부 미갱신으로 tsc 실패하던 것을 handleImageUpload 연결로 해결. 검증: tsc 0에러+변경파일 ESLint 클린(콤보 role=combobox+aria-controls 정리). 커밋 08a8208, 2a5e85a. **후속 핫픽스**: 라이브 검증에서 to가 split 지점의 기본 매핑(assoc=1)으로 다음 문단 시작에 붙어 다음 줄까지 H1 적용되는 경계 버그 발견 → from assoc 1/to assoc -1 매핑으로 수정, 단위 테스트에 sameParent 검증 추가 | 100% |
| 2026-07-18 | AI UX 개선 2차 (플래시 수정+임베딩 선별) | ①기존 대화방 진입 시 '무엇이든 물어보세요' 빈 상태가 로딩 동안 스치듯 보이던 플래시 제거 — AIChatLayout에 messagesLoading 상태+말풍선 스켈레톤(기존 방만, 새 방은 즉시 빈 상태), 방 빠른 전환 레이스 가드(selectedIdRef) ②"최근 20개" 개수 확대 대신 **임베딩 기반 선별**로 전환 — `lib/ai/select.ts` 신규: 최근 20개(최근성) + 전체 이력 임베딩 k-means(k≤15, 시간순 균등 초기화로 결정적, 6 iter, cosine)로 주제 클러스터별 중심 최근접 메모를 대표 선발, '(유사 메모 N개 대표)' 클러스터 크기를 빈도 가중치로 프롬프트 전달. 프롬프트는 35개 수준 유지하며 전체 이력 주제 커버(비용·lost-in-the-middle·최근성 희석 회피). 임베딩 <15개 또는 오류 시 recent-only 자동 강등(fail-open). insights 라우트 연결, gap/interest 프롬프트에 최근=지금 관심사/대표=지속 관심사 구분 지침, 응답·24h 캐시에 scope 메타 저장, 갭/관심사 UI 범위 문구 동적화('전체 메모 N개 기준 — 최근 20 + 주제별 대표 15'). 임베딩 풀 fetch 상한 2000개. 검증: tsc 0에러+ESLint 클린+합성 4클러스터(40/30/20/10) 정확 복원·결정성 단위 테스트 통과. 커밋 4c7d694, c645877 | 100% |
| 2026-07-05 | 모바일 제목 autofill 억제 | 메모 에디터 제목 input에서 Chrome Mobile이 카드/주소/비밀번호 autofill 팝업을 띄우던 문제 — 크롬 모바일은 `autocomplete="off"`를 무시하고 heuristic으로 payment/address 팝업 표시(AutofillBlocker의 무조건 'off' 부여로 불가). 방어책 3중: ①`autoComplete="new-password"`(크롬이 '새 password 생성 필드'로 인식 → payment/address 팝업 억제) ②`data-autofill-preset="1"`(AutofillBlocker가 이 속성 있으면 'off'로 덮어쓰지 않고 컴포넌트 preset 존중 — `AutofillBlocker.tsx`에 respect 로직 추가) ③`readOnly` 토글(초기 render 시 readOnly로 heuristic 스캔 대상 제외, onFocus에서 해제). `MemoEditor.tsx`+13/-2, `AutofillBlocker.tsx`+6. dev push (92ae22b) | 100% |
| 2026-07-31 | 관심사 키워드 클릭 검색어 누락 핫픽스 (배포+프로덕션 검증 완료) | 관심사 분석 2단계 키워드 칩 클릭 시 메모 검색으로 이동하는데 client-side 라우팅에서 검색어(q)가 검색창에 반영되지 않던 버그 수정(`5569aa6`). dev push→PR #318 main merge→Vercel 배포. **프로덕션 라이브 검증 통과**: ①'심리학' 키워드 클릭→`/memo?q=심리학`(URL q 파라미터 정상)→검색창 '심리학' 자동 입력→매칭 메모 필터링+본문/위키링크 하이라이트 ②의미 검색 폴백도 확인 — 자연어 '몸을 단련해야 하는 이유'(FTS 0건) 입력 시 `/api/memos/search`(200, 0건)→`/api/memos/search-semantic`(200) 자동 폴백→'단어가 일치하는 메모가 없어 의미가 비슷한 메모를 찾았어요' 보라 배지+의미 유사 메모(클리어씽킹/도파미네이션/뇌과학 계열) 노출 | 100% |
| 2026-08-02 | 로컬 dev 에디터 렌더 불가 수정 (immediatelyRender) | `MemoEditor.useEditor`에 `immediatelyRender: false` 명시 — 미설정 시 `@tiptap/react` v3가 SSR/Next 감지 후 **dev에서만** throw(`getInitialEditor`: 옵션이 `undefined`이고 `isSSR||isNext`이고 `isDev`일 때)해 `/memo/[id]` 진입 시 에디터가 아예 렌더되지 않았음(프로덕션은 정상이라 사용자 영향 없음, 로컬 개발만 차단). 발견 경위: 업로드 give-up 경로를 로컬에서 재현하려다 에디터 진입 불가로 확인. **교훈(재검증 시 필수)**: 수정 후에도 같은 에러가 지속됐는데 원인은 코드가 아니라 **서비스워커 캐시**였음 — dev 서버가 내보내는 청크에는 `immediatelyRender: false`가 이미 있었고(브라우저 밖 `Invoke-WebRequest`로 확인), SW 등록 해제 + `memo-planner-v5` 캐시 삭제 후 정상 렌더(본문 1,215자+이미지 11장). 같은 날 프로덕션에서도 "새 코드가 번들에 없다"고 오판한 원인이 동일한 SW 캐시였음 → **배포·수정 검증 시 SW 캐시를 먼저 의심할 것**. 검증: tsc 0에러, null byte 0, 파일 끝 정상, next build 통과 | 100% |
| 2026-08-02 | Tiptap 중복 확장 경고 정리 | `[tiptap warn]: Duplicate extension names found: ['link','underline']` 제거 — StarterKit v3가 link·underline을 포함하는데 `MemoEditor`가 `Underline`/`Link.configure({openOnClick:false})`를 또 등록해 중복이었음. `StarterKit.configure({ codeBlock:false, link:false, underline:false })`로 StarterKit 쪽을 끄고 옵션 지정본만 남김. 중복 시 스키마는 `Object.fromEntries`라 마지막(옵션 지정본)이 이겼지만 **플러그인은 양쪽 다 등록**되어 StarterKit link의 클릭 핸들러가 함께 붙던 상태였음. 검증: link·underline을 모두 쓰는 메모(`090b2344`)에서 anchor 4개(href 정상)+underline 1개 그대로 렌더 — 마크 유실 없음, 콘솔 경고 0건, tsc 0에러, next build 통과 | 100% |
| 2026-08-02 | 토스트 배선 복구 + 중복 토스트 정리 | **앱 전체의 `toast.*()` 호출 62곳이 전부 무동작이던 것을 복구.** 원인: `ui/Toast.tsx`의 `registerToastCallback`을 아무도 호출하지 않고 `ToastContainer`도 렌더되지 않아 `toastCallback`이 계속 null → `emitToast`가 조용히 무시(repo 전체 `git grep`으로 호출부 0건 확인). 그 결과 백업/복원/내보내기/Calendar 동기화/이미지 업로드 **실패가 사용자에게 전혀 전달되지 않았고**, 직전 PR #320의 give-up 알림도 절반이 죽어 있었음. 조치: `providers/ToastProvider.tsx` 신규(콜백 등록 + 컨테이너 렌더, 동시 최대 4개, 개별 자동 사라짐은 기존 Toast 컴포넌트가 처리) + `(main)/layout.tsx` 마운트. 동시에 **화면이 이미 결과를 보여주는 3곳의 중복 토스트 제거**(Calendar/Drive 연결 해제 → 상태 배지가 바뀜, 잠금 메모 백업 정책 저장 → 선택이 화면에 남음; 형제 함수 `saveRetainCount`는 원래도 토스트 없어 내부 불일치였음) 및 코딩 컨벤션에 토스트 원칙 추가. 발견 경위: give-up 토스트가 3회 재현에도 안 잡혀 추적하다 배선 부재 확인(MutationObserver 자체 검증으로 관측 실패 아님을 확인). 로컬 검증: 그래프 새로고침 토스트 + give-up 토스트("이미지 2장/1장을 업로드하지 못했어요") 3회 정상 표시, 장 수 정확, tsc 0에러, ESLint 클린 | 100% |
| 2026-08-02 | 백업 이미지 포맷 변환(WebP→JPG) + 즉시 실행 버튼 | 업로드 시 이미지가 WebP로 압축돼 R2에 저장되는데 백업이 그대로 Drive에 올려 **백업본이 전부 WebP** → 일반 뷰어에서 안 열리는 문제. `lib/backup/imageFormat.ts` 신규(`convertImageForBackup`/`backupImageKey`/`normalizeBackupImageFormat`) — **WebP만** JPG(q90) 변환, 알파 있으면 그 장만 PNG, jpg/png/gif/svg/mp4/pdf는 원본 유지(재인코딩 시 화질·애니메이션·벡터 손해), 변환 실패 시 원본으로 degrade. **포맷 선택 근거(실측 11장)**: JPG 전체 0.92배·평균 109ms vs PNG 3.46배·276ms — R2 원본이 이미 손실 압축이라 PNG 무손실 재인코딩은 화질 이득 0에 용량만 폭증(최대 5.1배 관측), 표본 알파 채널 0/10. 실데이터 구성도 확인: 본문 원본 149개 = jpg 81 · **webp 62** · png 6. **⚠️ 증분 판정을 파일명 전체→확장자 뗀 uuid로 수정** — 확장자가 바뀌면 기존 백업본과 이름이 달라져 매 주기 전량 재업로드될 뻔했음(첫 회만 변환 재업로드, 이후 정상 skip). `api/backup/images` 신규(즉시 실행, deadline 240s 후 `done:false`+`remaining` 반환 → 클라이언트가 완료까지 자동 재호출, 최대 20라운드) + 설정에 포맷 3버튼·'이미지 지금 백업' 버튼. `backupImageFormat` 설정 추가(기본 jpg). 기존 Drive의 webp 백업본은 **삭제하지 않고 그대로 둠**(사용자 결정 — r2-gc 오판 삭제 사고 이력상 백업 삭제 코드를 새로 만들지 않는 쪽이 안전, 중복 약 60MB는 감수). tsc 0에러+ESLint 클린+로컬 UI 렌더 확인 | 100% |
| 2026-08-02 | 🚨 잠금 메모 해제 불가 버그 수정 | **새로고침 후에는 올바른 비밀번호로도 잠금 해제가 영구 불가**했던 치명 버그. 원인: 해제는 암호문(`locked_content`)을 복호화하는데 **목록 쿼리 `LIST_COLS`에 그 컬럼이 없어**(성능 위해 본문 제외) `toMemo`가 `lockedContent: null`을 만들고, `MemoCard.handleUnlock`이 `memo.lockedContent!`(non-null 단언으로 타입 검사도 통과)를 그대로 넘겨 **복호화 함수가 null을 받아 실패** → UI엔 "비밀번호가 올바르지 않습니다"로 표시. 잠근 **직후**엔 `lockMemo`가 캐시에 `lockedContent: encrypted`를 심어둬 해제가 되지만, 새로고침하면 목록 재페치로 null이 덮여 그때부터 영구 실패(그래서 그동안 발견되지 않음). **데이터 유실은 없음** — 암호문은 DB에 온전. 수정: `unlockMemo(id, password)`로 시그니처 변경하고 **해제 시점에 해당 메모만 단건 조회**해 암호문 획득(목록은 계속 경량 유지, 암호문은 필요할 때만 전송). 호출부 3곳(MemoCard/MemoList/MemoListParts) 타입 동기화. 검증: 임시 메모 생성→잠금→**새로고침**(버그 재현 조건)→해제 성공, 마커 문장 원문 복원 확인, tsc 0에러+next build 통과 | 100% |
| 2026-08-02 | r2-gc 잔여 오판 경로 3종 차단 (예방) | 2026-07-05 사고 재발 방지 가드를 재점검하다 **가드 ③(memo_id 연결 파일 보존)이 사실상 무효**임을 발견 — `uploaded_files.memo_id`를 채우는 코드가 `restore/google-drive` 한 곳뿐이고 정상 업로드 경로(`/api/upload`)는 넣지 않아 **실데이터 18행 전부 memo_id=null**(발동 이력 0회). 잠금 메모는 content가 암호화라 URL 스캔이 불가한데 이를 대신할 판정 수단이 비어 있던 셈(현재 활성 잠금 메모 0개라 잠복 상태였음). 조치 3종: **④버전 이력 스캔 추가** — `memo_versions`도 URL 수집 대상에 포함(본문에서 지웠지만 이전 버전에만 남은 이미지를 orphan 오판 → 나중에 버전 복원해도 이미지가 이미 삭제된 상태가 되던 경로 차단). memo_id 50개씩 chunk + 200행 페이지네이션, 페치 실패 시 해당 사용자 GC 스킵(fail-safe) **⑤잠금 메모 fail-safe** — 활성 잠금 메모가 1개라도 있으면 memo_id 없는 파일은 "참조 없음"을 증명할 수 없으므로 무조건 보존 **⑥변형 URL도 참조로 인정** — 본문 image node의 src가 md_/thumb_ 변형인 경우가 있어 원본 URL만 비교하면 살아있는 이미지를 orphan 오판하고 삭제 시 변형까지 함께 지움(현재 데이터 0건이나 코드 경로는 열려 있었음). 부수: 파일마다 전체 본문을 `JSON.stringify`로 재순회하던 O(files×bodies) 판정을 **URL 집합 1회 구축**으로 교체(버전 1,047행까지 스캔해야 해서 비용 차이 큼). 검증: tsc 0에러+ESLint 클린, 프로덕션 DB 대상 dryRun `checked:15 deleted:0 kept:15 errorCount:0`(오판 삭제 0, 버전 1,047행 스캔이 에러 없이 완주해 ④ 경로 실행 확인). **⑤ 실전 검증 완료(같은 날 후속)**: 사용자가 메모 1개(`26.05.16_엔카…`)를 실제로 잠근 뒤 A/B 대조 — 잠금 상태 `keptBy:{lockFailsafe:15, referenced:0}` vs 잠금 없음 가정(코드로 재현) `keptBy:{lockFailsafe:0, referenced:15}`로 **판정 경로가 완전히 전환됨을 확인**(양쪽 다 deleted:0). 잠근 메모는 `content=null`·`content_text=''`·버전 이력 0개라 URL이 어디에서도 안 잡히는 상태 = 가드 ⑤가 없었으면 오판 삭제될 정확한 케이스였음. 함께 **보존 사유 계측 `keptBy{memoLink,lockFailsafe,referenced}`를 응답에 추가** — "가드는 있는데 발동한 적 없음"을 크론 로그만으로 조기 발견하기 위함(이번 문제의 재발 방지). 한계: ⑤ 발동 시(메모를 잠그기 시작하면) memo_id가 null인 기존 파일은 전부 보존되어 GC가 사실상 멈춤 — 스토리지 5.8MB/500MB라 감수 가능, 근본 해결은 업로드 시 memo_id 기록(후속 후보) | 100% |
| 2026-08-04 | 플래너 시간 드롭다운 선택이 롤백되던 버그 수정 (배포+프로덕션 검증 완료) | **TimePicker 드롭다운에서 시/분을 골라도 값이 원래대로 되돌아가던 버그.** 원인: 직접 입력 콤보로 개편(2026-07-30)하면서 `onFocus`가 현재 값을 대기 텍스트(`text`)로 채우게 됐는데, 옵션 클릭 핸들러가 `onCommit(선택값)` 직후 **`inputRef.current.blur()`를 직접 호출**했다. `blur()`는 `onBlur`→`commit(text)`를 **동기적으로** 실행하고, 그 핸들러 클로저의 `text`는 바로 앞줄 `setText(null)`이 아직 반영되지 않은 **직전 렌더의 옛 값**("09" 등)이라 방금 고른 값을 같은 배치에서 덮어썼다(마지막 `onChange`가 승리). 드롭다운은 포커스 상태에서만 열리므로 `text`가 항상 채워져 있어 시·분 모두 100% 재현. 수정: ①대기 텍스트를 `textRef`로 미러링(`setPending`)해 `commit()`이 항상 최신값을 읽도록 ②옵션 선택을 `mousedown`→`click`으로 옮기고 mousedown은 `preventDefault()`만 수행해 **포커스를 유지=blur 자체가 발생하지 않게**(`inputRef.blur()` 호출 제거) ③↑/↓ 증감도 `setPending(null)`을 커밋보다 먼저. **함께 처리한 2건**: ④**Escape가 모달을 통째로 닫던 문제** — `Modal`의 Escape 핸들러가 **capture 단계**라 드롭다운의 bubble 핸들러보다 먼저 실행돼 `stopPropagation`+닫기를 해버렸음(드롭다운만 닫으려다 플랜 폼이 사라짐). `Modal`이 `[data-escape-layer]` 요소 존재 시 Escape를 넘기도록 가드 추가 + TimePicker 패널에 표식 부여(다른 겹침 레이어도 이 속성만 달면 동일 보호) ⑤**CI Lint red 해소** — `WeekView.tsx`의 `lockScrollForRangeSelect`가 컴포넌트 본문 안에서 `document.body.style`을 수정해 `react-hooks/immutability` 에러(플러그인 업데이트로 신규 발생, 이번 변경과 무관하게 dev 전체 PR이 red였음). disable 주석 대신 **모듈 스코프 함수로 이동**(해제 함수를 반환 → `acquireRangeScrollLock`/`releaseRangeScrollLock` 래퍼가 ref 관리)해 규칙 대상에서 원천 제외. 검증: verify-changes.sh(null byte 0/파일 끝 정상/tsc 0에러)+ESLint 클린+next build 통과. **프로덕션 라이브 검증 통과(PR #328 머지 후, SW 캐시 삭제 후 테스트)**: 시 09→03 유지(소요 7시간 갱신)·분 00→45 유지(6시간 15분)·타이핑 "18"+Enter(14시간 15분)·↑2회 03→05·종료 24시 선택 시 24:00+분 필드 비활성·드롭다운 내부 스크롤 정상·콘솔 에러 0건 | 100% |
| 2026-08-07 | 4~7월 과거 플랜이 안 보이던 버그 배포 (프로덕션 검증 완료) | dev에만 있던 e9756cc(initialData→placeholderData)를 main 머지·배포(PR #329). **데이터 소실 아님** — Supabase 직접 조회로 4~7월 플랜 56개(완료 53개, 월별 4월 6·5월 13·6월 19·7월 18) 온전 확인. 원인은 LS 캐시를 모든 범위 쿼리 키의 initialData + 최신 ts로 넘겨 과거 달 범위가 staleTime(5분) 안에서 항상 신선 판정 → 서버 fetch 영구 생략(도입 7c96cfc, 2026-07-04). **프로덕션 라이브 검증 통과**: SW 해제+memo-planner-v5 캐시 삭제 후 월 뷰 4·5·6·7월 이동 시 완료 플랜 전부 표시(취소선 유지) | 100% |
| 2026-08-07 | 월 뷰 범위 플랜 침묵 누락 수정 | 7/23~26 나고야 여행(범위 플랜)이 월 뷰 19~25일 주에서 사라지고 26일 칸에만 보이던 문제. 원인: `getWeekRangePlans`가 `overlapping.slice(0, MAX_RANGE_BARS)`로 **겹치는 플랜 개수**를 먼저 잘랐음 — 해당 주는 4개가 걸치지만 슬롯 재사용(7/13~19와 7/23~26은 서로 안 겹침)으로 실제 필요한 줄은 2줄뿐이라, 자리가 남는데도 유입 순서상 4번째라는 이유만으로 통째 누락(정렬이 없어 어느 것이 잘릴지도 임의적). 수정: ①상한을 개수→**차지하는 줄 수**로 재정의(슬롯 할당 후 `slot >= MAX_RANGE_BARS`만 제외) ②greedy 슬롯 할당의 전제인 시작일 순 정렬 추가(동률은 id 안정 정렬) ③그래도 숨겨진 게 있으면 주 우측에 `+N` 배지(침묵 누락 방지) | 100% |

---

## DB 추가 작업 (Supabase에서 직접 실행 필요)

```sql
-- wiki_links 컬럼 추가 (그래프 뷰 필요)
ALTER TABLE memos ADD COLUMN IF NOT EXISTS wiki_links text[] DEFAULT '{}';

-- 업로드 파일 관리 테이블 (R2 연동)
CREATE TABLE IF NOT EXISTS uploaded_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  memo_id uuid REFERENCES memos(id) ON DELETE SET NULL,
  r2_key text NOT NULL,
  public_url text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  original_size integer NOT NULL,
  compressed_size integer NOT NULL,
  saved_percent integer NOT NULL,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE uploaded_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "files: 본인만 접근" ON uploaded_files FOR ALL USING (auth.uid() = user_id);
CREATE INDEX idx_uploaded_files_user ON uploaded_files(user_id);

-- AI 2트랙 (supabase/chat_rooms_profile.sql 전체 실행)
-- chat_rooms, chat_messages, user_profiles, profile_history 테이블
-- 파일 위치: supabase/chat_rooms_profile.sql

-- RFC 5545 RRULE 컬럼 (#8 반복 옵션 확장)
ALTER TABLE plans ADD COLUMN IF NOT EXISTS rrule_str text;
-- 기존 repeat_type/repeat_end_date는 그대로 유지 (legacy fallback)

-- Web Push (#6-B — 백그라운드 알림)
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, endpoint)
);
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "push_subs: 본인만" ON push_subscriptions FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_push_subs_user ON push_subscriptions(user_id);

CREATE TABLE IF NOT EXISTS plan_notifications_sent (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  plan_id uuid NOT NULL,
  plan_date date NOT NULL,
  sent_at timestamptz DEFAULT now(),
  UNIQUE(plan_id, plan_date)
);
ALTER TABLE plan_notifications_sent ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notif_sent: 본인만" ON plan_notifications_sent FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_notif_sent_lookup ON plan_notifications_sent(user_id, plan_date);

-- AI rate limiting (supabase/migrations/0016_api_rate_limit.sql 전체 실행 필요)
-- api_usage 테이블 + increment_api_usage(p_bucket, p_limit) SECURITY DEFINER RPC
-- 미실행 시 rate limit은 fail-open (허용 + 콘솔 로그)으로 동작
-- RATE_LIMITS(lib/security/rateLimit.ts): ai-chat 300 / ai-insights 40 / ai-report 40 /
--   ai-analyze-profile 30 / ai-profile-insight 60 / ai-source-note 20 (버킷명은 자유 텍스트)

-- 그래프 유사도 링크 (supabase/migrations/0025_graph_similarity_links.sql — 2026-11-14 운영 적용 완료)
-- public.graph_similarity_links(p_k int=5, p_min_sim float=0.5) → (source, target, similarity) — 임베딩 상호 최근접, auth.uid() 범위, authenticated만 실행

-- 하루 마감 기록 (supabase/migrations/0024_plan_day_closes.sql — 2026-11-07 운영 적용 완료)
-- plan_day_closes(user_id → auth.users CASCADE, day date, journaled bool, created_at) PK(user_id, day), RLS 본인만

-- 플랜 위키 칩 (supabase/migrations/0023_plan_wiki_links.sql — 2026-11-07 운영 적용 완료)
-- plans.wiki_links / plan_templates.wiki_links text[] not null default '{}' (추가만, 기존 행 빈 배열·기존 클라이언트 영향 없음)

-- 리텐션 측정 (supabase/migrations/0022_retention_tracking.sql — 2026-10-18 운영 적용 완료)
-- analytics 스키마(PostgREST 비노출, service_role만 조회): user_activity_daily(user_id, day[KST], opens·memos_created·
--   memos_edited·plans_created·source_notes·ai_messages) / user_milestones(first_memo·first_wiki_link·first_plan·
--   first_source_note·drive_connected) / internal_users(메인 계정) — auth.users CASCADE
-- 쓰기: memos·plans·memo_sources(position=0)·chat_messages/ai_chats(role=user)·user_integrations(google_drive) AFTER 트리거 zz_analytics_*
--   (bump/mark·트리거 함수 모두 예외 삼킴 — 측정 실패가 저장을 막지 않음, SECURITY DEFINER)
-- 열기: public.track_open() RPC (authenticated만 실행, anon 거부)
-- 조회 뷰: v_users(내부 계정·+weavetest 제외) / v_weekly_retention / v_activation / v_daily_active / v_first_week_behavior

-- 소스 파일 (supabase/migrations/0017_source_files.sql — 적용 완료)
-- uploaded_files.is_source/image_width/image_height/page_count + memo_sources(memo_id, file_id, user_id, position, RLS)

-- 소스 세트 분석 캐시 (supabase/migrations/0018_source_analyses.sql — 2026-09-24 프로덕션 적용 완료)
CREATE TABLE IF NOT EXISTS source_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_key text NOT NULL,          -- sha256(kind + ':' + 순서대로 이어붙인 content_hash들) — 순서가 바뀌면 다른 세트
  kind text NOT NULL CHECK (kind IN ('pdf', 'images')),
  file_ids uuid[] NOT NULL,          -- 순서 보존
  analysis jsonb NOT NULL,           -- { result, related, meta, extracted? }
  usage jsonb,                       -- { calls: [토큰], costUsd, crops }
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, source_key)
);
-- RLS: "source_analyses: 본인만" (auth.uid() = user_id)

-- Postgres FTS (#9 — 메모 서버 검색)
ALTER TABLE memos ADD COLUMN IF NOT EXISTS search_vec tsvector;

CREATE OR REPLACE FUNCTION memos_search_vec_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vec :=
    setweight(to_tsvector('simple', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(NEW.content_text, '')), 'B') ||
    setweight(to_tsvector('simple', array_to_string(coalesce(NEW.tags, '{}'), ' ')), 'A') ||
    setweight(to_tsvector('simple', array_to_string(coalesce(NEW.wiki_links, '{}'), ' ')), 'A');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER memos_search_vec_trg
BEFORE INSERT OR UPDATE OF title, content_text, tags, wiki_links ON memos
FOR EACH ROW EXECUTE FUNCTION memos_search_vec_update();

CREATE INDEX IF NOT EXISTS idx_memos_search_vec ON memos USING gin(search_vec);

-- 기존 데이터 backfill (트리거 발화)
UPDATE memos SET title = title;
```

---

## 배포 전 필수 체크리스트 (재발 방지)

Vercel 빌드 실패는 대부분 다음 두 가지 손상 패턴이다. dev push 전에 **반드시** 확인:

### 1. 파일 null byte 검사 (CSS 손상 = 빌드 실패)
```bash
# 모든 추적 파일에서 null byte 검출 — 발견 시 즉시 fix
git ls-files | xargs -I{} sh -c 'grep -lq $"\x00" "{}" 2>/dev/null && echo "NULL: {}"'

# 또는 globals.css만 빠르게
python -c "print('nulls:', open('src/app/globals.css','rb').read().count(b'\x00'))"
```
- 발견 시 `python -c "import sys; sys.stdout.buffer.write(open('FILE','rb').read().replace(b'\x00',b''))" > FILE.clean && mv FILE.clean FILE`
- 가장 자주 손상되는 파일: `src/app/globals.css`, `src/components/memo/MemoEditor.tsx`, `EditorToolbar.tsx`, `MemoList.tsx`, `ResizableImageView.tsx`

### 2. 파일 끝 잘림 검사
```bash
# CSS는 닫는 } 가 있어야 정상
tail -3 src/app/globals.css
# tsx는 마지막에 } 또는 ) 또는 ;로 끝나야 정상
for f in $(git ls-files '*.tsx'); do
  tail -1 "$f" | grep -qE '[}\)\;]\s*$' || echo "TRUNCATED: $f"
done
```

### 3. tsc + next build 둘 다 검증
- `npx tsc --noEmit` 통과 = 타입만 OK (필요조건)
- `npm run build` 통과 = 진짜 빌드 OK (충분조건)
- tsc만 보고 push하면 CSS·SSR·Server Component 에러를 놓침

### 4. CSS modern feature는 보수적으로
- `:has()` 셀렉터는 Vercel CSS 파이프라인(lightningcss 등 환경에 따라)에서 빌드 실패 가능 → JS 레벨로 처리하거나 fallback 클래스로 대체

### 5. 큰 파일 편집 시 손상 방지 패턴
500줄 이상 파일을 수정할 때는 **반드시** python 스크립트로:
```python
import subprocess
base = subprocess.run(['git','show','HEAD:PATH'], capture_output=True, text=True).stdout
new = base.replace(OLD, NEW)
assert '\x00' not in new
with open('PATH','wb') as f: f.write(new.encode('utf-8'))
```
Edit/Write 도구로 큰 파일(MemoEditor·EditorToolbar·MemoList·globals.css)을 직접 수정하면 끝부분이 잘리거나 null byte가 섞이는 패턴이 반복됨.

### 6. 편집 후 자동 검증 스크립트 (truncation 방지)

Edit/Write/sed 등으로 파일을 수정한 뒤에는 **반드시** 검증 스크립트를 돌린다. 실제로 `usePlanner.ts`가 함수 중간에서 잘려 EOF가 되는 truncation이 재발한 적이 있음(2026-06-28).

```bash
# 변경된 모든 파일 자동 검증 (null byte / 파일 끝 정상성 / 큰 deletion 경고 / tsc)
bash scripts/verify-changes.sh

# 특정 파일만
bash scripts/verify-changes.sh src/lib/sync/withQueue.ts src/hooks/useMemos.ts
```

검사 4단계:
1. **null byte 0개** — CSS/TSX 손상의 주원인
2. **파일 끝 정상성** — TS는 `}`/`)`/`;`/`]`, CSS는 `}`, JSON은 `}`/`]`로 끝나야 함 (아니면 truncation 의심)
3. **HEAD 대비 큰 deletion(-50L+) 경고** — 의도치 않은 잘림 탐지
4. **tsc --noEmit** 통과

> Edit/Write 도구의 구조적 한계: 큰 파일을 직접 수정하면 끝부분 잘림·null byte 혼입이 반복되므로, 도구로 편집했더라도 이 스크립트로 한 번 더 확인한 뒤 commit/push 한다. 손상 발견 시 `git show HEAD:PATH` 원본에서 잘린 부분을 복원.

---

## Git 전략

### 레포지토리
- **GitHub 주소**: https://github.com/sgon0101/memo-planner
- **기본 브랜치**: `main` (배포 브랜치) / `dev` (개발 브랜치)

### 브랜치 규칙

| 브랜치 | 용도 | push 규칙 |
|---|---|---|
| `main` | Vercel 자동 배포 연결 | PR merge만 허용, 직접 push 금지 |
| `dev` | 기본 개발 작업 브랜치 | 자유롭게 push 가능 |
| `feat/기능명` | 신규 기능 개발 | dev로 PR 후 merge |
| `fix/버그명` | 버그 수정 | dev로 PR 후 merge |

### 커밋 메시지 형식

```
타입: 작업 내용 (한국어 가능)

예시:
feat: 메모 에디터 Tiptap 기본 세팅
fix: 폴더 색상 저장 안 되는 버그 수정
chore: Supabase 환경 변수 설정
docs: CLAUDE.md GAP 분석 섹션 추가
style: 메모 카드 레이아웃 미세 조정
refactor: 메모 CRUD 훅 zustand로 이관
```

| 타입 | 사용 상황 |
|---|---|
| `feat` | 새로운 기능 추가 |
| `fix` | 버그 수정 |
| `chore` | 설정, 패키지, 환경 변수 등 |
| `docs` | 문서 작업 (CLAUDE.md 포함) |
| `style` | UI/스타일 수정 (기능 변경 없음) |
| `refactor` | 리팩터링 (기능 동일, 코드 개선) |

### 초기 GitHub 연결 순서

```bash
# 1. 로컬 git 초기화
cd memo-planner
git init
git add .
git commit -m "chore: 프로젝트 초기 설정 및 CLAUDE.md 생성"

# 2. GitHub 레포와 연결 (레포 먼저 생성 필요)
git remote add origin https://github.com/[내 아이디]/memo-planner.git
git branch -M main
git push -u origin main

# 3. dev 브랜치 생성 후 이동 (이후 모든 작업은 dev에서)
git checkout -b dev
git push -u origin dev
```

### Vercel 자동 배포 연결

```
vercel.com → New Project
→ Import from GitHub → memo-planner 선택
→ 환경 변수 입력 (.env.local 내용 그대로)
→ Deploy
```

- `main` 브랜치에 merge될 때마다 Vercel이 자동으로 빌드·배포
- `dev` 브랜치는 Vercel Preview URL로 미리보기 가능

### Claude Code 작업 시 Git 원칙

1. 각 개발 단계 시작 시 `feat/단계명` 브랜치 생성
2. 단계 완료 + GAP 충족률 99% 이상 확인 후 `dev`로 merge
3. 기능 묶음이 완성되면 `dev` → `main` PR 생성 후 배포
4. 커밋은 작업 단위로 자주 — 한 커밋에 너무 많은 변경 금지

---

## 참고 레퍼런스

| 참고 대상 | 참고할 부분 |
|---|---|
| Notion | 블록 에디터, 폴더 구조 |
| Craft | 카드형 메모, 깔끔한 UI |
| Sunsama | 플래너 UX, 일일 브리핑 |
| Obsidian | 마인드맵, 태그 시스템 |
| Reflect | AI 메모 연결 추천 |
