{
const $ = s => document.querySelector(s), panel = $('#panel'), MIN = 6e4, DAY = 864e5;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pad = n => String(n).padStart(2, '0'), key = d => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const day = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }, add = (k, n) => { const d = day(k); d.setDate(d.getDate() + n); return key(d); };
const fmt = (d, o) => new Intl.DateTimeFormat('tr-TR', o).format(d), clock = t => fmt(t, { hour: '2-digit', minute: '2-digit' });
const dur = m => { m = Math.round(m); return m < 60 ? `${m} dk` : `${m / 60 | 0} sa${m % 60 ? ` ${m % 60} dk` : ''}`; };
const until = k => Math.round((day(k) - day(key(Date.now()))) / DAY), left = n => n === 0 ? 'bugün' : n === 1 ? 'yarın' : n < 0 ? 'geçti' : `${n} gün`;
const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const monday = k => add(k, -((day(k).getDay() + 6) % 7));

/* piksel simgeler */
const ICON = {
  dunya: '...##...|.######.|########|########|########|########|.######.|...##...', takvim: '.#....#.|########|########|#......#|#.#.#..#|#......#|#.#.#..#|########',
  masa: '..####..|.######.|########|...##...|...##...|...##...|.######.|########', kasaba: '..#..#..|.######.|.##..##.|.######.|..#..#..|...#....|.#.##.#.|..####..',
  analiz: '......##|......##|...##.##|...##.##|##.##.##|##.##.##|##.##.##|########', plan: '#.##.##.|#.##.##.|#.##.##.|#.##.##.|#.##.##.|#.##.##.|########|........', muzik: '...#####|...#####|...#...#|...#...#|...#...#|.###.###|.###.###|..#...#.',
  harika: '.######.|########|#.#..#.#|########|##....##|###..###|########|.######.', iyi: '.######.|########|##.##.##|########|#.####.#|##....##|########|.######.', idare: '.######.|########|##.##.##|########|########|##....##|########|.######.', yorgun: '.######.|########|#..##..#|########|########|###..###|########|.######.', zor: '.######.|########|##.##.##|########|##....##|#.####.#|########|.######.'
};
const icon = n => `<svg viewBox="0 0 8 8" aria-hidden="true" shape-rendering="crispEdges">${ICON[n].split('|').map((r, y) => [...r].map((c, x) => c === '#' ? `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>` : '').join('')).join('')}</svg>`;
const FACES = [['dunya', 'Dünya'], ['takvim', 'Takvim'], ['masa', 'Masa'], ['kasaba', 'Kasaba'], ['analiz', 'Analiz'], ['plan', 'Plan'], ['muzik', 'Müzik']];
const FLOWERS = { papatya: 'Papatya', lale: 'Lale', gul: 'Gül', lavanta: 'Lavanta', aycicegi: 'Ayçiçeği' }, FNAME = { ...FLOWERS, cift: 'İkili çiçek', solgun: 'Solmuş çiçek' };
const MOODS = { harika: 'Harika', iyi: 'İyi', idare: 'İdare eder', yorgun: 'Yorgun', zor: 'Zor' };

let me = ls('kd-ben'), active = ls('kd-sayac'), rest = 0, result = null, giveUp = false, confirmDel = null, flowerInfo = null;
let per = 'hafta', drill = null, sel = key(Date.now()), today = sel, anchor = sel, ym = sel.slice(0, 7), week = monday(sel), sub = null, kind = 'not', hiddenAt = 0, lock = null, lockOk = true, dirty = false, toastT;
const pick = Object.assign({ min: 50, flower: 'lale', subject: '' }, ls('kd-secim'));
const store = Store(c => { refresh(c); }), music = Music(() => { world?.setPlaying(music.playing); render(); }); let world = null;
const vals = c => Object.entries(store.S[c]).map(([id, v]) => ({ id, ...v })), them = () => me === 'a' ? 'b' : 'a';
const name = w => store.S.people[w]?.name || (w === 'a' ? 'Bordo' : 'Lacivert'), subj = id => store.S.subjects[id]?.name || 'Serbest çalışma';
const dot = w => `<i class="dot ${w === 'ab' ? 'ab' : w === 'b' ? 'b' : 'a'}"></i>`;
const sessions = () => vals('sessions').sort((a, b) => a.start - b.start), sum = (l, w) => l.reduce((t, s) => t + (!w || s.who === w ? s.min : 0), 0);
const liveOf = w => { const l = store.S.live[w]; return l && l.end > Date.now() ? l : null; };
const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3200); };

/* ---- sayaç. Kural: uygulamadan 30 sn'den uzun çıkılırsa çiçek solar ---- */
const GRACE = 30000;
async function keepAwake() { try { lock = await navigator.wakeLock.request('screen'); lockOk = true; } catch { lockOk = false; } render(); }
function start(join) {
  const now = Date.now(), p = liveOf(them()); music.unlock();
  active = { id: store.id(), start: now, end: join && p ? p.end : now + pick.min * MIN, subject: store.S.subjects[pick.subject] ? pick.subject : '', flower: pick.flower, group: join && p ? p.group : store.id(), together: !!join, seen: now };
  ls('kd-sayac', active); result = null; rest = 0; giveUp = false; if (!store.demo) store.put('live', me, { start: now, end: active.end, subject: active.subject, flower: active.flower, group: active.group }); keepAwake(); refresh();
}
function finish(ok, t) {
  const a = active, min = Math.round((t - a.start) / MIN); active = null; giveUp = false; ls('kd-sayac', null); lock?.release?.().catch(() => { }); lock = null; if (!store.demo) store.put('live', me, { start: 0, end: 0, group: '' });
  if (min < 1) { toast('1 dakikadan kısa olduğu için kaydedilmedi.'); return refresh(); }
  store.put('sessions', a.id, { who: me, start: a.start, end: t, min, date: key(a.start), subject: a.subject, subjectName: subj(a.subject), flower: a.flower, together: a.together, ok, note: '' });
  result = { id: a.id, ok }; if (!document.hidden) music.chime(ok); world?.go('masa'); refresh();
}
function tick() {
  const now = Date.now(), k = key(now); if (k !== today) { if (sel === today) { sel = k; ym = k.slice(0, 7); } if (anchor === today) anchor = k; if (week === monday(today)) week = monday(k); today = k; refresh(); }
  if (active) {
    const lost = hiddenAt || active.seen; // en son görüldüğü an
    if (now - lost > GRACE && lost + GRACE < active.end) finish(false, lost); else if (now >= active.end) finish(true, active.end);
    else { if (!document.hidden) { active.seen = now; ls('kd-sayac', active); } const p = liveOf(them()); if (p && p.group === active.group && !active.together) { active.together = true; refresh(); } }
  }
  if (rest && now >= rest) { rest = 0; music.chime(true); toast('Mola bitti.'); render(); }
  const c = $('#clock'); if (c) { const s = Math.max(0, Math.ceil(((active ? active.end : rest) - now) / 1000)); c.textContent = `${pad(s / 60 | 0)}:${pad(s % 60)}`; } desk();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (active) active.seen = hiddenAt = Date.now(); if (active) ls('kd-sayac', active); } else { tick(); hiddenAt = 0; if (active) { active.seen = Date.now(); keepAwake(); } } });

