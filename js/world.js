/* Küp dünya: three.js sahnesi. Her yüz bir grup; metinler panelde (app.js). 1 birim = 1 "piksel". */
{
const T = THREE, R = Math.random;
const BORDO = '#a32a4c', LACI = '#2f4f9e', WHO = { a: BORDO, b: LACI };
const month = new Date().getMonth();
const SEASON = month < 2 || month === 11 ? 'kis' : month < 5 ? 'ilk' : month < 8 ? 'yaz' : 'son';
const GRASS = { kis: '#dfe9ec', ilk: '#8fcf6a', yaz: '#74bd55', son: '#b9b04e' }[SEASON];
const GRASS2 = { kis: '#b9d3cf', ilk: '#74b957', yaz: '#5da647', son: '#99923c' }[SEASON];
const LEAF = { kis: '#5f8f79', ilk: '#f3a9c4', yaz: '#4c9a4a', son: '#d9803a' }[SEASON];
const LEAF2 = { kis: '#eef5f6', ilk: '#fbd0de', yaz: '#6fbb58', son: '#eeb04c' }[SEASON];
const seeded = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;

/* ---- kutu listesi -> geometri. Kutu: [merkezX, altY, merkezZ, en, boy, derinlik, renk] ---- */
const FACES = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], 2, 1], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], 2, 1],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], 0, 2], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], 0, 2],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], 0, 1], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], 0, 1]];
const UV = [[0, 0], [1, 0], [1, 1], [0, 1]], col = new T.Color();
function geo(boxes) {
  const p = [], n = [], u = [], c = [], ix = [];
  for (const [x, y, z, w, h, d, color] of boxes) {
    col.set(color); const s = [w, h, d], o = [x - w / 2, y, z - d / 2];
    for (const [nn, cs, ua, va] of FACES) {
      const b = p.length / 3;
      cs.forEach((q, i) => {
        p.push(o[0] + q[0] * w, o[1] + q[1] * h, o[2] + q[2] * d); n.push(...nn); c.push(col.r, col.g, col.b);
        u.push((x + UV[i][0] * s[ua]) / 16, (y + UV[i][1] * s[va]) / 16);
      });
      ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix);
  return g;
}
const at = (boxes, x, y, z, k = 1) => boxes.map(b => [b[0] * k + x, b[1] * k + y, b[2] * k + z, b[3] * k, b[4] * k, b[5] * k, b[6]]);
function grain() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded(7); c.width = c.height = 16;
  for (let i = 0; i < 256; i++) { const v = [255, 255, 246, 236, 226][r() * 5 | 0]; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i % 16, i / 16 | 0, 1, 1); }
  const t = new T.CanvasTexture(c); t.magFilter = t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
const MAT = new T.MeshLambertMaterial({ vertexColors: true, map: grain() });
const GLOW = new T.MeshBasicMaterial({ color: '#bfe3f2' });          // pencereler: gündüz mavi, gece sarı
const mesh = (boxes, mat = MAT) => { const m = new T.Mesh(geo(boxes), mat); m.castShadow = m.receiveShadow = mat === MAT; return m; };

/* ---- çiçekler ---- */
const stem = h => [[0, 0, 0, .5, h, .5, '#4d9a48'], [.6, h * .35, 0, .9, .5, .5, '#66b555'], [-.6, h * .55, 0, .9, .5, .5, '#66b555']];
const FL = {
  papatya: [...stem(3), [0, 3, 0, 2.4, .7, .8, '#fffaf0'], [0, 3, 0, .8, .7, 2.4, '#fffaf0'], [0, 3.1, 0, .9, .9, .9, '#f6c945']],
  lale: [...stem(3), [0, 3, 0, 1.6, 1.3, 1.6, '#f0708c'], [-.5, 4.3, 0, .5, .6, 1.4, '#f58fa5'], [.5, 4.3, 0, .5, .6, 1.4, '#f58fa5']],
  gul: [...stem(3), [0, 2.9, 0, 2, 1.3, 2, '#d8344f'], [0, 4.2, 0, 1.2, .5, 1.2, '#ee6076'], [0, 4.6, 0, .5, .3, .5, '#b3203c']],
  lavanta: [...stem(2.4), [0, 2.4, 0, 1.2, .8, 1.2, '#9a7bd6'], [0, 3.3, 0, 1, .8, 1, '#b196e6'], [0, 4.2, 0, .6, .8, .6, '#cbb6f3'], [1.1, 0, .3, .4, 2.6, .4, '#4d9a48'], [1.1, 2.6, .3, .8, 1.4, .8, '#a789de']],
  aycicegi: [...stem(4), [0, 3.6, .2, 3, 3, .5, '#f7b733'], [0, 4.3, .5, 1.5, 1.6, .5, '#6e4227']],
  cift: [[0, 0, 0, .5, 2, .5, '#4d9a48'], [-.7, 1.8, 0, 1.4, .5, .5, '#4d9a48'], [.7, 1.8, 0, 1.4, .5, .5, '#4d9a48'], [-1.3, 2, 0, .5, 1.3, .5, '#4d9a48'], [1.3, 2, 0, .5, 1.6, .5, '#4d9a48'],
    [-1.4, 3.2, 0, 1.9, 1.6, 1.9, BORDO], [-1.4, 4.8, 0, .9, .5, .9, '#d9587a'], [1.4, 3.5, 0, 1.9, 1.6, 1.9, LACI], [1.4, 5.1, 0, .9, .5, .9, '#6b8ce0'], [0, 5.6, 0, .8, .8, .5, '#ff9db4']],
  solgun: [[0, 0, 0, .5, 2, .5, '#8b7650'], [.6, 1.8, 0, 1.3, .5, .5, '#8b7650'], [1.2, .9, 0, 1.2, 1.1, 1.2, '#7a5f52'], [-.6, .5, 0, .8, .4, .5, '#9c8a5c']],
  filiz: [[0, 0, 0, .5, 1.4, .5, '#4d9a48'], [.6, 1.2, 0, 1, .5, .6, '#7ccb66'], [-.6, 1.4, 0, 1, .5, .6, '#7ccb66']]
};

