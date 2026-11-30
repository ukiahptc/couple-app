-- 캘린더 일정에 장소 칸 추가
-- Supabase > SQL Editor 에 전체를 붙여 넣고 Run 을 한 번 누른다.

alter table public.events add column if not exists place text check (place is null or char_length(place) <= 80);