/* ---- 3D sahneye veri ---- */
function desk() {
  if (!world) return; const p = me && liveOf(them()), on = { [me]: !!active, [them()]: !!p };
  world.setDesk({ a: on.a, b: on.b, flower: active ? active.together ? 'cift' : active.flower : p ? p.flower : null, grow: active ? (Date.now() - active.start) / (active.end - active.start) : p ? (Date.now() - p.start) / (p.end - p.start) : 0 }); world.setQuiet(!!active);
}
const cell0 = () => monday(ym + '-01'), bloom = s => s.ok ? s.together ? 'cift' : s.flower : 'solgun';
const mySubjects = () => vals('subjects').sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1), topicsOf = id => vals('topics').filter(t => t.subject === id).sort((a, b) => a.at - b.at);
function refresh() {
  if (world) {
    const ss = sessions(), by = {}; ss.forEach(s => { (by[s.date] ||= []).push(s); }); const exams = new Set(vals('subjects').map(s => s.date));
    world.setCalendar(Array.from({ length: 42 }, (_, i) => { const k = add(cell0(), i), l = by[k] || [], best = l.filter(s => s.ok).sort((a, b) => b.together - a.together || b.min - a.min)[0];
      return { n: +k.slice(8), out: k.slice(0, 7) !== ym, min: sum(l), a: sum(l, 'a'), b: sum(l, 'b'), flower: best ? bloom(best) : l.length ? 'solgun' : null, exam: exams.has(k), today: k === today, sel: k === sel }; }));
    world.setBars(Array.from({ length: 7 }, (_, i) => { const l = by[add(week, i)] || []; return { a: sum(l, 'a'), b: sum(l, 'b') }; }));
    const list = mySubjects(); if (!store.S.subjects[sub]) sub = list[0]?.id || null; world.setShelves(shelf().map(s => ({ sel: s.id === sub, items: topicsOf(s.id) })));
    world.setTown(sum(ss), ss.map(s => ({ id: s.id, type: bloom(s), who: s.who, min: s.min }))); desk();
  }
  render();
}
const shelf = () => { const l = mySubjects(), i = l.findIndex(s => s.id === sub); return l.slice(Math.max(0, Math.min(i - 3, l.length - 4)), Math.max(4, i + 1)); };

/* ---- analiz yardımcıları ---- */
const range = (p, a) => { if (p === 'gun') return [a, a]; if (p === 'hafta') return [monday(a), add(monday(a), 6)]; if (p === 'yil') return [a.slice(0, 4) + '-01-01', a.slice(0, 4) + '-12-31']; const d = day(a); return [a.slice(0, 7) + '-01', key(new Date(d.getFullYear(), d.getMonth() + 1, 0))]; };
const shift = (p, a, n) => { if (p === 'gun') return add(a, n); if (p === 'hafta') return add(a, 7 * n); const d = day(a); return p === 'ay' ? key(new Date(d.getFullYear(), d.getMonth() + n, 1)) : `${d.getFullYear() + n}-01-01`; };
// sınava yetişme tahmini: son 14 günde bitirme hızına göre
function pace(id) {
  const v = store.S.subjects[id]; if (!v?.date || until(v.date) < 0) return ''; const t = topicsOf(id), rem = t.filter(x => !x.done).length, n = until(v.date); if (!t.length) return ''; if (!rem) return '<small class="iyi">Hepsi bitti, sınava hazırsın.</small>';
  const rate = t.filter(x => x.done && x.doneAt > Date.now() - 14 * DAY).length / 14, need = rem / Math.max(1, n), gerek = need >= 1 ? `günde ${Math.ceil(need)} tane` : `${Math.floor(1 / need)} günde 1 tane`;
  if (rate && Math.ceil(rem / rate) <= n) return `<small class="iyi">Bu hızla ${rem} iş sınavdan ${n - Math.ceil(rem / rate)} gün önce biter.</small>`;
  return `<small class="gec">${left(n)} kaldı, ${rem} iş var: ${gerek} bitirmelisin.</small>`;
}
function dersDetay(all) {
  const v = store.S.subjects[drill], l = all.filter(x => drill ? x.subject === drill : !store.S.subjects[x.subject]).reverse(), t = v ? topicsOf(drill) : [], done = t.filter(x => x.done), rest_ = t.filter(x => !x.done);
  return `<button data-a="geri">‹ Analize dön</button><h1>${esc(subj(drill))}</h1>
  <div class="two">${['a', 'b'].map(w => `<div class="who ${w}"><span>${esc(name(w))}</span><b>${dur(sum(l, w))}</b><small>toplam</small></div>`).join('')}</div>${v ? pace(drill) : ''}
  ${v ? `<label for="hedef-${esc(drill)}">Haftalık hedef (saat)</label><input id="hedef-${esc(drill)}" type="number" min="0" max="80" data-c="hedef" value="${v.goal || ''}" placeholder="örneğin 10">
  <h3>Kalan<em>${rest_.length}</em></h3>${rest_.map(x => `<div class="todo"><button class="box" data-a="konu" data-v="${esc(x.id)}" role="checkbox" aria-checked="false" aria-label="${esc(x.text)}"></button><span>${esc(x.text)}</span></div>`).join('') || '<p class="empty">Kalan yok.</p>'}
  <h3>Biten<em>${done.length}</em></h3>${done.map(x => `<p class="fin">${esc(x.text)}</p>`).join('')}` : ''}
  <h3>Geçmiş<em>${l.length} çalışma</em></h3>${l.slice(0, 15).map(x => `<div class="log">${dot(x.who)}<div><b>${fmt(x.start, { day: 'numeric', month: 'long' })}</b><small>${clock(x.start)}, ${esc(name(x.who))}${x.ok ? '' : ', yarıda kaldı'}</small>${x.note ? `<p>${esc(x.note)}</p>` : ''}</div><b>${dur(x.min)}</b></div>`).join('')}`;
}

