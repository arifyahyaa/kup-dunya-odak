/* Ortak veri. Koleksiyon başına {id: kayıt}. Yazılanlar önce cihazda durur, bağlanınca paylaşılır.
   Bağlantı katmanı Firestore benzeri tek bir "db" nesnesidir; başka bir sunucuya taşımak için connect() değişir. */
window.Store = function (onChange) {
  const COLS = ['people', 'sessions', 'subjects', 'topics', 'todos', 'notes', 'live', 'music'];
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const S = read('kd-veri', {}); COLS.forEach(c => S[c] ||= {});
  let out = read('kd-bekleyen', {}), db = null, busy = false, demo = false, status = 'bağlanıyor', t;
  const keep = () => { if (demo) return; clearTimeout(t); t = setTimeout(() => save('kd-veri', S), 200); };
  const overlay = c => { for (const [p, v] of Object.entries(out)) { const [k, id] = p.split('/'); if (k === c) v === null ? delete S[c][id] : S[c][id] = v; } };
  async function flush() {
    if (!db || busy || demo) return; busy = true;
    try { for (let p; (p = Object.keys(out)[0]);) { const v = out[p]; v === null ? await db.doc(p).delete() : await db.doc(p).set(v); if (out[p] === v) delete out[p]; save('kd-bekleyen', out); } api.setStatus('ortak'); }
    catch (e) { console.warn('kayıt', e); api.setStatus('kaydedilemedi'); setTimeout(flush, 15000); }
    busy = false;
  }
  const listen = offs => COLS.forEach(c => offs.push(db.collection(c).onSnapshot(snap => {
    if (demo || (snap.metadata?.fromCache && !snap.docs.length)) return;
    const n = {}; snap.docs.forEach(d => { n[d.id] = d.data(); }); S[c] = n; overlay(c); keep(); if (!snap.metadata?.fromCache) api.setStatus(Object.keys(out).length ? status : 'ortak'); onChange(c);
  }, e => { console.warn(c, e); api.setStatus('bağlantı yok'); })));
  const api = {
    S, get status() { return status; }, get demo() { return demo; },
    setStatus(s) { if (s !== status) { status = s; onChange('status'); } },
    id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    put(c, id, v) { S[c][id] = v; if (!demo) { out[c + '/' + id] = v; save('kd-bekleyen', out); keep(); flush(); } onChange(c); },
    patch(c, id, v) { api.put(c, id, { ...S[c][id], ...v }); },
    del(c, id) { delete S[c][id]; if (!demo) { out[c + '/' + id] = null; save('kd-bekleyen', out); keep(); flush(); } onChange(c); },
    setDemo(data) { demo = true; COLS.forEach(c => S[c] = data[c] || {}); onChange('demo'); },
    needLogin: false,
    async login(mail, pass) { await firebase.auth().signInWithEmailAndPassword(mail, pass); },
    logout() { return firebase.auth().signOut(); },
    connectFirebase(cfg) {
      firebase.initializeApp(cfg.config); const auth = firebase.auth(), fs = firebase.firestore(); let offs = [];
      if (cfg.emulator) { auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); fs.useEmulator('127.0.0.1', 8080); }
      auth.onAuthStateChanged(u => {
        offs.forEach(f => f()); offs = []; db = null; api.needLogin = !u; onChange('login'); if (!u) return api.setStatus('giriş bekliyor');
        db = fs; listen(offs); flush();
      });
    },
    async connect() {
      if (window.KUP?.config) return api.connectFirebase(KUP);
      if (!window.claude?.use) return api.setStatus('yalnız bu cihaz');
      try { db = await claude.use('db'); } catch { db = null; }
      if (!db) return api.setStatus('yalnız bu cihaz');
      listen([]); flush();
    }
  };
  return api;
};

/* Şarkılar: dosyalar cihazın hafızasında (IndexedDB) durur, internet gerekmez. Ortak olan yalnızca "şu an ne çalıyor". */
window.Music = function (onChange) {
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('kd-muzik', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const q = f(d.transaction('s', mode).objectStore('s')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
  const au = new Audio(); let names = [], now = null, url, bag = [], box = null, at = 0, ctx, out = null;
  const ac = () => { ctx ||= new (window.AudioContext || webkitAudioContext)(); ctx.resume(); return ctx; };
  function note(f, t, len, vol, type = 'triangle', dst) { const c = ac(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(dst || c.destination); o.start(t); o.stop(t + len); }
  function musicBox() { // şarkı yüklenene kadar: kendi kendine çalan müzik kutusu
    const c = ac(); out = c.createGain(); out.connect(c.destination); const sc = [0, 2, 4, 7, 9, 12, 14, 16], ch = [0, -3, 5, -5]; let step = 0, next = c.currentTime + .1, p = 3;
    box = setInterval(() => { if (next < c.currentTime) next = c.currentTime + .05; while (next < c.currentTime + 1.5) { const root = 261.6 * 2 ** (ch[(step >> 3) % 4] / 12); if (step % 8 === 0) { note(root / 2, next, 3, .09, 'sine', out); note(root * .75, next, 3, .05, 'sine', out); }
      if (Math.random() < .72) { p = Math.max(0, Math.min(7, p + (Math.random() * 5 | 0) - 2)); note(261.6 * 2 ** (sc[p] / 12) * 2, next, 1.5, .06, 'triangle', out); } step++; next += .42; } }, 400);
  }
  const api = {
    get names() { return names; }, get now() { return now; }, get playing() { return !!now; }, get startedAt() { return at; },
    async load() { try { names = await run('readonly', s => s.getAllKeys()); } catch { names = []; } onChange(); },
    async add(files) { let bad = 0; for (const f of files) try { await run('readwrite', s => s.put(f, f.name.replace(/\.[^.]+$/, '').normalize('NFC'))); } catch { bad++; } await api.load(); return bad; },
    async remove(n) { await run('readwrite', s => s.delete(n)); if (now === n) api.stop(); await api.load(); },
    async play(name, from = 0) {
      api.stop(true);
      if (!names.length) { musicBox(); now = 'Müzik kutusu'; at = Date.now(); return onChange(); }
      if (!names.includes(name)) { bag = bag.filter(n => names.includes(n)); if (!bag.length) bag = names.slice().sort(() => Math.random() - .5); name = bag.pop(); from = 0; }
      const f = await run('readonly', s => s.get(name)); URL.revokeObjectURL(url); au.src = url = URL.createObjectURL(f); now = name; at = Date.now() - from * 1000;
      if (from > 1) au.addEventListener('loadedmetadata', () => { au.currentTime = Math.min(from, au.duration - 1); }, { once: true });
      try { await au.play(); } catch (e) { if (e.name !== 'AbortError') now = null; } onChange();
    },
    stop(silent) { clearInterval(box); box = null; out?.disconnect(); out = null; au.pause(); now = null; if (!silent) onChange(); },
    chime(ok) { const c = ac(), t = c.currentTime + .05; (ok ? [523, 659, 784, 1047] : [392, 330, 262]).forEach((f, i) => note(f, t + i * .18, 1.2, .16)); }, unlock: ac
  };
  au.addEventListener('ended', () => api.play()); return api;
};
