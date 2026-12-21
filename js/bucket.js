// ───────── 100일 버킷리스트 ─────────
// 만난 지 100일을 맞아 열리는 특별 콘텐츠. 정해 둔 시각 전에는 메뉴도 화면도 보이지 않는다.
// #/bucket 에서 둘이 하고 싶은 일을 적고, 이루면 날짜·한 줄 소감·사진을 남긴다.
const BUCKET_OPEN_AT = new Date('2026-12-21T15:00:00+09:00');
const BUCKET_GOAL = 100;                                   // 100일이니 100개 채우기
const BUCKET_POINTS = 5;                                   // 하나 이룰 때 받는 우리 점수
const BUCKET_CATS = ['신앙', '여행', '맛집', '도전', '일상', '기념'];
const BUCKET_COLS_OLD = 'id, title, category, due_date, created_by, created_at, done_date, done_note, photos', BUCKET_COLS_NEW = BUCKET_COLS_OLD + ', owner_id';
let BUCKET_COLS = BUCKET_COLS_NEW;                         // 누구의 버킷인지(owner_id) 칸이 아직 없으면 예전 칸만 쓴다
const bucketOpen = () => Date.now() >= BUCKET_OPEN_AT.getTime();
const bucketSeen = () => { try { return localStorage.getItem('bucketSeen') === '1'; } catch (e) { return true; } };

// 골라 담을 수 있는 추천 아이디어 (직접 쓴 목록)
const BUCKET_IDEAS = {
  신앙: ['성경 한 권 같이 통독하기', '새벽 기도 같이 가 보기', '서로를 위한 기도 제목 한 달 적기', '같이 봉사 활동 하기', '수련회나 집회 함께 가기', '말씀 한 구절 같이 외우기', '일 년 감사 쪽지 모아 같이 읽기', '매일 큐티 백 일 이어 가기', '서로의 교회 예배 함께 드리기', '찬양 한 곡 정해서 우리 노래로 삼기', '신앙 서적 한 권 같이 읽고 나누기', '성탄절에 누군가에게 몰래 선물 하기', '함께 성지 순례 가기', '잠들기 전 같이 기도하기 한 달'],
  여행: ['기차 타고 당일치기 바다 보러 가기', '해 뜨는 것 같이 보기', '별이 잘 보이는 곳에서 별 보기', '제주도 한 바퀴 돌기', '둘이서 해외여행 가기', '계획 없이 떠나서 발길 닿는 대로 걷기', '눈 오는 날 온천 가기', '캠핑 가서 불멍 하기'],
  맛집: ['서로의 인생 맛집 데려가기', '같이 김장이나 만두 빚기', '한 사람이 코스 요리 차려 주기', '새벽 시장에서 아침 먹기', '전국 빵집 다섯 곳 다녀오기', '둘만의 단골집 만들기', '도시락 싸서 소풍 가기'],
  도전: ['같이 10km 달리기 완주하기', '한라산이나 지리산 오르기', '커플 사진 스튜디오에서 찍기', '둘이 같은 책 읽고 이야기하기', '함께 새 운동 배우기', '서로에게 손편지 열 통 쓰기', '둘이서 요리 대결 하기', '같이 악기 하나 배워 한 곡 연주하기'],
  일상: ['하루 종일 휴대폰 없이 데이트하기', '서로의 어릴 적 동네 걸어 보기', '같이 영화 열 편 정해서 보기', '비 오는 날 우산 하나 쓰고 걷기', '둘만의 플레이리스트 만들기', '서로의 가족과 식사하기', '같이 화분 하나 키우기', '밤새 이야기하기'],
  기념: ['일 주년에 처음 만난 곳 다시 가기', '타임캡슐 편지 써서 일 년 뒤에 열기', '커플 사진첩 한 권 만들기', '200일에 100일의 우리에게 답장 쓰기', '서로에게 깜짝 선물 하기', '매년 같은 자리에서 사진 찍기'],
};
// 혼자 이루는 버킷(나, 상대방)을 고를 때 보여 주는 추천
const BUCKET_IDEAS_SOLO = {
  신앙: ['성경 일독 혼자 끝내기', '새벽 기도 일주일 이어 가기', '좋아하는 말씀 열 구절 외우기', '기도 노트 한 권 채우기', '신앙 서적 다섯 권 읽기', '교회에서 섬기는 자리 하나 맡기', '하루 금식하며 기도해 보기', '감사 일기 백 일 쓰기', '혼자 조용히 기도원 다녀오기', '전도하고 싶은 한 사람을 위해 매일 기도하기'],
  배움: ['자격증 하나 따기', '외국어로 자기소개 막힘 없이 하기', '한 달에 책 두 권 읽기 일 년 하기', '악기 하나로 한 곡 끝까지 연주하기', '온라인 강의 하나 끝까지 듣기', '내 이름으로 글 한 편 써서 올리기', '그림이나 사진 배워서 작품 하나 남기기'],
  건강: ['3개월 동안 주 3회 운동하기', '혼자 5km 쉬지 않고 달리기', '건강 검진 미루지 않고 받기', '한 달 동안 야식 끊기', '아침에 일찍 일어나기 30일', '수영이나 자전거 새로 배우기', '물 하루 여덟 잔 마시기 한 달'],
  도전: ['혼자 당일치기 여행 다녀오기', '해 본 적 없는 요리 열 가지 만들기', '무대나 사람들 앞에서 발표해 보기', '봉사 활동 스무 시간 채우기', '미뤄 둔 일 하나 끝내기', '하프 마라톤이나 긴 산행 완주하기', '내 손으로 무언가 만들어 선물하기'],
  일상: ['방 대청소하고 안 쓰는 물건 나누기', '가계부 석 달 꼬박 쓰기', '부모님께 손편지 쓰기', '오래 연락 못 한 친구에게 먼저 연락하기', '휴대폰 사용 시간 하루 한 시간 줄이기', '나만의 아침 루틴 만들기', '저금 목표 금액 채우기'],
  사랑: ['상대방이 좋아하는 음식 직접 만들어 주기', '상대방 몰래 깜짝 이벤트 준비하기', '상대방에게 손편지 써서 건네기', '상대방을 위해 매일 기도하기 백 일', '상대방의 취미 하나 같이 해 보려고 배우기', '상대방 부모님께 안부 인사 드리기'],
};
const bucketCats = () => [...new Set([...BUCKET_CATS, ...Object.keys(BUCKET_IDEAS_SOLO)])];