/* ---- panel içerikleri ---- */
const row = (l, r) => `<div class="row"><span>${l}</span><b>${r}</b></div>`, chip = (a, v, t, on) => `<button class="chip" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}">${t}</button>`;
const V = {
  dunya() {
    const t = sessions().filter(s => s.date === today), ex = mySubjects().filter(s => s.date && until(s.date) >= 0)[0], p = liveOf(them()), msg = store.S.notes[`${today}_${them()}`]?.msg, total = sum(sessions()), nx = World.TOWN.find(x => x[0] > total);
    return `<h1>${fmt(Date.now(), { day: 'numeric', month: 'long', weekday: 'long' })}</h1>
    ${msg ? `<p class="letter"><b>${esc(name(them()))} sana yazmış</b>${esc(msg)}</p>` : ''}
    <div class="two">${['a', 'b'].map(w => `<div class="who ${w}"><span>${esc(name(w))}</span><b>${dur(sum(t, w))}</b><small>${(w === me ? active : liveOf(w)) ? 'şu an çalışıyor' : 'bugün'}</small></div>`).join('')}</div>
    <button class="big" data-a="go" data-v="masa">${active ? 'Masaya dön' : p ? `${esc(name(them()))} çalışıyor, yanına git` : 'Çalışmaya başla'}</button>
    ${ex ? row(`${esc(ex.name)} sınavı`, left(until(ex.date))) : ''}${nx ? row(`Kasabaya gelecek: ${nx[1]}`, `${dur(nx[0] - total)} kaldı`) : ''}
    <details id="ayar"><summary>Ayarlar</summary><label for="isim">Adın</label><input id="isim" data-c="isim" maxlength="20" value="${esc(store.S.people[me]?.name)}">
    ${row('Kayıtlar', esc(store.status))}<div class="btns"><button data-a="degis">Diğer lambaya geç</button>${store.demo ? '<button data-a="demoson">Örnekten çık</button>' : '<button data-a="demo">Örnek verilerle gez</button>'}${window.KUP?.config && !store.demo ? '<button data-a="cikis">Hesaptan çık</button>' : ''}<claude-share></claude-share></div></details>`;
  },
  takvim() {
    const l = sessions().filter(s => s.date === sel), ex = vals('subjects').filter(s => s.date === sel), td = vals('todos').filter(t => t.date === sel).sort((a, b) => a.at - b.at), done = vals('topics').filter(t => t.done && t.doneAt && key(t.doneAt) === sel), mine = store.S.notes[`${sel}_${me}`] || {}, o = store.S.notes[`${sel}_${them()}`];
    return `<header><button class="ar" data-a="ay" data-v="-1" aria-label="Önceki ay">‹</button><h1>${fmt(day(ym + '-01'), { month: 'long', year: 'numeric' })}</h1><button class="ar" data-a="ay" data-v="1" aria-label="Sonraki ay">›</button></header>
    <h2>${fmt(day(sel), { day: 'numeric', month: 'long', weekday: 'long' })}${l.length ? `<em>${dur(sum(l))}</em>` : ''}</h2>
    ${ex.map(e => `<p class="exam">${esc(e.name)} sınavı: ${left(until(sel))}</p>`).join('')}
    ${l.map(s => `<div class="log">${dot(s.who)}<div><b>${esc(store.S.subjects[s.subject]?.name || s.subjectName)}</b><small>${clock(s.start)}–${clock(s.end)}, ${esc(name(s.who))}${s.together ? ', birlikte' : ''}${s.ok ? '' : ', yarıda kaldı'}</small>${s.note ? `<p>${esc(s.note)}</p>` : ''}</div><b>${dur(s.min)}</b></div>`).join('') || `<p class="empty">${sel > today ? 'Bu güne plan yazabilirsin.' : 'Bu gün çalışma yok.'}</p>`}
    ${done.length ? `<h3>Bitirilen konular</h3>${done.map(t => `<p class="fin">${esc(subj(t.subject))}: ${esc(t.text)}</p>`).join('')}` : ''}
    <h3>Yapılacaklar${td.length ? `<em>${td.filter(t => t.done).length}/${td.length}</em>` : ''}</h3>
    ${td.map(t => `<div class="todo"><button class="box" data-a="todo" data-v="${esc(t.id)}" role="checkbox" aria-checked="${!!t.done}" aria-label="${esc(t.text)}"></button>${dot(t.who)}<span class="${t.done ? 'ok' : ''}">${esc(t.text)}</span>${t.done ? '' : `<button class="mini" data-a="ertele" data-v="${esc(t.id)}">${sel < today ? 'Bugüne al' : 'Ertesi güne'}</button>`}<button class="mini x" data-a="todosil" data-v="${esc(t.id)}" aria-label="Sil">×</button></div>`).join('')}
    <form data-f="todo"><input id="todo-${sel}" placeholder="Yapılacak ekle" aria-label="Yapılacak ekle" maxlength="120" autocomplete="off"><button>Ekle</button></form>
    <h3>Günün hali</h3><div class="moods">${Object.keys(MOODS).map(m => `<button data-a="hal" data-v="${m}" aria-pressed="${mine.mood === m}">${icon(m)}<small>${MOODS[m]}</small></button>`).join('')}</div>
    <label for="not-${sel}">Günün notu</label><textarea id="not-${sel}" data-c="not" rows="2" maxlength="600">${esc(mine.text)}</textarea>
    <label for="msj-${sel}">${esc(name(them()))} için mesaj</label><input id="msj-${sel}" data-c="msj" maxlength="200" value="${esc(mine.msg)}" placeholder="O gün açılış ekranında görünür">
    ${o && (o.text || o.msg || o.mood) ? `<div class="letter"><b>${esc(name(them()))}${MOODS[o.mood] ? `: ${MOODS[o.mood]}` : ''}</b>${esc(o.text)}${o.msg ? `<p>${esc(o.msg)}</p>` : ''}</div>` : ''}`;
  },
  masa() {
    const p = liveOf(them()), pn = esc(name(them()));
    if (active) return `<div class="run"><div id="clock">--:--</div><p>${esc(subj(active.subject))}, ${active.together ? 'birlikte, ikili çiçek' : FLOWERS[active.flower]}</p></div>
      <p class="info">${dot(them())}${p ? p.group === active.group ? `${pn} seninle aynı sayaçta.` : `${pn} de çalışıyor: ${esc(subj(p.subject))}.` : `${pn} isterse sayacına katılabilir.`}</p>
      <p class="info">${lockOk ? 'Ekran açık kalacak.' : 'Bu tarayıcı ekranı açık tutamıyor. Telefonun otomatik kilidini kapat, yoksa çiçek solar.'} 30 saniyeden uzun çıkarsan çiçek solar.</p>
      ${giveUp ? `<div class="btns"><button class="big" data-a="vazgec">Devam et</button><button data-a="birak">Bırak, çiçek solsun</button></div>` : `<div class="btns"><button data-a="go" data-v="muzik">Müzik aç</button><button data-a="birakma">Bırak</button></div>`}`;
    if (rest) return `<div class="run"><div id="clock">--:--</div><p>Mola</p></div><button data-a="molabit">Molayı bitir</button>`;
    if (result && store.S.sessions[result.id]) { const s = store.S.sessions[result.id], tp = topicsOf(s.subject).filter(t => !t.done).slice(0, 6);
      return `<h1>${s.ok ? `${FNAME[bloom(s)]} kasabaya dikildi` : 'Çiçek soldu'}</h1><p>${dur(s.min)} çalışma takvime yazıldı.</p><label for="sn-${esc(s.id || result.id)}">Ne yaptın?</label><input id="sn-${result.id}" data-c="sonuc" maxlength="200" value="${esc(s.note)}" placeholder="Kısaca yaz, takvimde görünür">
      ${tp.length ? `<h3>Biten var mı?</h3>${tp.map(t => `<div class="todo"><button class="box" data-a="konu" data-v="${esc(t.id)}" role="checkbox" aria-checked="false" aria-label="${esc(t.text)}"></button><span>${esc(t.text)}</span></div>`).join('')}` : ''}
      ${s.ok ? `<h3>Mola</h3><div class="chips">${[5, 10, 20].map(m => chip('mola', m, `${m} dk`)).join('')}</div>` : ''}<div class="btns"><button class="big" data-a="yeni">Yeni çalışma</button><button data-a="go" data-v="kasaba">Kasabaya bak</button></div>`; }
    return `${p ? `<div class="letter"><b>${pn} şu an çalışıyor</b>${esc(subj(p.subject))}, ${dur(Math.max(1, (p.end - Date.now()) / MIN))} kaldı.<button class="big" data-a="katil">Birlikte çalış</button></div>` : ''}
      <h3>Süre<em>${dur(pick.min)}</em></h3><div class="chips">${[25, 50, 90].map(m => chip('sure', m, `${m} dk`, pick.min === m)).join('')}<button class="chip" data-a="sureart" data-v="-5" aria-label="5 dakika azalt">−5</button><button class="chip" data-a="sureart" data-v="5" aria-label="5 dakika artır">+5</button></div>
      <h3>Ders</h3><div class="chips">${chip('ders', '', 'Serbest', !store.S.subjects[pick.subject])}${mySubjects().map(s => chip('ders', s.id, esc(s.name), pick.subject === s.id)).join('')}</div>
      <h3>Çiçek</h3><div class="chips">${Object.entries(FLOWERS).map(([k, v]) => chip('cicek', k, `<i class="fl ${k}"></i>${v}`, pick.flower === k)).join('')}</div>
      <button class="big" data-a="basla">${p ? 'Kendi sayacımı başlat' : 'Başla'}</button><p class="info">${p ? '' : `Başlayınca ${pn} senin sayacına katılabilir. `}Birlikte çalışınca ikili çiçek açar.</p>`;
  },
  kasaba() {
    const ss = sessions(), total = sum(ss), nx = World.TOWN.find(x => x[0] > total), had = World.TOWN.filter(x => x[0] <= total), prev = had.at(-1)[0], f = flowerInfo && store.S.sessions[flowerInfo];
    return `<h1>Kasabamız</h1>${f ? `<div class="letter"><b>${FNAME[bloom(f)]}</b>${fmt(f.start, { day: 'numeric', month: 'long' })}, ${esc(name(f.who))}, ${esc(store.S.subjects[f.subject]?.name || f.subjectName)}, ${dur(f.min)}</div>` : ''}
    <div class="figs"><div><b>${ss.filter(s => s.ok).length}</b><small>çiçek</small></div><div><b>${ss.filter(s => s.ok && s.together).length}</b><small>ikili çiçek</small></div><div><b>${dur(total)}</b><small>toplam emek</small></div></div>
    ${nx ? `<h3>Sırada: ${nx[1]}<em>${dur(nx[0] - total)} kaldı</em></h3><div class="bar"><i style="width:${(total - prev) / (nx[0] - prev) * 100}%"></i></div>` : '<p>Kasabadaki bütün yapılar tamam. Çiçekler gelmeye devam ediyor.</p>'}
    <h3>Gelenler</h3><p>${had.map(x => x[1]).join(', ')}</p>${ss.length ? '<p class="info">Bir çiçeğe dokununca hangi çalışmadan geldiğini görürsün.</p>' : ''}`;
  },
  analiz() {
    const all = sessions();
    if (drill) return dersDetay(all);
    const [from, to] = range(per, anchor), [pf, pt] = range(per, shift(per, anchor, -1)), inR = (l, a, b) => l.filter(x => x.date >= a && x.date <= b), cur = inR(all, from, to), prev = inR(all, pf, pt), d = sum(cur) - sum(prev);
    const label = { gun: fmt(day(anchor), { day: 'numeric', month: 'long' }), hafta: `${fmt(day(from), { day: 'numeric', month: 'short' })} – ${fmt(day(to), { day: 'numeric', month: 'short' })}`, ay: fmt(day(anchor), { month: 'long', year: 'numeric' }), yil: anchor.slice(0, 4) }[per];
    const ok = cur.filter(x => x.ok), bad = cur.length - ok.length, max = l => l.reduce((m, x) => Math.max(m, x.min), 0);
    // sütunlar
    const cols = per === 'gun' ? [0, 4, 8, 12, 16, 20].map(h => [`${h}`, cur.filter(x => { const q = new Date(x.start).getHours(); return q >= h && q < h + 4; })])
      : per === 'hafta' ? ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((n, k) => [n, cur.filter(x => x.date === add(from, k))])
      : per === 'ay' ? Array.from({ length: +to.slice(8) }, (_, k) => [(k + 1) % 5 ? '' : `${k + 1}`, cur.filter(x => x.date === add(from, k))])
      : 'OŞMNMHTAEEKA'.split('').map((n, k) => [n, cur.filter(x => +x.date.slice(5, 7) === k + 1)]);
    const top = Math.max(60, ...cols.map(c => sum(c[1])));
    const chart = `<div class="cols">${cols.map(([n, l]) => `<div title="${dur(sum(l))}"><span><i class="b" style="height:${sum(l, 'b') / top * 100}%"></i><i class="a" style="height:${sum(l, 'a') / top * 100}%"></i></span><small>${n}</small></div>`).join('')}</div>`;
    // yıllık ısı haritası
    const y = anchor.slice(0, 4), byDay = {}; all.forEach(x => { byDay[x.date] = (byDay[x.date] || 0) + x.min; }); const y0 = monday(`${y}-01-01`);
    const heat = `<div class="heatwrap" id="isi"><div class="heat">${Array.from({ length: 53 * 7 }, (_, k) => { const g = add(y0, k), m = byDay[g] || 0, lv = !m ? 0 : m < 60 ? 1 : m < 120 ? 2 : m < 240 ? 3 : 4; return `<i class="h${lv}${g.slice(0, 4) !== y ? ' dis' : ''}" title="${fmt(day(g), { day: 'numeric', month: 'short' })}: ${dur(m)}"></i>`; }).join('')}</div></div>`;
    // dersler ve hedefler
    const names = {}; cur.forEach(x => { const id = store.S.subjects[x.subject] ? x.subject : ''; (names[id] ||= []).push(x); }); vals('subjects').forEach(v => { names[v.id] ||= []; });
    const rows = Object.entries(names).sort((a, b) => sum(b[1]) - sum(a[1])), mx = Math.max(1, ...rows.map(r => sum(r[1])));
    const [wf, wt] = range('hafta', anchor), week_ = inR(all, wf, wt), goals = mySubjects().filter(v => v.goal > 0);
    // yapılan / kalan
    const tp = vals('topics'), td = vals('todos'), doneT = tp.filter(t => t.done && t.doneAt && key(t.doneAt) >= from && key(t.doneAt) <= to), doneD = td.filter(t => t.done && t.date >= from && t.date <= to), leftD = td.filter(t => !t.done && t.date <= to), leftS = mySubjects().map(v => [v, topicsOf(v.id).filter(t => !t.done)]).filter(x => x[1].length);
    // ikimiz
    const tog = l => sum(l.filter(x => x.together)) / 2, tdays = [...new Set(all.filter(x => x.together).map(x => x.date))].sort(); let best = 0, run = 0, last = ''; tdays.forEach(k => { run = last && add(last, 1) === k ? run + 1 : 1; last = k; best = Math.max(best, run); });
    const days = new Set(all.map(x => x.date)); let st = 0, k = days.has(today) ? today : add(today, -1); while (days.has(k)) { st++; k = add(k, -1); }
    // haftalık karne
    const bd = Array.from({ length: 7 }, (_, q) => [add(wf, q), sum(week_.filter(x => x.date === add(wf, q)))]).sort((a, b) => b[1] - a[1])[0], rec = max(week_), fl = week_.filter(x => x.ok).length, fin = tp.filter(t => t.done && t.doneAt && key(t.doneAt) >= wf && key(t.doneAt) <= wt).length;
    return `<div class="chips tabs">${[['gun', 'Gün'], ['hafta', 'Hafta'], ['ay', 'Ay'], ['yil', 'Yıl']].map(([v, t]) => chip('per', v, t, per === v)).join('')}</div>
    <header><button class="ar" data-a="don" data-v="-1" aria-label="Önceki">‹</button><h1>${label}</h1><button class="ar" data-a="don" data-v="1" aria-label="Sonraki" ${to >= today ? 'disabled' : ''}>›</button></header>
    <div class="two">${['a', 'b'].map(w => `<div class="who ${w}"><span>${esc(name(w))}</span><b>${dur(sum(cur, w))}</b><small>${ok.filter(x => x.who === w).length} çiçek</small></div>`).join('')}</div>
    ${row('Önceki döneme göre', prev.length || cur.length ? `${d >= 0 ? '+' : '−'}${dur(Math.abs(d))}` : '—')}
    ${chart}
    ${per === 'hafta' && week_.length ? `<div class="letter"><b>Haftalık karne</b>En güzel gün ${fmt(day(bd[0]), { weekday: 'long' })}, ${dur(bd[1])}. En uzun oturuş ${dur(rec)}. ${fl} çiçek açtı, ${fin} konu bitti.</div>` : ''}
    <h3>${y} haritası</h3>${heat}
    <h3>Odak</h3>${row('Tamamlanan', `${ok.length} çalışma`)}${row('Yarıda kalan', `${bad} çalışma`)}${row('Başarı', cur.length ? `%${Math.round(ok.length / cur.length * 100)}` : '—')}${row('Ortalama oturuş', cur.length ? dur(sum(cur) / cur.length) : '—')}${row('En uzun oturuş', cur.length ? dur(max(cur)) : '—')}
    ${goals.length ? `<h3>Bu haftanın hedefleri</h3>${goals.map(v => { const m = sum(week_.filter(x => x.subject === v.id)); return `<div class="sb"><span>${esc(v.name)}</span><b>${dur(m)} / ${v.goal} sa</b><div class="bar"><i style="width:${Math.min(100, m / v.goal / .6)}%"></i></div></div>`; }).join('')}` : ''}
    <h3>Dersler<em>dokun, ayrıntı</em></h3>${rows.map(([id, l]) => `<button class="sb ders" data-a="incele" data-v="${esc(id)}"><span>${esc(subj(id))}</span><b>${dur(sum(l))}</b><div class="bar"><i class="a" style="width:${sum(l, 'a') / mx * 100}%"></i><i class="b" style="width:${sum(l, 'b') / mx * 100}%"></i></div>${pace(id)}</button>`).join('') || '<p class="empty">Henüz ders yok.</p>'}
    <h3>Yapılanlar<em>${doneT.length + doneD.length}</em></h3>${[...doneT.map(t => `<p class="fin">${esc(subj(t.subject))}: ${esc(t.text)}</p>`), ...doneD.map(t => `<p class="fin">${esc(t.text)}</p>`)].join('') || '<p class="empty">Bu dönemde biten iş yok.</p>'}
    <h3>Kalanlar<em>${leftD.length + leftS.reduce((n, x) => n + x[1].length, 0)}</em></h3>${leftS.map(([v, l]) => row(esc(v.name), l.map(t => esc(t.text)).join(', '))).join('')}${leftD.map(t => row(esc(t.text), fmt(day(t.date), { day: 'numeric', month: 'short' }))).join('')}
    <h3>İkimiz</h3>${row('Bu dönemde birlikte', dur(tog(cur)))}${row('Toplam birlikte', dur(tog(all)))}${row('İkili çiçek', all.filter(x => x.together && x.ok).length)}${row('En uzun ortak seri', `${best} gün`)}${row('Üst üste çalışılan gün', `${st} gün`)}`;
  },
  plan() {
    const list = mySubjects(), s = store.S.subjects[sub], t = topicsOf(sub), n = s?.date ? until(s.date) : null;
    const grp = (k, h) => { const l = t.filter(x => x.kind === k); return l.length ? `<h3>${h}<em>${l.filter(x => x.done).length}/${l.length} bitti</em></h3>${l.map(x => `<div class="todo"><button class="box" data-a="konu" data-v="${esc(x.id)}" role="checkbox" aria-checked="${!!x.done}" aria-label="${esc(x.text)}"></button><span class="${x.done ? 'ok' : ''}">${esc(x.text)}</span><button class="mini x" data-a="konusil" data-v="${esc(x.id)}" aria-label="Sil">×</button></div>`).join('')}` : ''; };
    return `<div class="chips">${list.map(x => chip('raf', x.id, dot(x.who) + esc(x.name), x.id === sub)).join('')}</div>
    ${s ? `<header class="l"><h1>${esc(s.name)}</h1>${n !== null ? `<b class="cnt">${n < 0 ? 'Sınav geçti' : n === 0 ? 'Sınav bugün' : `Sınava ${left(n)}`}</b>` : ''}</header>${t.length ? `<div class="bar"><i style="width:${t.filter(x => x.done).length / t.length * 100}%"></i></div>` : ''}
    ${grp('not', 'Notlar')}${grp('konu', 'Konular')}
    <div class="chips kind">${chip('tur', 'not', 'Not', kind === 'not')}${chip('tur', 'konu', 'Konu', kind === 'konu')}</div><form data-f="konu"><input id="konu-${esc(sub)}" placeholder="${kind === 'not' ? 'Not ekle, örneğin 1. komite notu' : 'Konu ekle'}" aria-label="Ekle" maxlength="120" autocomplete="off"><button>Ekle</button></form>
    <label for="tarih-${esc(sub)}">Sınav tarihi</label><input type="date" id="tarih-${esc(sub)}" data-c="tarih" value="${esc(s.date)}"><button class="mini" data-a="derssil">${confirmDel === sub ? 'Emin misin? Dersi ve listesini sil' : 'Dersi sil'}</button>` : '<h1>Sınav planı</h1><p class="empty">İlk dersini ekle. Not ve konuları bitirdikçe raftaki kitaplar renklenir.</p>'}
    <h3>Yeni ders</h3><form data-f="ders"><input id="yeniders" placeholder="Nöro" aria-label="Ders adı" maxlength="30" autocomplete="off"><select id="derskim" aria-label="Kimin"><option value="ab">İkimizin</option><option value="${me}">Benim</option></select><button>Ekle</button></form>`;
  },
  muzik() {
    const o = store.S.music[them()], on = o?.name && Date.now() - o.at < 15 * MIN;
    return `<h1>${music.now ? esc(music.now) : 'Plağa dokun, çalsın'}</h1>${!music.names.length && music.now ? '<p class="info">Henüz şarkı yok, müzik kutusu çalıyor.</p>' : ''}
    <div class="btns"><button class="big" data-a="cal">${music.playing ? 'Durdur' : 'Rastgele çal'}</button>${music.playing && music.names.length > 1 ? '<button data-a="sonraki">Sonraki</button>' : ''}</div>
    ${on && o.name !== music.now ? `<div class="letter"><b>${esc(name(them()))} dinliyor</b>${esc(o.name)}${music.names.includes(o.name) ? '<button data-a="ortak">Aynı yerden dinle</button>' : '<p>Bu şarkı senin cihazında yok.</p>'}</div>` : ''}
    <h3>Şarkılar<em>${music.names.length}</em></h3>${active ? '<p class="info">Şarkı eklemek uygulamadan çıkardığı için çalışırken kapalı.</p>' : `<label class="file" for="dosya">Şarkı ekle</label><input type="file" id="dosya" accept="audio/*,.mp3,.m4a,.wav" multiple><p class="info">Şarkılar bu cihazda saklanır. Aynı dosyaları iki telefona da eklerseniz birlikte dinleyebilirsiniz.</p>`}
    ${music.names.map(n => `<div class="todo"><button class="song" data-a="sarki" data-v="${esc(n)}">${esc(n)}</button><button class="mini x" data-a="sarkisil" data-v="${esc(n)}" aria-label="Sil">×</button></div>`).join('')}`;
  },
  giris: () => `<h1>Küp dünyanıza girin</h1><p>İkiniz aynı hesabı kullanıyorsunuz. Bu telefonda bir kez girmen yeterli.</p><form data-f="giris" class="dik"><label for="eposta">E-posta</label><input id="eposta" type="email" autocomplete="username" required><label for="sifre">Şifre</label><input id="sifre" type="password" autocomplete="current-password" required><button class="big">Gir</button></form>`,
  kim: () => `<h1>Hangi lamba senin?</h1><p>Bu telefonda bir kez seçiyorsun. Sevgilin diğerini seçecek.</p><label for="ilkisim">Adın</label><input id="ilkisim" maxlength="20" autocomplete="off"><div class="two">${['a', 'b'].map(w => `<button class="who ${w}" data-a="ben" data-v="${w}"><b>${w === 'a' ? 'Bordo' : 'Lacivert'}</b><small>${store.S.people[w]?.name ? esc(name(w)) : 'lamba'}</small></button>`).join('')}</div>`
};
let shown = '';
const typing = () => { const a = document.activeElement; return a && panel.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'file'; };
function render(force) {
  const f = store.needLogin && !store.demo ? 'giris' : me ? world?.face || 'dunya' : 'kim'; if (!force && f === shown && typing()) { dirty = true; return; } dirty = false;
  const keep = {}, open = $('#ayar')?.open, top = panel.scrollTop; if (f === shown) panel.querySelectorAll('input[id],textarea[id],select[id]').forEach(e => { if (!/file|password/.test(e.type) && e.value !== (e.tagName === 'SELECT' ? '' : e.defaultValue)) keep[e.id] = e.value; });
  document.body.classList.toggle('genis', f === 'analiz'); panel.innerHTML = V[f](); const isi = $('#isi'); if (isi) isi.scrollLeft = isi.scrollWidth * (+anchor.slice(5, 7) - 2) / 12; Object.entries(keep).forEach(([i, v]) => { const e = document.getElementById(i); if (e) e.value = v; }); if (open && f === shown) $('#ayar').open = true; panel.scrollTop = f === shown ? top : 0; shown = f;
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === f ? 'page' : 'false')); if ($('#clock')) tickClock();
}
const tickClock = () => { const s = Math.max(0, Math.ceil(((active ? active.end : rest) - Date.now()) / 1000)); $('#clock').textContent = `${pad(s / 60 | 0)}:${pad(s % 60)}`; };
panel.addEventListener('focusout', () => setTimeout(() => { if (dirty && !typing()) render(); }, 250));

