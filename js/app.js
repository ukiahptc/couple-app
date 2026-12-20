// ───────── 설정 ─────────
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// 아이콘 (SVG 선 그림). 이모지는 기기마다 모양이 달라서 쓰지 않는다.
const ICON = {
  home:     '<path d="M4 11l8-7 8 7v8a1 1 0 01-1 1H5a1 1 0 01-1-1z"/><path d="M10 20v-5h4v5"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  records:  '<path d="M7 4h10a2 2 0 012 2v14H7a2 2 0 01-2-2V6a2 2 0 012-2z"/><path d="M9 9h6M9 13h6"/>',
  map:      '<path d="M12 21s-6-5.500-6-10a6 6 0 0112 0c0 4.500-6 10-6 10z"/><circle cx="12" cy="11" r="2.200"/>',
  album:    '<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.200"/><path d="M8 6l1.500-2h5L16 6"/>',
  heart:    '<path d="M12 20s-7-4.300-9-8.600C1.600 8.200 3.500 5 6.800 5c1.900 0 3.400.9 5.200 2.800C13.800 5.900 15.300 5 17.200 5c3.300 0 5.200 3.200 3.800 6.400-2 4.300-9 8.600-9 8.600z"/>',
  diary:    '<path d="M6 4h11a1 1 0 011 1v15H7a1 1 0 01-1-1z"/><path d="M6 8H4M6 12H4M6 16H4M10 9h4"/>',
  food:     '<path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 1-3 3.500-3 6.500 0 1.500 1 2.500 3 2.500zm0 9v9"/>',
  money:    '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h3"/>',
  chevron:  '<path d="M9 5l7 7-7 7"/>',
  gear:     '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
  back:     '<path d="M15 5l-7 7 7 7"/>',
  close:    '<path d="M6 6l12 12M18 6L6 18"/>',
  check:    '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  comment:  '<path d="M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7l-4 4v-4H5a1 1 0 01-1-1V6a1 1 0 011-1z"/>',
  plus:     '<path d="M12 5v14M5 12h14"/>',
  edit:     '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

// 화면 정의. 홈의 위젯을 누르면 각 화면으로 들어가고, 뒤로 버튼으로 홈에 돌아온다.
// 기능을 만들 때 여기에 render 함수를 연결한다.
const PAGES = [
  { id: 'dday',     name: '디데이',     icon: 'heart',    stage: 2, render: () => renderDday(), tab: '' },
  { id: 'calendar', name: '커플 캘린더', icon: 'calendar', stage: 2, render: () => renderCalendar(), tab: 'us' },
  { id: 'diary',    name: '커플 일기장', icon: 'diary',    stage: 2, render: param => renderDiary(param), tab: 'us' },
  { id: 'food',     name: '맛집 기록장', icon: 'food',     stage: 3, render: param => renderFood(param), tab: 'us' },
  { id: 'money',    name: '데이트 가계부', icon: 'money',  stage: 3, render: param => renderMoney(param), tab: 'us' },
  { id: 'map',      name: '데이트 지도', icon: 'map',      stage: 3, render: param => renderMap(param), tab: 'us' },
  { id: 'album',    name: '사진 앨범',   icon: 'album',    stage: 4, render: () => renderAlbum(), tab: 'us' },
  { id: 'bible',    name: '성경 통독표', icon: 'records',  stage: 5, render: param => renderBible(param), tab: 'faith' },
  { id: 'qt',       name: 'QT 나눔',    icon: 'diary',    stage: 5, render: param => renderQt(param), tab: 'faith' },
  { id: 'ask',      name: '오늘의 질문', icon: 'comment',  stage: 5, render: () => renderAsk(), tab: 'faith' },
  { id: 'thanks',   name: '감사 일기',  icon: 'heart',    stage: 5, render: param => renderThanks(param), tab: 'faith' },
  { id: 'grow',     name: '성경책 키우기', icon: 'records', stage: 5, render: () => renderGrow(), tab: 'faith' },
  { id: 'shop',     name: '꾸미기 숍',  icon: 'heart',    stage: 5, render: param => renderShop(param), tab: '' },
  { id: 'inbox',    name: '알림',       icon: 'comment',  stage: 5, render: () => renderInbox(), tab: '' },
  { id: 'bucket',   name: '버킷리스트', icon: 'heart',    stage: 5, render: () => renderBucket(), tab: 'us' },
  { id: 'todo',     name: '할 일',      icon: 'records',  tab: 'todo',  render: () => renderTodo() },
  { id: 'us',       name: '우리',       icon: 'heart',    tab: 'us',    render: () => renderUsHub() },
  { id: 'faith',    name: '믿음',       icon: 'records',  tab: 'faith', render: () => renderFaithHub() },
  { id: 'settings', name: '설정',       icon: 'gear',     render: () => renderSettings(), tab: '' },
];

// 앱 상태: 로그인한 사용자, 내 커플, 커플 멤버 목록
const state = { user: null, couple: null, members: [] };

const view = document.getElementById('view');
const title = document.getElementById('pageTitle');
const backBtn = document.getElementById('backBtn');
const menuBtn = document.getElementById('menuBtn');
const gearBtn = document.getElementById('gearBtn');
const actionBtn = document.getElementById('actionBtn');

// 사용자가 입력한 글자를 화면에 넣을 때 태그로 해석되지 않게 한다
const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// action: 오른쪽 위 둥근 버튼 하나 { icon, label, onClick }
function setHeader(text, { back = false, menu = false, gear = false, action = null } = {}) {
  title.textContent = text;
  backBtn.hidden = !back;
  menuBtn.hidden = !menu;
  gearBtn.hidden = !gear;
  document.getElementById('bellBtn').hidden = !gear;
  if (gear) refreshBell();
  actionBtn.hidden = !action;
  if (action) {
    actionBtn.innerHTML = icon(action.icon);
    actionBtn.setAttribute('aria-label', action.label);
    actionBtn.onclick = action.onClick;
  }
  backBtn.onclick = () => { location.hash = '#/' + curTab; };   // 뒤로: 그 화면이 속한 탭으로
}

// 아래 탭 메뉴. tab: ''(홈) | 'us'(우리) | 'faith'(믿음). null 이면 탭을 숨긴다(로그인·커플 연결 화면).
let curTab = '';
const tabbar = document.getElementById('tabbar');
function setTabs(tab) {
  tabbar.hidden = tab === null;
  document.body.classList.toggle('hastabs', tab !== null);
  if (tab === null) return;
  curTab = tab;
  tabbar.querySelectorAll('a').forEach(a => {
    a.getAttribute('href') === '#/' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
}

// 탭 화면에 놓는 스티커 메뉴
const stickers = list => `<nav class="hstk big" aria-label="메뉴">${list.map(([id, e, n]) => `<a href="#/${id}"><b aria-hidden="true">${cuteIcon(id) || e}</b>${n}</a>`).join('')}</nav>`;

// '우리' 탭: 둘의 일정과 기록
function renderUsHub() {
  setHeader('우리');
  view.innerHTML = `
    <p class="hubline">둘이 함께 쌓아 가는 일정과 기록이에요.</p>
    ${stickers([['calendar', '📅', '캘린더'], ['diary', '📔', '일기'], ['food', '🍴', '맛집'], ['money', '💳', '가계부'], ['map', '🗺️', '지도'], ['album', '📷', '앨범'], ...(bucketOpen() ? [['bucket', '🎈', '버킷']] : [])])}`;
}

// '믿음' 탭: 오늘 할 일과 신앙 기록
async function renderFaithHub() {
  setHeader('믿음');
  const today = toISO(today0());
  const pn = esc(state.members.find(m => m.user_id !== state.user.id)?.nickname || '상대방');
  const draw = (ans, read, thanked, plan) => {
    const mine = ans?.find(x => x.user_id === state.user.id), theirs = ans?.find(x => x.user_id !== state.user.id);
    const askLine = ans == null ? '눌러서 답하러 가기'
      : mine && theirs ? '✅ 둘 다 답했어요 · 서로의 답 보러 가기'
      : mine ? `✅ 나는 답했어요 · ${pn} 님의 답을 기다리는 중`
      : theirs ? `${pn} 님이 먼저 답했어요 · 내 답을 쓰면 서로의 답이 열려요`
      : '아직 답하지 않았어요 · 눌러서 답하러 가기';
    view.innerHTML = `
      <h2 class="hmark green">오늘의 질문</h2>
      <a class="qcard today qlink" href="#/ask">
        <small class="qdate">${askDate(today)}</small>
        <p class="qq">${esc(mine?.question || theirs?.question || askQuestion())}</p>
        <p class="qstate">${askLine}</p>
      </a>
      <h2 class="hmark">오늘의 큐티</h2>
      ${plan ? qtPlanCard(plan) + '<a class="plmore" href="#/qt/plan">큐티 미리 넣기 ›</a>' : '<a class="hli" href="#/qt/plan"><span>🕊️ 큐티를 미리 넣어 두면 날마다 여기에 보여요</span><small>›</small></a>'}
      <h2 class="hmark green">오늘</h2>
      <a class="hli" href="#/bible"><span>${read == null ? '📖 성경 통독' : read ? `✅ 오늘 ${read}장 읽었어요` : '📖 오늘은 아직 읽지 않았어요'}</span><small>›</small></a>
      <a class="hli" href="#/thanks"><span>${thanked == null ? '🫙 감사 쪽지' : thanked ? `✅ 오늘 감사 쪽지 ${thanked}장을 넣었어요` : '🫙 오늘의 감사를 아직 적지 않았어요'}</span><small>›</small></a>
      ${stickers([['ask', '💬', '질문'], ['qt', '🕊️', 'QT'], ['bible', '📖', '통독'], ['thanks', '🫙', '감사']])}`;
  };
  draw(null, null, null, null);
  const n = q => q.then(r => (r.error ? null : r.count || 0), () => null);
  const [ans, read, thanked, plan] = await Promise.all([
    sb.from('qt_answers').select('user_id, question').eq('q_date', today).then(r => (r.error ? null : r.data), () => null),
    n(sb.from('bible_reads').select('id', { count: 'exact', head: true }).eq('read_date', today).eq('user_id', state.user.id)),
    n(sb.from('thanks').select('id', { count: 'exact', head: true }).eq('thank_date', today).eq('user_id', state.user.id)),
    qtPlanOf(today),
  ]);
  if (location.hash === '#/faith') draw(ans, read, thanked, plan);
}

// ───────── 앱 이름 ─────────
// 둘이 정한 앱 이름. 커플 정보(couples.app_name)에 저장해 두 사람에게 똑같이 보인다.
// 이 휴대폰에도 적어 두어, 로그인 화면이나 인터넷이 느릴 때도 바로 그 이름이 보이게 한다.
const APP_NAME_DEFAULT = '우리', APP_NAME_MAX = 12;
const cleanAppName = s => [...String(s ?? '').replace(/\s+/g, ' ').trim()].slice(0, APP_NAME_MAX).join('');
let appNameCustom = '';
try { appNameCustom = cleanAppName(localStorage.getItem('appName')); } catch (e) { /* 저장 공간을 못 쓰는 경우는 넘어간다 */ }
const appName = () => appNameCustom || APP_NAME_DEFAULT;
// 홈 화면 맨 위 제목: 앱 이름을 정했으면 그 이름, 아니면 두 사람 닉네임
function homeTitle() {
  if (appNameCustom) return appNameCustom;
  const me = state.members.find(m => m.user_id === state.user.id);
  const partner = state.members.find(m => m.user_id !== state.user.id);
  return partner ? `${me?.nickname} ♡ ${partner.nickname}` : (me?.nickname || APP_NAME_DEFAULT);
}
function applyAppName(name) {
  appNameCustom = cleanAppName(name);
  try { if (appNameCustom) localStorage.setItem('appName', appNameCustom); else localStorage.removeItem('appName'); } catch (e) { /* 저장 공간을 못 쓰는 경우는 넘어간다 */ }
  document.title = appName();
  // 아이폰 '홈 화면에 추가' 때 이름 칸에 미리 채워지는 값
  document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', appName());
  const onHome = state.couple && !PAGES.some(p => p.id === location.hash.replace('#/', '').split('/')[0]);
  if (onHome) title.textContent = homeTitle();
}
// 서버에 저장된 이름을 가져온다. (상대방이 바꿨을 수 있다) DB 설정 전이면 조용히 넘어간다.
async function loadAppName() {
  if (!state.couple) return;
  const r = await sb.from('couples').select('app_name').eq('id', state.couple.id).maybeSingle().then(x => x, () => ({ error: true }));
  if (!r.error && r.data && cleanAppName(r.data.app_name) !== appNameCustom) applyAppName(r.data.app_name);
}
async function saveAppName(name) {
  const v = cleanAppName(name);
  const { error } = await sb.from('couples').update({ app_name: v || null }).eq('id', state.couple.id).then(x => x, e => ({ error: e }));
  if (error) throw error;
  applyAppName(v);
}
applyAppName(appNameCustom);

const brand = () => `
  <div class="brand">
    <div class="logo">${icon('heart')}</div>
    <div class="word">${esc(appName())}</div>
    <p>둘만의 일정과 기록을 한곳에</p>
  </div>`;

// Supabase 영어 오류를 한국어로
function koError(err) {
  const m = err?.message || String(err);
  if (/Invalid login credentials/i.test(m)) return '이메일 또는 비밀번호가 맞지 않습니다.';
  if (/already registered/i.test(m)) return '이미 가입된 이메일입니다. 로그인해 주세요.';
  if (/at least 6 characters/i.test(m)) return '비밀번호는 6자 이상이어야 합니다.';
  if (/Email not confirmed/i.test(m)) return '이메일 인증이 필요합니다. 받은 메일의 링크를 눌러 주세요.';
  if (/valid email|invalid format/i.test(m)) return '이메일 주소 형식을 확인해 주세요.';
  if (/rate limit/i.test(m)) return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
  if (/permission denied|does not exist|schema cache/i.test(m)) return 'DB 설정이 아직 안 된 것 같습니다. Supabase에서 SQL을 실행했는지 확인해 주세요.';
  if (/Failed to fetch|NetworkError/i.test(m)) return '인터넷 연결을 확인해 주세요.';
  return m;
}

// ───────── 화면: 로그인 / 회원가입 ─────────
function renderAuth(mode = 'login') {
  const isLogin = mode === 'login';
  setHeader(appName()); setTabs(null);
  view.innerHTML = `
    ${brand()}
    <form class="card form" id="authForm">
      <h2>${isLogin ? '로그인' : '회원가입'}</h2>
      <label>이메일<input type="email" name="email" inputmode="email" autocomplete="email" autocapitalize="none" required></label>
      <label>비밀번호<input type="password" name="password" minlength="6"
        autocomplete="${isLogin ? 'current-password' : 'new-password'}" required></label>
      <p class="msg" id="msg" role="alert"></p>
      <button class="btn" type="submit">${isLogin ? '로그인' : '가입하기'}</button>
      <button class="link" type="button" id="switchBtn">
        ${isLogin ? '처음이신가요? 회원가입' : '이미 계정이 있어요. 로그인'}
      </button>
    </form>`;
  document.getElementById('switchBtn').onclick = () => renderAuth(isLogin ? 'signup' : 'login');
  document.getElementById('authForm').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const cred = { email: f.get('email').trim(), password: f.get('password') };
    const msg = document.getElementById('msg');
    const btn = e.target.querySelector('.btn');
    btn.disabled = true; btn.textContent = '잠시만요…'; msg.textContent = '';
    const { data, error } = isLogin
      ? await sb.auth.signInWithPassword(cred)
      // 인증 메일의 링크를 누르면 이 앱 주소로 돌아오게 한다
      : await sb.auth.signUp({ ...cred, options: { emailRedirectTo: location.origin + location.pathname } });
    btn.disabled = false; btn.textContent = isLogin ? '로그인' : '가입하기';
    if (error) { msg.textContent = koError(error); return; }
    // 이메일 인증이 켜져 있으면 가입 직후에는 세션이 없다
    if (!data.session) {
      msg.className = 'msg ok';
      msg.textContent = '인증 메일을 보냈습니다. 메일의 링크를 누른 뒤, 이 앱으로 돌아와 로그인해 주세요.';
      return;
    }
    start();
  };
}

// ───────── 화면: 커플 연결 ─────────
function renderLink() {
  setHeader('커플 연결', { menu: true }); setTabs(null);
  view.innerHTML = `
    <div class="card form">
      <h2>우리 둘을 연결해요</h2>
      <label>내 닉네임<input id="nick" maxlength="12" placeholder="예: 준원" required></label>
      <p class="msg" id="msg" role="alert"></p>
      <button class="btn" id="createBtn">초대 코드 만들기</button>
      <div class="or">또는</div>
      <label>받은 초대 코드<input id="code" maxlength="6" placeholder="6자리"
        autocapitalize="characters" autocomplete="off"></label>
      <button class="btn ghost" id="joinBtn">초대 코드로 연결하기</button>
    </div>`;
  const msg = document.getElementById('msg');
  const nick = () => document.getElementById('nick').value.trim();
  const run = async (btn, fn) => {
    if (!nick()) { msg.textContent = '닉네임을 입력해 주세요.'; return; }
    btn.disabled = true; msg.textContent = '';
    const { error } = await fn();
    btn.disabled = false;
    if (error) { msg.textContent = koError(error); return; }
    start();
  };
  document.getElementById('createBtn').onclick = e =>
    run(e.target, () => sb.rpc('create_couple', { p_nickname: nick() }));
  document.getElementById('joinBtn').onclick = e => {
    const code = document.getElementById('code').value.trim();
    if (code.length !== 6) { msg.textContent = '초대 코드 6자리를 입력해 주세요.'; return; }
    run(e.target, () => sb.rpc('join_couple', { p_code: code, p_nickname: nick() }));
  };
}

// ───────── 화면: 아직 안 만든 기능 ─────────
function renderPage(page) {
  setHeader(page.name, { back: true });
  view.innerHTML = `
    <div class="empty">
      <div class="chip">${icon(page.icon)}</div>
      <b>${page.name}</b>
      <p>${page.stage}단계에서 만들어집니다.</p>
    </div>`;
}

// ───────── 화면: 설정 ─────────
function renderSettings() {
  setHeader('설정', { back: true });
  const me = state.members.find(m => m.user_id === state.user.id);
  const partner = state.members.find(m => m.user_id !== state.user.id);
  view.innerHTML = `
    <ul class="dlist">
      <li class="drow"><div class="dmain"><div class="d">내 닉네임</div><div class="t">${esc(me?.nickname)}</div></div></li>
      <li class="drow"><div class="dmain"><div class="d">상대방</div><div class="t">${partner ? esc(partner.nickname) : '아직 연결되지 않았어요'}</div></div></li>
      <li class="drow"><div class="dmain"><div class="d">초대 코드</div><div class="t">${esc(state.couple.invite_code)}</div></div></li>
      <li class="drow"><div class="dmain"><div class="d">앱 이름 <small>(두 사람 모두에게 적용)</small></div>
        <form class="namerow" id="nameForm"><input id="appNameInput" maxlength="${APP_NAME_MAX}" value="${esc(appNameCustom)}" placeholder="${APP_NAME_DEFAULT}" aria-label="앱 이름" autocomplete="off" enterkeyhint="done">
          <button class="txt" type="submit">저장</button>${appNameCustom ? '<button class="txt" type="button" id="nameReset">기본 이름으로</button>' : ''}</form>
        <p class="namemsg" id="nameMsg" role="status"></p>
        <p class="namehelp">홈 화면 아이콘 아래 이름은 여기서 바뀌지 않아요. 아이폰은 Safari에서 공유 버튼 → '홈 화면에 추가'를 누를 때 이름 칸을 직접 고칠 수 있어요. 이미 추가했다면 아이콘을 지우고 다시 추가해 주세요.</p></div></li>
      <li class="drow"><div class="dmain"><div class="d">로그인 계정</div><div class="t">${esc(state.user.email)}</div></div></li>
      ${[['paper', '바탕 색 (격자무늬)', paperColor(), '--paper'], ['memo', '메모지 색', memoColor(), '--memo'], ['theme', '강조 색', themeColor(), '--theme']].map(([k, name, cur, v]) => `
      <li class="drow"><div class="dmain"><div class="d">${name} <small>(이 휴대폰에만 적용)</small></div>
        <div class="themerow"><button class="cpsw" data-pick="${k}" style="--c:var(${v})" aria-label="${name} 고르기"></button>
          <button class="txt" data-pick="${k}">🎨 색 고르기</button>${cur ? `<button class="txt" data-reset="${k}">기본 색으로</button>` : ''}</div></div></li>`).join('')}
      <li class="drow" id="pushRow"></li>
    </ul>
    <button class="btn ghost add" id="logoutBtn">로그아웃</button>`;
  document.getElementById('logoutBtn').onclick = logout;
  const nameMsg = document.getElementById('nameMsg');
  const setName = async v => {
    nameMsg.className = 'namemsg'; nameMsg.textContent = '저장하는 중…';
    try { await saveAppName(v); } catch (err) { nameMsg.className = 'namemsg bad'; nameMsg.textContent = koError(err); return; }
    renderSettings();
    document.getElementById('nameMsg').textContent = appNameCustom ? `'${appNameCustom}'(으)로 바꿨어요.` : '기본 이름으로 돌아왔어요.';
  };
  document.getElementById('nameForm').onsubmit = e => { e.preventDefault(); setName(document.getElementById('appNameInput').value); };
  const nameReset = document.getElementById('nameReset');
  if (nameReset) nameReset.onclick = () => setName('');
  drawPushRow(document.getElementById('pushRow'));
  const colorSet = { paper: [paperColor, setPaper, PAPER_DEFAULT], memo: [memoColor, setMemo, MEMO_DEFAULT], theme: [themeColor, setTheme, THEME_DEFAULT] };
  view.querySelectorAll('[data-pick]').forEach(b => { const [get, set, def] = colorSet[b.dataset.pick]; b.onclick = () => openColorPicker({ value: get() || def, onDone: c => { set(c); renderSettings(); } }); });
  view.querySelectorAll('[data-reset]').forEach(b => { b.onclick = () => { colorSet[b.dataset.reset][1](''); renderSettings(); }; });
}

function renderMessage(text) {
  setHeader(appName()); setTabs(null);
  view.innerHTML = `<div class="empty"><p>${esc(text)}</p>
    <button class="btn ghost" id="retryBtn">다시 시도</button></div>`;
  document.getElementById('retryBtn').onclick = start;
}

// ───────── 라우터 ─────────
// 주소의 # 뒤를 보고 화면을 바꾼다. 커플 연결이 끝난 뒤에만 동작한다.
function route() {
  document.body.classList.remove('onhome');   // 홈에서만 전체 손글씨체를 쓴다 (renderHome 이 다시 붙인다)
  if (!state.couple) return;
  document.querySelectorAll('.sheet').forEach(el => el.remove());
  document.body.classList.remove('noscroll');
  // '#/diary/글번호' 처럼 뒤에 붙은 값은 param으로 넘긴다
  const [id, param] = location.hash.replace('#/', '').split('/');
  const page = PAGES.find(p => p.id === id);
  setTabs(page ? page.tab || '' : '');
  if (page?.render) page.render(param);
  else if (page) renderPage(page);
  else renderHome();
  window.scrollTo(0, 0);
}

// ───────── 시작 ─────────
// 로그인 여부 → 커플 연결 여부 순으로 확인해서 알맞은 화면을 보여 준다.
async function start() {
  view.innerHTML = '<div class="spinner" role="status" aria-label="불러오는 중"></div>';
  const { data: { session } } = await sb.auth.getSession();
  state.user = session?.user ?? null;
  state.couple = null; state.members = [];
  if (!state.user) { renderAuth(); return; }

  // 접근 규칙 덕분에 내 커플의 멤버만 내려온다 (0~2명)
  const { data: members, error } = await sb.from('members').select('user_id, couple_id, nickname');
  if (error) { renderMessage(koError(error)); return; }
  if (!members.length) { renderLink(); return; }

  const { data: couple, error: e2 } = await sb.from('couples')
    .select('id, invite_code, start_date').single();
  if (e2) { renderMessage(koError(e2)); return; }
  state.members = members;
  syncPush();   // 이 기기의 알림 주소가 서버에 남아 있는지 확인
  state.couple = couple;
  route();
  loadAppName();
}

async function logout() {
  if (!confirm('로그아웃할까요?')) return;
  await sb.auth.signOut();
  location.hash = '';
  start();
}
menuBtn.addEventListener('click', logout);
window.addEventListener('hashchange', route);

// 손글씨체로 보이는 줄에 Gaegu 에 없는 한글이 섞이면 그 글자만 다른 글꼴로 바뀌어 깨져 보인다.
// 그런 줄은 통째로 본문 글꼴(nohw)로 바꾼다. 화면이 바뀔 때마다 다시 살핀다.
const HW_SPOTS = '#pageTitle, .qq, .seedinfo b, .hli span, .hli small, .hpol span, .hnote p, .hnote b, .mtitle2 h2, .fdetail h2, .dfull h2, .tripwhere b, .reghead h2, .sheethead b, .mmonth, .daytitle, .btn.wide';
function fixHandwriting() {
  document.querySelectorAll(HW_SPOTS).forEach(el => {
    const bad = [...el.textContent].some(c => c >= '\uac00' && c <= '\ud7a3' && !GAEGU_HANGUL.has(c));
    el.classList.toggle('nohw', bad);
  });
}
let hwTimer = 0;
new MutationObserver(() => { clearTimeout(hwTimer); hwTimer = setTimeout(fixHandwriting, 0); })
  .observe(document.body, { childList: true, subtree: true, characterData: true });
// 인터넷이 끊기면 위에 안내 띠를 보여 주고, 다시 연결되면 지금 화면을 새로 불러온다
const offlineBar = document.getElementById('offline');
const syncOnline = () => { offlineBar.hidden = navigator.onLine; };
window.addEventListener('offline', syncOnline);
window.addEventListener('online', () => { syncOnline(); if (state.user && !document.querySelector('.sheet')) route(); });
syncOnline();
// 앱으로 돌아오면 상대방이 바꾼 앱 이름을 다시 확인한다
document.addEventListener('visibilitychange', () => { if (!document.hidden) loadAppName(); });
start();

// 서비스 워커 등록: 오프라인에서도 앱 껍데기가 열리게 한다.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    reg.update().catch(() => {});
    // 앱으로 돌아올 때마다 새 버전이 있는지 확인한다
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }));
  // 새 버전이 준비되면 화면을 한 번 새로 고쳐 바로 적용한다 (글을 쓰는 중이면 건드리지 않는다)
  let hadCtl = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadCtl) { hadCtl = true; return; }
    if (reloaded || document.querySelector('.sheet')) return;
    reloaded = true; location.reload();
  });
  // 알림을 눌러 들어오면 그 화면으로 이동한다
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.goto) location.hash = e.data.goto; });
}

