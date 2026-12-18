-- ============================================================================
-- 멀티뷰 구성 저장과 즐겨찾기 기기 간 동기화 (#33)
-- Supabase SQL 에디터에 그대로 붙여 실행한다. 0002_notifications.sql 이후에 실행.
--
-- 설계 요약:
--  - 로그인 사용자(profiles.user_id = SOOP 아이디)마다 구성과 즐겨찾기를 둔다.
--  - 연동 해제로 프로필을 지우면 FK cascade 로 함께 지워진다.
--  - 구성의 codec 은 멀티뷰 주소의 쿼리(v·o·l) 그대로라 공유 링크와 같은 형식이다.
--  - 개수 상한(구성 20개, 즐겨찾기 50명)은 앱이 지킨다.
--  - RLS는 0001과 같이 "활성 + 정책 0개"로 잠근다(service_role만 접근).
-- ============================================================================

create table public.multiview_presets (
  id         uuid primary key default gen_random_uuid(),
  user_id    text not null references public.profiles(user_id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 30),
  codec      text not null check (char_length(codec) between 1 and 500),
  created_at timestamptz not null default now()
);
create index multiview_presets_user_idx on public.multiview_presets (user_id, created_at);

create table public.favorites (
  user_id    text not null references public.profiles(user_id) on delete cascade,
  bj_id      text not null,                -- 소문자
  bj_nick    text not null,                -- 담을 때의 닉. 꺼진 BJ는 닉을 알 길이 없다
  created_at timestamptz not null default now(),
  primary key (user_id, bj_id)
);

alter table public.multiview_presets enable row level security;
alter table public.favorites         enable row level security;
