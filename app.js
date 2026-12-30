const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const int = (v, d = 0) => Number.isFinite(+v) ? Math.round(+v) : d;

/* ---------- 날짜·시간 ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
const gap = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const dayName = s => { const d = toDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일`; };
const hm = m => { const h = Math.floor(m / 60) % 24, n = m % 60; return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${n ? ' ' + n + '분' : ''}`; };
const dur = m => [m >= 60 ? Math.floor(m / 60) + '시간' : '', m % 60 || !m ? m % 60 + '분' : ''].filter(Boolean).join(' ');
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

/* ---------- 상태 ---------- */
const COLORS = { coral: '#d3412a', blue: '#1763c6', berry: '#c2255c', teal: '#0b7285' };
const D = { cfg: null, days: new Map(), points: [], rewards: [], requests: [], goals: [], fixed: [] };
const S = { who: null, tab: 'day', date: today(), ptab: 'inbox', month: today().slice(0, 7), sheet: null, setup: null, late: false, dead: false, day: today(), pk: 'k1', wk: 0, more: 5 };
let ready = { cfg: false, days: false }, sheetStack = [];
const kidOf = id => D.cfg?.kids.find(k => k.id === id);
const dayId = (k, d) => `${k}_${d}`;
const dayOf = (k, d) => D.days.get(dayId(k, d));
// 방학 계획표는 아이마다 하나(days/k1_plan). 승인되면 방학 끝까지 날마다의 문서가 만들어짐
const PLAN = 'plan', planOf = k => dayOf(k, PLAN), planSt = k => planOf(k)?.status || 'none';
// 계획은 평일에만. 주말은 할 일 없이 쉬는 날(연속 기록은 끊기지 않음)
const isWe = d => [0, 6].includes(toDate(d).getDay());
const itemsOf = day => Object.entries(day?.items || {}).filter(([, i]) => i.on !== 'we').map(([id, i]) => ({ ...i, id, start: int(i.start), len: int(i.len, 30) })).sort((a, b) => a.start - b.start);
const stateOf = day => !day ? 'none' : day.paid ? 'paid' : day.status === 'ok' && day.report ? 'done' : day.status;
const editable = day => !day || day.status === 'draft' || day.status === 'back';
const balance = k => D.points.filter(p => p.kid === k).reduce((s, p) => s + int(p.pts), 0);
const waiting = k => D.requests.filter(r => r.kid === k && r.status === 'wait').reduce((s, r) => s + int(r.cost), 0);
// 결과가 눈에 보이는 일은 사진이 있어야 완료. 종류는 부모님 설정에서 바꿀 수 있음
const needs = i => (D.cfg.photo || ['study', 'hw', 'tidy']).includes(i.cat);
const stLabel = (d, st) => st === 'none' && isWe(d) ? '주말' : LABEL[st];
const LABEL = { none: '계획 없음', draft: '쓰는 중', sent: '확인 기다림', back: '다시 고치기', ok: '승인된 계획', done: '검사 기다림', paid: '도장 받음', rest: '쉬는 날' };
const PLABEL = { none: '계획표 만들기', draft: '계획표 쓰는 중', sent: '계획표 확인 중', back: '계획표 고치기', ok: '' };
function streak(k) {
  let d = today(), n = 0; const hit = x => ['paid', 'done'].includes(stateOf(dayOf(k, x)));
  const rest = x => stateOf(dayOf(k, x)) === 'rest' || isWe(x); // 주말과 쉬는 날은 연속 기록을 끊지 않음
  if (!hit(d)) d = addDays(d, -1);
  while (hit(d) || rest(d)) { if (hit(d)) n++; d = addDays(d, -1); }
  return n;
}

/* ---------- 저장 (같은 문서는 한 번에 하나씩) ---------- */
const chain = {};
function queue(path, job) {
  const p = (chain[path] || Promise.resolve()).then(job);
  chain[path] = p.catch(() => {});
  return p.then(() => true, e => { toast(e.say || (e.code === 'quota_exceeded' ? '저장 공간이 꽉 찼어요. 부모님께 알려 주세요.' : '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.')); return false; });
}
const stop = say => { throw { say }; };
const put = (path, data) => queue(path, () => Store.db.doc(path).set(data));
const patch = (path, data) => queue(path, () => Store.db.doc(path).update(data));
const del = path => queue(path, () => Store.db.doc(path).delete());
// 하루 계획은 늘 최신 상태를 다시 읽고, 허락된 상태일 때만 저장 → 승인된 계획은 여기서 막힘
function editDay(kid, date, guard, fn) {
  const path = 'days/' + dayId(kid, date);
  return queue(path, async () => {
    const ref = Store.db.doc(path), s = await ref.get(), cur = s.exists ? clone(s.data()) : null;
    const no = guard(cur); if (no) stop(no);
    await ref.set(fn(cur || { kid, date, status: 'draft', items: {}, note: '' }));
  });
}
const canPlan = d => editable(d) ? '' : '부모님이 확인한 계획이라 고칠 수 없어요.';
const canDo = d => !d || d.status !== 'ok' ? '아직 승인되지 않은 계획이에요.' : d.paid ? '이미 도장을 받은 날이에요.' : '';

/* ---------- PIN ---------- */
async function hash(pin, salt) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function newPin(pin) { const salt = rid(); return { salt, hash: await hash(pin, salt) }; }

/* ---------- 알림 ---------- */
let toastT, undo;
function toast(msg, undoFn) {
  const t = $('#toast'); ($('#sheet').open ? $('#sheet') : document.body).append(t); undo = undoFn;
  t.innerHTML = `<span>${esc(msg)}</span>${undoFn ? '<button data-a="undo">되돌리기</button>' : ''}`;
  t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', undoFn ? 6000 : 3500);
}

/* ---------- 공통 조각 ---------- */
const btn = (a, label, cls = '', v = '') => `<button class="${cls}" data-a="${a}" data-v="${esc(v)}">${label}</button>`;
const inp = (f, val, attr = '') => `<input id="f-${f}" data-f="${f}" value="${esc(val)}" autocomplete="off" ${attr}>`;
const chips = (f, list, cur) => `<div class="chips">${list.map(([v, l]) => `<button data-a="pick" data-v="${f}|${v}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join('')}</div>`;
const photos = (it, own) => (it.photos || []).map(p => { const u = Store.photoUrl(p); return u ? `<button class="ph" data-a="photo" data-v="${esc(p)}|${own ? it.id : ''}" aria-label="사진 크게 보기"><img src="${esc(u)}" alt="${esc(it.title)} 사진" loading="lazy"></button>` : ''; }).join('');
const empty = (who, t, d, more = '') => `<div class="empty">${animal(who)}<h3>${t}</h3><p>${d}</p>${more}</div>`;
const stamp = pts => `<span class="stamp"><b>참<br>잘했어요</b><i>${int(pts)}P</i></span>`;

function balanceBars(items) {
  const g = { learn: ['배우기', '#2f7de1', 0], move: ['움직이기', '#e8590c', 0], fun: ['놀고 쉬기', '#e2a400', 0] };
  items.forEach(i => { const x = g[cat(i.cat).g]; if (x) x[2] += i.len; });
  const max = Math.max(60, ...Object.values(g).map(x => x[2]));
  const media = items.filter(i => i.cat === 'media').reduce((s, i) => s + i.len, 0);
  const tip = media > 120 ? '게임·영상이 2시간을 넘었어요. 조금 줄여 볼까요?' : !g.move[2] ? '몸을 움직이는 시간을 넣어 보면 어때요?' : !g.learn[2] ? '배우는 시간이 아직 없어요.' : !g.fun[2] ? '신나게 놀거나 쉬는 시간도 필요해요.' : '골고루 잘 짰어요!';
  return `<section class="bal"><h2>골고루 짰나요?</h2>${Object.values(g).map(([n, c, m]) => `<div class="bar"><span>${n}</span><i><b style="width:${m / max * 100}%;background:${c}"></b></i><em>${dur(m)}</em></div>`).join('')}<p>${tip}</p></section>`;
}

/* ---------- 화면: 시작 ---------- */
function vSetup() {
  const f = S.setup ||= { n0: Store.names?.k1 || '', n1: Store.names?.k2 || '', a0: 'rabbit', a1: 'penguin', c0: 'berry', c1: 'blue', start: today(), end: '', p1: '', p2: '' };
  const kid = (i, g) => `<section class="kidset" style="--k:${COLORS[f['c' + i]]}"><div class="kidtop">${animal(f['a' + i])}<div><label for="f-n${i}">${g}학년 아이 이름</label>${inp('n' + i, f['n' + i], 'maxlength="10" placeholder="이름이나 별명"')}</div></div>
    ${chips('a' + i, Object.entries(ANIMALS).map(([k, a]) => [k, a[0]]), f['a' + i])}${colorPick('c' + i, f['c' + i])}</section>`;
  return `<div class="setup"><header class="hero plain"><h1>우리집<br>방학 계획표</h1><p>부모님이 먼저 준비해 주세요. 1분이면 끝나요.</p></header><div class="pad">
    ${kid(0, 6)}${kid(1, 2)}
    <section><h2>방학 기간</h2><div class="two"><div><label for="f-start">시작하는 날</label>${inp('start', f.start, 'type="date"')}</div><div><label for="f-end">끝나는 날</label>${inp('end', f.end, 'type="date"')}</div></div></section>
    ${Store.accounts ? '' : `<section><h2>부모님 비밀번호</h2><p>계획 승인과 포인트 지급에 쓰는 숫자 4자리예요. 아이에게는 비밀!</p><div class="two"><div><label for="f-p1">비밀번호</label>${inp('p1', f.p1, 'type="password" inputmode="numeric" maxlength="4"')}</div><div><label for="f-p2">한 번 더</label>${inp('p2', f.p2, 'type="password" inputmode="numeric" maxlength="4"')}</div></div></section>`}
    ${btn('setup', '방학 시작하기', 'go')}</div></div>`;
}
const colorPick = (f, cur) => `<div class="chips dots">${Object.entries(COLORS).map(([k, c]) => `<button data-a="pick" data-v="${f}|${k}" aria-pressed="${k === cur}" aria-label="${k}" style="background:${c}"></button>`).join('')}</div>`;

function vWho() {
  const c = D.cfg, left = gap(today(), c.end), n = D.requests.filter(r => r.status === 'wait').length + inbox().length;
  const msg = today() < c.start ? `방학까지 ${gap(today(), c.start)}일` : left < 0 ? '방학이 끝났어요' : left === 0 ? '방학 마지막 날' : `방학이 ${left}일 남았어요`;
  return `<div class="who"><header>${title()}<p>${msg}</p></header><div class="stage">${c.kids.map(k => { const its = itemsOf(dayOf(k.id, today())), st = stateOf(dayOf(k.id, today())); return `<button class="kid" data-a="enter" data-v="${esc(k.id)}" style="--k:${COLORS[k.color]}">${figure(k)}<span><b>${esc(k.name)}</b><em>${Store.accounts && ![k.id, 'parent'].includes(Store.role) ? '' : st === 'ok' || st === 'done' ? `오늘 ${its.filter(i => i.done).length}/${its.length} 했어요` : (st === 'none' || st === 'draft' || st === 'sent' || st === 'back' ? PLABEL[planSt(k.id)] || (isWe(today()) ? '주말이에요' : '') : LABEL[st])}</em></span></button>`; }).join('')}</div>
  ${btn('parent', `${icon('lock')} 부모님 ${n && (!Store.accounts || Store.role === 'parent') ? `<i class="n">${n}</i>` : ''}`, 'ghost')}</div>`;
}

// 첫 화면 제목: 글자가 하나씩 차례로 통통 튀는 물결
function title() {
  let n = 0; const wave = t => [...t].map(c => c === ' ' ? ' ' : `<i style="--n:${n++}">${esc(c)}</i>`).join('');
  const { k1, k2 } = Store.names, sub = '2026년 겨울방학 계획';
  return `<h1 class="title" aria-label="${esc(k1)}/${esc(k2)} - ${sub}"><span aria-hidden="true"><b class="t1">${wave(k1)}</b><b>${wave('/')}</b><b class="t2">${wave(k2)}</b></span><small aria-hidden="true">${wave(sub)}</small></h1>`;
}
// 로그인 전 첫 화면(Firebase 버전): 가족 링크를 가진 사람에게만 얼굴이 보임
function vGate() {
  if (!Store.hasLink) return '<div class="who gate"><header><h1>우리집<br>방학 계획표</h1></header><p>가족 링크로 열어 주세요.</p></div>';
  return `<div class="who"><header>${title()}</header><div class="stage">${[['k1', 'berry'], ['k2', 'blue']].map(([id, c]) => `<button class="kid" data-a="enter" data-v="${id}" style="--k:${COLORS[c]}">${figure({ id })}<span><b>${esc(Store.names[id])}</b></span></button>`).join('')}</div>
  ${btn('parent', `${icon('lock')} 부모님`, 'ghost')}${Store.inKakao ? '<p class="kakao">카카오톡 메뉴에서 ‘다른 브라우저로 열기’를 누르면 다음에도 바로 열려요.</p>' : ''}</div>`;
}
// 비밀번호를 받고, 다른 사람으로 바뀌면 앞사람의 자료를 비운 뒤 새로 연결
function logIn(id, name) {
  open('pin', { t: `${esc(name)} 비밀번호`, v: '', for: id });
  const was = Store.role;
  A._go = () => { S.who = id; S.tab = 'day'; S.ptab = 'inbox'; S.date = today(); S.month = today().slice(0, 7); if (Store.role !== was) connect(); render(); scrollTo(0, 0); };
}

