-- 100일 버킷리스트: 둘이 하고 싶은 일을 적고, 이루면 날짜·소감·사진을 남긴다
create table public.bucket_items (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null default public.my_couple_id() references public.couples(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  category text not null default '' check (char_length(category) <= 12),
  due_date date,
  done_date date,
  done_note text not null default '' check (char_length(done_note) <= 500),
  photos text[] not null default '{}',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index bucket_items_couple on public.bucket_items (couple_id, created_at desc);
alter table public.bucket_items enable row level security;
create policy "우리 커플 버킷리스트" on public.bucket_items for all to authenticated
  using (couple_id = public.my_couple_id()) with check (couple_id = public.my_couple_id());
grant select, insert, update, delete on public.bucket_items to authenticated;
