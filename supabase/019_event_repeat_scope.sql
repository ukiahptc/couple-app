-- 반복 일정을 '이 날짜만 / 이 일정과 그 뒤 / 전체'로 나눠 고치고 지우기 위한 칸
-- (이미 적용되어 있음. 새로 DB 를 만들 때만 Supabase > SQL Editor 에서 실행한다.)

alter table public.events add column if not exists repeat_until date;                       -- 반복이 끝나는 날 (비어 있으면 계속)
alter table public.events add column if not exists skip_dates date[] not null default '{}'; -- 반복에서 뺀 날짜들
