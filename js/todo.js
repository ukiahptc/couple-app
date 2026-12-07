// ───────── 할 일 (To-Do) ─────────
// 둘 다 하는 일 / 각자 맡은 일을 카테고리와 주기로 관리한다. 날짜마다 체크하고, 안 한 횟수를 보여 준다.
// '둘 다'인 할 일은 두 사람이 각자 체크한다.
const TODO_REPEAT = { none: '한 번만', daily: '매일', weekly: '매주', monthly: '매월' };
const TODO_CATS = ['건강', '신앙', '생활', '데이트'];
const todo = { rows: [], done: new Set(), date: null, cat: '', view: 'day' };
const todoKey = (id, uid, iso) => `${id}|${uid}|${iso}`;

async function loadTodos() {
  const { data, error } = await sb.from('todos').select('*').order('created_at');
  if (error) throw error;
  todo.rows = data;
  const set = new Set(), ever = new Set();
  for (let from = 0; ; from += 1000) {
    const r = await sb.from('todo_done').select('todo_id, user_id, done_date').order('done_date').range(from, from + 999);
    if (r.error) throw r.error;
    r.data.forEach(d => { set.add(todoKey(d.todo_id, d.user_id, d.done_date)); ever.add(d.todo_id + '|' + d.user_id); });
    if (r.data.length < 1000) break;
  }
  todo.done = set; todo.ever = ever;
}

// 이 할 일을 하는 사람들
const todoUsers = t => (t.owner_id ? [t.owner_id] : state.members.map(m => m.user_id));
// iso 날짜가 이 할 일을 하는 날인지 (한 번만은 시작일 하루)
function todoOn(t, iso) {
  if (iso < t.start_date || (t.end_date && iso > t.end_date)) return false;
  if (t.repeat_rule === 'daily') return true;
  if (t.repeat_rule === 'none') return iso === t.start_date;
  const d = parseDate(iso);
  if (t.repeat_rule === 'weekly') return (t.weekdays?.length ? t.weekdays : [parseDate(t.start_date).getDay()]).includes(d.getDay());
  const want = parseDate(t.start_date).getDate(), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return d.getDate() === Math.min(want, last);   // 31일 시작인데 30일까지인 달은 말일에 한다
}
// 한 번만 하는 일은 할 때까지 매일 따라온다. iso 날짜 화면에 보여 줄지.
function todoShown(t, iso) {
  if (t.repeat_rule !== 'none') return todoOn(t, iso);
  if (iso < t.start_date) return false;
  return todoUsers(t).some(u => !todo.ever.has(t.id + '|' + u) || todo.done.has(todoKey(t.id, u, iso)));
}
// 어제까지 안 한 횟수. 한 번만 하는 일은 아직 안 했으면 지난 날 수를 돌려준다.
function todoMissed(t, uid, today) {
  if (t.repeat_rule === 'none') return todo.ever.has(t.id + '|' + uid) || today <= t.start_date ? 0 : Math.round((parseDate(today) - parseDate(t.start_date)) / 864e5);
  let n = 0;
  const d = parseDate(t.start_date), end = t.end_date && t.end_date < today ? t.end_date : null;
  for (let i = 0; i < 1100; i++, d.setDate(d.getDate() + 1)) {
    const iso = toISO(d);
    if (iso >= today || (end && iso > end)) break;
    if (todoOn(t, iso) && !todo.done.has(todoKey(t.id, uid, iso))) n++;
  }
  return n;
}
const todoRule = t => (t.repeat_rule === 'weekly' ? '매주 ' + (t.weekdays?.length ? t.weekdays : [parseDate(t.start_date).getDay()]).slice().sort().map(w => WEEK[w]).join('·')
  : t.repeat_rule === 'monthly' ? `매월 ${parseDate(t.start_date).getDate()}일` : TODO_REPEAT[t.repeat_rule]);