/* ---------- 화면: 아이 ---------- */
function vKid() {
  const k = kidOf(S.who);
  return `<div class="kidapp" style="--k:${COLORS[k.color]}"><div class="topbar">${btn('home', animal(k.animal) + `<b>${esc(k.name)}</b>`, 'me')}${btn('ktab', `${balance(k.id)}P`, 'pts', 'pt')}</div>
  ${S.tab === 'day' ? vDay(k) : S.tab === 'plan' ? vPlan(k) : S.tab === 'goal' ? vGoals(k) : S.tab === 'book' ? vBook(k) : vPoints(k)}</div>
  <nav style="--k:${COLORS[k.color]}">${[['day', 'check', '오늘'], ['plan', 'day', '계획표'], ['goal', 'flag', '목표'], ['book', 'book', '일기장'], ['pt', 'gift', '포인트']].map(([t, i, n]) => `<button data-a="ktab" data-v="${t}" ${S.tab === t ? 'aria-current="page"' : ''}>${icon(i)}${n}</button>`).join('')}</nav>`;
}
function weekStrip(k) {
  const d = toDate(S.date), mon = addDays(S.date, -((d.getDay() + 6) % 7));
  return `<div class="week">${btn('week', icon('left'), 'arr', -7).replace('<button', '<button aria-label="이전 주"')}${[0, 1, 2, 3, 4, 5, 6].map(i => { const x = addDays(mon, i); return `<button data-a="date" data-v="${x}" class="s-${stateOf(dayOf(k.id, x))} ${x === today() ? 'now' : ''}" aria-pressed="${x === S.date}" aria-label="${dayName(x)}, ${stLabel(x, stateOf(dayOf(k.id, x)))}"><span>${DOW[(i + 1) % 7]}</span><b>${toDate(x).getDate()}</b><i></i></button>`; }).join('')}${btn('week', icon('right'), 'arr', 7).replace('<button', '<button aria-label="다음 주"')}</div>`;
}
function vDay(k) {
  const day = dayOf(k.id, S.date), its = itemsOf(day), st = stateOf(day), isT = S.date === today(), ps = planSt(k.id), c = D.cfg;
  const doing = ['ok', 'done', 'paid'].includes(st), n = its.filter(i => i.done).length, name = isT ? '오늘' : dayName(S.date);
  let b = '';
  const ch = isT && D.points.find(p => p.cheer && p.kid === k.id && ymd(new Date(p.at)) === today());
  if (ch) b += `<div class="note cheer">${icon('heart')}<div><b>부모님의 응원</b><p>${esc(ch.label)}</p></div></div>`;
  if (!doing) {
    const go = (t, d, l) => empty(k.animal, t, d, l ? btn('ktab', l, 'go', 'plan') : '');
    b += st === 'rest' ? empty(k.animal, '쉬는 날이에요!', '오늘은 푹 쉬고 신나게 놀아요.') :
      isWe(S.date) && S.date >= c.start && S.date <= c.end && (ps === 'ok' || S.date !== today()) ? go('주말이에요!', '할 일 없이 푹 쉬어요. 계획표는 평일에만 해요.') :
      S.date < today() ? go('계획표가 없던 날이에요', '오늘부터 하나씩 해 봐요.') :
      ps === 'sent' ? go('부모님이 확인하고 있어요', '부모님이 좋다고 하면 할 일이 여기에 나타나요.', '보낸 계획표 보기') :
      ps !== 'ok' ? go('방학 계획표를 만들어요', '한 번만 짜 두면 평일마다 여기에 나타나요.', ps === 'none' ? '계획표 만들기' : '이어서 만들기') :
      S.date < c.start ? go('아직 방학 전이에요', `${dayName(c.start)}부터 시작해요.`) : S.date > c.end ? go('방학이 끝난 뒤예요', '방학 동안 정말 수고했어요.') : go('할 일을 준비하고 있어요', '잠시 뒤에 나타나요.');
    return `<div class="hero">${weekStrip(k)}<h1>${name}</h1></div><div class="pad">${b}</div>`;
  }
  if (st === 'paid') b += `<div class="note paid">${stamp(day.paid.pts)}<div><b>${int(day.paid.pts)}포인트를 받았어요</b><p>${esc(day.paid.msg) || '오늘도 수고했어요!'}</p></div></div>`;
  else if (st === 'done') b += `<div class="note">${mood(day.report.mood)}<div><b>부모님께 보여 드렸어요</b><p>${esc(day.report.line) || '하루를 잘 마무리했어요.'}</p></div></div>`;
  if (st === 'ok' && isT) b += nowCard(its);
  b += `<ul class="list do">${its.map(i => `<li class="${i.done ? 'done' : ''} ${S.pop === i.id ? 'pop' : ''}">${catTile(i.cat)}<button class="mid" data-a="item" data-v="${i.id}"><b>${esc(i.title)}</b><span>${hm(i.start)} · ${dur(i.len)}</span>${needs(i) || i.photos?.length ? `<span class="has">${icon('cam')}${i.photos?.length ? `사진 ${i.photos.length}장` : '사진 찍으면 완료!'}</span>` : ''}</button>
    <button class="tick ${needs(i) && !i.photos?.length ? 'cam' : ''}" data-a="tick" data-v="${i.id}" aria-pressed="${!!i.done}" aria-label="${esc(i.title)} 했어요" ${st === 'paid' || S.date > today() ? 'disabled' : ''}>${icon(needs(i) && !i.done && !i.photos?.length ? 'cam' : 'check')}</button></li>`).join('')}</ul>`;
  if (st === 'ok' && S.date <= today()) b += btn('finish', n === its.length ? '다 했어요! 부모님께 보여 주기' : '오늘은 여기까지! 부모님께 보여 주기', 'go') + `<p class="hint">${n < its.length ? `아직 ${its.length - n}개 남았어요.` : '계획표를 전부 색칠했어요!'}</p>`;
  if (S.date > today()) b += '<p class="hint">그날이 되면 하나씩 체크할 수 있어요.</p>';
  return `<div class="hero mini">${weekStrip(k)}<h1>${name} 할 일</h1>${clock(its, k, { paint: true, now: isT ? nowMin() : null, mid: `${n}/${its.length}`, sub: '했어요', act: 'item' })}</div><div class="pad">${b}</div>`;
}
// 처음 짜는 아이를 위한 예시. 학년에 맞춰 시간과 개수를 다르게
const SAMPLE = {
  big: [['study', 540, 60], ['read', 630, 40], ['hw', 780, 60], ['sport', 900, 60], ['play', 980, 90], ['tidy', 1200, 20]],
  small: [['study', 570, 30], ['read', 630, 30], ['sport', 840, 60], ['play', 920, 90], ['tidy', 1140, 20]]
};
const steps = on => `<ol class="steps">${[['짜기', '할 일을 골라요'], ['보내기', '부모님이 봐요'], ['평일마다 하기', '하나씩 체크해요']].map(([t, d], i) => `<li class="${i === on ? 'on' : ''}"><i>${i + 1}</i><b>${t}</b><span>${d}</span></li>`).join('')}</ol>`;
// 방학 내내 쓰는 계획표
const planClock = (k, its, act) => { return clock(its, k, { mid: its.length ? its.length + '개' : '', sub: its.length ? '할 일' : '', act }); };
const when = i => `${hm(i.start)} · ${dur(i.len)}`;
// 요일마다 정해진 일정(학원 등)과 겹치면 그날만 빠짐
const skipped = (k, i) => { const f = D.fixed.find(f => f.kid === k && over(i.start, i.len, f) && f.dows.some(d => d % 6)); return f ? `<span>${f.dows.map(d => DOW[d]).join('·')}요일은 ‘${esc(f.title)}’ 때문에 빠져요</span>` : ''; };
const fixedList = k => { const fs = D.fixed.filter(f => f.kid === k); return fs.length ? `<h2>정해진 일정</h2><ul class="list">${fs.map(f => `<li>${catTile(f.cat)}<div class="mid"><b>${esc(f.title)}</b><span>${f.dows.map(d => DOW[d]).join('·')}요일 ${hm(f.start)} · ${dur(f.len)}</span></div><span class="tag">${icon('lock')}자동</span></li>`).join('')}</ul>` : ''; };
const myList = (k, its) => `<h2>내 계획</h2><p class="tip">누르면 시간을 바꿀 수 있어요.</p><ul class="list">${its.map(i => `<li>${catTile(i.cat)}<button class="mid" data-a="edit" data-v="${i.id}"><b>${esc(i.title)}</b><span>${when(i)}</span>${skipped(k.id, i)}</button>${btn('rm', icon('x'), 'ico', i.id).replace('<button', `<button aria-label="${esc(i.title)} 지우기"`)}</li>`).join('')}</ul>
  ${btn('send', '다 짰어요! 부모님께 보내기', 'go')}<p class="hint">월요일부터 금요일까지 해요. 주말은 쉬어요!</p>${balanceBars(its)}`;
