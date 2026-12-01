-- 앱 이름: 둘이 정한 앱 이름을 커플 정보에 저장한다 (비어 있으면 기본 이름 '우리')
-- Supabase > SQL Editor 에 전체를 붙여 넣고 Run 을 한 번 누른다. 여러 번 실행해도 안전하다.
alter table public.couples add column if not exists app_name text
  check (app_name is null or char_length(app_name) between 1 and 12);
grant update (app_name) on public.couples to authenticated;
