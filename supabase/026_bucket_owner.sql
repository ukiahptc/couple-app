-- 버킷리스트: 누구의 것인지 (비어 있으면 우리 같이, 있으면 그 사람의 것)
alter table public.bucket_items add column owner_id uuid references auth.users(id) on delete set null;