function vPlan(k) {
  const p = planOf(k.id), its = itemsOf(p), st = planSt(k.id), edit = editable(p);
  const top = `<div class="hero ${its.length ? 'mid1' : 'mini'}"><h1>나의 방학 계획표</h1>${planClock(k, its, edit ? 'edit' : '')}</div>`;
  let b = '';
  if (st === 'sent') b = `<div class="note">${animal(k.animal)}<div><b>부모님이 확인하고 있어요</b><p>그동안은 다시 고칠 수 있어요.</p></div></div>${btn('recall', '다시 고칠래요', 'soft wide')}<h2>보낸 계획표</h2>${plainList(its, k.id)}`;
  else if (st === 'ok') b = `<div class="note">${icon('lock')}<div><b>${dayName(D.cfg.end)}까지 평일마다 지켜요</b><p>${p.note ? `“${esc(p.note)}”` : '바꾸고 싶으면 부모님께 말해요.'}</p></div></div>${plainList(its, k.id)}`;
  else {
    if (st === 'back') b += `<div class="note warn"><b>계획표를 다시 고쳐요</b><p>${esc(p.note) || '한 번 더 살펴봐 주세요.'}</p></div>`;
    const prev = [...D.days.values()].filter(x => x.kid === k.id && x.date !== PLAN && itemsOf(x).some(i => !i.fixed)).sort((a, c) => a.date < c.date ? 1 : -1)[0];
    b += `${st === 'back' ? '' : steps(its.length ? 1 : 0)}${its.length ? '' : `<div class="quick">${btn('sample', '예시로 쉽게 시작하기', 'go')}${prev ? btn('copy', `${icon('copy')} 전에 짠 계획으로 시작하기`, 'soft', prev.date) : ''}</div>`}${its.length ? myList(k, its) : ''}<h2>${its.length ? '더 넣고 싶은 일은?' : '직접 골라서 넣기'}</h2><div class="cats">${Object.entries(CATS).map(([c, v]) => `<button data-a="add" data-v="${c}">${catTile(c)}${v.n}</button>`).join('')}</div>`;
  }
  return top + `<div class="pad">${b}${fixedList(k.id)}</div>`;
}
// 지금 할 일, 없으면 다음 할 일
function nowCard(its) {
  const t = nowMin(), left = its.filter(i => !i.done), cur = left.find(i => i.start <= t && t < i.start + i.len), i = cur || left.find(x => x.start > t);
  if (!i) return '';
  const run = timerOf(i.id);
  return `<div class="now1">${catTile(i.cat)}<div class="mid"><span>${cur ? '지금 할 일' : '다음 할 일'}</span><b>${esc(i.title)}</b><span>${cur ? `${hm(i.start + i.len)}까지` : `${hm(i.start)}에 시작`}</span></div>${btn('timer', `${icon('day')} ${run ? '<span class="tmleft">' + clockLeft() + '</span>' : '타이머'}`, 'soft', i.id)}</div>`;
}
const timerOf = id => S.timer && S.timer.who === S.who && S.timer.date === today() && S.timer.id === id ? S.timer : null;
const clockLeft = () => { const s = Math.max(0, Math.ceil((S.timer.end - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

/* ---------- 일기장과 뱃지 ---------- */
const good = d => itemsOf(d).filter(i => d.paid ? d.paid.ok?.[i.id] : i.done);
function diary(k) {
  const ds = [...D.days.values()].filter(d => d.kid === k.id && (d.paid || (d.status === 'ok' && d.report))).sort((a, b) => a.date < b.date ? 1 : -1);
  if (!ds.length) return empty(k.animal, '아직 비어 있어요', '하루를 마무리하면 한 줄 일기와 사진이 여기에 모여요.');
  return ds.slice(0, S.more).map(d => { const its = itemsOf(d), ph = its.map(i => photos(i)).join(''), memo = its.filter(i => i.memo); return `<article class="page"><div class="gh">${d.report ? mood(d.report.mood) : ''}<div><b>${dayName(d.date)}</b><span>${its.length}개 중 ${good(d).length}개 해냈어요</span></div></div>${d.report?.line ? `<p class="line">${esc(d.report.line)}</p>` : ''}${ph ? `<div class="phs">${ph}</div>` : ''}${memo.map(i => `<p class="memo"><b>${esc(i.title)}</b> ${esc(i.memo)}</p>`).join('')}${d.paid?.msg ? `<p class="reply">${icon('heart')} ${esc(d.paid.msg)}</p>` : ''}</article>`; }).join('') + (ds.length > S.more ? btn('more', '지난 일기 더 보기', 'soft wide') : '');
}
function badges(k) {
  const paid = [...D.days.values()].filter(d => d.kid === k.id && d.paid).sort((a, b) => a.date < b.date ? -1 : 1), n = {};
  paid.forEach(d => good(d).forEach(i => n[i.cat] = (n[i.cat] || 0) + 1));
  let run = 0, best = 0, last; paid.forEach(d => { let x = last && addDays(last, 1); while (x && x < d.date && (stateOf(dayOf(k.id, x)) === 'rest' || isWe(x))) x = addDays(x, 1); run = x === d.date ? run + 1 : 1; last = d.date; best = Math.max(best, run); });
  const sum = (...c) => c.reduce((s, x) => s + (n[x] || 0), 0), goals = D.goals.filter(g => g.kid === k.id && int(g.now) >= int(g.target, 1)).length;
  return [['첫 도장', 'etc', paid.length, 1], ['3일 연속', 'sport', best, 3], ['7일 연속', 'sport', best, 7], ['도장 10개', 'etc', paid.length, 10], ['도장 30개', 'etc', paid.length, 30],
    ['책벌레', 'read', sum('read'), 10], ['공부 대장', 'study', sum('study', 'hw'), 20], ['정리 대장', 'tidy', sum('tidy', 'chore'), 10], ['튼튼이', 'out', sum('sport', 'out'), 10], ['예술가', 'art', sum('art', 'music'), 10], ['목표 달성', 'academy', goals, 1], ['목표 3개', 'academy', goals, 3],
    ['완벽한 하루', 'out', paid.filter(d => good(d).length === itemsOf(d).length).length, 5, 'heart'], ['일기 작가', 'read', paid.filter(d => d.report?.line).length, 10, 'book'], ['사진 작가', 'art', paid.reduce((s, d) => s + itemsOf(d).reduce((a, i) => a + (i.photos?.length || 0), 0), 0), 20, 'cam'], ['포인트 부자', 'play', D.points.filter(p => p.kid === k.id && p.pts > 0).reduce((s, p) => s + int(p.pts), 0), 500, 'gift']]
    .map(([t, c, v, need, ic]) => ({ t, c, ic, v: Math.min(v, need), need, on: v >= need }));
}
function vBook(k) {
  const bs = badges(k);
  return `<div class="hero low"><h1>나의 방학 일기장</h1>${btn('tobadge', `뱃지 ${bs.filter(b => b.on).length}/${bs.length}개 보러 가기 ${icon('right')}`, 'more')}</div><div class="pad">${diary(k)}<h2 id="badges">내 뱃지</h2><div class="badges">${bs.map(b => `<div class="${b.on ? 'on' : ''}"><i style="--c:${b.c === 'etc' ? '#d3412a' : cat(b.c).c}">${b.ic ? icon(b.ic) : b.c === 'academy' ? icon('flag') : svgPath(cat(b.c).p)}</i><b>${b.t}</b><span>${b.on ? '모았어요!' : `${b.v}/${b.need}`}</span></div>`).join('')}</div></div>`;
}
// 부모님용 한 주 요약
function weekSum(k) {
  const mon = addDays(today(), -((toDate(today()).getDay() + 6) % 7) + S.wk * 7), ds = [0, 1, 2, 3, 4, 5, 6].map(i => dayOf(k.id, addDays(mon, i))), on = ds.filter(d => d?.status === 'ok' && d.date <= today());
  const all = on.reduce((s, d) => s + itemsOf(d).length, 0), did = on.flatMap(good), g = { learn: ['배우기', '#2f7de1', 0], move: ['움직이기', '#e8590c', 0], fun: ['놀고 쉬기', '#e2a400', 0] };
  did.forEach(i => { const x = g[cat(i.cat).g]; if (x) x[2] += i.len; }); const max = Math.max(60, ...Object.values(g).map(x => x[2]));
  return `<div class="weeks"><h3>한 주 돌아보기</h3><div class="chips">${[[0, '이번 주'], [-1, '지난주']].map(([v, t]) => `<button data-a="wk" data-v="${v}" aria-pressed="${S.wk === v}">${t}</button>`).join('')}</div>
    <div class="mrow">${ds.slice(0, 5).map((d, i) => `<span>${'월화수목금'[i]}${d?.report && d.status === 'ok' ? mood(d.report.mood) : '<i></i>'}</span>`).join('')}</div>
    ${all ? `<p>할 일 ${all}개 중 <b>${did.length}개</b>를 해냈어요 (${Math.round(did.length / all * 100)}%)</p>${Object.values(g).map(([n, c, m]) => `<div class="bar"><span>${n}</span><i><b style="width:${m / max * 100}%;background:${c}"></b></i><em>${dur(m)}</em></div>`).join('')}` : '<p>이 주에는 아직 기록이 없어요.</p>'}</div>`;
}
const plainList = (its, k) => `<ul class="list">${its.map(i => `<li>${catTile(i.cat)}<div class="mid"><b>${esc(i.title)}</b><span>${when(i)}</span>${k ? skipped(k, i) : ''}</div></li>`).join('')}</ul>`;
const goalCard = (g, own) => { const p = Math.min(1, int(g.now) / Math.max(1, int(g.target, 1))); return `<div class="goal ${p >= 1 ? 'full' : ''}"><div class="gh"><b>${esc(g.title)}</b><span>${int(g.now)} / ${int(g.target)}${esc(g.unit)}</span></div><i class="prog"><b style="width:${p * 100}%"></b></i>${own ? `<div class="gb">${btn('gdel', '지우기', 'txt', g.id)}<span></span><button class="ico" data-a="gstep" data-v="${g.id}|-1" aria-label="하나 빼기">${icon('minus')}</button><button class="ico on" data-a="gstep" data-v="${g.id}|1" aria-label="하나 더하기">${icon('plus')}</button></div>` : ''}</div>`; };
function vGoals(k) {
  const gs = D.goals.filter(g => g.kid === k.id), c = D.cfg, total = gap(c.start, c.end) + 1, day = Math.min(total, Math.max(0, gap(c.start, today()) + 1));
  return `<div class="hero low"><h1>이번 방학 목표</h1><p>전체 ${total}일 중 ${day}일째</p><i class="prog"><b style="width:${day / total * 100}%"></b></i></div><div class="pad">${gs.length ? gs.map(g => goalCard(g, true)).join('') : empty(k.animal, '방학 동안 이루고 싶은 일은?', '책 읽기, 줄넘기처럼 숫자로 셀 수 있는 목표가 좋아요.')}${btn('gnew', '목표 만들기', 'go')}</div>`;
}
function calendar(k) {
  const [y, m] = S.month.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), off = (first.getDay() + 6) % 7;
  return `<div class="calh">${btn('month', icon('left'), 'ico', -1).replace('<button', '<button aria-label="이전 달"')}<h2>${m}월 도장판</h2>${btn('month', icon('right'), 'ico', 1).replace('<button', '<button aria-label="다음 달"')}</div><div class="cal">${['월', '화', '수', '목', '금', '토', '일'].map(d => `<span>${d}</span>`).join('')}${'<i></i>'.repeat(off)}${Array.from({ length: n }, (_, i) => { const d = `${S.month}-${pad(i + 1)}`, day = dayOf(k.id, d), st = stateOf(day); return `<button data-a="cal" data-v="${k.id}|${d}" class="${st === 'ok' && d > today() ? '' : 's-' + st} ${d === today() ? 'now' : ''}" aria-label="${dayName(d)}, ${stLabel(d, st)}${st === 'paid' ? ` ${int(day.paid.pts)}P` : ''}">${st === 'paid' ? '<b>참!</b>' : st === 'rest' ? '쉼' : i + 1}</button>`; }).join('')}</div>`;
}
function vPoints(k) {
  const bal = balance(k.id), hold = waiting(k.id), have = bal - hold, st = streak(k.id);
  const rs = [...D.rewards].sort((a, b) => a.cost - b.cost), rq = D.requests.filter(r => r.kid === k.id).sort((a, b) => b.at - a.at).slice(0, 5);
  return `<div class="hero low"><p>지금까지 모은 포인트</p><h1 class="huge">${bal}<small>P</small></h1><p>${hold ? `${hold}P는 선물을 기다리는 중` : st > 1 ? `${st}일 연속으로 해내고 있어요!` : '하루를 끝까지 해내면 포인트가 쌓여요'}</p></div><div class="pad">
    <h2>포인트로 바꾸기</h2><p class="tip">할 일 하나에 ${int(D.cfg.rule.per)}P, 전부 해내면 ${int(D.cfg.rule.bonus)}P를 더 받아요.</p>${rs.length ? `<div class="shop">${rs.map(r => { const c = int(r.cost, 1), p = Math.max(0, Math.min(1, have / c)); return `<div class="rw"><b>${esc(r.title)}</b><i class="prog"><b style="width:${p * 100}%"></b></i>${have >= c ? btn('ask', `${c}P로 바꾸기`, 'go s', r.id) : `<span>${c - have}P 더 모으면 돼요</span>`}</div>`; }).join('')}</div>` : '<p class="hint l">부모님이 아직 선물을 정하지 않았어요. 갖고 싶은 걸 이야기해 보세요!</p>'}
    ${rq.length ? `<ul class="log">${rq.map(r => `<li><span>${esc(r.title)}</span><b>${{ wait: '기다리는 중', ok: '받았어요', no: '다음에 하기' }[r.status]}</b></li>`).join('')}</ul>` : ''}
    ${calendar(k)}<h2>포인트 기록</h2>${logList(k.id)}</div>`;
}
const logList = k => { const ps = D.points.filter(p => p.kid === k && !p.cheer).sort((a, b) => b.at - a.at); return ps.length ? `<ul class="log" id="log">${ps.slice(0, 30).map(p => `<li><span>${esc(p.label)}</span><b class="${p.pts < 0 ? 'neg' : ''}">${p.pts > 0 ? '+' : ''}${int(p.pts)}P</b></li>`).join('')}</ul>` : '<p class="hint l">아직 기록이 없어요.</p>'; };

/* ---------- 화면: 부모님 ---------- */
const begun = d => !!d && (!!d.paid || !!d.report || itemsOf(d).some(i => i.done || i.memo || i.photos?.length));
const inbox = () => [...D.days.values()].filter(d => kidOf(d.kid) && (d.date === PLAN ? d.status === 'sent' : d.status === 'ok' && !d.paid && (d.report || (d.date < today() && begun(d))))).sort((a, b) => a.date < b.date ? -1 : 1);
function vParent() {
  const q = D.requests.filter(r => r.status === 'wait'), n = q.length + inbox().length;
  const body = { inbox: pInbox, kids: pKids, set: pSet }[S.ptab](q);
  return `<div class="parent"><div class="topbar"><b>부모님 화면</b>${btn('home', '나가기', 'pts')}</div>${body}</div><nav>${[['inbox', 'inbox', '확인할 일'], ['kids', 'kids', '아이들'], ['set', 'set', '설정']].map(([t, i, l]) => `<button data-a="ptab" data-v="${t}" ${S.ptab === t ? 'aria-current="page"' : ''}>${icon(i)}${l}${t === 'inbox' && n ? `<i class="n">${n}</i>` : ''}</button>`).join('')}</nav>`;
}
function pInbox(q) {
  const box = inbox(), row = d => { const k = kidOf(d.kid), its = itemsOf(d), ph = its.reduce((s, i) => s + (i.photos?.length || 0), 0); return `<button class="job" style="--k:${COLORS[k.color]}" data-a="review" data-v="${k.id}|${d.date}">${animal(k.animal)}<span><b>${esc(k.name)}, ${d.date === PLAN ? '방학 계획표' : dayName(d.date)}</b><em>${d.status === 'sent' ? `할 일 ${its.length}개` : `${its.length}개 중 ${its.filter(i => i.done).length}개 완료, 사진 ${ph}장${d.report ? '' : ' (마무리 안 함)'}`}</em></span>${icon('right')}</button>`; };
  const a = box.filter(d => d.status === 'sent'), b = box.filter(d => d.status === 'ok');
  return `<div class="hero low"><h1>${box.length + q.length ? `확인할 일이 ${box.length + q.length}개 있어요` : '모두 확인했어요'}</h1></div><div class="pad">
    ${a.length ? `<h2>계획표 승인</h2>${a.map(row).join('')}` : ''}${b.length ? `<h2>실천 확인과 포인트</h2>${b.map(row).join('')}` : ''}
    ${q.length ? `<h2>선물 요청</h2>${q.map(r => { const k = kidOf(r.kid); return k ? `<div class="job still" style="--k:${COLORS[k.color]}">${animal(k.animal)}<span><b>${esc(r.title)}</b><em>${esc(k.name)}, ${int(r.cost)}P 사용 (지금 ${balance(k.id)}P)</em></span><div class="acts">${btn('rno', '다음에', 'soft', r.id)}${btn('rok', '주기', 'go s', r.id)}</div></div>` : ''; }).join('')}` : ''}
    ${box.length + q.length ? '' : empty('bear', '지금은 할 일이 없어요', '아이가 계획표를 보내거나 하루를 마무리하면 여기에 나타나요.')}</div>`;
}
// 부모님 화면 맨 위에서 아이를 고르는 탭
const kidTabs = () => `<div class="seg kt">${D.cfg.kids.map(k => `<button data-a="pk" data-v="${k.id}" aria-pressed="${S.pk === k.id}">${animal(k.animal)}${esc(k.name)}</button>`).join('')}</div>`;
function pKids() {
  return `<div class="hero low"><h1>아이들 현황</h1>${kidTabs()}</div><div class="pad">${D.cfg.kids.filter(k => k.id === S.pk).map(k => { const d = dayOf(k.id, today()), its = itemsOf(d), gs = D.goals.filter(g => g.kid === k.id), paid = [...D.days.values()].filter(x => x.kid === k.id && x.paid).length; return `<section class="kc" style="--k:${COLORS[k.color]}"><div class="kh">${animal(k.animal)}<div><h2>${esc(k.name)}</h2><p>${planSt(k.id) === 'ok' || d?.status === 'ok' ? `오늘: ${stLabel(today(), stateOf(d))}` : PLABEL[planSt(k.id)]}${d?.status === 'ok' ? ` ${its.filter(i => i.done).length}/${its.length}` : ''}</p></div><b class="huge">${balance(k.id)}<small>P</small></b></div>
    <div class="facts"><span>도장 <b>${paid}개</b></span><span>연속 <b>${streak(k.id)}일</b></span></div><div class="three">${btn('review', '방학 계획표', 'soft', k.id + '|' + PLAN)}${btn('cheer', '응원 보내기', 'soft', k.id)}${btn('bonus', '포인트 주기·빼기', 'soft', k.id)}${btn('diary', '일기장', 'soft', k.id)}</div>${weekSum(k)}${calendar(k)}${gs.length ? `<h3>방학 목표</h3>${gs.map(g => goalCard(g)).join('')}` : ''}<details><summary>포인트 기록</summary>${logList(k.id)}</details></section>`; }).join('')}</div>`;
}
function pSet() {
  const c = D.cfg, k = kidOf(S.pk), fx = D.fixed.filter(f => f.kid === k.id);
  return `<div class="hero low"><h1>설정</h1>${kidTabs()}</div><div class="pad">
  <h2>${esc(k.name)} 정보</h2><button class="job" style="--k:${COLORS[k.color]}" data-a="kedit" data-v="${k.id}">${animal(k.animal)}<span><b>${esc(k.name)}</b><em>${hm(k.wake)}에 일어나 ${hm(k.bed)}에 자요</em></span>${icon('right')}</button>${Store.accounts ? btn('kpin', `${icon('lock')} ${esc(k.name)} 비밀번호 바꾸기`, 'soft wide', k.id) : ''}
  <h2>${esc(k.name)}의 정해진 일정</h2><p>학원처럼 요일마다 고정된 일정이에요. 그 요일마다 자동으로 들어가고, 시간이 겹치는 다른 일은 그날만 빠져요.</p>
  ${fx.length ? `<ul class="log">${fx.map(f => `<li><span><b>${esc(f.title)}</b><br>${f.dows.map(d => DOW[d]).join('·')} ${hm(f.start)}, ${dur(f.len)}</span>${btn('fdel', '삭제', 'txt', f.id)}</li>`).join('')}</ul>` : ''}${btn('fnew', '정해진 일정 추가', 'soft wide')}
  <div class="both">아래는 두 아이에게 함께 적용돼요</div>
  <h2>선물</h2>${D.rewards.length ? `<ul class="log">${[...D.rewards].sort((a, b) => a.cost - b.cost).map(r => `<li><span><b>${esc(r.title)}</b><br>${int(r.cost)}P</span>${btn('rwedit', '수정', 'txt', r.id)}${btn('rwdel', '삭제', 'txt', r.id)}</li>`).join('')}</ul>` : '<p>포인트로 바꿀 수 있는 선물을 정해 주세요. 예시를 넣고 고쳐도 돼요.</p>'}<div class="two">${btn('rwedit', '선물 추가', 'soft')}${D.rewards.length ? '' : btn('rwseed', '예시 5개 넣기', 'soft')}</div>
  <h2>포인트 규칙</h2><button class="job" data-a="rule"><span><b>하나 해낼 때마다 ${int(c.rule.per)}P</b><em>전부 해내면 ${int(c.rule.bonus)}P 더. 줄 때마다 조절할 수 있어요.</em></span>${icon('right')}</button>
  <h2>사진이 필요한 일</h2><p>고른 일은 사진을 올려야 완료할 수 있어요. 나머지는 체크만 하면 돼요.</p><div class="chips">${Object.entries(CATS).filter(([k]) => k !== 'etc').map(([k, v]) => `<button data-a="need" data-v="${k}" aria-pressed="${needs({ cat: k })}">${v.n}</button>`).join('')}</div>
  <h2>방학 기간</h2><button class="job" data-a="term"><span><b>${dayName(c.start)}부터</b><em>${dayName(c.end)}까지</em></span>${icon('right')}</button>
  <h2>보호자</h2><div class="two">${btn('pinnew', '비밀번호 바꾸기', 'soft')}${Store.accounts ? '' : '<claude-share></claude-share>'}</div>
  ${Store.local ? '<p class="hint l">지금은 이 브라우저에만 저장돼요.</p>' : ''}</div>`;
}

/* ---------- 시트(아래에서 올라오는 창) ---------- */
const head = t => `<div class="sh"><h2>${t}</h2><button class="ico" data-a="close" aria-label="닫기">${icon('x')}</button></div>`;
const stepper = (f, v, step, unit) => `<div class="step"><button class="ico" data-a="step" data-v="${f}|-${step}" aria-label="줄이기">${icon('minus')}</button><b>${v}<small>${unit}</small></b><button class="ico on" data-a="step" data-v="${f}|${step}" aria-label="늘리기">${icon('plus')}</button></div>`;
const timePick = f => `<h3>몇 시에 시작해요?</h3><div class="hours">${Array.from({ length: 18 }, (_, i) => i + 6).map(h => `<button data-a="pick" data-v="h|${h}" aria-pressed="${h === f.h}"><span>${h < 12 ? '오전' : '오후'}</span>${h % 12 || 12}시</button>`).join('')}</div>${chips('m', [0, 10, 20, 30, 40, 50].map(m => [m, m + '분']), f.m)}<h3>얼마나 할까요?</h3>${chips('len', [10, 20, 30, 40, 60, 90, 120, 180].map(m => [m, dur(m)]), f.len)}`;
const kidField = f => `<label>누구의 일정이에요?</label>${chips('kid', D.cfg.kids.map(k => [k.id, esc(k.name)]), f.kid)}`;

const SHEETS = {
  item(f) {
    const s = f.h * 60 + f.m, hit = clash(f);
    return head(f.id ? '계획 고치기' : cat(f.cat).n) + `<label for="f-title">무엇을 하나요?</label>${inp('title', f.title, `maxlength="20" placeholder="${cat(f.cat).n}"`)}${timePick(f)}<div class="foot">
    ${s + f.len > 1440 ? '<p class="say bad">밤 12시를 넘어요. 시간을 줄여 주세요.</p>' : hit ? `<p class="say bad">그 시간에는 ‘${esc(hit.title)}’ 계획이 있어요. ${freeAt(f) != null ? btn('free', '빈 시간 찾기', 'txt') : ''}</p>` : `<p class="say">${hm(s)}부터 ${hm(s + f.len)}까지</p>`}
    <button class="go" data-a="save" ${hit || s + f.len > 1440 ? 'disabled' : ''}>${f.id ? '고치기' : '계획에 넣기'}</button></div>`;
  },
  do(f) {
    const day = dayOf(S.who, S.date), it = itemsOf(day).find(i => i.id === f.id); if (!it) return head('할 일') + '<p>찾을 수 없어요.</p>';
    const can = !canDo(day) && S.date <= today(), lack = needs(it) && !it.photos?.length;
    return head(esc(it.title)) + `<p class="say">${hm(it.start)}부터 ${hm(it.start + it.len)}까지</p>${needs(it) || it.photos?.length ? `<h3>${needs(it) ? '다 한 모습을 찍어 주세요' : '사진'}</h3><div class="phs">${photos(it, can)}${can && (it.photos?.length || 0) < 4 ? `<label class="addph ${f.busy ? 'busy' : ''}">${icon('cam')}<span>${f.busy ? '올리는 중' : '사진 넣기'}</span><input type="file" id="f-file" accept="image/*" multiple ${f.busy ? 'disabled' : ''}></label>` : ''}${!can && !it.photos?.length ? '<p>올린 사진이 없어요.</p>' : ''}</div>` : ''}
    ${can ? `<label for="f-memo">어땠는지 한마디</label>${inp('memo', f.memo, 'maxlength="60" placeholder="안 써도 괜찮아요"')}<button class="go" data-a="dosave" ${f.busy || lack ? 'disabled' : ''}>${it.done ? '저장하기' : '다 했어요!'}</button>${lack ? '<p class="hint">사진을 올리면 바로 완료돼요.</p>' : ''}${!it.done && S.date === today() ? btn('timer', '타이머 켜기', 'txt wide', it.id) : ''}${it.done ? btn('untick', '아직 안 했어요', 'txt wide', it.id) : ''}` : it.memo ? `<p>“${esc(it.memo)}”</p>` : ''}`;
  },
  timer(f) {
    const it = itemsOf(dayOf(S.who, today())).find(i => i.id === f.id), run = timerOf(f.id); if (!it) return head('타이머') + '<p>찾을 수 없어요.</p>';
    if (!run) return head(esc(it.title)) + `<h3>얼마나 집중할까요?</h3>${chips('len', [...new Set([10, 20, 30, 40, 60, it.len])].sort((a, b) => a - b).map(m => [m, dur(m)]), f.len)}${btn('tstart', '시작!', 'go')}<p class="hint">화면을 켜 두면 끝날 때 소리로 알려 줘요.</p>`;
    const end = run.end <= Date.now();
    return head(esc(it.title)) + `<div class="ring ${end ? 'end' : ''}"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88"/><circle class="arc" cx="100" cy="100" r="88" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - ringPart()}" transform="rotate(-90 100 100)"/></svg><b class="tmleft">${end ? '끝!' : clockLeft()}</b></div><p class="say ctr">${end ? '시간이 다 됐어요. 잘 집중했어요!' : '지금은 이것만 해요. 할 수 있어요!'}</p>${btn('tdone', '다 했어요!', 'go', it.id)}${btn('tstop', end ? '타이머 끄기' : '그만하기', 'txt wide')}`;
  },
  cheer: f => head(`${esc(kidOf(f.kid).name)}에게 응원 보내기`) + `${chips('msg', ['오늘도 화이팅!', '네가 자랑스러워', '조금만 더 힘내자', '사랑해!'].map(x => [x, x]), f.msg)}<label for="f-msg">하고 싶은 말</label>${inp('msg', f.msg, 'maxlength="60"')}<p class="hint l">오늘 하루 동안 아이 계획표 맨 위에 보여요.</p>${btn('csend', '보내기', 'go')}`,
  diary: f => head(`${esc(kidOf(f.kid).name)}의 일기장`) + `<div class="pages">${diary(kidOf(f.kid))}</div>`,
  finish(f) {
    return head('오늘 하루 어땠어요?') + `<div class="moods">${Object.entries(MOODS).map(([k, v]) => `<button data-a="pick" data-v="mood|${k}" aria-pressed="${f.mood === k}">${mood(k)}${v[0]}</button>`).join('')}</div><label for="f-line">한 줄 일기</label>${inp('line', f.line, 'maxlength="80" placeholder="오늘 가장 기억에 남는 일은?"')}${btn('report', '부모님께 보여 주기', 'go')}`;
  },
  photo: f => head('사진') + `<img class="full" src="${esc(Store.photoUrl(f.p))}" alt="증빙 사진">${f.item ? btn('phdel', '이 사진 지우기', 'txt wide') : ''}`,
  goal: f => head('목표 만들기') + `<label for="f-title">무엇을 이루고 싶나요?</label>${inp('title', f.title, 'maxlength="20" placeholder="예: 책 읽기"')}<h3>얼마나 할까요?</h3>${stepper('target', f.target, 5, f.unit)}${chips('unit', ['권', '번', '일', '장', '개'].map(u => [u, u]), f.unit)}${btn('gsave', '목표 정하기', 'go')}`,
  pin: f => head(f.t) + `<div class="pin" aria-label="${f.v.length}자리 입력됨">${[0, 1, 2, 3].map(i => `<i class="${i < f.v.length ? 'on' : ''}"></i>`).join('')}</div><p class="say ${f.bad ? 'bad' : ''}">${f.bad || '숫자 4자리를 눌러 주세요'}</p><div class="pad10">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => btn('key', n, '', n)).join('')}<span></span>${btn('key', 0, '', 0)}<button data-a="key" data-v="back" aria-label="지우기">${icon('left')}</button></div>`,
  plan(f) {
    const k = kidOf(f.kid), p = planOf(f.kid), its = itemsOf(p), st = planSt(f.kid);
    let b = head(`${esc(k.name)}의 방학 계획표`);
    if (!its.length) return b + '<p class="say">아직 계획표를 만들지 않았어요.</p>' + fixedList(k.id);
    b += `<p class="say">${{ draft: '아이가 쓰는 중이에요.', back: '아이가 고치는 중이에요.', sent: '승인을 기다리고 있어요.', ok: `${dayName(D.cfg.end)}까지 평일마다 지키는 계획이에요.` }[st]}</p><div class="clockbox" style="--k:${COLORS[k.color]}">${planClock(k, its, '')}</div>${plainList(its, k.id)}${fixedList(k.id)}${balanceBars(its)}`;
    if (st === 'sent') return b + `<label for="f-msg">아이에게 한마디</label>${inp('msg', f.msg, 'maxlength="80" placeholder="고칠 점이나 응원의 말"')}<div class="two">${btn('sendback', '다시 고치게 하기', 'soft')}${btn('approve', '승인하기', 'go')}</div><p class="hint">승인하면 ${dayName(D.cfg.end)}까지 평일마다 들어가고, 아이는 고칠 수 없어요.</p>`;
    return b + (st === 'ok' ? btn('unlock', '계획표 다시 짜게 하기', 'soft wide') + '<p class="hint">새 계획표를 승인할 때까지는 지금 계획대로 해요.</p>' : '');
  },
  review(f) {
    const k = kidOf(f.kid), day = dayOf(f.kid, f.date), its = itemsOf(day), st = stateOf(day);
    let b = head(`${esc(k.name)}, ${dayName(f.date)}`) + `<p class="say">${LABEL[st]}</p>`;
    if (st === 'rest') return b + btn('norest', '쉬는 날 취소하기', 'soft wide');
    if (!['ok', 'done', 'paid'].includes(st)) return b.replace(LABEL[st], '이날은 할 일이 없어요.');
    b += `<div class="clockbox" style="--k:${COLORS[k.color]}">${clock(its, k, { paint: true, mid: `${its.filter(i => i.done).length}/${its.length}`, sub: '완료' })}</div>`;
    if (f.date > today()) return b + plainList(its) + btn('rest', '쉬는 날로 하기', 'soft wide') + '<p class="hint">여행이나 가족 행사가 있는 날에 써요.</p>';
    if (day.report) b += `<div class="note">${mood(day.report.mood)}<div><b>${esc(MOODS[day.report.mood]?.[0])}</b><p>${esc(day.report.line) || '한 줄 일기는 없어요.'}</p></div></div>`;
    b += `<ul class="list rv">${its.map(i => `<li class="${i.done ? 'done' : ''}">${catTile(i.cat)}<div class="mid"><b>${esc(i.title)}</b><span>${i.done ? '했다고 체크함' : '체크 안 함'}${needs(i) && !i.photos?.length ? ', 사진 없음' : ''}${i.memo ? `, “${esc(i.memo)}”` : ''}</span></div><button class="tick" data-a="okitem" data-v="${i.id}" aria-pressed="${!!f.ok[i.id]}" aria-label="${esc(i.title)} 인정">${icon('check')}</button>${i.photos?.length ? `<div class="phs">${photos(i)}</div>` : ''}</li>`).join('')}</ul>`;
    return b + `<h3>포인트</h3>${stepper('pts', f.pts, 5, 'P')}<p class="hint">인정한 일 ${Object.values(f.ok).filter(Boolean).length}개 기준으로 계산했어요.</p>${chips('msg', ['정말 잘했어!', '끝까지 해냈네!', '내일은 조금만 더!'].map(x => [x, x]), f.msg)}<label for="f-msg">칭찬 한마디</label>${inp('msg', f.msg, 'maxlength="80"')}${btn('pay', day.paid ? '포인트 고치기' : '도장 찍고 포인트 주기', 'go')}${day.paid ? btn('unpay', '도장 취소하기', 'txt wide') : btn('rest', '쉬는 날로 하기', 'txt wide')}`;
  },
  bonus: f => head(`${esc(kidOf(f.kid).name)}의 포인트`) + `${stepper('pts', f.pts, 5, 'P')}<p class="hint">0보다 작게 하면 포인트를 빼요.</p><label for="f-label">이유</label>${inp('label', f.label, 'maxlength="30" placeholder="예: 동생을 도와줘서"')}${btn('bsave', '저장하기', 'go')}`,
  kid: f => head('아이 정보') + `<div class="kidtop">${animal(f.animal)}<div><label for="f-name">이름</label>${inp('name', f.name, 'maxlength="10"')}</div></div>${chips('animal', Object.entries(ANIMALS).map(([k, a]) => [k, a[0]]), f.animal)}${colorPick('color', f.color)}<div class="two"><div><label for="f-wake">일어나는 시간</label>${inp('wake', f.wake, 'type="time" step="600"')}</div><div><label for="f-bed">자는 시간</label>${inp('bed', f.bed, 'type="time" step="600"')}</div></div>${Store.accounts ? '' : `<label for="f-pin">아이 비밀번호 (선택)</label>${inp('pin', f.pin, `type="password" inputmode="numeric" maxlength="4" placeholder="${f.had ? '정해져 있어요. 바꾸려면 입력' : '자매끼리 몰래 못 보게 하려면 4자리'}"`)}${f.had ? btn('kpinoff', '아이 비밀번호 없애기', 'txt') : ''}`}${btn('ksave', '저장하기', 'go')}`,
  fixed: f => head('정해진 일정') + kidField(f) + `<label for="f-title">이름</label>${inp('title', f.title, 'maxlength="20" placeholder="예: 피아노 학원"')}<h3>무슨 요일이에요?</h3><div class="chips">${[1, 2, 3, 4, 5].map(d => `<button data-a="dow" data-v="${d}" aria-pressed="${f.dows.includes(d)}">${DOW[d]}</button>`).join('')}</div><h3>종류</h3>${chips('cat', ['academy', 'study', 'hw', 'tidy', 'eng', 'music', 'art', 'sport', 'meal', 'etc'].map(c => [c, cat(c).n]), f.cat)}${timePick(f)}<p class="say">${hm(f.h * 60 + f.m)}부터 ${dur(f.len)} 동안</p>${btn('fsave', '저장하기', 'go')}`,
  reward: f => head('선물') + `<label for="f-title">선물 이름</label>${inp('title', f.title, 'maxlength="24" placeholder="예: 주말 영화 고르기"')}<h3>필요한 포인트</h3>${stepper('cost', f.cost, 10, 'P')}${btn('rwsave', '저장하기', 'go')}`,
  rule: f => head('포인트 규칙') + `<h3>하나 해낼 때마다</h3>${stepper('per', f.per, 5, 'P')}<h3>전부 해내면 더 주기</h3>${stepper('bonus', f.bonus, 5, 'P')}${btn('rusave', '저장하기', 'go')}`,
  term: f => head('방학 기간') + `<label for="f-start">시작하는 날</label>${inp('start', f.start, 'type="date"')}<label for="f-end">끝나는 날</label>${inp('end', f.end, 'type="date"')}${btn('tsave', '저장하기', 'go')}`,
  kidpin: f => head(`${esc(f.name)} 비밀번호 바꾸기`) + [...(f.ask ? [['p0', '지금 비밀번호']] : []), ['p1', '새 비밀번호 (숫자 4자리)'], ['p2', '새 비밀번호 한 번 더']].map(([k, t]) => `<label for="f-${k}">${t}</label>${inp(k, f[k], 'type="text" inputmode="numeric" maxlength="4" autocomplete="off"')}`).join('') + `<p class="hint l">${f.ask ? '지금 비밀번호는 처음 한 번만 확인해요. 다음부터는 몰라도 바꿀 수 있어요. ' : ''}바꾸고 나면 아이 폰에서 새 비밀번호로 다시 들어와야 해요.</p>${btn('kpsave', '바꾸기', 'go')}`,
  pinset: f => head('비밀번호 바꾸기') + `<label for="f-p1">새 비밀번호 (숫자 4자리)</label>${inp('p1', f.p1, 'type="password" inputmode="numeric" maxlength="4"')}<label for="f-p2">한 번 더</label>${inp('p2', f.p2, 'type="password" inputmode="numeric" maxlength="4"')}${btn('psave', '바꾸기', 'go')}`
};
function open(kind, f, keep) { if (keep && S.sheet) sheetStack.push(S.sheet); else sheetStack = []; S.sheet = { kind, f }; drawSheet(true); }
function close(all) { S.sheet = all ? null : sheetStack.pop() || null; if (all) sheetStack = []; drawSheet(true); render(); }
function drawSheet(fresh) {
  const el = $('#sheet');
  if (!S.sheet) { document.body.append($('#toast')); if (el.open) el.close(); return; }
  const keep = focusKey(), top = el.scrollTop, hx = el.querySelector('.hours')?.scrollLeft, t = $('#toast');
  document.body.append(t);
  el.innerHTML = `<div class="in">${SHEETS[S.sheet.kind](S.sheet.f)}</div>`;
  const k = S.who && S.who !== 'parent' && D.cfg ? kidOf(S.who) : null;
  el.style.setProperty('--k', k ? COLORS[k.color] : 'var(--p)');
  if (!el.open) el.showModal();
  el.append(t);
  el.scrollTop = fresh ? 0 : top;
  const hrs = el.querySelector('.hours');
  if (hrs) { const on = hrs.querySelector('[aria-pressed=true]'); hrs.scrollLeft = fresh && on ? on.offsetLeft - hrs.offsetLeft - 90 : hx || 0; }
  if (!fresh) refocus(keep);
}
const focusKey = () => { const a = document.activeElement; return a?.id ? '#' + a.id : a?.dataset?.a ? `[data-a="${a.dataset.a}"][data-v="${CSS.escape(a.dataset.v || '')}"]` : null; };
const refocus = k => { if (k) { try { ($('#sheet').open ? $('#sheet') : $('#app')).querySelector(k)?.focus({ preventScroll: true }); } catch (e) { /* 무시 */ } } };

/* ---------- 계획 계산 ---------- */
const others = f => itemsOf(planOf(S.who)).filter(i => i.id !== f.id);
const over = (s, l, i) => s < i.start + i.len && i.start < s + l;
const clash = f => others(f).find(i => over(f.h * 60 + f.m, f.len, i));
function freeAt(f) {
  const os = others(f), ok = s => s + f.len <= 1440 && !os.some(i => over(s, f.len, i));
  const from = Math.min(1430, f.h * 60 + f.m);
  for (let s = from; s < 1440; s += 10) if (ok(s)) return s;
  for (let s = 360; s < from; s += 10) if (ok(s)) return s;
  return null;
}
const fixedFor = (k, d) => D.fixed.filter(f => f.kid === k && f.dows.includes(toDate(d).getDay()));
// 계획표에서 하루치 할 일을 만듦: 요일에 맞는 것만 고르고 정해진 일정을 먼저 넣음
function build(kid, date, plan) {
  if (isWe(date)) return {};
  const fx = fixedFor(kid, date), out = {};
  itemsOf(plan).filter(i => !fx.some(f => over(f.start, f.len, i))).forEach(i => out[i.id] = { cat: i.cat, title: i.title, start: i.start, len: i.len });
  fx.forEach(f => out['fx' + f.id] = { cat: f.cat, title: f.title, start: f.start, len: f.len, fixed: true });
  return out;
}
const shape = items => JSON.stringify(Object.keys(items || {}).sort().map(id => { const i = items[id]; return [id, i.cat, i.title, i.start, i.len, !!i.fixed]; }));
// 승인된 계획표를 오늘부터 방학 끝까지 날마다의 문서로 맞춤(부모님 기기에서만).
// 지난 날, 이미 시작한 날, 쉬는 날은 건드리지 않음. 다른 것만 쓰므로 여러 번 불러도 안전
async function sync(kid, plan = planOf(kid)) {
  const c = D.cfg; if (Store.role !== 'parent' || !c || !ready.days || !ready.fixed || plan?.status !== 'ok') return;
  const sets = [], dels = [], from = today() > c.start ? today() : c.start, keep = d => d.status === 'rest' || (d.status === 'ok' && begun(d));
  for (let d = from, n = 0; d <= c.end && n < 200; d = addDays(d, 1), n++) {
    const now = dayOf(kid, d), items = build(kid, d, plan); if (now && keep(now)) continue;
    if (!Object.keys(items).length) { if (now) dels.push(dayId(kid, d)); }
    else if (now?.status !== 'ok' || shape(now.items) !== shape(items)) sets.push({ kid, date: d, status: 'ok', items, note: '' });
  }
  for (const d of D.days.values()) if (d.kid === kid && d.date !== PLAN && d.date >= today() && (d.date < c.start || d.date > c.end) && !keep(d)) dels.push(dayId(kid, d.date));
  if (sets.length || dels.length) await Store.saveDays(sets, dels);
}
let syncT, syncing = Promise.resolve();
const syncAll = () => { clearTimeout(syncT); if (Store.role === 'parent') syncT = setTimeout(() => { syncing = syncing.then(async () => { for (const k of D.cfg?.kids || []) await sync(k.id); }).catch(() => {}); }, 700); };
const suggest = (its, ok) => { const n = its.filter(i => ok[i.id]).length, r = D.cfg.rule; return n * int(r.per) + (n && n === its.length ? int(r.bonus) : 0); };
const pinOk = p => /^\d{4}$/.test(p);
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hhmm = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

/* ---------- 버튼 동작 ---------- */
// 인터넷이 끊기면 알림 띠를 보여 줌(저장은 다시 연결될 때 이어지므로 앱을 닫으면 안 됨)
const net = () => document.body.classList.toggle('off', !navigator.onLine);
addEventListener('online', net); addEventListener('offline', net); net();
let tries = 0, waitTo = 0;
const F = () => S.sheet ? S.sheet.f : S.setup;
const A = {
  undo() { const u = undo; $('#toast').className = ''; u && u(); },
  close: () => close(), pick(v) { const i = v.indexOf('|'), k = v.slice(0, i), x = v.slice(i + 1), f = F(); f[k] = ['h', 'm', 'len'].includes(k) ? +x : x; redraw(); },
  step(v) { const [k, n] = v.split('|'), f = F(), lo = S.sheet.kind === 'bonus' ? -999 : k === 'target' || k === 'cost' ? 1 : 0; f[k] = Math.max(lo, Math.min(9999, f[k] === 1 && +n > 1 ? +n : f[k] + +n)); if (S.sheet.kind === 'review') f.manual = true; drawSheet(); },
  async setup() {
    const f = S.setup, err = !f.n0.trim() || !f.n1.trim() ? '두 아이의 이름을 적어 주세요.' : !f.start || !f.end || f.end < f.start ? '방학이 끝나는 날을 확인해 주세요.' : Store.accounts ? '' : !pinOk(f.p1) ? '비밀번호는 숫자 4자리로 정해 주세요.' : f.p1 !== f.p2 ? '두 비밀번호가 서로 달라요.' : '';
    if (err) return toast(err);
    const pin = Store.accounts ? null : await newPin(f.p1);
    const ok = await queue('config/main', async () => {
      const r = Store.db.doc('config/main'); if ((await r.get()).exists) return;
      await r.set({ v: 1, start: f.start, end: f.end, ...(pin ? { pin } : {}), rule: { per: 10, bonus: 20 }, kids: [{ id: 'k1', name: f.n0.trim(), grade: 6, animal: f.a0, color: f.c0, wake: 480, bed: 1350 }, { id: 'k2', name: f.n1.trim(), grade: 2, animal: f.a1, color: f.c1, wake: 480, bed: 1290 }] });
    });
    if (ok) { S.setup = null; S.who = 'parent'; S.ptab = 'set'; toast('준비 끝! 선물과 정해진 일정을 넣어 보세요.'); render(); scrollTo(0, 0); }
  },
  // 계획표가 승인되기 전이면 계획표부터 보여 줌
  enter(id) { if (Store.accounts && Store.role !== id) return logIn(id, Store.names[id]); const k = kidOf(id) || {}, go = () => { S.who = id; S.tab = D.cfg && ready.days && planSt(id) !== 'ok' && !dayOf(id, today()) ? 'plan' : 'day'; S.date = today(); S.month = today().slice(0, 7); remember(id); render(); scrollTo(0, 0); }; k.pin ? open('pin', { t: `${esc(k.name)}의 비밀번호`, v: '', for: id }) : go(); if (k.pin) A._go = go; },
  parent() { if (Store.accounts) return logIn('parent', '부모님'); open('pin', { t: '부모님 비밀번호', v: '', for: 'parent' }); A._go = () => { S.who = 'parent'; S.ptab = 'inbox'; render(); scrollTo(0, 0); }; },
  async key(v) {
    const f = F(); if (f.lock) return; if (Date.now() < waitTo) { f.bad = '너무 많이 틀렸어요. 30초 뒤에 다시 해 주세요.'; f.v = ''; return drawSheet(); }
    f.bad = ''; f.v = v === 'back' ? f.v.slice(0, -1) : (f.v + v).slice(0, 4); drawSheet();
    if (f.v.length < 4) return;
    f.lock = true; let ok;
    try { if (Store.accounts) ok = await Store.signIn(f.v, f.for); else { const p = f.for === 'parent' ? D.cfg.pin : kidOf(f.for).pin; ok = await hash(f.v, p.salt) === p.hash; } }
    catch (e) { f.lock = false; f.v = ''; f.bad = e.say || '연결하지 못했어요. 인터넷을 확인해 주세요.'; return drawSheet(); }
    f.lock = false;
    if (ok) { tries = 0; close(true); A._go(); } else { f.v = ''; f.bad = '비밀번호가 달라요.'; if (++tries >= 5) { tries = 0; waitTo = Date.now() + 30000; } drawSheet(); }
  },
  home() { S.who = null; S.wk = 0; S.more = 5; remember(''); render(); scrollTo(0, 0); },
  ktab(t) { S.tab = t; render(); scrollTo(0, 0); }, ptab(t) { S.ptab = t; render(); scrollTo(0, 0); },
  week(n) { S.date = addDays(S.date, +n); render(); }, date(d) { S.date = d; render(); },
  month(n) { const [y, m] = S.month.split('-').map(Number); S.month = ymd(new Date(y, m - 1 + +n, 1)).slice(0, 7); render(); },
  cal(v) { const [k, d] = v.split('|'); if (S.who === 'parent') return A.review(v); S.date = d; S.tab = 'day'; render(); scrollTo(0, 0); },

  // 계획 쓰기
  add(c) {
    const its = itemsOf(planOf(S.who)), k = kidOf(S.who), l = its[its.length - 1], last = l ? l.start + l.len : k.wake;
    const f = { cat: c, title: cat(c).n, h: 0, m: 0, len: c === 'wash' ? 20 : c === 'meal' ? 30 : 60 }, s0 = Math.min(1380, Math.max(360, Math.ceil(last / 10) * 10)); f.h = Math.floor(s0 / 60); f.m = s0 % 60;
    const s = freeAt(f); if (s != null) { f.h = Math.floor(s / 60); f.m = s % 60; } open('item', f);
  },
  edit(id) { const i = itemsOf(planOf(S.who)).find(x => x.id === id); if (i) open('item', { id, cat: i.cat, title: i.title, h: Math.floor(i.start / 60), m: i.start % 60, len: i.len }); },
  free() { const f = F(), s = freeAt(f); f.h = Math.floor(s / 60); f.m = s % 60; drawSheet(true); },
  async save() {
    const f = F(), id = f.id || rid(), it = { cat: f.cat, title: f.title.trim() || cat(f.cat).n, start: f.h * 60 + f.m, len: f.len };
    if (await editDay(S.who, PLAN, canPlan, d => { d.items[id] = it; return d; })) close(true);
  },
  rm(id) { const it = clone(planOf(S.who).items[id]), w = S.who; editDay(w, PLAN, canPlan, d => { delete d.items[id]; return d; }).then(ok => ok && toast(`‘${it.title}’ 계획을 지웠어요.`, () => editDay(w, PLAN, canPlan, d => { d.items[id] = it; return d; }))); },
  copy(from) { const src = itemsOf(dayOf(S.who, from)).filter(i => !i.fixed); editDay(S.who, PLAN, canPlan, d => { src.forEach(i => { if (!Object.values(d.items).some(x => over(i.start, i.len, x))) d.items[rid()] = { cat: i.cat, title: i.title, start: i.start, len: i.len }; }); return d; }).then(ok => ok && toast('전에 짠 계획을 가져왔어요. 평일마다 할 수 있게 고쳐 보세요.')); },
  sample() { const l = SAMPLE[int(kidOf(S.who).grade, 2) >= 4 ? 'big' : 'small']; editDay(S.who, PLAN, d => canPlan(d) || (Object.keys(d?.items || {}).length ? '이미 넣은 계획이 있어요.' : ''), d => { l.forEach(([c, start, len]) => d.items[rid() + c] = { cat: c, title: cat(c).n, start, len }); return d; }).then(ok => { if (ok) { toast('예시를 넣었어요. 내 마음대로 바꿔 보세요!'); scrollTo(0, 0); } }); },
  send: () => editDay(S.who, PLAN, d => canPlan(d) || (Object.keys(d?.items || {}).length ? '' : '할 일을 먼저 넣어 주세요.'), d => ({ ...d, status: 'sent', note: '', sentAt: Date.now() })).then(ok => { if (ok) { toast('부모님께 보냈어요!'); scrollTo(0, 0); } }),
  recall: () => editDay(S.who, PLAN, d => d?.status === 'sent' ? '' : '부모님이 이미 확인했어요.', d => ({ ...d, status: 'draft' })),

  // 실천하기
  tick(id) { const who = S.who, date = S.date, d = dayOf(who, date), it = d.items[id], on = !it.done; if (on && needs(it) && !it.photos?.length) return A.item(id); S.pop = on ? id : null; const all = on && allBut(d, id); setItem(S.who, S.date, id, { done: on, doneAt: on ? Date.now() : 0 }).then(ok => { S.pop = null; if (ok && on) doneTimer(id); if (ok && !on) toast('체크를 풀었어요.', () => setItem(who, date, id, { done: true, doneAt: it.doneAt || Date.now() })); if (ok && all) allDone(); }); },
  untick(id) { setItem(S.who, S.date, id, { done: false, doneAt: 0 }); close(true); },
  item(id) { const i = dayOf(S.who, S.date)?.items[id]; if (i) open('do', { id, memo: i.memo || '' }); },
  async dosave() { const f = F(), d0 = dayOf(S.who, S.date), it = d0.items[f.id], all = !it.done && allBut(d0, f.id); S.pop = it.done ? null : f.id; if (await setItem(S.who, S.date, f.id, { done: true, doneAt: it.doneAt || Date.now(), memo: f.memo.trim() })) { close(true); doneTimer(f.id); if (all) allDone(); } S.pop = null; },
  photo(v) { const [p, item] = v.split('|'); open('photo', { p, item }, true); },
  async phdel() { const f = F(); if (await editDay(S.who, S.date, canDo, d => { const i = d.items[f.item]; i.photos = (i.photos || []).filter(x => x !== f.p); if (needs(i) && !i.photos.length) { i.done = false; i.doneAt = 0; } return d; })) { Store.dropPhoto(f.p); close(); } },
  finish() { const r = dayOf(S.who, S.date).report; open('finish', { mood: r?.mood || 'good', line: r?.line || '' }); },
  async report() { const f = F(); if (await editDay(S.who, S.date, canDo, d => ({ ...d, report: { mood: f.mood, line: f.line.trim(), at: Date.now() } }))) { close(true); toast('오늘도 수고했어요! 부모님이 곧 확인할 거예요.'); scrollTo(0, 0); } },

  // 타이머: 끝나는 시각만 기억하므로 앱을 닫았다 열어도 이어짐
  timer(id) { const i = itemsOf(dayOf(S.who, today())).find(x => x.id === id); if (i) open('timer', { id, len: i.len }); },
  tstart() { const f = F(); S.timer = { who: S.who, date: today(), id: f.id, len: f.len, end: Date.now() + f.len * 60000 }; keepLocal('vp-timer', S.timer); sound(); awake(); drawSheet(true); },
  tstop() { S.timer = null; keepLocal('vp-timer', null); close(true); },
  tdone(id) { S.date = today(); close(true); A.tick(id); },
  more() { S.more += 5; redraw(); }, wk(v) { S.wk = +v; render(); }, bye: () => $('#party')?.remove(), partyGo(a) { A.bye(); A[a](); },
  cheer: k => open('cheer', { kid: k, msg: '' }),
  // 아이는 자기 포인트 문서만 읽을 수 있어서, 0포인트짜리 문서에 응원을 담음
  async csend() { const f = F(); if (!f.msg.trim()) return toast('응원의 말을 적어 주세요.'); if (await put('points/cheer_' + f.kid, { kid: f.kid, pts: 0, cheer: true, label: f.msg.trim(), at: Date.now() })) { close(true); toast('응원을 보냈어요!'); } },
  tobadge: () => $('#badges').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }), pk(v) { S.pk = v; render(); },
  diary(k) { S.more = 5; open('diary', { kid: k }); },

  // 목표
  gnew: () => open('goal', { title: '', target: 10, unit: '권' }),
  async gsave() { const f = F(); if (!f.title.trim()) return toast('목표를 적어 주세요.'); if (await put('goals/' + rid(), { kid: S.who, title: f.title.trim(), target: f.target, unit: f.unit, now: 0, at: Date.now() })) close(true); },
  gstep(v) { const [id, n] = v.split('|'); queue('goals/' + id, async () => { const r = Store.db.doc('goals/' + id), s = await r.get(); if (s.exists) await r.update({ now: Math.max(0, int(s.data().now) + +n) }); }); },
  gdel(id) { const g = D.goals.find(x => x.id === id); const { id: _, ...data } = g; del('goals/' + id).then(ok => ok && toast('목표를 지웠어요.', () => put('goals/' + id, clone(data)))); },

  // 선물
  ask(id) { const r = D.rewards.find(x => x.id === id), k = S.who; if (!r || balance(k) - waiting(k) < r.cost) return; const q = 'requests/' + rid(); put(q, { kid: k, title: r.title, cost: int(r.cost), status: 'wait', at: Date.now() }).then(ok => ok && toast('부모님께 부탁했어요!', () => queue(q, async () => { const x = await Store.db.doc(q).get(); if (x.exists && x.data().status !== 'wait') stop('부모님이 이미 확인했어요.'); await Store.db.doc(q).delete(); }))); },
  async rok(id) { const r = D.requests.find(x => x.id === id); if (balance(r.kid) < r.cost) return toast('지금은 포인트가 모자라요.'); if (await put('points/rq_' + id, { kid: r.kid, pts: -int(r.cost), label: `${r.title} 선물`, at: Date.now() })) await patch('requests/' + id, { status: 'ok' }) && toast('선물 약속 완료!'); },
  rno: id => patch('requests/' + id, { status: 'no' }),

  // 확인·지급
  review(v) { const [kid, date] = v.split('|'); if (date === PLAN) return open('plan', { kid, date, msg: '' }); const d = dayOf(kid, date), its = itemsOf(d), ok = {}; its.forEach(i => ok[i.id] = d.paid ? !!d.paid.ok?.[i.id] : !!i.done); open('review', { kid, date, ok, pts: d?.paid ? int(d.paid.pts) : suggest(its, ok), msg: d?.paid?.msg || '' }); },
  okitem(id) { const f = F(); f.ok[id] = !f.ok[id]; f.pts = suggest(itemsOf(dayOf(f.kid, f.date)), f.ok); drawSheet(); },
  async approve() {
    const f = F(); let plan;
    if (!await editDay(f.kid, PLAN, d => d?.status === 'sent' ? '' : '아이가 계획표를 다시 고치고 있어요.', d => plan = { ...d, status: 'ok', note: f.msg.trim(), okAt: Date.now() })) return;
    close(true); try { await sync(f.kid, plan); toast('승인했어요. 방학 끝까지 평일마다 이 계획대로 해요.'); } catch (e) { toast('승인은 됐는데 날짜별로 넣지 못했어요. 앱을 다시 열면 이어서 넣어요.'); }
  },
  async sendback() { const f = F(); if (await editDay(f.kid, f.date, d => d?.status === 'sent' ? '' : '아이가 계획표를 다시 고치고 있어요.', d => ({ ...d, status: 'back', note: f.msg.trim() }))) { close(true); toast('아이에게 돌려보냈어요.'); } },
  async unlock() { const f = F(); if (await editDay(f.kid, PLAN, d => d?.status === 'ok' ? '' : '지금은 바꿀 수 없어요.', d => ({ ...d, status: 'back', note: '계획표를 바꿔도 좋아요.' }))) { close(true); toast('아이가 계획표를 고칠 수 있어요.'); } },
  async rest() { const f = F(); if (await editDay(f.kid, f.date, d => d?.status === 'ok' && !d.paid ? '' : '지금은 바꿀 수 없어요.', d => ({ ...d, status: 'rest' }))) { close(true); toast(`${dayName(f.date)}은 쉬는 날이에요.`); } },
  async norest() { const f = F(); if (await editDay(f.kid, f.date, d => d?.status === 'rest' ? '' : '이미 바뀌었어요.', d => ({ ...d, status: 'ok' }))) { close(true); toast('쉬는 날을 취소했어요.'); } },
  async pay() {
    const f = F(), was = dayOf(f.kid, f.date).paid;
    // 하루에 문서 하나만 쓰므로 두 번 눌러도 중복 지급 없음
    if (!await put('points/day_' + dayId(f.kid, f.date), { kid: f.kid, pts: f.pts, label: `${dayName(f.date)} 실천`, at: was?.at || Date.now() })) return;
    if (await editDay(f.kid, f.date, d => d?.status === 'ok' ? '' : '승인된 계획이 아니에요.', d => ({ ...d, paid: { pts: f.pts, msg: f.msg.trim(), ok: f.ok, at: was?.at || Date.now() } }))) { close(true); toast(`${f.pts}포인트를 주었어요.`); }
  },
  async unpay() { const f = F(); if (await del('points/day_' + dayId(f.kid, f.date)) && await editDay(f.kid, f.date, () => '', d => { delete d.paid; return d; })) { close(true); toast('도장을 취소했어요.'); } },
  bonus: k => open('bonus', { kid: k, pts: 10, label: '' }),
  async bsave() { const f = F(); if (!f.pts) return toast('포인트를 정해 주세요.'); if (await put('points/ex_' + rid(), { kid: f.kid, pts: f.pts, label: f.label.trim() || (f.pts > 0 ? '보너스' : '포인트 차감'), at: Date.now() })) { close(true); toast('저장했어요.'); } },

  // 설정
  kedit(id) { const k = kidOf(id); open('kid', { id, name: k.name, animal: k.animal, color: k.color, wake: hhmm(k.wake), bed: hhmm(k.bed), pin: '', had: !!k.pin }); },
  async ksave(v) {
    const f = F(); if (!f.name.trim() || !f.wake || !f.bed || f.wake === f.bed) return toast('이름과 시간을 확인해 주세요.'); if (f.pin && !pinOk(f.pin)) return toast('비밀번호는 숫자 4자리예요.');
    const pin = f.pin ? await newPin(f.pin) : null;
    if (await setCfg(c => { const k = c.kids.find(x => x.id === f.id); Object.assign(k, { name: f.name.trim(), animal: f.animal, color: f.color, wake: mins(f.wake), bed: mins(f.bed) }); if (pin) k.pin = pin; if (v === 'off') delete k.pin; })) { close(true); toast('저장했어요.'); }
  },
  kpinoff() { F().pin = ''; A.ksave('off'); },
  fnew: () => open('fixed', { kid: S.pk, title: '', dows: [], cat: 'academy', h: 14, m: 0, len: 60 }),
  dow(d) { const f = F(); f.dows = f.dows.includes(+d) ? f.dows.filter(x => x !== +d) : [...f.dows, +d]; drawSheet(); },
  async fsave() { const f = F(); if (!f.title.trim() || !f.dows.length) return toast('이름과 요일을 정해 주세요.'); if (await put('fixed/' + rid(), { kid: f.kid, title: f.title.trim(), cat: f.cat, dows: f.dows, start: f.h * 60 + f.m, len: Math.min(f.len, 1440 - f.h * 60 - f.m) })) close(true); },
  fdel: id => drop('fixed', D.fixed, id), rwdel: id => drop('rewards', D.rewards, id),
  rwedit(id) { const r = D.rewards.find(x => x.id === id); open('reward', { id, title: r?.title || '', cost: int(r?.cost, 100) }); },
  async rwsave() { const f = F(); if (!f.title.trim()) return toast('선물 이름을 적어 주세요.'); if (await put('rewards/' + (f.id || rid()), { title: f.title.trim(), cost: f.cost })) close(true); },
  async rwseed() { for (const [t, c] of [['간식 고르기', 50], ['게임 30분 더 하기', 100], ['주말 영화 고르기', 200], ['먹고 싶은 저녁 메뉴', 300], ['가고 싶은 곳 나들이', 1000]]) await put('rewards/' + rid(), { title: t, cost: c }); },
  need: k => setCfg(c => { const l = c.photo || ['study', 'hw', 'tidy']; c.photo = l.includes(k) ? l.filter(x => x !== k) : [...l, k]; }),
  rule: () => open('rule', { ...D.cfg.rule }),
  async rusave() { const f = F(); if (await setCfg(c => c.rule = { per: f.per, bonus: f.bonus })) close(true); },
  term: () => open('term', { start: D.cfg.start, end: D.cfg.end }),
  async tsave() { const f = F(); if (!f.start || !f.end || f.end < f.start) return toast('날짜를 확인해 주세요.'); if (await setCfg(c => { c.start = f.start; c.end = f.end; })) close(true); },
  async kpin(id) { let known = false; try { known = await Store.knowsKidPin(id); } catch (e) { /* 직접 물어봄 */ } if (S.who === 'parent' && !S.sheet) open('kidpin', { kid: id, name: kidOf(id).name, ask: !known, p0: '', p1: '', p2: '' }); },
  async kpsave() {
    const f = F(); if (f.busy) return; if (f.ask && !pinOk(f.p0)) return toast('지금 비밀번호 4자리를 적어 주세요.');
    if (!pinOk(f.p1) || f.p1 !== f.p2) return toast('새 비밀번호 4자리를 똑같이 두 번 적어 주세요.'); if (f.ask && f.p0 === f.p1) return toast('지금과 다른 비밀번호로 정해 주세요.');
    f.busy = true;
    try { await Store.changeKidPin(f.kid, f.ask ? f.p0 : '', f.p1); if (S.sheet?.f === f) close(true); toast(`${f.name} 비밀번호를 바꿨어요. 새 비밀번호를 알려 주세요.`); }
    catch (e) { if (e.ask && !f.ask && S.sheet?.f === f) { f.ask = true; drawSheet(); } toast(e.say || '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.'); } finally { f.busy = false; }
  },
  pinnew: () => open('pinset', { p1: '', p2: '' }),
  async psave() { const f = F(); if (!pinOk(f.p1) || f.p1 !== f.p2) return toast('숫자 4자리를 똑같이 두 번 적어 주세요.'); if (Store.accounts) { try { await Store.changePin(f.p1); } catch (e) { return toast(e.say || '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.'); } }
    const p = Store.accounts ? null : await newPin(f.p1); if (Store.accounts || await setCfg(c => c.pin = p)) { close(true); toast('비밀번호를 바꿨어요.'); } }
};
const allBut = (d, id) => { const its = itemsOf(d); return its.length > 1 && its.every(i => i.id === id || i.done); };
const ringPart = () => Math.max(0, Math.min(100, (S.timer.end - Date.now()) / (S.timer.len * 600)));
function doneTimer(id) { if (S.timer?.id === id) { S.timer = null; keepLocal('vp-timer', null); } }
let ac, lock;
function sound(play) { // 소리는 버튼을 누른 순간 준비해야 나중에 날 수 있음
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); if (play) [523, 659, 784, 1047].forEach((hz, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .22; o.frequency.value = hz; g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.3, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .4); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .45); }); } catch (e) { /* 소리 없이 진행 */ }
}
async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* 화면이 꺼져도 시간은 맞음 */ } }
setInterval(() => {
  const t = S.timer; if (!t) { if (lock) { lock.release().catch(() => {}); lock = null; } return; }
  if (t.date !== today()) { S.timer = null; keepLocal('vp-timer', null); return; }
  if (t.who !== S.who || document.hidden) return;
  if (t.end <= Date.now()) {
    if (t.rung) return; t.rung = true; keepLocal('vp-timer', t); sound(true); navigator.vibrate?.([200, 100, 200]);
    if (lock) { lock.release().catch(() => {}); lock = null; }
    if (!S.sheet) open('timer', { id: t.id, len: t.len }); else if (S.sheet.kind === 'timer') drawSheet(); else toast('타이머가 끝났어요!');
    return;
  }
  document.querySelectorAll('.tmleft').forEach(e => e.textContent = clockLeft());
  const a = $('.arc'); if (a) a.style.strokeDashoffset = 100 - ringPart();
}, 1000);
const allDone = () => dayOf(S.who, S.date)?.report ? party('전부 해냈어요!', '정말 멋져요!') : party('전부 해냈어요!', '부모님께 보여 드리고 포인트를 받아요.', 'finish');
// 축하 화면: 춤추는 공주와 색종이
function party(t, sub, next) {
  const k = kidOf(S.who); if (!k) return; $('#party')?.remove();
  const p = document.createElement('div'); p.id = 'party'; p.dataset.a = 'bye'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', t);
  p.innerHTML = Array.from({ length: 28 }, (_, i) => `<i class="cf" style="left:${(i * 37) % 100}%;background:${['#d3412a', '#1763c6', '#c2255c', '#2b9a4b', '#fff'][i % 5]};animation-delay:${-(i * 7 % 30) / 10}s"></i>`).join('') + `<h1>${esc(t)}</h1>${figure(k)}<p>${esc(sub)}</p>${next ? btn('partyGo', '부모님께 보여 주기', 'go', next) + btn('bye', '나중에', 'txt') : btn('bye', '좋아요!', 'go')}`;
  document.body.append(p); p.querySelector('.go').focus();
}
// 새 도장을 받으면 아이 화면에서 한 번만 축하
function newStamp() {
  if (!S.who || S.who === 'parent' || S.sheet || !ready.days || $('#party')) return;
  const key = 'vp-stamp-' + S.who, seen = readLocal(key), ds = [...D.days.values()].filter(d => d.kid === S.who && d.paid).sort((a, b) => b.paid.at - a.paid.at), at = ds[0]?.paid.at || 0;
  if (seen == null) return keepLocal(key, at);
  if (at <= seen) return; keepLocal(key, at);
  const neu = ds.filter(d => d.paid.at > seen), pts = neu.reduce((s, d) => s + int(d.paid.pts), 0);
  party('도장을 받았어요!', `${neu.length > 1 ? `도장 ${neu.length}개, ` : ''}${pts}포인트가 쌓였어요.${ds[0].paid.msg ? ` “${ds[0].paid.msg}”` : ''}`);
}
const setItem = (k, date, id, data) => editDay(k, date, d => canDo(d) || (d.items[id] ? '' : '할 일을 찾을 수 없어요.'), d => { Object.assign(d.items[id], data); return d; });
const setCfg = fn => queue('config/main', async () => { const r = Store.db.doc('config/main'), s = await r.get(); if (!s.exists) stop('설정을 불러오지 못했어요.'); const c = clone(s.data()); fn(c); await r.set(c); });
function drop(col, list, id) { const { id: _, ...data } = list.find(x => x.id === id), p = `${col}/${id}`; del(p).then(ok => ok && toast('삭제했어요.', () => put(p, clone(data)))); }
const keepLocal = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 기억 못 해도 괜찮음 */ } };
const readLocal = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
// 앱을 켜 둔 채 날이 바뀌면 오늘로 넘김
function newDay() { const t = today(); if (S.day === t) return; if (S.date === S.day) { S.date = t; S.month = t.slice(0, 7); } S.day = t; }
// 새 버전이 올라왔으면 다시 열기. 창을 열고 쓰는 중일 때는 미룸
async function checkNew() {
  if (S.sheet || S.setup) return;
  try {
    const v = /app\.js\?v=\d+/, now = v.exec($('script[src^="app.js"]').src)?.[0], neu = v.exec(await (await fetch('./', { cache: 'no-store' })).text())?.[0];
    if (!now || !neu || now === neu || sessionStorage.getItem('vp-new') === neu || S.sheet) return;
    sessionStorage.setItem('vp-new', neu); location.reload();
  } catch (e) { /* 다음에 다시 확인 */ }
}
const remember = v => { try { localStorage.setItem('vp-who', v); } catch (e) { /* 기억 못 해도 괜찮음 */ } };