let bucketRows = [], bucketView = 'todo', bucketCat = '', bucketWho = 'us';   // bucketWho: us | me | pt

async function renderBucket() {
  if (!bucketOpen()) { location.hash = '#/'; return; }       // 열리기 전에는 주소를 직접 쳐도 들어올 수 없다
  setHeader('버킷리스트', { back: true, action: { icon: 'plus', label: '버킷리스트 적기', onClick: () => openBucketSheet(null) } });
  backBtn.onclick = () => { location.hash = '#/us'; };
  try { localStorage.setItem('bucketSeen', '1'); } catch (e) { /* 넘어간다 */ }
  view.innerHTML = '<div class="spinner" role="status" aria-label="불러오는 중"></div>';
  const q = () => sb.from('bucket_items').select(BUCKET_COLS).order('created_at', { ascending: false }).limit(1000);
  let { data, error } = await q();
  if (error && BUCKET_COLS === BUCKET_COLS_NEW && /owner_id/.test(error.message || '')) { BUCKET_COLS = BUCKET_COLS_OLD; ({ data, error } = await q()); }
  if (location.hash !== '#/bucket') return;
  if (error) { view.innerHTML = `<div class="blank">${esc(koError(error))}</div>`; return; }
  bucketRows = data;
  drawBucket();
}

