// 저장소: Firebase 버전. 로그인(링크 + 비밀번호 4자리), 데이터, 사진을 모두 여기서 처리.
// 링크 모양: https://주소/#home.비밀열쇠 (가족 공용). 누구인지는 첫 화면에서 고르고, 열쇠와 숫자 4자리를 합친 것이 실제 비밀번호.
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAMLCwgAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==';
const Store = {
  accounts: true, local: false, db: null, role: null, names: { k1: '언니', k2: '동생' }, hasLink: false, inKakao: /KAKAOTALK/i.test(navigator.userAgent),
  _pics: new Map(), _faces: {},

  async open() {
    const m = /^#home\.([A-Za-z0-9]{20,})$/.exec(location.hash);
    if (m) { this.link = { key: m[1] }; try { localStorage.setItem('vp-link', JSON.stringify(this.link)); } catch (e) { /* 링크로 다시 열면 됨 */ } }
    else { try { this.link = JSON.parse(localStorage.getItem('vp-link')); } catch (e) { /* 링크 필요 */ } }
    this.hasLink = !!this.link;
    try {
      let conf = window.FIREBASE_CONFIG;
      if (window.EMULATOR || !conf?.apiKey) { const r = await fetch('/__/firebase/init.json'); if (!r.ok) return false; conf = await r.json(); }
      firebase.initializeApp(conf);
    } catch (e) { return false; }
    this.auth = firebase.auth(); this.fs = firebase.firestore();
    this.fs.settings({ ignoreUndefinedProperties: true, merge: true });
    if (window.EMULATOR) { this.auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); this.fs.useEmulator('127.0.0.1', 8080); }
    this.db = this._db();
    // 비밀번호가 바뀌어 로그인이 풀리면 첫 화면으로
    this.auth.onAuthStateChanged(u => { if (!u && this.role) { this.role = null; this.onOut?.(); } });
    if (!this.link) return true;
    // 첫 화면 얼굴: 문서 이름이 링크 열쇠에서 나오므로 링크를 가진 사람만 찾을 수 있음
    try {
      const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(this.link.key));
      const w = (await this.fs.doc('welcome/' + [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('')).get()).data();
      if (w) { this.names = { k1: w.k1, k2: w.k2 }; this._faces = { k1: w.f1, k2: w.f2 }; }
      else { this.hasLink = false; return true; } // 예전 링크
    } catch (e) { /* 얼굴 없이도 들어갈 수 있음 */ }
    const u = await new Promise(ok => { const off = this.auth.onAuthStateChanged(x => { off(); ok(x); }); });
    // 아이 폰은 한 번 로그인하면 유지. 부모님은 열 때마다 비밀번호 확인.
    if (u) { try { await this._enter(u, u.email.split('@')[0]); } catch (e) { /* 비밀번호를 다시 받음 */ } if (this.role === 'parent') { this.role = null; await this.auth.signOut(); } }
    return true;
  },
  _mail(role) { return `${role}@family.invalid`; },
  _pw(pin) { return `${this.link.key}-${pin}`; },
  async signIn(pin, role) {
    try {
      const P = firebase.auth.Auth.Persistence;
      const { user } = await this.auth.signInWithEmailAndPassword(this._mail(role), this._pw(pin));
      await this.auth.setPersistence(role === 'parent' ? P.NONE : P.LOCAL);
      await this._enter(user, role);
      return true;
    } catch (e) {
      if (/wrong-password|invalid-credential|invalid-login|user-not-found/.test(e.code)) return false;
      if (/too-many/.test(e.code)) throw { say: '너무 많이 틀렸어요. 조금 뒤에 다시 해 주세요.' };
      throw e;
    }
  },
  async _enter(user, want) {
    const role = (await user.getIdTokenResult()).claims.role;
    if (role !== want) throw { say: '계정 준비가 덜 됐어요. 부모님께 알려 주세요.' };
    this.role = role;
  },
  async changePin(pin) {
    try { await this.auth.currentUser.updatePassword(this._pw(pin)); }
    catch (e) { throw { say: /recent-login/.test(e.code) ? '‘나가기’를 눌러 다시 들어온 뒤에 바꿔 주세요.' : '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.' }; }
  },
  // 아이 비밀번호 보관: points의 kid가 'parent'인 문서는 규칙상 부모님만 읽고 쓸 수 있음(아이는 자기 kid 문서만)
  _pin(id) { return this.fs.doc('points/pin_' + id); },
  async knowsKidPin(id) { return (await this._pin(id).get()).exists; },
  // 부모님이 아이 비밀번호를 바꿈. 부모님 로그인은 그대로 두고 잠깐 따로 접속해 처리.
  // old가 없으면 보관해 둔 것으로 확인. 보관한 것과 다르면(Cloud Shell에서 바꾼 경우) { ask: true }로 직접 물어보게 함
  async changeKidPin(id, old, pin) {
    const app = firebase.initializeApp(this.auth.app.options, 'kid-' + Date.now()), auth = app.auth(), wrong = e => /wrong-password|invalid-credential|invalid-login/.test(e.code);
    if (window.EMULATOR) auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true });
    try {
      await auth.setPersistence(firebase.auth.Auth.Persistence.NONE);
      const kept = old ? null : (await this._pin(id).get()).data();
      let user, now;
      for (now of old ? [old] : [kept?.pin, kept?.was].filter(Boolean)) { try { user = (await auth.signInWithEmailAndPassword(this._mail(id), this._pw(now))).user; break; } catch (e) { if (!wrong(e)) throw e; } }
      if (!user) throw { ask: true, say: old ? '지금 비밀번호가 달라요. 다시 확인해 주세요.' : '보관된 비밀번호와 달라요. 지금 비밀번호를 한 번만 적어 주세요.' };
      // 먼저 새것과 옛것을 함께 보관해, 중간에 끊겨도 둘 중 하나로 다시 바꿀 수 있음
      await this._pin(id).set({ kid: 'parent', pts: 0, pin, was: now, at: Date.now() });
      await user.updatePassword(this._pw(pin));
    } catch (e) {
      throw e.say ? e : { say: /too-many/.test(e.code) ? '너무 많이 틀렸어요. 조금 뒤에 다시 해 주세요.' : /network|unavailable/.test(e.code) ? '인터넷이 끊겼어요. 연결을 확인해 주세요.' : '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.' };
    } finally { app.delete().catch(() => {}); }
  },
  // 승인된 계획표를 날마다의 계획 문서로 한꺼번에 저장. 체크·사진(prog)은 건드리지 않음
  async saveDays(sets, dels) {
    const jobs = [...sets.map(d => b => b.set(this.fs.doc(`days/${d.kid}_${d.date}`), d)), ...dels.map(id => b => b.delete(this.fs.doc('days/' + id)))];
    for (let i = 0; i < jobs.length; i += 400) { const b = this.fs.batch(); jobs.slice(i, i + 400).forEach(j => j(b)); await b.commit(); }
  },
  face(id) { return this._faces[id] || BLANK; },

  // 사진: 무료 저장소(Firestore)에 작게 줄여 한 장당 문서 하나로 저장
  async savePhoto(file) {
    const data = await shrink(file), id = this.fs.collection('photos').doc().id;
    await this.fs.doc('photos/' + id).set({ kid: S.who, data, at: Date.now() });
    this._pics.set(id, data);
    return id;
  },
  async dropPhoto(id) { try { await this.fs.doc('photos/' + id).delete(); } catch (e) { /* 화면에는 영향 없음 */ } },
  photoUrl(id) {
    if (!/^\w+$/.test(id)) return '';
    const have = this._pics.get(id); if (have) return have;
    const wait = BLANK + '#' + id;
    if (have === undefined) {
      this._pics.set(id, null);
      this.fs.doc('photos/' + id).get().then(s => {
        const d = s.exists && s.data().data; if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d)) return;
        this._pics.set(id, d);
        document.querySelectorAll('img').forEach(i => { if (i.getAttribute('src') === wait) i.src = d; });
      }).catch(() => this._pics.delete(id));
    }
    return wait;
  },

  // app.js가 쓰는 '하루' 문서 하나를 두 문서로 나눠 저장.
  // days = 계획(승인되면 아이는 쓰기 불가), prog = 체크·사진·한마디(승인된 뒤에만 쓰기 가능)
  _db() {
    const fs = this.fs, me = () => this.role, clone = o => JSON.parse(JSON.stringify(o)), str = o => JSON.stringify(sorted(o));
    const DO = ['done', 'doneAt', 'memo', 'photos'];
    const join = (day, prog) => { const d = clone(day); for (const id in d.items) Object.assign(d.items[id], prog?.items?.[id] || {}); if (prog?.report && d.status === 'ok') d.report = clone(prog.report); return d; };
    const split = d => {
      const plan = clone(d), prog = { kid: d.kid, items: {} }; delete plan.report; if (d.report) prog.report = d.report;
      for (const id in plan.items) { const p = {}; for (const f of DO) if (f in plan.items[id]) { p[f] = plan.items[id][f]; delete plan.items[id][f]; } if (Object.keys(p).length) prog.items[id] = p; }
      return { plan, prog };
    };
    const dayDoc = id => ({
      get: async () => { const [a, b] = await Promise.all([fs.doc('days/' + id).get(), fs.doc('prog/' + id).get()]); this._last = { id, plan: a.data(), prog: b.data() }; return { id, exists: a.exists, data: () => a.exists ? join(a.data(), b.data()) : undefined }; },
      set: async d => {
        const { plan, prog } = split(d), was = this._last?.id === id ? this._last : {}, b = fs.batch(); let n = 0;
        if (str(plan) !== str(was.plan)) { b.set(fs.doc('days/' + id), plan); n++; }
        if ((plan.status === 'ok' || me() === 'parent') && str(prog) !== str(was.prog || { kid: d.kid, items: {} })) { b.set(fs.doc('prog/' + id), prog); n++; }
        if (n) await b.commit();
      }
    });
    const mine = c => me() !== 'parent' && ['days', 'prog', 'points', 'requests', 'goals', 'fixed'].includes(c) ? fs.collection(c).where('kid', '==', me()) : fs.collection(c);
    return {
      doc: p => p.startsWith('days/') ? dayDoc(p.slice(5)) : fs.doc(p),
      collection: c => c !== 'days' ? mine(c) : { onSnapshot: (next, bad) => {
        let days, prog;
        const go = () => { if (!days || !prog) return; const m = new Map(prog.docs.map(x => [x.id, x.data()])); next({ metadata: { fromCache: days.metadata.fromCache }, docs: days.docs.map(x => ({ id: x.id, data: () => join(x.data(), m.get(x.id)) })) }); };
        const a = mine('days').onSnapshot(s => { days = s; go(); }, bad), b = mine('prog').onSnapshot(s => { prog = s; go(); }, bad);
        return () => { a(); b(); };
      } }
    };
  }
};
const sorted = o => Array.isArray(o) ? o.map(sorted) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sorted(o[k])])) : o;

// 한 장이 약 300KB를 넘지 않을 때까지 크기와 화질을 낮춤
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    for (const [side, q] of [[1100, .72], [900, .65], [700, .6], [500, .5]]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', q);
      if (d.length < 400000 || side === 500) return d;
    }
  } finally { URL.revokeObjectURL(url); }
}