/* ---------- 이벤트 ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const fn = A[b.dataset.a]; fn && fn(b.dataset.v || ''); });
document.addEventListener('input', e => { const k = e.target.dataset?.f; if (k && F()) F()[k] = e.target.value; });
document.addEventListener('change', async e => {
  if (e.target.id !== 'f-file') return;
  const f = F(), who = S.who, date = S.date, files = [...e.target.files].slice(0, 4 - (dayOf(who, date).items[f.id].photos?.length || 0));
  let up = 0; f.busy = true; drawSheet();
  try { for (const x of files) { const id = await Store.savePhoto(x); const ok = await setItemPhoto(who, date, f.id, id); if (ok) up++; else Store.dropPhoto(id); } }
  catch (er) { toast(er.code === 'no_assets' ? '이 계정으로는 사진을 올릴 수 없어요.' : er.code === 'quota_or_state' ? '사진 저장 공간이 꽉 찼어요.' : '사진을 올리지 못했어요. 다른 사진으로 해 볼까요?'); }
  f.busy = false;
  // 사진을 올리면 그대로 완료 처리(따로 더 누르지 않아도 됨)
  const d1 = dayOf(who, date), it = d1?.items[f.id], fresh = up && it && !it.done && !canDo(d1);
  if (fresh) {
    const all = allBut(d1, f.id);
    if (await setItem(who, date, f.id, { done: true, doneAt: Date.now(), ...(f.memo?.trim() ? { memo: f.memo.trim() } : {}) })) { doneTimer(f.id); if (S.sheet?.f === f) close(true); all ? allDone() : toast('사진을 올리고 완료했어요!'); return; }
  }
  if (S.sheet?.f === f) drawSheet();
});
const setItemPhoto = (k, date, item, id) => editDay(k, date, canDo, d => { const i = d.items[item]; i.photos = [...(i.photos || []), id]; return d; });
$('#sheet').addEventListener('cancel', e => { e.preventDefault(); close(); });
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') close(true); });
$('#sheet').addEventListener('keydown', e => { if (S.sheet?.kind === 'pin' && (/^\d$/.test(e.key) || e.key === 'Backspace')) { e.preventDefault(); A.key(e.key === 'Backspace' ? 'back' : e.key); } });
addEventListener('pageshow', e => { if (e.persisted) render(); }); // 뒤로 가기로 돌아왔을 때 멈춘 화면 되살리기
let hidAt = 0; // 부모님 화면은 2분 이상 자리를 비우면 자동으로 잠김
document.addEventListener('visibilitychange', () => { if (document.hidden) hidAt = Date.now(); else { if (S.who === 'parent' && Date.now() - hidAt > 120000) { S.who = null; close(true); } newDay(); render(); checkNew(); } });
setInterval(() => { if (!document.hidden && !S.sheet) { newDay(); render(); } }, 60000);

/* ---------- 그리기 ---------- */
function redraw() { S.sheet ? drawSheet() : render(); }
function render() {
  const app = $('#app');
  if (S.dead) return app.innerHTML = `<div class="center">${animal('bear')}<h1>계획표를 열 수 없어요</h1><p>${Store.accounts ? '인터넷 연결을 확인하고 다시 열어 주세요.' : 'Claude에 로그인한 뒤 다시 열어 주세요.'}</p></div>`;
  if (Store.accounts && !S.who && !D.cfg && !S.dead) return app.innerHTML = S.booted ? vGate() : `<div class="center"><h1>방학 계획표를 펼치는 중</h1></div>`;
  if (!ready.cfg || (D.cfg && !ready.days)) return app.innerHTML = `<div class="center">${animal('rabbit')}<h1>방학 계획표를 펼치는 중</h1>${S.late ? '<p>연결이 늦어지고 있어요. 인터넷을 확인해 주세요.</p>' : ''}</div>`;
  const k = focusKey(), inApp = app.contains(document.activeElement);
  if (S.who && S.who !== 'parent' && D.cfg && !kidOf(S.who)) S.who = null;
  const open = [...app.querySelectorAll('details')].map(d => d.open);
  app.innerHTML = !D.cfg ? Store.accounts && Store.role !== 'parent' ? `<div class="center">${animal('bear')}<h1>부모님이 준비하고 있어요</h1><p>준비가 끝나면 여기에 계획표가 나타나요.</p>${btn('home', '처음으로', 'soft')}</div>` : vSetup() : S.who === 'parent' ? vParent() : S.who ? vKid() : vWho();
  app.querySelectorAll('details').forEach((d, i) => d.open = !!open[i]);
  if (inApp && !S.sheet) refocus(k);
  newStamp();
}
let raf; const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); };

