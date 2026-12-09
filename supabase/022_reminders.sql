-- 정해진 시간 알림: 매일 아침 9시(큐티), 낮 12시(오늘의 질문), 저녁 9시(감사 쪽지)
-- DB의 예약 작업이 서버 함수 remind 를 부르고, 함수가 아직 안 한 사람에게만 알림을 보낸다.
-- 먼저 Edge Functions 에 remind 함수(supabase/functions/remind/index.ts)를 'Verify JWT' 를 끄고 올린 뒤,
-- Supabase > SQL Editor 에 전체를 붙여 넣고 Run 을 한 번 누른다.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 예약 작업과 서버 함수만 아는 열쇠. 앱(로그인한 사람)은 읽을 수 없다.
create table if not exists public.cron_keys (name text primary key, value text not null);
alter table public.cron_keys enable row level security;
revoke all on public.cron_keys from anon, authenticated;
grant select on public.cron_keys to service_role;
insert into public.cron_keys (name, value) values ('remind', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
  on conflict (name) do nothing;

-- 서버 함수가 '오늘 했는지'를 읽을 수 있게 한다
grant select on public.qt_shares, public.qt_answers, public.thanks to service_role;

-- 예약 (시간은 UTC 로 적는다. 한국 시간 = UTC + 9시간)
select cron.unschedule(jobname) from cron.job where jobname in ('remind-qt', 'remind-ask', 'remind-thanks');
select cron.schedule(j.name, j.at, format($f$
  select net.http_post(
    url := 'https://gvmuxlhisqnaplzxmfhe.supabase.co/functions/v1/remind',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', (select value from public.cron_keys where name = 'remind')),
    body := jsonb_build_object('kind', %L)
  );$f$, j.kind))
from (values
  ('remind-qt',     '0 0 * * *',  'qt'),      -- 한국 시간 오전 9시
  ('remind-ask',    '0 3 * * *',  'ask'),     -- 한국 시간 낮 12시
  ('remind-thanks', '0 12 * * *', 'thanks')   -- 한국 시간 저녁 9시
) as j(name, at, kind);
