// ───────── QT 나눔 ─────────
// #/qt 나눔 보관함(전체 목록과 찾기), #/qt/<나눔 id> 나눔 한 편
const SHARE_COLS = 'id, author_id, share_date, book, passage, body, created_at';
const shareTitle = s => [s.book ? BOOKS[s.book - 1].name : '', s.passage].filter(Boolean).join(' ') || '나눔';
const qtDate = iso => { const d = parseDate(iso); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()} (${WEEK[d.getDay()]})`; };

async function renderQt(param) {
  if (param === 'plan') return renderQtPlan();
  if (param?.startsWith('day-')) return renderQtDay(param.slice(4));
  return param ? renderQtShare(param) : renderQtShares();
}

function shareCard(s) {
  const n = s.qt_share_comments?.[0]?.count || 0;
  return `
    <a class="dcard scard" href="#/qt/${s.id}">
      <div class="dhead"><b>${esc(shareTitle(s))}</b>${whoTag(s.author_id)}<span class="dtime">· ${qtDate(s.share_date)}</span></div>
      <p class="dprev">${esc(s.body)}</p>
      ${n ? `<div class="dcount">${icon('comment')}${n}</div>` : ''}
    </a>`;
}

// 나눔 보관함: 전체를 달마다 묶어 보여 주고, 성경 책이나 낱말로 찾는다
async function renderQtShares() {
  setHeader('QT 나눔', { back: true, action: { icon: 'plus', label: '나눔 쓰기', onClick: () => openShareSheet(null) } });
  view.innerHTML = '<div class="spinner" role="status" aria-label="불러오는 중"></div>';
  const { data, error } = await sb.from('qt_shares').select(`${SHARE_COLS}, qt_share_comments(count)`).order('share_date', { ascending: false }).order('created_at', { ascending: false }).limit(1000);
  if (location.hash !== '#/qt') return;
  if (error) { view.innerHTML = `<div class="blank">${esc(koError(error))}</div>`; return; }
  const planLink = '<a class="hli" href="#/qt/plan"><span>🕊️ 큐티 미리 넣기</span><small>›</small></a>';
  if (!data.length) { view.innerHTML = planLink + '<div class="empty"><b>아직 나눔이 없어요</b><p>QT를 하고 느낀 점을 오른쪽 위 + 버튼으로 남겨 보세요.</p></div>'; return; }
  const used = [...new Set(data.map(s => s.book).filter(Boolean))].sort((a, b) => a - b);
  view.innerHTML = `
    ${planLink}
    <div class="sfilter">
      <select id="sBook" aria-label="성경 책으로 찾기"><option value="">모든 책</option>${used.map(n => `<option value="${n}">${BOOKS[n - 1].name}</option>`).join('')}</select>
      <select id="sWho" aria-label="쓴 사람"><option value="">둘 다</option><option value="me">내가 쓴 것</option><option value="pt">상대가 쓴 것</option></select>
      <input id="sText" type="search" placeholder="낱말로 찾기" aria-label="낱말로 찾기">
    </div>
    <div id="sList"></div>`;
  const draw = () => {
    const book = +document.getElementById('sBook').value, who = document.getElementById('sWho').value, text = document.getElementById('sText').value.trim();
    const rows = data.filter(s => (!book || s.book === book)
      && (!who || (who === 'me') === (s.author_id === state.user.id))
      && (!text || (shareTitle(s) + ' ' + s.body).includes(text)));
    let html = `<p class="hint">나눔 ${rows.length}편</p>`, prev = '';
    for (const s of rows) {
      const m = s.share_date.slice(0, 7);
      if (m !== prev) { html += `<h2 class="daytitle">${+m.slice(0, 4)}년 ${+m.slice(5)}월</h2>`; prev = m; }
      html += shareCard(s);
    }
    document.getElementById('sList').innerHTML = html;
  };
  ['sBook', 'sWho', 'sText'].forEach(id => { document.getElementById(id).oninput = draw; });
  draw();
}

// 나눔 한 편과 댓글
async function renderQtShare(id) {
  setHeader('나눔', { back: true });
  const back = () => { backBtn.onclick = () => { location.hash = '#/qt'; }; };
  back();
  view.innerHTML = '<div class="spinner" role="status" aria-label="불러오는 중"></div>';
  const [d, c] = await Promise.all([
    sb.from('qt_shares').select(SHARE_COLS).eq('id', id).maybeSingle(),
    sb.from('qt_share_comments').select('id, author_id, body, created_at').eq('share_id', id).order('created_at'),
  ]);
  if (location.hash !== '#/qt/' + id) return;
  const s = d.data;
  if (d.error || !s) { view.innerHTML = `<div class="blank">${d.error ? esc(koError(d.error)) : '삭제되었거나 없는 나눔입니다.'}</div>`; return; }
  if (s.author_id === state.user.id) { setHeader('나눔', { back: true, action: { icon: 'edit', label: '나눔 수정', onClick: () => openShareSheet(s) } }); back(); }
  const cTime = iso => { const t = new Date(iso); return `${t.getMonth() + 1}월 ${t.getDate()}일 ${fmtTime(`${t.getHours()}:${t.getMinutes()}`)}`; };
  view.innerHTML = `
    <article class="dfull">
      <div class="dmeta">${qtDate(s.share_date)}</div>
      <h2>${esc(shareTitle(s))}</h2>
      <div class="dmeta">${whoTag(s.author_id)}</div>
      <p class="dbody">${esc(s.body)}</p>
    </article>
    <h2 class="daytitle">댓글 ${c.data?.length || 0}</h2>
    ${(c.data || []).map(x => `
      <div class="cmt">
        <div class="cmeta">${whoTag(x.author_id)}<span class="dtime">· ${cTime(x.created_at)}</span>
          ${x.author_id === state.user.id ? `<button class="cdel" data-id="${x.id}" aria-label="댓글 삭제">${icon('close')}</button>` : ''}</div>
        <p>${esc(x.body)}</p>
      </div>`).join('')}
    <form class="cform" id="cForm">
      <input name="body" maxlength="500" placeholder="댓글 남기기" aria-label="댓글" autocomplete="off" required>
      <button class="btn small" type="submit">등록</button>
    </form>
    <p class="msg" id="msg" role="alert"></p>`;
  const msg = document.getElementById('msg');
  document.getElementById('cForm').onsubmit = async e => {
    e.preventDefault();
    const body = e.target.body.value.trim();
    if (!body) return;
    const btn = e.target.querySelector('.btn'); btn.disabled = true;
    const { error } = await sb.from('qt_share_comments').insert({ share_id: id, body });
    btn.disabled = false;
    if (error) { msg.textContent = koError(error); return; }
    notifyPartner('나눔에 댓글을 남겼어요', body, '#/qt/' + id);
    const y = window.scrollY; await renderQtShare(id); window.scrollTo(0, y);
  };
  view.querySelectorAll('.cdel').forEach(b => { b.onclick = async () => {
    if (!confirm('이 댓글을 삭제할까요?')) return;
    const { error } = await sb.from('qt_share_comments').delete().eq('id', b.dataset.id);
    if (error) { msg.textContent = koError(error); return; }
    renderQtShare(id);
  }; });
}

// 나눔 쓰기 / 수정
function openShareSheet(s, pre) {
  const v = s || pre || {};
  const sh = makeSheet(s ? '나눔 수정' : '나눔 쓰기', `
    <div class="rowline">날짜<span><input type="date" name="date" value="${s?.share_date || toISO(today0())}" aria-label="날짜" required></span></div>
    <div class="rowline">본문<span class="spass">
      <select name="book" aria-label="성경 책"><option value="">책 선택</option>${BOOKS.map(b => `<option value="${b.no}" ${v.book === b.no ? 'selected' : ''}>${b.name}</option>`).join('')}</select>
      <input name="passage" maxlength="60" placeholder="예: 3장 16-21절" value="${esc(v.passage || '')}" aria-label="장과 절"></span></div>
    <textarea name="body" class="plainbody" maxlength="5000" rows="9" placeholder="말씀을 읽고 느낀 점, 붙잡은 것, 적용할 것을 나눠 보세요." aria-label="나눔 내용" required>${esc(s?.body || '')}</textarea>`,
    !!s, '이 나눔 삭제');
  sh.form.classList.add('tall');
  sh.form.onsubmit = async e => {
    e.preventDefault();
    const row = { share_date: sh.form.date.value, book: +sh.form.book.value || null, passage: sh.form.passage.value.trim(), body: sh.form.body.value.trim() };
    if (!row.body) { sh.msg.textContent = '나눔 내용을 적어 주세요.'; return; }
    const btn = sh.form.querySelector('.ok'); btn.disabled = true;
    const { error } = s ? await sb.from('qt_shares').update(row).eq('id', s.id) : await sb.from('qt_shares').insert(row);
    if (error) { btn.disabled = false; sh.msg.textContent = koError(error); return; }
    if (!s) notifyPartner('QT 나눔을 올렸어요', shareTitle(row), '#/qt');
    sh.close();
    s ? renderQtShare(s.id) : route();
  };
  if (sh.del) sh.del.onclick = async () => {
    if (!confirm('이 나눔을 삭제할까요? 댓글도 함께 지워집니다.')) return;
    const { error } = await sb.from('qt_shares').delete().eq('id', s.id);
    if (error) { sh.msg.textContent = koError(error); return; }
    sh.close(); location.hash = '#/qt';
  };
}

// ───────── 큐티 본문 ─────────
// 날짜마다 큐티를 미리 넣어 둔다: 제목, 본문 위치, 그리고 본문·해설·에세이 세 가지 글.
// 믿음 탭에는 제목과 본문 위치만 미리 보이고, 열면(#/qt/day-날짜) 세 가지 글이 보인다. #/qt/plan 에서 넣고 고친다.
const PLAN_COLS = 'id, plan_date, title, book, passage, body, commentary, essay', PLAN_COLS_OLD = 'id, plan_date, book, passage, body';
const PLAN_PARTS = [['body', '본문', '본문 말씀을 적어 주세요.'], ['commentary', '해설', '본문 해설을 적어 주세요.'], ['essay', '에세이', '에세이를 적어 주세요.']];
const PLAN_MAX = 20000;
const planRef = p => [p.book ? BOOKS[p.book - 1].name : '', p.passage].filter(Boolean).join(' ');
const planName = p => p.title || planRef(p) || '오늘의 큐티';
// 표에 새 칸(제목·해설·에세이)이 아직 없으면 예전 칸만으로 다시 읽는다
async function planQuery(build) {
  const r = await build(PLAN_COLS);
  return r.error ? build(PLAN_COLS_OLD) : r;
}

async function qtPlanOf(iso) {
  try {
    const { data, error } = await planQuery(c => sb.from('qt_plans').select(c).eq('plan_date', iso).maybeSingle());
    return error ? null : data;
  } catch (e) { return null; }
}

// 큐티 책이나 앱에서 하루 치 글을 통째로 복사해 붙이면 날짜·제목·본문 위치·본문·해설·에세이로 나눈다.
// 찬송과 기도는 넣지 않는다. 묵상 도우미와 말씀 요약은 본문 아래에 붙인다. 주일의 중보 기도는 에세이로 넣지 않는다.
function parseQtPaste(text, today = today0()) {
  const lines = text.replace(/\r/g, '').split('\n').map(l => l.replace(/[ 　]/g, ' ').trim());
  const MARKS = { '성경 본문': 'verses', '묵상 도우미': 'notes', '오늘의 말씀 요약': 'summary', '해설': 'commentary', '오늘의 기도': 'skip', '에세이': 'essay' };
  const start = lines.findIndex(l => l === '성경 본문');
  if (start < 0) return null;
  const out = { plan_date: '', title: '', book: null, passage: '' }, titleBits = [];
  for (const l of lines.slice(0, start)) {
    if (!l) continue;
    if (l.startsWith('오늘의 찬송')) break;                                   // 찬송부터 본문 전까지는 버린다
    if (['화면 설정', '말씀', '해설', '에세이'].includes(l)) continue;         // 화면 위쪽 메뉴 글자
    const d = l.match(/^(?:(\d{4})\s*[.\-/년]\s*)?(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?(?:\s*\(?[월화수목금토주일]+(?:요일)?\)?)?$/);
    if (d && !out.plan_date) {
      let y = +d[1] || today.getFullYear(), dt = new Date(y, d[2] - 1, +d[3]);
      if (!d[1] && (today - dt) / 86400000 > 60) dt = new Date(++y, d[2] - 1, +d[3]);
      out.plan_date = toISO(dt); continue;
    }
    const hit = BOOKS.filter(b => l.startsWith(b.name)).sort((a, b) => b.name.length - a.name.length)[0];
    if (hit && /\d/.test(l) && !out.book) { out.book = hit.no; out.passage = l.slice(hit.name.length).trim().slice(0, 60); continue; }
    titleBits.push(l);
  }
  out.title = titleBits.join(' ').slice(0, 80);
  const sec = { verses: [], notes: [], summary: [], commentary: [], essay: [], skip: [] };
  let cur = 'verses';
  for (const l of lines.slice(start + 1)) {
    if (MARKS[l]) { cur = MARKS[l]; continue; }
    sec[cur].push(l);
  }
  const tidy = arr => arr.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const verses = [];
  for (const l of sec.verses) {
    if (!l) continue;
    if (/^\d{1,3}$/.test(l)) verses.push(l); else if (verses.length && /^\d{1,3}$/.test(verses[verses.length - 1])) verses[verses.length - 1] += ' ' + l; else verses.push(l);
  }
  const notes = tidy(sec.notes), summary = tidy(sec.summary);
  out.body = [verses.join('\n'), notes && `[묵상 도우미]\n${notes}`, summary && `[오늘의 말씀 요약]\n${summary}`].filter(Boolean).join('\n\n');
  out.commentary = tidy(sec.commentary).replace(/^본문 해설\s*\n/, '').trim();
  const essay = tidy(sec.essay);
  out.essay = /^주일 중보 기도/.test(essay) ? '' : essay.replace(/^묵상 에세이\s*\n/, '').trim();
  return out;
}

// 여는 화면에서 글을 보기 좋게: 절 번호, [작은 제목], 해설의 소제목(끝이 '10:12~16' 꼴)을 구분해 보여 준다
function planTextHtml(text, kind) {
  return text.split('\n').map((l, i, all) => {
    const v = kind === 'body' && l.match(/^(\d{1,3}) (.+)$/);
    if (v) return `<span class="pv"><sup>${v[1]}</sup>${esc(v[2])}</span>`;
    if (/^\[.+\]$/.test(l)) return `<b class="psub">${esc(l.slice(1, -1))}</b>`;
    if (kind === 'commentary' && /\d+:\d+\s*[~\-]\s*\d+$/.test(l) && l.length < 60) return `<b class="psub">${esc(l)}</b>`;
    if (kind === 'essay' && i === 0 && l.length < 40 && all.length > 1) return `<b class="psub first">${esc(l)}</b>`;
    return l ? `<span class="pl">${esc(l)}</span>` : '<span class="pgap"></span>';
  }).join('');
}

// 믿음 탭에 놓는 미리보기: 제목과 본문 위치
function qtPlanCard(p) {
  const ref = planRef(p);
  return `
    <a class="qcard plan qlink" href="#/qt/day-${p.plan_date}">
      <small class="qdate">${qtDate(p.plan_date)}</small>
      <p class="qq">${esc(planName(p))}</p>
      ${p.title && ref ? `<p class="pref">📖 ${esc(ref)}</p>` : ''}
      <p class="qstate">눌러서 본문 · 해설 · 에세이 읽기</p>
    </a>`;
}

// 하루 치 큐티를 연 화면: 본문, 해설, 에세이
async function renderQtDay(iso) {
  setHeader('큐티', { back: true });
  view.innerHTML = '<div class="spinner" role="status" aria-label="불러오는 중"></div>';
  const { data: p, error } = await planQuery(c => sb.from('qt_plans').select(c).eq('plan_date', iso).maybeSingle());
  if (location.hash !== '#/qt/day-' + iso) return;
  if (error || !p) { view.innerHTML = `<div class="blank">${error ? esc(koError(error)) : '이 날짜에 넣어 둔 큐티가 없어요.'}</div>`; return; }
  setHeader('큐티', { back: true, action: { icon: 'edit', label: '큐티 고치기', onClick: () => openPlanSheet(p) } });
  const ref = planRef(p), parts = PLAN_PARTS.filter(([k]) => p[k]);
  view.innerHTML = `
    <article class="dfull pday">
      <div class="dmeta">${qtDate(p.plan_date)}</div>
      <h2>${esc(planName(p))}</h2>
      ${p.title && ref ? `<div class="dmeta">📖 ${esc(ref)}</div>` : ''}
      ${parts.length ? parts.map(([k, name]) => `<h3 class="hmark${k === 'body' ? ' green' : ''}">${name}</h3><div class="ptxt">${planTextHtml(p[k], k)}</div>`).join('')
        : '<p class="hint">아직 본문, 해설, 에세이를 넣지 않았어요. 오른쪽 위 연필 버튼으로 넣을 수 있어요.</p>'}
    </article>
    <button class="btn" id="pShare" type="button">이 본문으로 나눔 쓰기</button>`;
  document.getElementById('pShare').onclick = () => openShareSheet(null, { book: p.book, passage: p.passage });
}

// "12/11 요한복음 3장 1-15절 | 제목" 같은 한 줄을 날짜·책·장절·제목으로 나눈다 (엑셀에서 복사한 칸 나눔도 받는다)
function parsePlanLine(line, today = today0()) {
  const cells = line.split('\t').map(c => c.trim()).filter(Boolean);
  const text = cells.length >= 3 ? `${cells[0]} ${cells[1]} | ${cells.slice(2).join(' ')}` : cells.join(' ');
  const m = text.trim().match(/^(?:(\d{4})\s*[-./년]\s*)?(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?[\s,:]+(.+)$/);
  if (!m) return null;
  const mo = +m[2], da = +m[3];
  let y = +m[1] || today.getFullYear();
  let d = new Date(y, mo - 1, da);
  if (!m[1] && (today - d) / 86400000 > 60) d = new Date(++y, mo - 1, da);   // 해를 안 적었고 두 달 넘게 지난 날짜면 내년으로 본다
  if (d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
  const bar = m[4].indexOf('|');
  let rest = (bar < 0 ? m[4] : m[4].slice(0, bar)).trim(), book = null;
  const title = bar < 0 ? '' : m[4].slice(bar + 1).trim().slice(0, 80);
  const hit = BOOKS.filter(b => rest.startsWith(b.name)).sort((a, b) => b.name.length - a.name.length)[0];
  if (hit) { book = hit.no; rest = rest.slice(hit.name.length).trim(); }
  return { plan_date: toISO(d), book, passage: rest.slice(0, 60), title };
}

async function renderQtPlan() {
  setHeader('큐티 미리 넣기', { back: true, action: { icon: 'plus', label: '큐티 넣기', onClick: () => openPlanSheet(null) } });
  backBtn.onclick = () => { location.hash = '#/faith'; };
  view.innerHTML = '<div class="spinner" role="status" aria-label="불러오는 중"></div>';
  const { data, error } = await planQuery(c => sb.from('qt_plans').select(c).order('plan_date').limit(1500));
  if (location.hash !== '#/qt/plan') return;
  if (error) { view.innerHTML = `<div class="blank">${esc(koError(error))}</div>`; return; }
  const today = toISO(today0());
  const next = data.filter(p => p.plan_date >= today), past = data.filter(p => p.plan_date < today).reverse();
  const row = p => {
    const ref = planRef(p), have = PLAN_PARTS.filter(([k]) => p[k]).map(x => x[1]);
    return `
    <button class="plrow" data-id="${p.id}" type="button">
      <small>${qtDate(p.plan_date)}${p.plan_date === today ? ' · 오늘' : ''}</small>
      <b>${esc(planName(p))}</b>
      <span>${p.title && ref ? esc(ref) + ' · ' : ''}${have.length ? have.join(', ') + ' 있음' : '글은 아직 없음'}</span>
    </button>`;
  };
  view.innerHTML = `
    <p class="hubline">날짜마다 큐티를 미리 넣어 두면, 그날 믿음 탭에 제목과 본문 위치가 보이고 누르면 본문, 해설, 에세이가 열려요. 둘에게 똑같이 보입니다.</p>
    <button class="btn" id="plBulk" type="button">여러 날 한꺼번에 넣기</button>
    <h2 class="hmark green">앞으로 ${next.length}일</h2>
    ${next.length ? next.map(row).join('') : '<p class="hint">넣어 둔 큐티가 없어요. 오른쪽 위 + 버튼이나 위 버튼으로 넣어 보세요.</p>'}
    ${past.length ? `<h2 class="hmark">지난 큐티 ${past.length}일</h2>${past.slice(0, 60).map(row).join('')}` : ''}`;
  document.getElementById('plBulk').onclick = () => openPlanBulk();
  view.querySelectorAll('.plrow').forEach(b => { b.onclick = () => openPlanSheet(data.find(p => p.id === b.dataset.id)); });
}

// 하루 치 넣기 / 고치기. 같은 날짜에 이미 있으면 새 내용으로 바뀐다.
function openPlanSheet(p) {
  const sh = makeSheet(p ? '큐티 고치기' : '큐티 넣기', `
    <details class="ppaste"${p ? '' : ' open'}>
      <summary>하루 치 글 통째로 붙여 넣기</summary>
      <p class="hint">큐티 글 전체를 복사해 붙이고 "자동으로 나누기"를 누르면 날짜, 제목, 본문 위치, 본문, 해설, 에세이로 나뉘어 아래 칸에 들어가요. 찬송과 기도는 빠집니다.</p>
      <textarea id="plPaste" class="ptext" rows="5" placeholder="여기에 붙여 넣기" aria-label="큐티 글 전체"></textarea>
      <button class="btn small" id="plSplit" type="button">자동으로 나누기</button>
    </details>
    <div class="rowline">날짜<span><input type="date" name="date" value="${p?.plan_date || toISO(today0())}" aria-label="날짜" required></span></div>
    <input name="title" class="ptitle" maxlength="80" placeholder="큐티 제목" value="${esc(p?.title || '')}" aria-label="큐티 제목">
    <div class="rowline">본문 위치<span class="spass">
      <select name="book" aria-label="성경 책"><option value="">책 선택</option>${BOOKS.map(b => `<option value="${b.no}" ${p?.book === b.no ? 'selected' : ''}>${b.name}</option>`).join('')}</select>
      <input name="passage" maxlength="60" placeholder="예: 3장 16-21절" value="${esc(p?.passage || '')}" aria-label="장과 절"></span></div>
    ${PLAN_PARTS.map(([k, name, ph]) => `
      <label class="plabel" for="pl_${k}">${name}</label>
      <textarea id="pl_${k}" name="${k}" class="ptext" maxlength="${PLAN_MAX}" rows="6" placeholder="${ph} 비워 두어도 됩니다.">${esc(p?.[k] || '')}</textarea>`).join('')}`,
    !!p, '이 날짜의 큐티 삭제');
  sh.form.classList.add('tall');
  document.getElementById('plSplit').onclick = () => {
    const r = parseQtPaste(document.getElementById('plPaste').value), f = sh.form;
    if (!r) { sh.msg.textContent = '"성경 본문"이라는 줄을 찾지 못해 나누지 못했어요. 아래 칸에 직접 넣어 주세요.'; return; }
    if (r.plan_date) f.date.value = r.plan_date;
    f.title.value = r.title; f.book.value = r.book || ''; f.passage.value = r.passage;
    PLAN_PARTS.forEach(([k]) => { f[k].value = r[k]; });
    f.querySelector('.ppaste').open = false;
    sh.msg.textContent = '나눠서 아래 칸에 넣었어요. 확인하고 위의 ✓ 를 누르면 저장됩니다.';
  };
  sh.form.onsubmit = async e => {
    e.preventDefault();
    const f = sh.form;
    const row = { plan_date: f.date.value, title: f.title.value.trim(), book: +f.book.value || null, passage: f.passage.value.trim(),
      body: f.body.value.trim(), commentary: f.commentary.value.trim(), essay: f.essay.value.trim() };
    if (!row.title && !row.book && !row.passage) { sh.msg.textContent = '제목이나 본문 위치 가운데 하나는 적어 주세요.'; return; }
    const btn = f.querySelector('.ok'); btn.disabled = true;
    const { error } = p && p.plan_date === row.plan_date
      ? await sb.from('qt_plans').update(row).eq('id', p.id)
      : await sb.from('qt_plans').upsert({ ...row, couple_id: state.couple.id }, { onConflict: 'couple_id,plan_date' });
    if (error) { btn.disabled = false; sh.msg.textContent = koError(error); return; }
    if (p && p.plan_date !== row.plan_date) await sb.from('qt_plans').delete().eq('id', p.id);   // 날짜를 옮긴 경우 예전 날짜 것은 지운다
    sh.close();
    if (location.hash.startsWith('#/qt/day-') && location.hash !== '#/qt/day-' + row.plan_date) location.hash = '#/qt/day-' + row.plan_date; else route();
  };
  if (sh.del) sh.del.onclick = async () => {
    if (!confirm('이 날짜의 큐티를 삭제할까요?')) return;
    const { error } = await sb.from('qt_plans').delete().eq('id', p.id);
    if (error) { sh.msg.textContent = koError(error); return; }
    sh.close();
    if (location.hash.startsWith('#/qt/day-')) location.hash = '#/qt/plan'; else route();
  };
}

// 여러 날 한꺼번에: 한 줄에 하루씩 "날짜 책 장절 | 제목". 본문·해설·에세이는 하루씩 여는 화면에서 넣는다.
function openPlanBulk() {
  const sh = makeSheet('여러 날 한꺼번에 넣기', `
    <p class="hint">한 줄에 하루씩 "날짜 본문 위치 | 제목" 순서로 적어 주세요. 제목은 빼도 됩니다. 엑셀에서 날짜, 본문 위치, 제목 세 칸을 복사해 붙여도 됩니다. 이미 넣은 날짜는 제목과 본문 위치만 새 것으로 바뀌어요.</p>
    <textarea name="lines" class="plainbody" rows="10" placeholder="12/11 요한복음 3장 1-15절 | 거듭남&#10;12/12 요한복음 3장 16-21절 | 이처럼 사랑하사&#10;2027-01-01 시편 1편" aria-label="날짜와 본문 위치, 제목" required></textarea>`);
  sh.form.classList.add('tall');
  sh.form.onsubmit = async e => {
    e.preventDefault();
    const lines = sh.form.lines.value.split('\n').map(l => l.trim()).filter(Boolean);
    const bad = [], byDate = new Map();
    for (const l of lines) { const r = parsePlanLine(l); if (r) byDate.set(r.plan_date, { ...r, couple_id: state.couple.id }); else bad.push(l); }
    if (bad.length) { sh.msg.textContent = `날짜를 읽지 못한 줄이 ${bad.length}개 있어요: ${bad.slice(0, 3).join(' / ')}`; return; }
    if (!byDate.size) return;
    const btn = sh.form.querySelector('.ok'); btn.disabled = true;
    const { error } = await sb.from('qt_plans').upsert([...byDate.values()], { onConflict: 'couple_id,plan_date' });
    if (error) { btn.disabled = false; sh.msg.textContent = koError(error); return; }
    sh.close(); route();
  };
}