let connect, turn = 0; const offs = [];
async function start(saved) {
  try { const w = localStorage.getItem('vp-who'); if (w) S.who = w; } catch (e) { /* 무시 */ }
  if (saved?.S) Object.assign(S, saved.S);
  if (Store.accounts) S.who = null;
  let slow = setTimeout(() => { S.late = true; render(); }, 10000);
  const opened = await Store.open();
  if (!opened) { clearTimeout(slow); S.dead = true; return render(); }
  Object.assign(Store.names, readLocal('vp-names')); S.timer = readLocal('vp-timer');
  connect = () => listen(saved, slow);
  Store.onOut = () => { turn++; offs.splice(0).forEach(f => f()); S.who = null; close(true); toast('비밀번호가 바뀌었어요. 새 비밀번호로 들어와 주세요.'); };
  S.booted = true;
  if (Store.accounts && !Store.role) { clearTimeout(slow); return render(); }
  connect();
}
function listen(saved, slow) {
  offs.splice(0).forEach(f => f());
  Object.assign(D, { cfg: null, days: new Map(), points: [], rewards: [], requests: [], goals: [], fixed: [] }); ready = { cfg: false, days: false, fixed: false };
  const mine = ++turn; // 다른 사람으로 바뀌며 끊긴 옛 연결은 알리지 않음
  const bad = () => setTimeout(() => { if (mine !== turn) return; clearTimeout(slow); if (!ready.cfg) { S.dead = true; render(); } else toast('연결이 끊겼어요. 앱을 다시 열어 주세요.'); }, 2000);
  const sub = (name, key, fn) => offs.push(Store.db.collection(name).onSnapshot(s => { fn ? fn(s) : D[key] = s.docs.map(d => ({ ...d.data(), id: d.id })); if (name === 'fixed') ready.fixed = true; if (name === 'fixed' || name === 'days') syncAll(); later(); }, bad));
  offs.push(Store.db.doc('config/main').onSnapshot(s => {
    if (!s.exists && s.metadata.fromCache) return;
    const was = D.cfg; D.cfg = s.exists ? s.data() : null; ready.cfg = true; clearTimeout(slow);
    if (D.cfg) { Store.names = Object.fromEntries(D.cfg.kids.map(k => [k.id, k.name])); keepLocal('vp-names', Store.names); syncAll(); }
    if (was || D.cfg || !S.setup) later();
    if (D.cfg && saved?.sheet) { S.sheet = saved.sheet; saved = null; drawSheet(true); }
  }, bad));
  sub('days', 'days', s => { if (s.metadata.fromCache && !s.docs.length) return; D.days = new Map(s.docs.map(d => [d.id, d.data()])); ready.days = true; });
  ['points', 'rewards', 'requests', 'goals', 'fixed'].forEach(n => sub(n, n));
}
// 새 버전이 올라와 페이지가 다시 열려도 쓰던 내용 유지 (비밀번호는 제외)
window.claude?.hot?.snapshot?.(() => {
  const { who, tab, date, ptab, month } = S, setup = S.setup && { ...S.setup, p1: '', p2: '' };
  const sh = S.sheet && !['pin', 'pinset', 'kidpin', 'photo'].includes(S.sheet.kind) ? { kind: S.sheet.kind, f: { ...S.sheet.f, pin: '', busy: false } } : null;
  return { S: { who, tab, date, ptab, month, setup }, sheet: sh };
});
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