/* ---- kasaba yapıları: çalışılan toplam dakikaya göre kendiliğinden gelir ---- */
const tree = (k = 1) => at([[0, 0, 0, 1.6, 5, 1.6, '#7a5237'], [0, 4, 0, 6, 3, 6, LEAF], [0, 7, 0, 4.4, 2.4, 4.4, LEAF], [0, 9.4, 0, 2.4, 1.2, 2.4, LEAF2], [1.8, 7, 1.8, 1.4, .5, 1.4, LEAF2], [-2, 7, 1, 1.4, .5, 2, LEAF2]], 0, 0, 0, k);
const pine = (k = 1) => at([[0, 0, 0, 1.4, 3, 1.4, '#6b4630'], [0, 2.4, 0, 6, 2.4, 6, '#3f7d5b'], [0, 4.8, 0, 4.4, 2.4, 4.4, '#4a8d67'], [0, 7.2, 0, 2.8, 2, 2.8, '#57a077'], [0, 9.2, 0, 1.2, 1.2, 1.2, SEASON === 'kis' ? '#fff' : '#6cb58a']], 0, 0, 0, k);
function house(wall, roof, w = 11, d = 9) {
  const b = [[0, 0, 0, w + .8, 1, d + .8, '#8d8a93'], [0, 1, 0, w, 6, d, wall], [0, 1, d / 2, 2.4, 4.2, .6, '#7a4a30'], [.7, 2.8, d / 2 + .3, .4, .4, .4, '#f6c945'], [w * .3, 9, -1.5, 1.8, 4.5, 1.8, '#a0675a']];
  for (let i = 0; i < 5; i++) b.push([0, 7 + i, 0, w + 2, 1, d + 2 - i * 2.2, i % 2 ? roof[1] : roof[0]]);
  if (SEASON === 'kis') b.push([0, 12, 0, w + 1.4, .5, 1.6, '#fff']);
  return { b, g: [[-w * .3, 3.2, d / 2, 2, 2, .4], [w * .3, 3.2, d / 2, 2, 2, .4], [w / 2, 3.2, 0, .4, 2, 2.4], [-w / 2, 3.2, 0, .4, 2, 2.4]] };
}
const post = () => ({ b: [[0, 0, 0, .8, 6, .8, '#4b4152'], [0, 7.6, 0, 1.8, .5, 1.8, '#4b4152']], g: [[0, 6, 0, 1.3, 1.6, 1.3]] });
const TOWN = [
  // [dakika, ad, x, z, boşluk yarıçapı, yapı]
  [0, 'Tabela', 5, 23, 3, () => ({ b: [[0, 0, 0, .8, 4, .8, '#7a5237'], [0, 3, .3, 5, 2.6, .6, '#c98f54'], [-1.2, 3.9, .7, .8, .8, .3, BORDO], [1.2, 3.9, .7, .8, .8, .3, LACI]] })],
  [30, 'İlk ağaç', -22, -20, 4, () => ({ b: tree() })],
  [90, 'Bank', -9, 20, 4, () => ({ b: [[0, 1.4, 0, 6, .6, 2, '#b97b48'], [0, 2.4, -1, 6, 1.6, .5, '#b97b48'], [-2.4, 0, 0, .6, 1.4, 1.8, '#4b4152'], [2.4, 0, 0, .6, 1.4, 1.8, '#4b4152']] })],
  [180, 'Bordo çatılı ev', -14, -7, 9, () => house('#f3dfc0', ['#8e2442', '#a93a58'])],
  [300, 'Sokak lambaları', 5, 11, 2.5, post],
  [420, 'Gölet', 20, 17, 9, () => ({ b: [[0, .05, 0, 14, .3, 10, '#cdb98d'], [0, .1, 0, 12, .4, 8, '#5fb4d9'], [2, .12, 1, 4, .42, 1, '#8dd2ea'], [-3, .12, -2, 3, .42, .8, '#8dd2ea'], [-4, .4, 2, 1.8, .3, 1.8, '#5da647'], [-4, .7, 2, .8, .6, .8, '#f3a9c4'], [6.4, 0, 3, 2, 1.6, 2, '#9b98a3'], [5, 0, 4.6, 1.4, 1, 1.4, '#b1aeb8']] })],
  [600, 'Lacivert çatılı ev', 15, -7, 9, () => house('#e9e6ea', ['#27407f', '#3b589e'])],
  [840, 'Kuyu', -5, 8, 4, () => ({ b: [[0, 0, 0, 4.6, 2.4, 4.6, '#9b98a3'], [0, 2.4, 0, 3, .1, 3, '#3d6f94'], [-1.9, 2.4, 0, .6, 4, .6, '#7a5237'], [1.9, 2.4, 0, .6, 4, .6, '#7a5237'], [0, 6.2, 0, 5.6, .8, 4, '#a93a58'], [0, 7, 0, 5.6, .8, 2, '#8e2442']] })],
  [1080, 'Çam korusu', 25, -24, 6, () => ({ b: [...pine(), ...at(pine(.8), -6, 0, 2), ...at(pine(.65), 2, 0, 6)] })],
  [1440, 'Yel değirmeni', -24, 8, 7, () => ({ b: [[0, 0, 0, 8, 5, 8, '#f3e8d4'], [0, 5, 0, 6.6, 5, 6.6, '#fbf3e4'], [0, 10, 0, 5.4, 3, 5.4, '#f3e8d4'], [0, 13, 0, 6.4, 1.2, 6.4, '#a93a58'], [0, 14.2, 0, 4, 1.4, 4, '#8e2442'], [0, 0, 4, 2.4, 4, .5, '#7a4a30']], g: [[0, 7, 3.3, 1.6, 2, .3]], blades: 1 })],
  [1920, 'Sera', -2, -23, 8, () => ({ b: [[0, 0, 0, 13, 1, 8, '#c98f54'], [0, 1, 0, 12.4, 5, 7.4, '#bfe6de'], [0, 6, 0, 12.4, 1, 5, '#d5f2ec'], [0, 7, 0, 12.4, 1, 2.4, '#e8faf6'], ...[-6.2, -2, 2, 6.2].map(x => [x, 1, 0, .6, 5.3, 7.9, '#fffdf6']), ...[-4, 0, 4].map((x, i) => [x, 2, 3.8, 1.6, 1.6, .3, ['#f0708c', '#f7b733', '#9a7bd6'][i]])] })],
  [2700, 'Kiraz ağaçları', -26, 25, 5, () => ({ b: [...tree(.9), ...at(tree(.7), 7, 0, 1)] })],
  [3600, 'Saat kulesi', 0, -9, 4, () => ({ b: [[0, 0, 0, 6, 2, 6, '#8d8a93'], [0, 2, 0, 5, 13, 5, '#d8b48c'], [0, 15, 0, 6, 5, 6, '#e8cda8'], [0, 16, 3, 3.4, 3.2, .4, '#fffdf6'], [0, 17.4, 3.3, .4, 1.5, .3, BORDO], [.6, 17.2, 3.3, 1.4, .4, .3, LACI], [0, 20, 0, 7, 1, 7, '#27407f'], [0, 21, 0, 4.6, 2, 4.6, '#3b589e'], [0, 23, 0, 2, 2.4, 2, '#27407f'], [0, 25.4, 0, .6, 1.6, .6, '#f6c945']], g: [[0, 8, 2.6, 1.6, 2.4, .3]] })],
  [5400, 'Küçük kafe', 24, 3, 5, () => { const h = house('#f7c7b6', ['#fffaf0', '#f0708c'], 9, 7); return h; }]
];
const PATH = []; for (let i = -30; i < 31; i += 2) PATH.push([Math.round(Math.sin(i / 9) * 2), i]);
const SLOTS = (() => {
  const r = seeded(42), out = [];
  for (let x = -29; x <= 29; x += 4) for (let z = -29; z <= 29; z += 4) {
    if (Math.abs(x) < 4 && z > -5 || TOWN.some(t => Math.hypot(x - t[2], z - t[3]) < t[4])) continue;
    out.push([x + r() * 1.4 - .7, z + r() * 1.4 - .7, r()]);
  }
  return out.sort((a, b) => a[2] - b[2]);
})();

