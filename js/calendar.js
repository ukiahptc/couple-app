// ───────── 커플 캘린더 ─────────
// 일정의 날짜와 시간은 'YYYY-MM-DD', 'HH:MM' 글자 그대로 저장한다 (시간대 변환 없음).
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const REPEAT_LABEL = { none: '안 함', weekly: '매주', monthly: '매월', yearly: '매년' };

// 화면이 바뀌어도 기억할 캘린더 상태
const cal = { y: null, m: null, sel: null, filter: { me: true, pt: true, us: true }, events: [], anns: [] };

// 'HH:MM' → '오후 8:00'
function fmtTime(t) {
  const [h, m] = t.split(':').map(Number);
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}`;
}

// 누구 일정인지: 'me' 나 / 'pt' 상대 / 'us' 우리
function ownerKey(ownerId) {
  if (!ownerId) return 'us';
  return ownerId === state.user.id ? 'me' : 'pt';
}
function ownerNames() {
  const me = state.members.find(m => m.user_id === state.user.id);
  const pt = state.members.find(m => m.user_id !== state.user.id);
  return { me: me?.nickname || '나', pt: pt?.nickname || null, us: '우리', ptId: pt?.user_id || null };
}

// 이 일정이 base 날짜에 '시작'하는지 (반복 규칙 포함)
function startsOn(ev, base) {
  const start = parseDate(ev.start_date);
  if (base < start) return false;
  if (ev.repeat_rule !== 'none') {
    if (ev.repeat_until && base > parseDate(ev.repeat_until)) return false;   // 반복이 끝난 뒤
    if (ev.skip_dates?.length && ev.skip_dates.includes(toISO(base))) return false;   // 그날만 뺀 날
  }
  switch (ev.repeat_rule) {
    case 'weekly':  return diffDays(base, start) % 7 === 0;
    case 'monthly': return base.getDate() === start.getDate();
    case 'yearly':  return base.getDate() === start.getDate() && base.getMonth() === start.getMonth();
    default:        return base.getTime() === start.getTime();
  }
}

// 이 일정이 date 날짜에 걸쳐 있으면 그 회차가 시작하는 날짜('YYYY-MM-DD')를, 아니면 null 을 돌려준다
// (여러 날 일정이면 기간 안의 모든 날이 해당된다)
function occStart(ev, date) {
  const span = Math.min(diffDays(parseDate(ev.end_date), parseDate(ev.start_date)), 60);
  for (let k = 0; k <= span; k++) {
    const base = new Date(date); base.setDate(base.getDate() - k);
    if (startsOn(ev, base)) return toISO(base);
  }
  return null;
}

// 그날 보여 줄 것들: 일정 + 기념일. 시간 순으로 정렬한다.
function itemsOn(date, events, anns, filter) {
  const list = [];
  for (const ev of events) {
    if (filter && !filter[ownerKey(ev.owner_id)]) continue;
    const occ = occStart(ev, date);
    if (occ) list.push({ kind: 'event', key: ownerKey(ev.owner_id), title: ev.title, time: ev.start_time?.slice(0, 5) || '', ev, occ });
  }
  if (!filter || filter.us) {
    for (const a of anns) if (a.date.getTime() === date.getTime()) list.push({ kind: 'ann', key: 'us', title: a.title, time: '' });
  }
  return list.sort((a, b) => a.time.localeCompare(b.time));
}

// 달력에 표시할 기념일 (자동 계산 + 직접 등록). from~to 사이 해마다 반복되는 날도 펼친다.
function annsForRange(rows, from, to) {
  const out = [], sd = state.couple.start_date;
  if (sd) {
    const start = parseDate(sd);
    for (let k = 100; ; k += 100) {
      const d = new Date(start); d.setDate(d.getDate() + k - 1);
      if (d > to) break;
      if (d >= from) out.push({ title: `${k}일`, date: d });
    }
    for (let y = from.getFullYear(); y <= to.getFullYear(); y++) {
      const d = new Date(y, start.getMonth(), start.getDate());
      if (y > start.getFullYear() && d >= from && d <= to) out.push({ title: `${y - start.getFullYear()}주년`, date: d });
    }
  }
  for (const r of rows) {
    const base = parseDate(r.date);
    if (!r.repeat_yearly) { if (base >= from && base <= to) out.push({ title: r.title, date: base }); continue; }
    for (let y = from.getFullYear(); y <= to.getFullYear(); y++) {
      const d = new Date(y, base.getMonth(), base.getDate());
      if (d >= from && d <= to) out.push({ title: r.title, date: d });
    }
  }
  return out;
}

// 일정 불러오기. 장소 칸(017_event_place.sql)이 아직 없으면 장소 없이 읽는다.
let placeCol;   // true: 장소 칸 있음, false: 없음
async function loadEvents() {
  const run = () => withPhotos('events', extra => sb.from('events').select('id, owner_id, title, start_date, start_time, end_date, end_time, repeat_rule, repeat_until, skip_dates, memo' + (placeCol === false ? '' : ', place') + extra));
  let r = await run();
  if (r.error && /place/.test(r.error.message || '')) { placeCol = false; r = await run(); }
  else if (!r.error) placeCol = placeCol !== false;
  return r;
}

async function renderCalendar() {
  const t = today0();
  if (cal.y === null) { cal.y = t.getFullYear(); cal.m = t.getMonth(); cal.sel = toISO(t); }
  setHeader('커플 캘린더', { back: true, action: { icon: 'plus', label: '일정 추가', onClick: () => openEventSheet(null) } });
  view.innerHTML = '<div class="spinner" role="status" aria-label="불러오는 중"></div>';

  const [ev, an] = await Promise.all([
    loadEvents(),
    sb.from('anniversaries').select('title, date, repeat_yearly'),
  ]);
  if (location.hash !== '#/calendar') return;
  cal.events = ev.data || []; cal.annRows = an.data || [];
  cal.error = ev.error;
  drawCalendar();
}

function drawCalendar() {
  const t = today0(), names = ownerNames();
  const first = new Date(cal.y, cal.m, 1), last = new Date(cal.y, cal.m + 1, 0);
  const gridStart = new Date(first); gridStart.setDate(1 - first.getDay());          // 그 주 일요일
  const gridEnd = new Date(last); gridEnd.setDate(last.getDate() + 6 - last.getDay()); // 그 주 토요일
  const anns = annsForRange(cal.annRows, gridStart, gridEnd);

  let cells = '';
  for (let d = new Date(gridStart); d <= gridEnd; d.setDate(d.getDate() + 1)) {
    const iso = toISO(d), dow = d.getDay();
    const items = itemsOn(new Date(d), cal.events, anns, cal.filter);
    const cls = ['cell', d.getMonth() !== cal.m ? 'other' : '', dow === 0 ? 'sun' : dow === 6 ? 'sat' : '',
      iso === toISO(t) ? 'today' : '', iso === cal.sel ? 'sel' : ''].join(' ');
    cells += `
      <button class="${cls}" data-date="${iso}" aria-label="${d.getMonth() + 1}월 ${d.getDate()}일, 일정 ${items.length}개">
        <span class="num">${d.getDate()}</span>
        ${items.slice(0, 2).map(x => `<span class="evchip ${x.key}">${esc(x.title)}</span>`).join('')}
        ${items.length > 2 ? `<span class="more">+${items.length - 2}</span>` : ''}
      </button>`;
  }

  const selDate = parseDate(cal.sel);
  const selAnns = annsForRange(cal.annRows, selDate, selDate);
  const selItems = itemsOn(selDate, cal.events, selAnns, cal.filter);
  const chip = (key, label) => label ? `
    <button class="ownchip ${key} ${cal.filter[key] ? 'on' : ''}" data-filter="${key}" aria-pressed="${cal.filter[key]}">${esc(label)}</button>` : '';

  view.innerHTML = `
    <div class="calhead">
      <button class="iconbtn" id="prevM" aria-label="이전 달">${icon('back')}</button>
      <button class="monthbtn" id="todayBtn">${cal.y}년 ${cal.m + 1}월</button>
      <button class="iconbtn" id="nextM" aria-label="다음 달">${icon('chevron')}</button>
    </div>
    <div class="ownrow">${chip('me', names.me)}${chip('pt', names.pt)}${chip('us', names.us)}</div>
    ${cal.error ? `<div class="blank">일정을 불러오지 못했습니다. (${esc(koError(cal.error))})</div>` : ''}
    <div class="calgrid whead">${WEEK.map((w, i) => `<span class="${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${w}</span>`).join('')}</div>
    <div class="calgrid">${cells}</div>

    <h2 class="daytitle">${selDate.getMonth() + 1}월 ${selDate.getDate()}일 ${WEEK[selDate.getDay()]}요일</h2>
    ${selItems.length ? selItems.map((x, i) => `
      <button class="evcard ${x.key}" data-i="${i}">
        <span class="evtime">${x.kind === 'ann' ? '기념일' : x.time
          ? `${fmtTime(x.time)}${x.ev.end_time ? `<small>~ ${fmtTime(x.ev.end_time.slice(0, 5))}</small>` : ''}` : '하루 종일'}</span>
        <span class="evtitle">${esc(x.title)}<small class="evwho"><i class="odot ${x.key}"></i>${esc(names[x.key] || '')}${x.ev?.place ? ` · 📍 ${esc(x.ev.place)}` : ''}</small></span>
        ${x.ev?.photos?.length ? `<span class="evphoto" data-p="${esc(x.ev.photos[0])}" aria-label="사진 ${x.ev.photos.length}장"></span>` : ''}
      </button>`).join('')
      : '<div class="blank">이날은 일정이 없어요</div>'}`;

  const move = n => { const d = new Date(cal.y, cal.m + n, 1); cal.y = d.getFullYear(); cal.m = d.getMonth(); drawCalendar(); };
  document.getElementById('prevM').onclick = () => move(-1);
  document.getElementById('nextM').onclick = () => move(1);
  document.getElementById('todayBtn').onclick = () => { cal.y = t.getFullYear(); cal.m = t.getMonth(); cal.sel = toISO(t); drawCalendar(); };
  view.querySelectorAll('[data-filter]').forEach(b => { b.onclick = () => { cal.filter[b.dataset.filter] = !cal.filter[b.dataset.filter]; drawCalendar(); }; });
  view.querySelectorAll('.cell').forEach(b => { b.onclick = () => {
    cal.sel = b.dataset.date;
    const d = parseDate(cal.sel); cal.y = d.getFullYear(); cal.m = d.getMonth();   // 흐린 날짜를 누르면 그 달로 이동
    const y = window.scrollY; drawCalendar(); window.scrollTo(0, y);
  }; });
  const thumbs = [...view.querySelectorAll('.evphoto')];
  if (thumbs.length) photoUrls(thumbs.map(s => s.dataset.p)).then(u => thumbs.forEach(s => { if (u[s.dataset.p]) s.innerHTML = `<img src="${esc(u[s.dataset.p])}" alt="">`; }));
  view.querySelectorAll('.evcard').forEach(b => { b.onclick = () => {
    const x = selItems[Number(b.dataset.i)];
    if (x.kind === 'ann') location.hash = '#/dday'; else openEventSheet(x.ev, x.occ);
  }; });
}

// 날짜 글자('YYYY-MM-DD')를 n일 옮긴다
function shiftISO(iso, n) { const d = parseDate(iso); d.setDate(d.getDate() + n); return toISO(d); }

// 반복 일정을 고치거나 지울 때 어디까지 적용할지 묻는다. 'one' | 'after' | 'all' 또는 취소하면 null.
function askScope(title, keys, danger) {
  const LABEL = { one: ['이 날짜만', '고른 날 하루만'], after: ['이 일정과 그 뒤', '고른 날부터 이후 전부'], all: ['반복 일정 전체', '지난 날짜까지 모두'] };
  return new Promise(done => {
    const box = document.createElement('div');
    box.className = 'sheet scope';
    box.innerHTML = `
      <div class="scopebody" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <b>${esc(title)}</b>
        ${keys.map(k => `<button type="button" class="scopebtn ${danger ? 'danger' : ''}" data-k="${k}">${LABEL[k][0]}<small>${LABEL[k][1]}</small></button>`).join('')}
        <button type="button" class="link" data-k="">취소</button>
      </div>`;
    document.body.appendChild(box);
    const end = k => { box.remove(); done(k || null); };
    box.onclick = e => { if (e.target === box) end(null); };
    box.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => end(b.dataset.k); });
    box.querySelector('[data-k]').focus();
  });
}

// 지워도 되는 사진만 고른다: 반복 일정을 나누면 두 일정이 같은 사진을 가리킬 수 있다
function unsharedPhotos(paths, ...ids) {
  const used = new Set(cal.events.filter(e => !ids.includes(e.id)).flatMap(e => e.photos || []));
  return paths.filter(p => !used.has(p));
}

// ───────── 일정 추가 / 수정 화면 (아래에서 올라오는 시트) ─────────
// occ: 반복 일정에서 누른 회차의 시작 날짜. 화면에는 그 회차의 날짜를 보여 준다.
function openEventSheet(ev, occ) {
  const names = ownerNames();
  const repeating = !!ev && ev.repeat_rule !== 'none';
  occ = repeating ? (occ || ev.start_date) : null;
  const span0 = ev ? diffDays(parseDate(ev.end_date), parseDate(ev.start_date)) : 0;
  const v = ev ? { ...ev, ...(repeating ? { start_date: occ, end_date: shiftISO(occ, span0) } : {}), start_time: ev.start_time?.slice(0, 5) || '', end_time: ev.end_time?.slice(0, 5) || '' }
    : { owner_id: state.user.id, title: '', start_date: cal.sel, start_time: '09:00', end_date: cal.sel, end_time: '10:00', repeat_rule: 'none', memo: '' };
  let owner = ev ? ownerKey(ev.owner_id) : 'me';
  const allDay = ev ? !ev.start_time : false;

  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.innerHTML = `
    <form class="sheetbody form" role="dialog" aria-modal="true" aria-label="${ev ? '일정 수정' : '일정 추가'}">
      <div class="sheethead">
        <button type="button" class="roundbtn" id="shClose" aria-label="닫기">${icon('close')}</button>
        <b>${ev ? '일정 수정' : '일정 추가'}</b>
        <button type="submit" class="roundbtn ok" aria-label="저장">${icon('check')}</button>
      </div>
      <div class="ownrow" id="shOwner"></div>
      <label class="sr">제목</label>
      <input name="title" class="titleinput" maxlength="60" placeholder="제목" value="${esc(v.title)}" aria-label="제목" required>
      <label class="rowline">하루 종일<input type="checkbox" name="allday" class="switch" ${allDay ? 'checked' : ''}></label>
      <div class="rowline">시작<span><input type="date" name="sd" value="${v.start_date}" aria-label="시작 날짜" required>
        <input type="time" name="st" value="${v.start_time}" aria-label="시작 시간"></span></div>
      <div class="rowline">종료<span><input type="date" name="ed" value="${v.end_date}" aria-label="종료 날짜" required>
        <input type="time" name="et" value="${v.end_time}" aria-label="종료 시간"></span></div>
      <div class="rowline placeline">장소<span><input name="place" maxlength="80" placeholder="어디에서?" value="${esc(v.place || '')}" aria-label="장소">
        <a id="shMap" class="maplink" target="_blank" rel="noopener" hidden>지도</a></span></div>
      <label class="rowline">반복<select name="repeat">${Object.entries(REPEAT_LABEL).map(([k, l]) =>
        `<option value="${k}" ${v.repeat_rule === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <textarea name="memo" maxlength="500" placeholder="메모" aria-label="메모" rows="4">${esc(v.memo || '')}</textarea>
      <div class="shotrow" id="shShots"></div>
      <p class="msg" id="shMsg" role="alert"></p>
      ${ev ? '<button type="button" class="link danger" id="shDel">이 일정 삭제</button>' : ''}
    </form>`;
  document.body.appendChild(sheet);
  document.body.classList.add('noscroll');
  const form = sheet.querySelector('form'), msg = sheet.querySelector('#shMsg');
  const guard = protectSheet(sheet, ev ? '일정 수정' : '일정 추가');
  const close = () => { guard.clear(); sheet.remove(); document.body.classList.remove('noscroll'); };
  // 사진 칸은 DB 에 사진 칸이 준비된 뒤에만 보인다
  const picker = photoCol.events ? photoPicker(sheet.querySelector('#shShots'), ev?.photos || []) : null;

  const drawOwner = () => {
    sheet.querySelector('#shOwner').innerHTML = ['me', 'pt', 'us'].filter(k => names[k]).map(k =>
      `<button type="button" class="ownchip ${k} ${owner === k ? 'on' : ''}" data-o="${k}" aria-pressed="${owner === k}">${esc(names[k])}</button>`).join('');
    sheet.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { owner = b.dataset.o; drawOwner(); }; });
  };
  drawOwner();

  // 하루 종일이면 시간 칸을 숨긴다
  const syncAllDay = () => { const on = form.allday.checked; form.st.hidden = on; form.et.hidden = on; };
  form.allday.onchange = syncAllDay; syncAllDay();
  // 시작 날짜를 종료보다 뒤로 옮기면 종료도 따라간다
  form.sd.onchange = () => { if (form.ed.value < form.sd.value) form.ed.value = form.sd.value; };
  // 시작 시간을 바꾸면 종료 시간이 같은 간격(처음엔 1시간)만큼 뒤로 따라간다. 자정을 넘기면 종료 날짜도 다음 날로 넘어간다.
  const mins = t => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : null);
  const gapNow = () => {
    const a = mins(form.st.value), b = mins(form.et.value);
    if (a === null || b === null) return 60;
    const g = (parseDate(form.ed.value) - parseDate(form.sd.value)) / 60000 + b - a;
    return g > 0 ? g : 60;
  };
  let gap = gapNow();
  form.st.onchange = () => {
    const a = mins(form.st.value);
    if (a === null) return;
    const end = a + gap, d = parseDate(form.sd.value);
    d.setDate(d.getDate() + Math.floor(end / 1440));
    form.ed.value = toISO(d);
    form.et.value = `${String(Math.floor(end % 1440 / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
  };
  form.et.onchange = form.ed.onchange = () => { gap = gapNow(); };
  // 장소를 적으면 지도 검색으로 가는 링크가 보인다
  const syncMap = () => { const q = form.place.value.trim(), a = sheet.querySelector('#shMap'); a.hidden = !q; a.href = 'https://map.naver.com/p/search/' + encodeURIComponent(q); };
  form.place.oninput = syncMap; syncMap();

  sheet.querySelector('#shClose').onclick = () => { if (guard.mayClose()) close(); };

  form.onsubmit = async e => {
    e.preventDefault();
    const on = form.allday.checked;
    const row = {
      owner_id: owner === 'us' ? null : owner === 'me' ? state.user.id : names.ptId,
      title: form.title.value.trim(),
      start_date: form.sd.value, start_time: on ? null : (form.st.value || null),
      end_date: form.ed.value, end_time: on ? null : (form.et.value || null),
      repeat_rule: form.repeat.value, memo: form.memo.value.trim() || null,
    };
    const place = form.place.value.trim();
    if (placeCol !== false) row.place = place || null;
    else if (place) { msg.textContent = '장소를 저장하려면 Supabase에서 017_event_place.sql을 한 번 실행해 주세요.'; return; }
    if (!row.title) { msg.textContent = '제목을 입력해 주세요.'; return; }
    if (!on && !row.start_time) { msg.textContent = '시작 시간을 넣거나 하루 종일을 켜 주세요.'; return; }
    if (row.end_date < row.start_date || (row.end_date === row.start_date && row.end_time && row.end_time < row.start_time)) {
      msg.textContent = '종료가 시작보다 빠릅니다.'; return;
    }
    // 반복 일정이면 어디까지 고칠지 먼저 묻는다. 반복 주기를 바꿨다면 '이 날짜만'은 뜻이 맞지 않아 뺀다.
    let scope = 'all';
    const ruleChanged = repeating && row.repeat_rule !== ev.repeat_rule;
    if (repeating) {
      scope = await askScope('반복 일정, 어디까지 고칠까요?', ruleChanged ? ['after', 'all'] : ['one', 'after', 'all']);
      if (!scope) return;
      if (scope === 'after' && occ === ev.start_date) scope = 'all';   // 첫 회차부터면 전체와 같다
    }
    const btn = form.querySelector('.ok'); btn.disabled = true;
    try {
      if (picker) row.photos = await picker.upload('calendar', (i, n) => { msg.className = 'msg ok'; msg.textContent = `사진 올리는 중 (${i}/${n})`; });
      const save = async q => { const { data, error } = await q; if (error) throw error; return data; };
      if (!ev) await save(sb.from('events').insert(row));
      else if (!repeating) await save(sb.from('events').update(row).eq('id', ev.id));
      else {
        const delta = diffDays(parseDate(row.start_date), parseDate(occ));   // 날짜를 며칠 옮겼는지
        const span = diffDays(parseDate(row.end_date), parseDate(row.start_date));
        const skips = ev.skip_dates || [];
        if (scope === 'all') {
          // 전체: 반복이 시작한 날을 기준으로 같은 만큼 옮긴다. 반복을 끄면 화면에 적힌 날짜 하루만 남는다.
          const one = row.repeat_rule === 'none';
          const start = one ? row.start_date : shiftISO(ev.start_date, delta);
          await save(sb.from('events').update({ ...row, start_date: start, end_date: shiftISO(start, span),
            repeat_until: one || !ev.repeat_until ? null : shiftISO(ev.repeat_until, delta),
            skip_dates: one || ruleChanged ? [] : skips.map(d => shiftISO(d, delta)) }).eq('id', ev.id));
        } else {
          // 이 날짜만 / 이 일정과 그 뒤: 고친 내용으로 새 일정을 만들고, 원래 반복에서는 그만큼을 뺀다
          const fresh = scope === 'one' ? { ...row, repeat_rule: 'none' }
            : { ...row, repeat_until: ev.repeat_until ? shiftISO(ev.repeat_until, delta) : null,
                skip_dates: ruleChanged ? [] : skips.filter(d => d > occ).map(d => shiftISO(d, delta)) };
          const made = await save(sb.from('events').insert(fresh).select('id'));
          try {
            await save(sb.from('events').update(scope === 'one' ? { skip_dates: [...skips, occ] } : { repeat_until: shiftISO(occ, -1) }).eq('id', ev.id));
          } catch (err) { await sb.from('events').delete().eq('id', made[0].id); throw err; }
        }
      }
    } catch (err) {
      if (picker) await picker.undo();
      btn.disabled = false; msg.className = 'msg'; msg.textContent = photoErr(err); return;
    }
    // 뺀 사진은 다른 일정이 쓰지 않을 때만 저장소에서 지운다 (나뉜 반복 일정은 사진을 같이 쓴다)
    if (picker && !ev) picker.finish();
    else if (picker && scope === 'all') removePhotos(unsharedPhotos((ev.photos || []).filter(p => !row.photos.includes(p)), ev.id)).catch(() => {});
    if (!ev) notifyPartner('일정을 추가했어요', `${row.start_date.slice(5).replace('-', '월 ')}일 · ${row.title}${place ? ' · ' + place : ''}`, '#/calendar');
    cal.sel = row.start_date;
    const d = parseDate(cal.sel); cal.y = d.getFullYear(); cal.m = d.getMonth();
    close(); renderCalendar();
  };

  const del = sheet.querySelector('#shDel');
  if (del) del.onclick = async () => {
    let scope = 'all';
    if (repeating) {
      scope = await askScope('반복 일정, 어디까지 지울까요?', ['one', 'after', 'all'], true);
      if (!scope) return;
      if (scope === 'after' && occ === ev.start_date) scope = 'all';   // 첫 회차부터면 전체와 같다
    } else if (!confirm(`'${ev.title}' 일정을 삭제할까요?`)) return;
    // 이 날짜만: 그날을 건너뛸 날로 적는다 / 그 뒤: 반복을 전날에서 끝낸다 / 전체: 일정을 지운다
    const q = sb.from('events');
    const { error } = await (scope === 'one' ? q.update({ skip_dates: [...(ev.skip_dates || []), occ] }).eq('id', ev.id)
      : scope === 'after' ? q.update({ repeat_until: shiftISO(occ, -1) }).eq('id', ev.id)
      : q.delete().eq('id', ev.id));
    if (error) { msg.textContent = koError(error); return; }
    if (scope === 'all') removePhotos(unsharedPhotos(ev.photos || [], ev.id)).catch(() => {});
    close(); renderCalendar();
  };
  form.title.focus();
}
