// 정해진 시간 알림: 매일 아침 9시(큐티), 낮 12시(오늘의 질문), 저녁 9시(감사 쪽지)에 아직 안 한 사람에게만 묻는다.
// DB의 예약 작업(pg_cron, supabase/022_reminders.sql)이 이 함수를 부른다. 사람이 부르는 함수가 아니라서
// 로그인 토큰 대신 DB에만 있는 열쇠(cron_keys 표)를 머리글 x-cron-key 로 받아 확인한다. (JWT 확인은 끈다)
// 필요한 비밀 값(Edge Functions > Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (notify 와 같다)
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

// table: 했는지 확인할 표, who: 누가 했는지 적힌 칸, day: 날짜 칸, url: 알림을 누르면 열릴 화면
// body: 기본 문구, partner: 상대방이 먼저 했을 때 문구
const KINDS: Record<string, { table: string; who: string; day: string; url: string; title: string; body: string; partner: (n: string) => string }> = {
  qt: {
    table: 'qt_shares', who: 'author_id', day: 'share_date', url: '#/qt',
    title: '오늘 큐티 했나요?', body: '말씀 앞에 잠깐 머물고, 나눔도 남겨 보세요',
    partner: n => `${n} 님은 오늘 나눔을 올렸어요. 읽어 보고 나도 남겨 볼까요?`,
  },
  ask: {
    table: 'qt_answers', who: 'user_id', day: 'q_date', url: '#/ask',
    title: '오늘의 질문에 답했나요?', body: '답을 쓰면 서로의 답이 열려요',
    partner: n => `${n} 님은 벌써 답했어요. 답을 쓰면 서로의 답이 열려요`,
  },
  thanks: {
    table: 'thanks', who: 'user_id', day: 'thank_date', url: '#/thanks',
    title: '오늘 감사한 일은 뭐였나요?', body: '감사 쪽지 한 장으로 하루를 마무리해요',
    partner: n => `${n} 님은 오늘 쪽지를 넣었어요. 나도 한 장 넣어 볼까요?`,
  },
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // 예약 작업이 보낸 열쇠가 DB에 있는 것과 같은지 확인한다
    const { data: key } = await admin.from('cron_keys').select('value').eq('name', 'remind').maybeSingle();
    if (!key?.value || req.headers.get('x-cron-key') !== key.value) return json({ error: 'unauthorized' }, 401);

    const body = await req.json().catch(() => ({}));
    const kind = KINDS[String(body.kind)];
    if (!kind) return json({ error: 'unknown kind' }, 400);
    const dry = body.dry === true;   // true 면 보내지 않고 누구에게 보낼지만 알려 준다 (확인용)

    // 한국 시간으로 오늘 날짜
    const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    const [members, done, subs] = await Promise.all([
      admin.from('members').select('user_id, couple_id, nickname'),
      admin.from(kind.table).select(kind.who).eq(kind.day, today),
      admin.from('push_subscriptions').select('id, user_id, endpoint, p256dh, auth'),
    ]);
    const err = members.error || done.error || subs.error;
    if (err) throw new Error(err.message);
    const did = new Set((done.data as unknown as Record<string, string>[]).map(r => r[kind.who]));

    webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!);
    const results: { host: string; status: number }[] = [];
    let asked = 0, skipped = 0;
    await Promise.all(members.data.map(async m => {
      if (did.has(m.user_id)) { skipped++; return; }   // 이미 한 사람에게는 보내지 않는다
      asked++;
      const partner = members.data.find(x => x.couple_id === m.couple_id && x.user_id !== m.user_id);
      const payload = JSON.stringify({
        title: kind.title,
        body: partner && did.has(partner.user_id) ? kind.partner(String(partner.nickname ?? '상대방')) : kind.body,
        url: kind.url,
      });
      await Promise.all(subs.data.filter(s => s.user_id === m.user_id).map(async s => {
        const info = { host: new URL(s.endpoint).host, status: 0 };
        results.push(info);
        if (dry) return;
        try {
          const r = await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3 * 3600, urgency: 'high' });
          info.status = r.statusCode;
        } catch (e) {
          // 더 이상 쓰지 않는 기기 주소는 지운다
          const code = (e as { statusCode?: number }).statusCode;
          info.status = code ?? -1;
          if (code === 404 || code === 410) await admin.from('push_subscriptions').delete().eq('id', s.id);
          else console.error('push failed', code, (e as Error).message);
        }
      }));
    }));
    const out = { kind: body.kind, today, dry, asked, skipped, devices: results.map(r => `${r.host} ${r.status}`) };
    console.log('remind', JSON.stringify(out));
    return json(out);
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});