// 아래 탭의 아이콘을 직접 그린 그림으로 바꾼다
document.querySelectorAll('#tabbar a b').forEach((b, i) => { b.innerHTML = cuteIcon(['home', 'us', 'faith', 'todo'][i]) || b.innerHTML; });

// 앱으로 돌아오면 종 버튼의 새 알림 숫자를 다시 센다
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.getElementById('bellBtn').hidden) refreshBell(); });

// ── 아이폰 홈 화면 앱: 화면 높이가 잘못 잡혀 아래 탭이 중간에 뜨는 현상 바로잡기 ──
// 다시 열거나 자판이 닫힌 뒤 화면 높이가 실제보다 짧게 남아 있으면 다시 계산시키고,
// 그래도 안 풀리면 (작성 중인 창이 없을 때만) 한 번 새로 고친다.
(() => {
  if (navigator.standalone !== true) return;
  const meta = document.querySelector('meta[name="viewport"]');
  const base = meta.getAttribute('content');
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') || document.activeElement?.isContentEditable;
  const gap = () => {
    const want = matchMedia('(orientation: portrait)').matches ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
    return want - window.innerHeight;
  };
  const nudge = () => {
    meta.setAttribute('content', base + ', maximum-scale=1');
    requestAnimationFrame(() => {
      meta.setAttribute('content', base);
      window.scrollTo(window.scrollX, window.scrollY + 1);
      window.scrollTo(window.scrollX, Math.max(0, window.scrollY - 1));
    });
  };
  let timer = 0;
  const check = (tries = 0) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (document.hidden || typing() || gap() < 40) return;
      if (tries < 2) { nudge(); return check(tries + 1); }
      let last = 0;
      try { last = +sessionStorage.getItem('vfix') || 0; } catch {}
      if (document.querySelector('.sheet') || Date.now() - last < 60000) return;
      try { sessionStorage.setItem('vfix', String(Date.now())); } catch {}
      location.reload();
    }, 350);
  };
  window.addEventListener('pageshow', () => check());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  document.addEventListener('focusout', () => check());
  window.addEventListener('resize', () => check());
  window.addEventListener('orientationchange', () => check());
  check();
})();