/* ---- eylemler ---- */
const savePick = () => { ls('kd-secim', pick); render(true); }, share = () => { if (me && !store.demo) store.put('music', me, { name: music.names.length && music.now || '', at: music.startedAt }); };
async function toggle(n, from) { if (music.playing && n === undefined) music.stop(); else await music.play(n, from); share(); }
const note = v => { const id = `${sel}_${me}`; store.put('notes', id, { date: sel, who: me, ...store.S.notes[id], ...v }); };
const A = {
  go: v => world ? world.go(v) : 0, ben(v) { me = v; ls('kd-ben', me); const n = $('#ilkisim').value.trim(); if (n) store.put('people', me, { name: n }); world?.go('dunya'); refresh(); }, degis() { me = null; ls('kd-ben', null); render(); },
  ay(v) { const d = day(ym + '-01'); d.setMonth(d.getMonth() + +v); ym = key(d).slice(0, 7); sel = ym === today.slice(0, 7) ? today : ym + '-01'; refresh(); }, per(v) { per = v; anchor = today; week = monday(anchor); refresh(); }, don(v) { anchor = shift(per, anchor, +v); if (anchor > today) anchor = today; week = monday(anchor); refresh(); }, incele(v) { drill = v; render(true); panel.scrollTop = 0; }, geri() { drill = null; render(true); },
  todo(v) { const t = store.S.todos[v]; store.patch('todos', v, { done: !t.done }); }, ertele(v) { store.patch('todos', v, { date: sel < today ? today : add(sel, 1) }); toast('Taşındı.'); }, todosil: v => store.del('todos', v), hal(v) { note({ mood: store.S.notes[`${sel}_${me}`]?.mood === v ? '' : v }); },
  sure(v) { pick.min = +v; savePick(); }, sureart(v) { pick.min = Math.max(5, Math.min(240, pick.min + +v)); savePick(); }, ders(v) { pick.subject = v; savePick(); }, cicek(v) { pick.flower = v; savePick(); },
  basla: () => start(false), katil: () => start(true), birakma() { giveUp = true; render(); }, vazgec() { giveUp = false; render(); }, birak: () => finish(false, Date.now()), mola(v) { rest = Date.now() + v * MIN; result = null; render(); }, molabit() { rest = 0; render(); }, yeni() { result = null; render(); },
  konu(v) { const t = store.S.topics[v]; store.patch('topics', v, { done: !t.done, doneAt: t.done ? 0 : Date.now() }); }, konusil: v => store.del('topics', v), tur(v) { kind = v; render(true); }, raf(v) { sub = v; confirmDel = null; refresh(); },
  derssil() { if (confirmDel !== sub) { confirmDel = sub; return render(); } topicsOf(sub).forEach(t => store.del('topics', t.id)); store.del('subjects', sub); confirmDel = null; },
  cal: () => toggle(), async sonraki() { await music.play(); share(); }, sarki: v => toggle(v), sarkisil: v => music.remove(v), ortak() { const o = store.S.music[them()]; toggle(o.name, (Date.now() - o.at) / 1000); },
  demo() { store.setDemo(sample()); flowerInfo = null; world?.go('kasaba'); toast('Örnek kasaba. Buradaki hiçbir şey kaydedilmez.'); }, demoson: () => location.reload(), cikis: () => store.logout()
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v); });
panel.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if (f.dataset.f === 'giris') { const pw = $('#sifre'); store.login($('#eposta').value.trim(), pw.value).then(() => { document.activeElement?.blur(); render(true); }).catch(er => toast(/network/.test(er.code) ? 'İnternet bağlantısı yok.' : /too-many/.test(er.code) ? 'Çok deneme oldu, biraz bekle.' : 'E-posta veya şifre yanlış.')); return; }
  const i = f.querySelector('input'), t = i.value.trim(); if (!t) return; i.value = i.defaultValue = ''; i.blur();
  if (f.dataset.f === 'todo') store.put('todos', store.id(), { date: sel, who: me, text: t, done: false, at: Date.now() }); if (f.dataset.f === 'konu') store.put('topics', store.id(), { subject: sub, kind, text: t, done: false, at: Date.now() });
  if (f.dataset.f === 'ders') { const id = store.id(), who = $('#derskim').value; sub = id; store.put('subjects', id, { name: t, who, date: '', at: Date.now() }); } });