/* ---- 3x5 rakam ve gün harfleri ---- */
const GL = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111', P: '111101111100100', S: '111100111001111', C: '111100100100111' };
function glyphs(g, s, x, y, k, color) {
  g.fillStyle = color;
  for (const ch of s) {
    const q = ch === 'Ç' ? 'C' : ch, b = GL[q]; if (b) for (let i = 0; i < 15; i++) if (b[i] === '1') g.fillRect(x + i % 3 * k, y + (i / 3 | 0) * k, k, k);
    if (ch === 'Ç') g.fillRect(x + k, y + 5 * k, k, k * 1.4); x += 4 * k;
  }
}
const DAYS = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];
function label(w, h, y, z) {
  const c = document.createElement('canvas'); c.width = w * 8; c.height = h * 8;
  const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(0, y, z); m.raycast = () => { };
  return { m, c, g: c.getContext('2d'), t };
}

/* ---- sahne ---- */
const VIEWS = { // yaw, pitch, sığacak genişlik, dikey kayma
  dunya: [-.68, .52, 116, 0], takvim: [-.09, .1, 73, 0], masa: [-Math.PI / 2 - .08, .24, 74, 0], analiz: [Math.PI - .12, .12, 74, 0],
  plan: [Math.PI / 2 - .12, .14, 74, 0], kasaba: [.5, .8, 97, -15], muzik: [0, -2.18, 80, -14]
};
const SIDES = ['takvim', 'masa', 'analiz', 'plan'];

