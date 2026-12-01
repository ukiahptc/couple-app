-- 휴대폰 알림이 안 가던 문제 고치기
-- 알림을 보내는 서버 함수(notify)가 커플 정보와 기기 주소를 읽을 권한이 없어서 매번 실패하고 있었다.
-- Supabase > SQL Editor 에 전체를 붙여 넣고 Run 을 한 번 누른다.

grant select on public.members to service_role;
grant select, delete on public.push_subscriptions to service_role;