const bucketDay = iso => { const d = parseDate(iso); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`; };

async function drawBucket() {
  const names = ownerNames(), hasWho = BUCKET_COLS === BUCKET_COLS_NEW;
  const all = bucketRows, done = all.filter(r => r.done_date);
  const mine = hasWho ? all.filter(r => ownerKey(r.owner_id) === bucketWho) : all;   // 지금 고른 사람(우리, 나, 상대방)의 것
  const todo = mine.filter(r => !r.done_date), mdone = mine.filter(r => r.done_date);
  const cats = [...new Set([...bucketCats(), ...mine.map(r => r.category).filter(Boolean)])].filter(c => mine.some(r => r.category === c));
  if (bucketCat && !cats.includes(bucketCat)) bucketCat = '';
  const list = (bucketView === 'done' ? mdone.slice().sort((a, b) => (a.done_date < b.done_date ? 1 : -1)) : todo)
    .filter(r => !bucketCat || r.category === bucketCat);
  const urls = bucketView === 'done' ? await photoUrls(list.flatMap(r => r.photos || [])).catch(() => ({})) : {};
  if (location.hash !== '#/bucket') return;
  const pct = n => Math.min(100, Math.round(n / BUCKET_GOAL * 100));
  view.innerHTML = `
    <section class="bknote"><i class="tape"></i>
      <small>100일 특별 선물</small>
      <b>우리의 버킷리스트 ${BUCKET_GOAL}</b>
      <div class="bkline"><span>적은 것</span><div class="bbar"><i style="width:${pct(all.length)}%"></i></div><em>${all.length} / ${BUCKET_GOAL}</em></div>
      <div class="bkline done"><span>이룬 것</span><div class="bbar"><i style="width:${pct(done.length)}%"></i></div><em>${done.length} / ${BUCKET_GOAL}</em></div>
      <p>${all.length >= BUCKET_GOAL ? '백 개를 다 채웠어요. 이제 하나씩 이뤄 가요.' : `백 개까지 ${BUCKET_GOAL - all.length}개 남았어요. 하나 이룰 때마다 우리 점수 ${BUCKET_POINTS}점이 쌓여요.`}</p>
    </section>
    <div class="bktabs" role="tablist">
      <button type="button" role="tab" data-v="todo" aria-selected="${bucketView === 'todo'}" class="${bucketView === 'todo' ? 'on' : ''}">아직 ${todo.length}</button>
      <button type="button" role="tab" data-v="done" aria-selected="${bucketView === 'done'}" class="${bucketView === 'done' ? 'on' : ''}">이뤘어요 ${mdone.length}</button>
    </div>
    ${hasWho ? `<div class="fchips bkwho">${['us', 'me', 'pt'].map(k => `<button type="button" class="fchip ${bucketWho === k ? 'on' : ''}" data-who="${k}"><i class="odot ${k}"></i>${esc(k === 'us' ? '우리 같이' : names[k])}</button>`).join('')}</div>` : ''}
    ${cats.length > 1 ? `<div class="fchips">${['', ...cats].map(c => `<button type="button" class="fchip ${bucketCat === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(c || '전체')}</button>`).join('')}</div>` : ''}
    ${list.length ? `<div class="bklist">` + list.map(r => `
      <div class="bkrow ${r.done_date ? 'done' : ''}">
        <button type="button" class="bkcheck" data-check="${r.id}" aria-label="${r.done_date ? '이룬 기록 보기' : '이뤘어요'}">${r.done_date ? '♥' : ''}</button>
        <button type="button" class="bkmain" data-open="${r.id}">
          <b>${esc(r.title)}</b>
          <small>${hasWho ? `<i class="odot ${ownerKey(r.owner_id)}"></i>${esc(r.owner_id ? names[ownerKey(r.owner_id)] : '우리')}` : whoTag(r.created_by)}${r.category ? ` · ${esc(r.category)}` : ''}${r.done_date ? ` · ${bucketDay(r.done_date)}에 이룸` : r.due_date ? ` · ${bucketDay(r.due_date)}까지` : ''}</small>
          ${r.done_date && r.done_note ? `<p>${esc(r.done_note)}</p>` : ''}
          ${r.done_date && (r.photos || []).some(p => urls[p]) ? `<span class="bkshots">${r.photos.filter(p => urls[p]).map(p => `<img src="${esc(urls[p])}" alt="">`).join('')}</span>` : ''}
        </button>
      </div>`).join('') + '</div>'
      : `<div class="empty"><b>${bucketView === 'done' ? '아직 이룬 것이 없어요' : mine.length ? '여기에는 남은 것이 없어요' : all.length ? '여기에는 아직 적은 것이 없어요' : '첫 번째 버킷리스트를 적어 보세요'}</b>
          <p>${bucketView === 'done' ? '하나를 이루면 동그라미를 눌러 날짜와 소감을 남겨요.' : '오른쪽 위 + 버튼으로 적거나, 아래 추천에서 골라 담을 수 있어요.'}</p></div>`}
    <button class="btn ghost" id="bkIdeas" type="button">추천 아이디어에서 골라 담기</button>`;
  view.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { bucketView = b.dataset.v; drawBucket(); }; });
  view.querySelectorAll('[data-who]').forEach(b => { b.onclick = () => { bucketWho = b.dataset.who; drawBucket(); }; });
  view.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => { bucketCat = b.dataset.cat; drawBucket(); }; });
  const find = id => bucketRows.find(r => r.id === id);
  view.querySelectorAll('[data-check]').forEach(b => { b.onclick = () => openBucketDone(find(b.dataset.check)); });
  view.querySelectorAll('[data-open]').forEach(b => { b.onclick = () => { const r = find(b.dataset.open); r.done_date ? openBucketDone(r) : openBucketSheet(r); }; });
  document.getElementById('bkIdeas').onclick = () => openBucketIdeas();
  // 줄 사이 점선이 바탕 격자(22px) 줄 위에 놓이도록 목록 시작 위치를 맞춘다
  const bl = view.querySelector('.bklist');
  if (bl) { const t = bl.getBoundingClientRect().top + window.scrollY; bl.style.marginTop = (((1 - t) % 22) + 22) % 22 + 'px'; }
}

// 적기 / 고치기
function openBucketSheet(r) {
  let cat = r?.category || '';
  const names = ownerNames(), hasWho = BUCKET_COLS === BUCKET_COLS_NEW;
  let owner = r ? ownerKey(r.owner_id) : bucketWho;
  const sh = makeSheet(r ? '버킷리스트 수정' : '버킷리스트 적기', `
    ${hasWho ? '<div class="ownrow" id="bkOwner"></div>' : ''}
    <input name="title" class="titleinput" maxlength="80" placeholder="함께 하고 싶은 일" value="${esc(r?.title || '')}" aria-label="하고 싶은 일" required>
    <div class="fchips insheet" id="bkCats"></div>
    <input name="newcat" maxlength="12" placeholder="분류 직접 입력 (선택)" aria-label="분류 직접 입력" value="${esc(cat && !bucketCats().includes(cat) ? cat : '')}">
    <label class="rowline">언제까지 정하기<input type="checkbox" name="hasDue" class="switch" ${r?.due_date ? 'checked' : ''}></label>
    <div class="rowline" id="bkDue" ${r?.due_date ? '' : 'hidden'}>날짜<span><input type="date" name="due" value="${r?.due_date || toISO(today0())}" aria-label="언제까지"></span></div>`,
    !!r, '이 버킷리스트 삭제');
  const f = sh.form;
  const drawCats = () => {
    f.querySelector('#bkCats').innerHTML = bucketCats().map(c => `<button type="button" class="fchip ${cat === c ? 'on' : ''}" data-c="${c}" aria-pressed="${cat === c}">${c}</button>`).join('');
    f.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { cat = cat === b.dataset.c ? '' : b.dataset.c; f.newcat.value = ''; drawCats(); }; });
  };
  drawCats();
  const drawOwner = () => {
    if (!hasWho) return;
    f.querySelector('#bkOwner').innerHTML = ['us', 'me', 'pt'].map(k =>
      `<button type="button" class="ownchip ${k} ${owner === k ? 'on' : ''}" data-o="${k}" aria-pressed="${owner === k}">${esc(k === 'us' ? '우리 같이' : names[k])}</button>`).join('');
    f.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => { owner = b.dataset.o; drawOwner(); }; });
  };
  drawOwner();
  f.newcat.oninput = () => { if (f.newcat.value.trim()) { cat = ''; drawCats(); } };
  f.hasDue.onchange = () => { f.querySelector('#bkDue').hidden = !f.hasDue.checked; };
  f.onsubmit = async e => {
    e.preventDefault();
    const row = { title: f.title.value.trim(), category: f.newcat.value.trim() || cat, due_date: f.hasDue.checked ? f.due.value || null : null };
    if (hasWho) row.owner_id = owner === 'us' ? null : owner === 'me' ? state.user.id : names.ptId;
    if (!row.title) { sh.msg.textContent = '하고 싶은 일을 적어 주세요.'; return; }
    const btn = f.querySelector('.ok'); btn.disabled = true;
    const { error } = r ? await sb.from('bucket_items').update(row).eq('id', r.id) : await sb.from('bucket_items').insert(row);
    if (error) { btn.disabled = false; sh.msg.textContent = koError(error); return; }
    if (!r) notifyPartner('버킷리스트에 하나 적었어요', row.title, '#/bucket');
    sh.close(); bucketView = 'todo'; if (hasWho) bucketWho = owner; renderBucket();
  };
  if (sh.del) sh.del.onclick = async () => {
    if (!confirm('이 버킷리스트를 삭제할까요?')) return;
    const { error } = await sb.from('bucket_items').delete().eq('id', r.id);
    if (error) { sh.msg.textContent = koError(error); return; }
    sh.close(); renderBucket();
  };
}

// 이뤘어요: 날짜, 한 줄 소감, 사진. 이미 이룬 것이면 기록을 고치거나 '아직'으로 되돌린다.
function openBucketDone(r) {
  const was = !!r.done_date;
  const sh = makeSheet(was ? '이룬 기록 수정' : '이뤘어요', `
    <p class="bkdtitle">${esc(r.title)}</p>
    <div class="rowline">이룬 날<span><input type="date" name="date" value="${r.done_date || toISO(today0())}" aria-label="이룬 날" required></span></div>
    <textarea name="note" class="ptext" maxlength="500" rows="3" placeholder="어땠는지 한 줄로 남겨요 (선택)" aria-label="소감">${esc(r.done_note || '')}</textarea>
    <div class="shotrow" id="shShots"></div>`,
    was, '아직 못 한 것으로 되돌리기');
  const f = sh.form, picker = photoPicker(sh.sheet.querySelector('#shShots'), r.photos || [], 3);
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = f.querySelector('.ok'); btn.disabled = true;
    try {
      const photos = await picker.upload('bucket', (i, n) => { sh.msg.className = 'msg ok'; sh.msg.textContent = `사진 올리는 중 (${i}/${n})`; });
      const { error } = await sb.from('bucket_items').update({ done_date: f.date.value, done_note: f.note.value.trim(), photos }).eq('id', r.id);
      if (error) throw error;
    } catch (err) {
      await picker.undo();
      btn.disabled = false; sh.msg.className = 'msg'; sh.msg.textContent = photoErr(err); return;
    }
    picker.finish();
    if (!was) notifyPartner('버킷리스트 하나를 이뤘어요', r.title, '#/bucket');
    sh.close(); bucketView = 'done'; renderBucket();
  };
  if (sh.del) sh.del.onclick = async () => {
    if (!confirm('아직 못 한 것으로 되돌릴까요? 남긴 소감과 사진은 지워집니다.')) return;
    const { error } = await sb.from('bucket_items').update({ done_date: null, done_note: '', photos: [] }).eq('id', r.id);
    if (error) { sh.msg.textContent = koError(error); return; }
    removePhotos(r.photos || []).catch(() => {});
    sh.close(); bucketView = 'todo'; renderBucket();
  };
}

// 추천 아이디어: 누르면 바로 담긴다
function openBucketIdeas() {
  const el = document.createElement('div');
  el.className = 'sheet';
  const have = () => new Set(bucketRows.map(r => r.title));
  let added = 0, who = bucketWho;
  const draw = () => {
    const h = have(), solo = who !== 'us' && BUCKET_COLS === BUCKET_COLS_NEW;
    const ideas = solo ? BUCKET_IDEAS_SOLO : BUCKET_IDEAS;       // 혼자 이룰 것과 둘이 같이 할 것은 추천이 다르다
    el.innerHTML = `
      <div class="sheetbody tall bkideas" role="dialog" aria-modal="true" aria-label="추천 아이디어">
        <div class="sheethead"><button type="button" class="roundbtn" id="bkClose" aria-label="닫기">${icon('close')}</button><b>추천 아이디어</b><span style="width:44px" aria-hidden="true"></span></div>
        <p class="hint">${solo ? `${esc(ownerNames()[who])} 혼자 이뤄 볼 만한 것들이에요.` : '둘이 같이 해 볼 만한 것들이에요.'} 누르면 담기고, 담은 뒤에 글을 고칠 수 있어요.</p>
        ${BUCKET_COLS === BUCKET_COLS_NEW ? `<div class="ownrow">${['us', 'me', 'pt'].map(k => `<button type="button" class="ownchip ${k} ${who === k ? 'on' : ''}" data-w="${k}" aria-pressed="${who === k}">${esc(k === 'us' ? '우리 같이' : ownerNames()[k])}</button>`).join('')}</div>` : ''}
        ${Object.entries(ideas).map(([cat, items]) => `
          <h3 class="hmark">${cat}</h3>
          ${items.map(t => `<button type="button" class="bkidea ${h.has(t) ? 'on' : ''}" data-cat="${cat}" data-t="${esc(t)}" ${h.has(t) ? 'disabled' : ''}><span>${esc(t)}</span><em>${h.has(t) ? '담았어요' : '담기'}</em></button>`).join('')}`).join('')}
        <p class="msg" id="bkMsg" role="alert"></p>
      </div>`;
    el.querySelector('#bkClose').onclick = close;
    el.querySelectorAll('[data-w]').forEach(b => { b.onclick = () => { who = b.dataset.w; draw(); el.querySelector('.sheetbody').scrollTop = 0; }; });
    el.querySelectorAll('.bkidea:not(.on)').forEach(b => { b.onclick = async () => {
      b.disabled = true;
      const row = { title: b.dataset.t, category: b.dataset.cat };
      if (BUCKET_COLS === BUCKET_COLS_NEW) row.owner_id = who === 'us' ? null : who === 'me' ? state.user.id : ownerNames().ptId;
      const { data, error } = await sb.from('bucket_items').insert(row).select(BUCKET_COLS).single();
      if (error) { b.disabled = false; el.querySelector('#bkMsg').textContent = koError(error); return; }
      bucketRows.unshift(data); added++;
      const y = el.querySelector('.sheetbody').scrollTop; draw(); el.querySelector('.sheetbody').scrollTop = y;
    }; });
  };
  const close = () => {
    el.remove(); document.body.classList.remove('noscroll');
    if (added) { notifyPartner(`버킷리스트에 ${added}개를 담았어요`, '추천 아이디어에서 골랐어요', '#/bucket'); bucketView = 'todo'; bucketWho = who; drawBucket(); }
  };
  document.body.appendChild(el); document.body.classList.add('noscroll');
  draw();
}

// 홈에 놓는 카드. 열리기 전에는 아무것도 그리지 않는다.
function bucketHomeCard() {
  return bucketOpen() ? `<a class="bkhome" href="#/bucket"><i class="tape"></i><small>100일 특별 선물</small><b>우리의 버킷리스트</b><span>함께 하고 싶은 일 백 가지 적기 ›</span></a>` : '';
}

// 열린 뒤 처음 홈에 들어오면 한 번 띄우는 축하 화면
function bucketCelebrate() {
  if (!bucketOpen() || bucketSeen() || document.querySelector('.bkparty')) return;
  const el = document.createElement('div');
  el.className = 'vfull bkparty';
  el.innerHTML = `<div class="vcard" role="dialog" aria-label="100일 축하"><i class="tape"></i>
    <h2>우리, 100일</h2>
    <p>백 일 동안 함께 걸어온 우리에게<br>작은 선물이 도착했어요.</p>
    <p class="bkgift">우리의 버킷리스트</p>
    <button type="button" class="btn" id="bkGo">열어 보기</button>
    <button type="button" class="link" id="bkLater">나중에 볼게요</button></div>`;
  const done = () => { try { localStorage.setItem('bucketSeen', '1'); } catch (e) { /* 넘어간다 */ } el.remove(); };
  el.querySelector('#bkGo').onclick = () => { done(); location.hash = '#/bucket'; };
  el.querySelector('#bkLater').onclick = done;
  document.body.appendChild(el);
}

// 앱을 켜 둔 채로 여는 시각이 지나면 화면을 다시 그려 메뉴와 축하 화면이 나타나게 한다
(() => {
  const left = BUCKET_OPEN_AT.getTime() - Date.now();
  if (left > 0 && left < 2147000000) setTimeout(() => { if (state.couple && ['', '#/', '#/us'].includes(location.hash)) route(); }, left + 500);
})();