window.World = function (canvas, onPick, onFace) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ren = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 10, 900), cube = new T.Group(); scene.add(cube);
  const hemi = new T.HemisphereLight('#fff', '#b79', .6), sun = new T.DirectionalLight('#fff', .6); scene.add(hemi, sun);
  sun.position.set(-55, 95, 110); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012; sun.shadow.normalBias = .3;
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 20, far: 280 });

  const F = {}; for (const k of [...SIDES, 'kasaba', 'muzik']) { F[k] = new T.Group(); F[k].userData.face = k; cube.add(F[k]); }
  F.takvim.position.z = 32; F.masa.position.x = 32; F.masa.rotation.y = Math.PI / 2; F.analiz.position.z = -32; F.analiz.rotation.y = Math.PI;
  F.plan.position.x = -32; F.plan.rotation.y = -Math.PI / 2; F.kasaba.position.y = 32; F.muzik.position.y = -32; F.muzik.rotation.x = Math.PI;

  // gövde: toprak, çim, taşlar
  { const r = seeded(3), b = [[0, -32, 0, 64, 62, 64, '#8d6146'], [0, 29.2, 0, 65, 2.8, 65, GRASS], [0, -32, 0, 65, 2.6, 65, '#5f4450']];
    for (let s = 0; s < 4; s++) for (let i = -30; i <= 30; i += 4) {
      const h = 1 + (r() * 3 | 0), q = s % 2 ? 1 : -1, hh = r() < .5 ? GRASS : GRASS2;
      b.push(s < 2 ? [i, 29.3 - h, q * 32.2, 4, h, .8, hh] : [q * 32.2, 29.3 - h, i, .8, h, 4, hh]);
      const y = -28 + r() * 54, w = 2 + r() * 2, o = q * 32; if (r() < .8) b.push(s < 2 ? [i, y, o, w, 1.6, .6, '#a4785a'] : [o, y, i, .6, 1.6, w, '#75503c']);
    }
    cube.add(mesh(b)); }

  /* takvim */
  const BW = '#a96f43', BL = '#c98f54';
  const frame = (bg, h = 56) => [[0, -h / 2 - .6, .6, 59, h + 1.2, 1.4, BW], [0, -h / 2 + .6, 1, 57, h - 1.2, 1.2, bg], ...[-29, 29].flatMap(x => [-h / 2, h / 2 - 1.6].map(y => [x, y, 1.4, 1.8, 1.8, 1.4, '#f6c945']))];
  F.takvim.add(mesh(frame('#fff1d6')));
  const calL = label(56, 54, 0, 3.05); F.takvim.add(calL.m); let calTiles;
  const HEAT = ['#f6dfbb', '#cfe3a0', '#9fce7d', '#6cb163', '#43915a'];
  function setCalendar(cells) { // 42 hücre: {n, min, a, b, flower, exam, today, sel, out}
    if (calTiles) { F.takvim.remove(calTiles); calTiles.geometry.dispose(); }
    const b = [], g = calL.g; g.clearRect(0, 0, 999, 999);
    DAYS.forEach((d, i) => glyphs(g, d, i * 64 + 24, 10, 5, i > 4 ? BORDO : '#7a4a30'));
    cells.forEach((c, i) => {
      const x = -24 + i % 7 * 8, y = 21 - 8 - (i / 7 | 0) * 8, px = i % 7 * 64, py = 48 + (i / 7 | 0) * 64;
      if (c.out) { b.push([x, y + .5, 2, 7, 7, .8, '#ecd3ab']); return; }
      const h = c.min ? c.min < 45 ? 1 : c.min < 120 ? 2 : c.min < 240 ? 3 : 4 : 0;
      b.push([x, y + .5, 2, 7, 7, 1.9, HEAT[h]]);
      glyphs(g, String(c.n), px + 9, py + 10, 4.4, h > 3 ? '#fff' : '#3b2430');
      if (c.a) { g.fillStyle = BORDO; g.fillRect(px + 9, py + 46, 10, 9); } if (c.b) { g.fillStyle = LACI; g.fillRect(px + (c.a ? 21 : 9), py + 46, 10, 9); }
      if (c.today || c.sel) { g.strokeStyle = c.sel ? '#3b2430' : '#e0633f'; g.lineWidth = 5; g.strokeRect(px + 6, py + 6, 52, 52); }
      if (c.flower) b.push(...at(FL[c.flower], x + 2, y + .9, 3.9, .68));
      if (c.exam) b.push([x + 3, y + 4, 3.6, .4, 3.6, .4, '#5b3a2b'], [x + 1.7, y + 5.6, 3.6, 2.4, 1.9, .4, '#e0433f']);
    });
    F.takvim.add(calTiles = mesh(b)); calL.t.needsUpdate = true;
  }

  /* masa: sadece masa ve iki lamba; çalışırken arada büyüyen saksı */
  const planks = (c1, c2) => [[0, -28.6, .6, 59, 57.2, 1.4, BW], ...Array.from({ length: 8 }, (_, i) => [0, -28 + i * 7, 1, 57, 6.8, 1.2, i % 2 ? c1 : c2])];
  F.masa.add(mesh([...planks('#6f5468', '#79607a'), [0, -9, 11, 54, 2.6, 20, '#b97b48'], [0, -9.8, 11, 52, .8, 18, '#8d5a35'],
    ...[-24, 24].flatMap(x => [3.5, 18.5].map(z => [x, -28, z, 2.4, 18.4, 2.4, '#8d5a35'])), [0, -14, 19.6, 18, 4, 1, '#a96f43'], [0, -12.4, 20.3, 3, .9, .5, '#f6c945']]));
  const LAMP = {};
  for (const [w, x, c, c2] of [['a', -15, '#8e2442', '#b8456a'], ['b', 15, '#27407f', '#4a6bbd']]) {
    const s = x < 0 ? 1 : -1, grp = new T.Group(); grp.position.set(x, -6.4, 10); grp.userData.lamp = w;
    grp.add(mesh([[0, 0, 0, 7, 1.2, 7, c], [0, 1.2, 0, 1.2, 10, 1.2, '#d8b06a'], [s * 1.6, 10.4, 0, 4, 1.2, 1.2, '#d8b06a'], [s * 3.4, 10, 0, 3, 3, 3, c2], [s * 3.4, 8.4, 0, 6, 2, 6, c], [s * 3.4, 6.6, 0, 8.4, 2, 8.4, c]]));
    const bm = new T.MeshBasicMaterial({ color: '#5d4a4a' }), bulb = mesh([[s * 3.4, 5.6, 0, 3, 1.2, 3, '#fff']], bm);
    const cm = new T.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: .2, depthWrite: false });
    const cone = new T.Mesh(new T.CylinderGeometry(3.8, 8.5, 6, 4, 1, true), cm); cone.rotation.y = Math.PI / 4; cone.position.set(s * 3.4, 3.2, 0); cone.raycast = () => { };
    const L = new T.PointLight('#ffc66e', 0, 46, 1.4); L.position.set(s * 3.4, 4.6, 5); grp.add(bulb, cone, L); F.masa.add(grp); LAMP[w] = { bm, cone, L, on: 0, v: 0 };
  }
  const pot = new T.Group(); pot.position.set(0, -6.4, 12); pot.add(mesh([[0, 0, 0, 4.4, 3.2, 4.4, '#c9683f'], [0, 3.2, 0, 5.4, 1.2, 5.4, '#dd8052'], [0, 4.3, 0, 4.2, .3, 4.2, '#5b3a2b']])); pot.visible = false; F.masa.add(pot); let potFl, potKey;
  function setDesk({ a, b, flower, grow }) {
    LAMP.a.on = a ? 1 : 0; LAMP.b.on = b ? 1 : 0; pot.visible = !!flower;
    const key = flower && (grow < .25 ? 'filiz' : flower);
    if (key !== potKey) { if (potFl) { pot.remove(potFl); potFl.geometry.dispose(); potFl = null; } if (key) { potFl = mesh(FL[key]); potFl.position.y = 4.5; pot.add(potFl); } potKey = key; }
    if (potFl) potFl.scale.setScalar(.7 + 1.5 * (grow || 0));
  }

  /* analiz: 7 günlük piksel sütunlar */
  F.analiz.add(mesh([...frame('#2c3f4a'), ...[0, 1, 2, 3].map(i => [0, -17 + i * 11, 1.7, 53, .4, .3, '#48616c'])]));
  const anL = label(56, 7, -22.6, 2.4); F.analiz.add(anL.m); DAYS.forEach((d, i) => glyphs(anL.g, d, i * 62 + 28, 10, 5, '#f3e3c4')); let bars;
  function setBars(days) { // [{a,b}] dakika
    if (bars) { F.analiz.remove(bars); bars.geometry.dispose(); } const top = Math.max(120, ...days.map(d => d.a + d.b)), b = [];
    days.forEach((d, i) => { const x = -23.25 + i * 7.75, ha = d.a / top * 38, hb = d.b / top * 38; b.push([x, -18, 3.4, 5.8, 1, 3.6, '#c98f54']);
      if (ha > .1) b.push([x, -17, 3.6, 4.8, ha, 3.4, '#c23b60']); if (hb > .1) b.push([x, -17 + ha + (ha > .1 ? .4 : 0), 3.6, 4.8, hb, 3.4, '#4a72cf']); });
    F.analiz.add(bars = mesh(b)); }

  /* plan: her ders bir raf, her konu/not bir kitap */
  F.plan.add(mesh([...frame('#6d4631'), ...[0, 1, 2, 3].map(i => [0, 12.4 - i * 13.4, 5, 57, 1.4, 8, '#b97b48']), [-29, -28, 5, 1.6, 56, 8, '#a96f43'], [29, -28, 5, 1.6, 56, 8, '#a96f43'], [0, 27, 5, 59, 1.8, 8, '#a96f43']])); let books, shelfN = 0;
  const BOOK = ['#d8344f', '#f7b733', '#5fa8d3', '#8fcf6a', '#b196e6', '#f08a5d'];
  function setShelves(list) { // [{items:[{done}], sel}]
    if (books) { F.plan.remove(books); books.geometry.dispose(); } const b = [], r = seeded(11); shelfN = list.length;
    list.slice(0, 4).forEach((s, i) => { const y = 13.8 - i * 13.4, n = Math.min(s.items.length, 14);
      if (s.sel) b.push([0, y - 1.5, 9.2, 57, 1.6, .5, '#f6c945']);
      for (let k = 0; k < n; k++) { const x = -25.5 + k * 3.7, h = 7 + (r() * 3 | 0); if (s.items[k].done) b.push([x, y, 5, 3, h, 6, BOOK[(k + i) % 6]], [x, y + h - 2.4, 8.1, 3, .7, .2, '#fff1d6'], [x, y + 1.4, 8.1, 3, .7, .2, '#fff1d6']); else b.push([x, y, 5, 3, h, 5, '#8d6248'], [x, y + 1, 7.6, 1.8, h - 2, .2, '#7a5237']); }
      if (n < 12) b.push(...at([[0, 0, 0, 3.4, 2.6, 3.4, '#dd8052'], ...at(FL.filiz, 0, 2.6, 0, 1.6)], 24, y, 5)); });
    F.plan.add(books = b.length ? mesh(b) : new T.Mesh(new T.BufferGeometry(), MAT)); }

  /* kasaba */
  { const r = seeded(9), b = []; PATH.forEach(([x, z]) => { b.push([x, 0, z, 5, .25, 2, '#d9bd8c']); if (r() < .5) b.push([x + r() * 3 - 1.5, .1, z, 1, .3, 1, '#c4a673']); });
    for (let i = 0; i < 90; i++) b.push([r() * 60 - 30, 0, r() * 60 - 30, 1 + (r() * 3 | 0), .12, 1 + (r() * 2 | 0), GRASS2]);
    for (let i = -30; i <= 30; i += 4) for (const q of [-31, 31]) { if (Math.abs(i) > 3) b.push([i, 0, q, .8, 2.4, .8, '#a96f43'], [i, 1.2, q, 4, .5, .4, '#c98f54']); b.push([q, 0, i, .8, 2.4, .8, '#a96f43'], [q, 1.2, i, .4, .5, 4, '#c98f54']); }
    F.kasaba.add(mesh(b)); }
  const town = new T.Group(), garden = new T.Group(); F.kasaba.add(town, garden); const built = {}, fgeo = {}; let blades;
  const folk = ['a', 'b'].map((w, i) => { const m = mesh([[-.5, 0, 0, .7, 1.4, .8, '#4b4152'], [.5, 0, 0, .7, 1.4, .8, '#4b4152'], [0, 1.4, 0, 2, 2, 1.3, WHO[w]], [0, 3.4, 0, 1.9, 1.8, 1.8, '#f2c9a5'], [0, 4.7, -.1, 2.2, 1, 2.1, WHO[w]], [-.4, 4, .9, .3, .4, .1, '#3b2430'], [.4, 4, .9, .3, .4, .1, '#3b2430']]); m.userData.t = i * 1.7; F.kasaba.add(m); return m; });
  function setTown(total, flowers) { // flowers: [{id,type,who,min}]
    TOWN.forEach(([need, , x, z, , make], i) => { const on = total >= need; if (on === !!built[i]) return; if (!on) { town.remove(built[i]); if (TOWN[i][1].startsWith('Yel')) blades = null; built[i] = null; return; }
      const o = make(), g = new T.Group(); g.position.set(x, 0, z); g.add(mesh(o.b)); if (o.g) g.add(mesh(o.g.map(q => [...q, '#fff']), GLOW));
      if (o.blades) { blades = mesh([[0, -8, 0, 1.4, 16, .5, '#fffaf0'], [0, -.7, 0, 16, 1.4, .5, '#fffaf0'], [0, -1, .3, 2, 2, .8, '#7a4a30']]); blades.position.set(0, 10.5, 4.4); g.add(blades); }
      if (need === 300) { const p2 = post(), g2 = new T.Group(); g2.position.set(-10, 0, 14); g2.add(mesh(p2.b), mesh(p2.g.map(q => [...q, '#fff']), GLOW)); g.add(g2); }
      town.add(built[i] = g); });
    garden.clear(); const n = SLOTS.length;
    flowers.slice(-n).forEach((f, i) => { const idx = flowers.length > n ? (flowers.length - n + i) % n : i, s = SLOTS[idx], key = f.type + f.who; if (!FL[f.type]) return;
      const g = fgeo[key] || (fgeo[key] = geo([[0, 0, 0, 2.8, .35, 2.8, '#7a5237'], [1.2, .2, 1.2, .8, .6, .8, WHO[f.who]], ...at(FL[f.type], 0, .3, 0)])); const m = new T.Mesh(g, MAT); m.castShadow = true; m.position.set(s[0], 0, s[1]); m.scale.setScalar(.7 + Math.min(.5, f.min / 220)); m.userData.flower = f.id; garden.add(m); });
  }

  /* plak çalar */
  const disc = new T.Group(), arm = new T.Group(); let playing = false;
  { const b = []; for (let i = -28; i <= 28; i += 8) b.push([i, 0, 0, 7.7, 1.2, 62, i / 8 % 2 ? '#8d5a35' : '#9a6540']);
    b.push([0, 1.2, 2, 46, .5, 42, '#8e2442'], [0, 1.3, 2, 42, .5, 38, '#b8456a'], [-3, 1.7, 2, 34, 7, 30, '#b97b48'], [-3, 8.7, 2, 32, .8, 28, '#e8cda8'], [-3, 3, 17.1, 5, 2, .4, '#f6c945'], [9, 9.4, 13, 2.4, 1, 2.4, '#4b4152'], [9, 9.4, 9, 2.4, 1, 2.4, '#e0633f']);
    [['#5fa8d3', 0], ['#f7b733', 1.2], ['#8fcf6a', 2.4], ['#f0708c', 3.6], ['#9a7bd6', 4.8]].forEach(([c, z]) => b.push([20.5, 1.2, -6 + z * 1.8, 10, 10, 1, c])); b.push([20.5, 1.2, -1.6, 12, 4, 13, '#a96f43']);
    b.push([-3, 1.2, -22, 12, 14, 9, '#4b4152'], [-3, 3, -17.4, 8, 5, .4, '#6f6377'], [-3, 9.5, -17.4, 4, 3.6, .4, '#6f6377'], ...at(FL.lale, 21, 1.2, 14, 1.6), [21, 1.2, 14, 4, 2, 4, '#dd8052']);
    F.muzik.add(mesh(b));
    const dc = document.createElement('canvas'), g = dc.getContext('2d'); dc.width = dc.height = 48; // piksel plak
    for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 23.5, y - 23.5); if (d > 23.5) continue; g.fillStyle = d < 1.6 ? '#f6c945' : d < 8 ? (x < 24 ? BORDO : LACI) : (Math.abs(x - y) < 5 && d > 10) ? '#5a4d63' : (d | 0) % 3 ? '#2a2130' : '#3a3042'; g.fillRect(x, y, 1, 1); }
    const t = new T.CanvasTexture(dc); t.magFilter = T.NearestFilter; const side = new T.MeshLambertMaterial({ color: '#2a2130' });
    const d = new T.Mesh(new T.CylinderGeometry(12, 12, .9, 24), [side, new T.MeshLambertMaterial({ map: t }), side]); d.castShadow = true; disc.add(d); disc.position.set(-6, 10, 2); F.muzik.add(disc);
    arm.add(mesh([[0, 0, 0, 2.6, 2.6, 2.6, '#d8b06a'], [0, 1.8, 7, 1, 1, 14, '#e9e6ea'], [0, 1, 14, 1.8, 1.8, 3, '#4b4152']])); arm.position.set(9.5, 9.4, -8); F.muzik.add(arm); }

  /* mevsim parçacıkları */
  const N = 70, pp = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) pp[i] = (R() - .5) * 150;
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3));
  const pm = new T.PointsMaterial({ size: 1.5, color: { kis: '#ffffff', ilk: '#fbb9cf', yaz: '#ffe58a', son: '#e9963f' }[SEASON], transparent: true, opacity: .9 }), pts = new T.Points(pg, pm); pts.raycast = () => { }; scene.add(pts);

  /* bakış */
  let face = 'dunya', yaw = -1.6, pitch = .6, ty = VIEWS.dunya[0], tp = VIEWS.dunya[1], need = 135, tneed = 116, oy = 0, toy = 0, drag = null, W = 1, H = 1;
  const near = (target, cur) => target + Math.round((cur - target) / (2 * Math.PI)) * 2 * Math.PI;
  function go(f, keepYaw) { face = f; const v = VIEWS[f]; ty = keepYaw ? yaw : near(v[0], yaw); tp = v[1]; tneed = v[2]; toy = v[3]; onFace(f); }
  function snap() { if (face === 'dunya') { ty = yaw; tp = Math.max(-.2, Math.min(.95, pitch)); return; }
    if (tp > .5) return go('kasaba', true); if (tp < -.65) return go('muzik');
    let best, bd = 9; for (const s of SIDES) { const d = Math.abs(near(VIEWS[s][0], yaw) - ty); if (d < bd) { bd = d; best = s; } } go(best); }
  const ray = new T.Raycaster(), v2 = new T.Vector2();
  function tap(e) { const r = canvas.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v2, cam);
    const h = ray.intersectObject(cube, true)[0]; if (!h) { if (face !== 'dunya') go('dunya'); return; }
    let o = h.object, f, info = {}; while (o && o !== cube) { Object.assign(info, o.userData); f = o.userData.face || f; o = o.parent; }
    const p = cube.worldToLocal(h.point.clone()); if (!f) { const a = [['masa', p.x], ['plan', -p.x], ['kasaba', p.y], ['muzik', -p.y], ['takvim', p.z], ['analiz', -p.z]].sort((x, y) => y[1] - x[1]); f = a[0][0]; }
    if (f !== face) return go(f, f === 'kasaba'); const l = F[f].worldToLocal(h.point.clone());
    if (f === 'takvim') { const c = Math.floor((l.x + 28) / 8), q = Math.floor((21 - l.y) / 8); if (c >= 0 && c < 7 && q >= 0 && q < 6) onPick('gun', q * 7 + c); }
    else if (f === 'plan') { const i = Math.floor((27 - l.y) / 13.4); if (i >= 0 && i < shelfN) onPick('raf', i); }
    else if (f === 'muzik') onPick('plak'); else if (f === 'kasaba' && info.flower) onPick('cicek', info.flower); else if (f === 'masa' && info.lamp) onPick('lamba', info.lamp); }
  canvas.addEventListener('pointerdown', e => { if (drag) return; canvas.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, sp: pitch, syaw: yaw, t: performance.now() }; });
  canvas.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const k = 2.6 / Math.min(W, H, 520); ty = yaw = yaw + (e.clientX - drag.x) * k; tp = pitch = Math.max(-2.3, Math.min(1.15, pitch + (e.clientY - drag.y) * k)); drag.x = e.clientX; drag.y = e.clientY; });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag, dx = e.clientX - d.sx, dy = e.clientY - d.sy; drag = null; if (e.type === 'pointerup' && Math.hypot(dx, dy) < 7) { ty = near(ty, yaw); return tap(e); }
    if (performance.now() - d.t < 350) { // hızlı kaydırma: bir yüz çevir
      if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) ty = d.syaw + Math.sign(dx) * 1.45; else if (Math.abs(dy) > 30 && face !== 'dunya') { const s = Math.sign(dy); tp = d.sp > .5 ? (s < 0 ? .1 : .8) : d.sp < -.65 ? (s > 0 ? .1 : -2.2) : s > 0 ? .8 : -2.2; ty = d.syaw; } }
    else if (face !== 'dunya') { if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) ty += Math.sign(dx) * .4; else if (Math.abs(dy) > 30) tp += Math.sign(dy) * .35; } // yavaş çekiş: gidilen yöne yatkın ol
    snap(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  new ResizeObserver(() => { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }).observe(canvas);

  let night = 0, quiet = false, last = 0;
  function setLight(l) { night = l.night; hemi.color.set(l.sky); hemi.groundColor.set(l.ground); hemi.intensity = l.amb; sun.color.set(l.sun); sun.intensity = l.dir; GLOW.color.set(night > .4 ? '#ffd46b' : '#bfe3f2'); }
  function frameLoop(t) {
    requestAnimationFrame(frameLoop); if (document.hidden) return;
    const moving = drag || Math.abs(ty - yaw) + Math.abs(tp - pitch) + Math.abs(tneed - need) / 50 > .004; if (t - last < (moving ? 14 : quiet ? 80 : 32)) return;
    const dt = Math.min(.1, (t - last) / 1000); last = t; const k = calm ? 1 : 1 - Math.exp(-dt * 7);
    if (!drag) { yaw += (ty - yaw) * k; pitch += (tp - pitch) * k; } need += (tneed - need) * k; oy += (toy - oy) * k;
    const bob = calm || face !== 'dunya' ? 0 : Math.sin(t / 1400) * 1.2; cube.rotation.set(pitch, yaw, 0); cube.position.y = oy + bob;
    cam.position.z = need / 2 / Math.tan(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect) + (face === 'dunya' ? 0 : 32); cam.lookAt(0, 0, 0);
    for (const w of ['a', 'b']) { const L = LAMP[w]; L.v += (L.on - L.v) * k; L.L.intensity = L.v * 1.5; L.cone.material.opacity = L.v * .24; L.cone.visible = L.v > .02; L.bm.color.setRGB(.36 + L.v * .64, .29 + L.v * .62, .29 + L.v * .36); }
    if (playing) disc.rotation.y -= dt * 2.2; arm.rotation.y += ((playing ? -.55 : 0) - arm.rotation.y) * k; if (blades && !calm) blades.rotation.z += dt * .7;
    if (!calm) { for (const [i, m] of folk.entries()) { const s = m.userData.t + t / 9000 + i * .35, z = Math.sin(s) * 24, x = Math.sin(z / 9) * 2 + (i ? 1.3 : -1.3); m.rotation.y = Math.cos(s) > 0 ? 0 : Math.PI; m.position.set(x, .25 + Math.abs(Math.sin(t / 160 + i)) * .35, z); }
      const v = SEASON === 'yaz' ? -1.5 : 7; for (let i = 0; i < N; i++) { pp[i * 3 + 1] -= dt * v * (1 + i % 3 * .3); pp[i * 3] += Math.sin(t / 900 + i) * dt * 3; if (pp[i * 3 + 1] < -75) pp[i * 3 + 1] = 75; if (pp[i * 3 + 1] > 75) pp[i * 3 + 1] = -75; } pg.attributes.position.needsUpdate = true; } else folk.forEach((m, i) => m.position.set(i ? 1.3 : -1.3, .25, 14));
    pts.visible = SEASON !== 'yaz' || night > .4; ren.render(scene, cam);
  }
  requestAnimationFrame(frameLoop);
  return { go, setCalendar, setDesk, setBars, setShelves, setTown, setLight, setPlaying: p => { playing = p; }, setQuiet: q => { quiet = q; }, get face() { return face; } };
};
World.TOWN = TOWN.map(t => [t[0], t[1]]); World.SEASON = SEASON;
}
