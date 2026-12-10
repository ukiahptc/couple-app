-- 큐티: 제목, 해설, 에세이 칸을 더하고 글 길이 한도를 늘린다 (본문·해설·에세이 각 20000자)
alter table public.qt_plans
  add column title text not null default '' check (char_length(title) <= 80),
  add column commentary text not null default '' check (char_length(commentary) <= 20000),
  add column essay text not null default '' check (char_length(essay) <= 20000);
alter table public.qt_plans drop constraint qt_plans_body_check;
alter table public.qt_plans add constraint qt_plans_body_check check (char_length(body) <= 20000);