async function renderTodo() {
  setHeader('할 일', { action: { icon: 'plus', label: '할 일 추가', onClick: () => openTodoSheet(null) } });
  if (!todo.date) todo.date = toISO(new Date());
  view.innerHTML = '<div class="spinner" role="status" aria-label="불러오는 중"></div>';
  try { await loadTodos(); }
  catch (e) {
    if (location.hash === '#/todo') view.innerHTML = '<div class="empty"><p>할 일을 쓰려면 Supabase에서 021_todos.sql을 한 번 실행해 주세요.</p></div>';
    return;
  }
  if (location.hash === '#/todo') drawTodo();
}

function drawTodo() {
  const today = toISO(new Date()), day = todo.date, names = ownerNames(), me = state.user.id;
  const nick = uid => (uid === me ? names.me : names.pt || '상대방');
  const cats = [...new Set(todo.rows.map(t => t.category))];
  if (todo.cat && !cats.includes(todo.cat)) todo.cat = '';
  const inCat = t => !todo.cat || t.category === todo.cat;
  const list = todo.rows.filter(t => inCat(t) && (todo.view === 'all' || todoShown(t, day)));
  // 안 한 횟수 표시: 한 번만은 '3일 지남', 반복은 '안 한 날 3번'
  const miss = (t, uid) => { const n = todoMissed(t, uid, today); return n ? `<i class="tmiss">${t.repeat_rule === 'none' ? `${n}일 지남` : `안 한 날 ${n}번`}</i>` : ''; };
  const row = t => {
    const users = todoUsers(t), mine = users.includes(me), key = ownerKey(t.owner_id);
    const did = u => todo.done.has(todoKey(t.id, u, day));
    const others = users.filter(u => u !== me);
    return `<div class="trow ${mine && did(me) ? 'done' : ''}">
      ${todo.view === 'day' ? `<button class="tcheck ${mine ? (did(me) ? 'on' : '') : (did(others[0]) ? 'on other' : 'other')}" data-check="${t.id}" ${mine && day <= today ? '' : 'disabled'}
        aria-pressed="${mine ? did(me) : did(others[0])}" aria-label="${esc(t.title)} ${mine ? '완료 표시' : '상대방 할 일'}">${(mine ? did(me) : did(others[0])) ? '✓' : ''}</button>` : ''}
      <button class="tmain" data-edit="${t.id}">
        <b>${esc(t.title)}</b>
        <small><i class="odot ${key}"></i>${esc(key === 'us' ? '둘 다' : names[key] || '')} · ${todoRule(t)}${t.end_date ? ` · ${t.end_date.slice(5).replace('-', '/')}까지` : ''}</small>
        <small class="tstat">${users.map(u => `${users.length > 1 ? `<span>${esc(nick(u))}${todo.view === 'day' ? (did(u) ? ' ✓' : ' ·') : ''}</span>` : ''}${miss(t, u)}`).join(' ') || ''}</small>
      </button>
    </div>`;
  };
  const groups = [...new Set(list.map(t => t.category))];
  const mineToday = todo.rows.filter(t => todoShown(t, day) && todoUsers(t).includes(me));
  const doneToday = mineToday.filter(t => todo.done.has(todoKey(t.id, me, day))).length;
  const d = parseDate(day);
  view.innerHTML = `
    <nav class="shoptabs"><a href="#" data-view="day" ${todo.view === 'day' ? 'aria-current="page"' : ''}>날짜별</a><a href="#" data-view="all" ${todo.view === 'all' ? 'aria-current="page"' : ''}>전체 목록</a></nav>
    ${todo.view === 'day' ? `
    <div class="tdate"><button id="tPrev" aria-label="전날">‹</button>
      <b>${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일${day === today ? ' · 오늘' : ''}</b>
      <button id="tNext" aria-label="다음 날">›</button></div>
    <div class="bnote tnote2"><div class="bprog"><b>${esc(names.me)}</b><span>${doneToday} / ${mineToday.length}개 완료</span></div>
      <div class="bbar"><i style="width:${mineToday.length ? doneToday / mineToday.length * 100 : 0}%"></i></div></div>` : ''}
    ${cats.length > 1 ? `<div class="tcats"><button class="fchip ${todo.cat ? '' : 'on'}" data-cat="">전체</button>${cats.map(c => `<button class="fchip ${todo.cat === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    ${groups.length ? groups.map(c => `<h2 class="hmark ${c === '신앙' ? 'green' : ''}">${esc(c)}</h2>${list.filter(t => t.category === c).map(row).join('')}`).join('')
      : `<div class="blank">${todo.rows.length ? (todo.view === 'day' ? '이날은 할 일이 없어요' : '이 카테고리에는 할 일이 없어요') : '오른쪽 위 + 버튼으로 첫 할 일을 만들어 보세요'}</div>`}
    ${todo.view === 'day' && day > today ? '<p class="hint">아직 오지 않은 날은 체크할 수 없어요.</p>' : ''}
    <p class="hint">‘안 한 날’은 시작일부터 어제까지, 하기로 한 날 중 체크하지 않은 날을 세요. 지난 날짜로 가서 체크하면 줄어들어요.</p>`;

  const keep = fn => { const y = window.scrollY; fn(); drawTodo(); window.scrollTo(0, y); };
  view.querySelectorAll('[data-view]').forEach(a => { a.onclick = e => { e.preventDefault(); todo.view = a.dataset.view; drawTodo(); }; });
  view.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => keep(() => { todo.cat = b.dataset.cat; }); });
  const move = n => { const x = parseDate(todo.date); x.setDate(x.getDate() + n); todo.date = toISO(x); drawTodo(); };
  const prev = document.getElementById('tPrev'), next = document.getElementById('tNext');
  if (prev) { prev.onclick = () => move(-1); next.onclick = () => move(1); }
  view.querySelectorAll('[data-edit]').forEach(b => { b.onclick = () => openTodoSheet(todo.rows.find(t => t.id === b.dataset.edit)); });
  view.querySelectorAll('[data-check]:not([disabled])').forEach(b => { b.onclick = async () => {
    const id = b.dataset.check, k = todoKey(id, me, day), was = todo.done.has(k);
    // 먼저 화면에 반영하고, 저장이 안 되면 되돌린다
    keep(() => { was ? todo.done.delete(k) : (todo.done.add(k), todo.ever.add(id + '|' + me)); });
    const r = was ? await sb.from('todo_done').delete().eq('todo_id', id).eq('user_id', me).eq('done_date', day)
      : await sb.from('todo_done').insert({ todo_id: id, done_date: day });
    if (r.error) { alert('저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); renderTodo(); }
    else if (was) loadTodos().then(() => { if (location.hash === '#/todo') keep(() => {}); }, () => {});   // '한 번이라도 했는지'를 다시 센다
  }; });
}

// 할 일 추가 / 수정
function openTodoSheet(t) {
  const names = ownerNames(), today = toISO(new Date());
  const v = t || { owner_id: null, title: '', category: todo.cat || '', repeat_rule: 'daily', weekdays: [], start_date: todo.date || today, end_date: null };
  let owner = t ? ownerKey(t.owner_id) : 'us';
  let days = new Set(v.weekdays?.length ? v.weekdays : [parseDate(v.start_date).getDay()]);
  const cats = [...new Set([...todo.rows.map(x => x.category), ...TODO_CATS])];
  const { sheet, form, msg, close, del } = makeSheet(t ? '할 일 수정' : '할 일 추가', `
    <div class="ownrow" id="tdOwner"></div>
    <input name="title" class="titleinput" maxlength="60" placeholder="할 일" value="${esc(v.title)}" aria-label="할 일" required>
    <div class="rowline placeline">카테고리<span><input name="category" maxlength="12" placeholder="직접 입력" value="${esc(v.category)}" aria-label="카테고리"></span></div>
    <div class="tcats" id="tdCats">${cats.map(c => `<button type="button" class="fchip" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <label class="rowline">주기<select name="repeat">${Object.entries(TODO_REPEAT).map(([k, l]) => `<option value="${k}" ${v.repeat_rule === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="tdays" id="tdDays"></div>
    <div class="rowline">시작일<span><input type="date" name="sd" value="${v.start_date}" aria-label="시작일" required></span></div>
    <label class="rowline">종료일 정하기<input type="checkbox" name="hasEnd" class="switch" ${v.end_date ? 'checked' : ''}></label>
    <div class="rowline" id="tdEnd">종료일<span><input type="date" name="ed" value="${v.end_date || ''}" aria-label="종료일"></span></div>`, !!t, '이 할 일 삭제');

  const drawOwner = () => {
    sheet.querySelector('#tdOwner').innerHTML = ['us', 'me', 'pt'].filter(k => names[k]).map(k =>
      `<button type="button" class="ownchip ${k} ${owner === k ? 'on' : ''}" data-o="${k}" aria-pressed="${owner === k}">${esc(k === 'us' ? '둘 다' : names[k])}</button>`).join('');
    sheet.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { owner = b.dataset.o; drawOwner(); }; });
  };
  drawOwner();
  const drawCats = () => sheet.querySelectorAll('#tdCats [data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === form.category.value.trim()));
  sheet.querySelectorAll('#tdCats [data-c]').forEach(b => { b.onclick = () => { form.category.value = b.dataset.c; drawCats(); }; });
  form.category.oninput = drawCats; drawCats();
  const drawDays = () => {
    const box = sheet.querySelector('#tdDays');
    box.hidden = form.repeat.value !== 'weekly';
    box.innerHTML = WEEK.map((w, i) => `<button type="button" class="fchip ${days.has(i) ? 'on' : ''}" data-w="${i}" aria-pressed="${days.has(i)}">${w}</button>`).join('');
    box.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => { const i = Number(b.dataset.w); days.has(i) ? days.delete(i) : days.add(i); drawDays(); }; });
    sheet.querySelector('#tdEnd').hidden = !form.hasEnd.checked || form.repeat.value === 'none';
    form.hasEnd.closest('label').hidden = form.repeat.value === 'none';
  };
  form.repeat.onchange = form.hasEnd.onchange = drawDays; drawDays();

  form.onsubmit = async e => {
    e.preventDefault();
    const rep = form.repeat.value, hasEnd = rep !== 'none' && form.hasEnd.checked;
    const row = {
      owner_id: owner === 'us' ? null : owner === 'me' ? state.user.id : names.ptId,
      title: form.title.value.trim(), category: form.category.value.trim() || '기타',
      repeat_rule: rep, weekdays: rep === 'weekly' ? [...days].sort() : [],
      start_date: form.sd.value, end_date: hasEnd ? form.ed.value || null : null,
    };
    if (!row.title) { msg.textContent = '할 일을 입력해 주세요.'; return; }
    if (rep === 'weekly' && !row.weekdays.length) { msg.textContent = '요일을 하나 이상 골라 주세요.'; return; }
    if (hasEnd && !row.end_date) { msg.textContent = '종료일을 넣거나 ‘종료일 정하기’를 꺼 주세요.'; return; }
    if (row.end_date && row.end_date < row.start_date) { msg.textContent = '종료일이 시작일보다 빠릅니다.'; return; }
    const btn = form.querySelector('.ok'); btn.disabled = true;
    const { error } = t ? await sb.from('todos').update(row).eq('id', t.id) : await sb.from('todos').insert(row);
    if (error) { btn.disabled = false; msg.textContent = koError(error); return; }
    if (!t) notifyPartner('할 일을 추가했어요', `${row.category} · ${row.title} (${TODO_REPEAT[rep]})`, '#/todo');
    close(); renderTodo();
  };
  if (del) del.onclick = async () => {
    if (!confirm(`'${t.title}' 할 일을 삭제할까요? 체크한 기록도 함께 지워집니다.`)) return;
    const { error } = await sb.from('todos').delete().eq('id', t.id);
    if (error) { msg.textContent = koError(error); return; }
    close(); renderTodo();
  };
  if (!t) form.title.focus();
}
