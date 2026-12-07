-- 할 일(To-Do): 둘이 함께 또는 각자 맡는 할 일과, 날짜별 완료 기록
-- Supabase > SQL Editor 에 전체를 붙여 넣고 Run 을 한 번 누른다.

create table public.todos (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples(id) on delete cascade,
  owner_id uuid references auth.users(id) on delete set null,   -- 누구 할 일인지. 비어 있으면 '둘 다'
  title text not null check (char_length(title) between 1 and 60),
  category text not null default '기타' check (char_length(category) between 1 and 12),
  repeat_rule text not null default 'daily' check (repeat_rule in ('none', 'daily', 'weekly', 'monthly')),
  weekdays smallint[] not null default '{}',                     -- 매주일 때 요일(0=일 … 6=토)
  start_date date not null default current_date,
  end_date date,                                                -- 비어 있으면 끝나는 날 없음
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date)
);
create index todos_couple on public.todos (couple_id);
alter table public.todos enable row level security;
create policy "우리 커플 할 일" on public.todos for all to authenticated
  using (couple_id = public.my_couple_id()) with check (couple_id = public.my_couple_id());
grant select, insert, update, delete on public.todos to authenticated;

create table public.todo_done (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples(id) on delete cascade,
  todo_id uuid not null references public.todos(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  done_date date not null,
  created_at timestamptz not null default now(),
  unique (todo_id, user_id, done_date)
);
create index todo_done_couple on public.todo_done (couple_id, done_date);
alter table public.todo_done enable row level security;
create policy "완료 기록 읽기" on public.todo_done for select to authenticated using (couple_id = public.my_couple_id());
create policy "내 완료 기록 쓰기" on public.todo_done for insert to authenticated with check (couple_id = public.my_couple_id() and user_id = auth.uid());
create policy "내 완료 기록 지우기" on public.todo_done for delete to authenticated using (couple_id = public.my_couple_id() and user_id = auth.uid());
grant select, insert, delete on public.todo_done to authenticated;