panel.addEventListener('change', e => { const c = e.target.dataset.c, v = e.target.value.trim(); if (e.target.id === 'dosya') { const fs = [...e.target.files]; music.add(fs).then(bad => toast(bad ? `${bad} şarkı eklenemedi, yer kalmamış olabilir.` : `${fs.length} şarkı eklendi.`)); return; }
  if (e.target.defaultValue !== undefined && c) e.target.defaultValue = e.target.value;
  if (c === 'not') note({ text: v }); if (c === 'msj') note({ msg: v }); if (c === 'isim' && v) store.put('people', me, { name: v }); if (c === 'sonuc') store.patch('sessions', result.id, { note: v }); if (c === 'hedef') store.patch('subjects', drill, { goal: Math.max(0, Math.min(80, +v || 0)) }); if (c === 'tarih') store.patch('subjects', sub, { date: v }); });

/* ---- gökyüzü: gerçek saate göre ---- */
const SKY = [[0, '#131736', '#2b2a5c', '#aab2ec', '#6a5a86', .8, '#c4ccff', .36, 1], [5, '#1d2148', '#544079', '#b0b0e8', '#6a5a86', .78, '#d0c6ff', .36, .9], [7, '#7fa6d8', '#ffc9a3', '#ffe6d6', '#8d6a6a', .55, '#ffd9ae', .5, .1], [10, '#6fbbe8', '#cdeef2', '#ffffff', '#b89a7c', .62, '#fff6e0', .52, 0], [16, '#6fb2e0', '#ffe9c4', '#fff8ee', '#b8906f', .6, '#ffeec6', .54, 0], [18, '#5a5a9c', '#ff9d7a', '#ffd6c4', '#7a5262', .54, '#ffb27a', .48, .5], [20, '#1c2050', '#5c3f78', '#b8b0ec', '#6a5a86', .78, '#ccc8ff', .36, .95], [24, '#131736', '#2b2a5c', '#aab2ec', '#6a5a86', .8, '#c4ccff', .36, 1]];
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');
function sky() {
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60, i = SKY.findIndex((s, j) => h < SKY[j + 1][0]), a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]), m = j => typeof a[j] === 'string' ? mix(a[j], b[j], t) : a[j] + (b[j] - a[j]) * t, night = m(8);
  const c = $('#sky'), w = c.width = Math.ceil(innerWidth / 4), H = c.height = Math.ceil(innerHeight / 4), g = c.getContext('2d'); for (let y = 0; y < H; y += 4) { g.fillStyle = mix(m(1), m(2), Math.min(1, y / H * 1.1)); g.fillRect(0, y, w, 4); }
  let r = 5; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(255,250,225,${(night * (.3 + rnd() * .7)).toFixed(2)})`; g.fillRect(rnd() * w | 0, rnd() * H | 0, 1, 1); }
  const sx = w * .82 | 0, sy = 18; g.fillStyle = night > .5 ? '#fdf3cf' : '#fff0b0'; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (x * x + y * y < 40 && !(night > .5 && (x - 3) ** 2 + (y + 2) ** 2 < 28)) g.fillRect(sx + x, sy + y, 1, 1);
  g.fillStyle = `rgba(255,255,255,${(.5 - night * .38).toFixed(2)})`; for (let k = 0; k < 5; k++) { const x = rnd() * w | 0, y = 10 + rnd() * H * .55 | 0; g.fillRect(x, y, 22, 4); g.fillRect(x + 4, y - 3, 12, 3); g.fillRect(x - 4, y + 2, 32, 3); }
  document.documentElement.dataset.gece = night > .5 ? '1' : ''; world?.setLight({ sky: m(3), ground: m(4), amb: m(5), sun: m(6), dir: m(7), night });
}

/* ---- örnek veriler (kaydedilmez) ---- */
function sample() {
  let r = 77; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, S = { people: { ...store.S.people }, subjects: { n: { name: 'Nöro', who: 'ab', date: add(today, 12), goal: 10 }, f: { name: 'Farma', who: 'a', date: add(today, 26), goal: 6 }, m: { name: 'Mat', who: 'b', date: add(today, 19) } }, topics: {}, sessions: {}, todos: {}, notes: {}, live: {}, music: {} }, sk = ['n', 'f', 'm'], fl = Object.keys(FLOWERS); let q = 0;
  [['n', 'not', '1. not', 1], ['n', 'not', '2. not', 1], ['n', 'not', '3. not', 0], ['n', 'konu', 'Kranial sinirler', 1], ['n', 'konu', 'Beyin sapı', 1], ['n', 'konu', 'Serebellum', 0], ['n', 'konu', 'Bazal ganglionlar', 0], ['f', 'not', 'Otonom ilaçlar', 1], ['f', 'not', 'Antibiyotikler', 0], ['f', 'konu', 'Reseptörler', 1], ['m', 'konu', 'Türev', 1], ['m', 'konu', 'İntegral', 1], ['m', 'konu', 'Seriler', 0], ['m', 'not', 'Formül notu', 1]].forEach(([s, k, t, d], i) => { S.topics['t' + i] = { subject: s, kind: k, text: t, done: !!d, at: i, doneAt: d ? Date.now() - i * DAY : 0 }; });
  for (let i = 55; i >= 0; i--) { const k = add(today, -i), n = rnd() < .22 ? 0 : 1 + (rnd() * 2 | 0); for (let j = 0; j < n; j++) { const both = rnd() < .4, ok = rnd() > .08, min = [25, 50, 50, 90][rnd() * 4 | 0], st = day(k).getTime() + (9 + j * 4 + rnd() * 3) * 36e5, s = sk[rnd() * 3 | 0]; (both ? ['a', 'b'] : [rnd() < .5 ? 'a' : 'b']).forEach(w => { S.sessions['s' + q++] = { who: w, start: st, end: st + min * MIN, min, date: k, subject: s, subjectName: S.subjects[s].name, flower: fl[rnd() * 5 | 0], together: both, ok, note: '' }; }); } }
  S.todos = { x: { date: today, who: 'a', text: 'Nöro 3. notu oku', done: false, at: 1 }, y: { date: today, who: 'b', text: 'Seriler soru çöz', done: true, at: 2 } }; return S;
}

/* ---- açılış ---- */
$('nav').innerHTML = FACES.map(([k, t]) => `<button data-a="go" data-v="${k}">${icon(k)}<span>${t}</span></button>`).join('');
try { world = World($('#dunya'), (what, v) => {
  if (!me) return; if (what === 'gun') { const k = add(cell0(), v); sel = k; ym = k.slice(0, 7); refresh(); } if (what === 'raf') { sub = shelf()[v]?.id || sub; confirmDel = null; refresh(); } if (what === 'plak') { toggle(); } if (what === 'cicek') { flowerInfo = v; render(); panel.scrollTop = 0; } if (what === 'lamba' && v === me && !active && !rest && !result) start(false);
}, () => { giveUp = false; document.activeElement?.blur?.(); render(true); }); } catch (e) { console.error(e); $('#dunya').hidden = true; toast('Bu tarayıcı 3D dünyayı açamadı.'); A.go = () => { }; }
sky(); setInterval(sky, 60000); addEventListener('resize', sky); music.load(); refresh(); tick(); setInterval(tick, 500); store.connect(); if (active) world?.go('masa'); setInterval(() => { if (music.playing && me && music.names.length && store.S.music[me]?.name !== music.now) share(); }, 3000);
if (window.KUP?.config && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ face: world?.face, sel })); hot?.ready?.(d => { if (d?.sel) sel = d.sel, ym = sel.slice(0, 7); if (d?.face) world?.go(d.face); refresh(); });
}
