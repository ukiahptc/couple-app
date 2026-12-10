-- 큐티 본문: 날짜마다 미리 넣어 두는 본문 (하루에 하나, 둘이 함께 본다)
create table public.qt_plans (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples(id) on delete cascade,
  plan_date date not null,
  book smallint check (book between 1 and 66),
  passage text not null default '' check (char_length(passage) <= 60),
  body text not null default '' check (char_length(body) <= 5000),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (couple_id, plan_date)
);
alter table public.qt_plans enable row level security;
create policy "우리 커플 큐티 본문" on public.qt_plans for all to authenticated
  using (couple_id = public.my_couple_id()) with check (couple_id = public.my_couple_id());
grant select, insert, update, delete on public.qt_plans to authenticated;
grant select on public.qt_plans to service_role;
