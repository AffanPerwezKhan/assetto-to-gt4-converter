// Assetto Corsa car folder -> GT4 Revisited mod car. No page code here: app.js calls Core.load, Core.build and Core.pack.
(function (root) {
const Tex = root.Tex;
const ENC = '__AC_SHADERS_PATCH_KN5ENC';
const text = d => new TextDecoder('utf-8').decode(d);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const num = s => { const m = String(s ?? '').replace(/(\d)[ ,](?=\d{3}(?!\d))/g, '$1').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };

// ------------------------------------------------------------------ kn5
function hasMarker(d, s) { // CSP writes it at the end of the file
  const t = d.subarray(Math.max(0, d.length - 4096)); let str = ''; for (const c of t) str += String.fromCharCode(c); return str.includes(s);
}
function readKn5(d) {
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength); let o = 0;
  const need = n => { if (n < 0 || o + n > d.length) throw Error('The .kn5 file is damaged or cut short.'); };
  const u32 = () => { need(4); o += 4; return v.getUint32(o - 4, true); }, u8 = () => { need(1); return d[o++]; };
  const f32 = () => { need(4); o += 4; return v.getFloat32(o - 4, true); }, raw = n => { need(n); o += n; return d.subarray(o - n, o); };
  const str = () => text(raw(u32())), floats = n => { const r = new Float32Array(n); for (let i = 0; i < n; i++) r[i] = f32(); return r; };
  if (text(raw(6)) !== 'sc6969') throw Error('This .kn5 is not a standard Assetto Corsa model.');
  if (hasMarker(d, ENC)) throw Error('ENCRYPTED');
  const version = u32(); if (version > 5) u32();
  const textures = new Map(), materials = [];
  for (let n = u32(); n--;) { u32(); const name = str(), data = raw(u32()); textures.set(name.toLowerCase(), data); }
  for (let n = u32(); n--;) {
    const m = { name: str(), shader: str(), blend: u8(), test: !!u8(), props: {}, tex: {} }; u32();
    for (let k = u32(); k--;) { const p = str(); m.props[p] = f32(); raw(36); }
    for (let k = u32(); k--;) { const s = str(); u32(); m.tex[s] = str(); }
    materials.push(m);
  }
  const meshes = [], nodes = [];
  const mul = (a, b) => { const r = new Float64Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[c * 4 + i] += a[k * 4 + i] * b[c * 4 + k]; return r; };
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  (function node(world, path, on, depth) {
    if (depth > 200) throw Error('The .kn5 file is damaged.');
    const type = u32(), name = str(), kids = u32(), active = !!u8(); on = on && active; path = path.concat(name);
    if (type === 1) { world = mul(world, floats(16)); nodes.push({ name, path, m: world }); }
    else if (type === 2 || type === 3) {
      u8(); const visible = !!u8(); u8();
      if (type === 3) for (let k = u32(); k--;) { str(); raw(64); }
      const nv = u32(), st = type === 3 ? 76 : 44; need(nv * st);
      const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
      for (let i = 0; i < nv; i++, o += st) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = v.getFloat32(o + k * 4, true); nrm[i * 3 + k] = v.getFloat32(o + 12 + k * 4, true); } uv[i * 2] = v.getFloat32(o + 24, true); uv[i * 2 + 1] = v.getFloat32(o + 28, true); }
      const ni = u32(); need(ni * 2); const idx = new Uint32Array(ni - ni % 3); for (let i = 0; i < ni; i++, o += 2) if (i < idx.length) idx[i] = v.getUint16(o, true);
      const mat = u32(); raw(12); let render = true; if (type === 2) { raw(16); render = !!u8(); }
      if (idx.length && idx.every(i => i < nv)) meshes.push({ name, path, pos, nrm, uv, idx, mat, m: world, show: on && visible && render });
    } else throw Error('The .kn5 file has a part this tool cannot read.');
    for (let k = 0; k < kids; k++) node(world, path, on, depth + 1);
  })(ID, [], true, 0);
  return { version, textures, materials, meshes, nodes };
}

// ------------------------------------------------------------------ text files
function ini(d) {
  const out = {}; let s = out[''] = {};
  for (let l of text(d).split(/\r?\n/)) {
    l = l.replace(/;.*|\/\/.*/, '').trim(); const h = l.match(/^\[(.+?)\]/);
    if (h) s = out[h[1].toUpperCase()] ??= {}; else { const e = l.indexOf('='); if (e > 0) s[l.slice(0, e).trim().toUpperCase()] = l.slice(e + 1).trim(); }
  }
  return out;
}
function looseJSON(d) { // AC tolerates raw line breaks in ui_car.json
  let s = text(d).replace(/^\uFEFF/, '');
  let out = '', q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q && c === '\\') { out += c + (s[++i] ?? ''); continue; } if (c === '"') q = !q; out += c < ' ' ? ' ' : c; }
  out = out.replace(/,\s*([}\]])/g, '$1');
  try { return JSON.parse(out); } catch { return null; }
}
const lut = d => text(d).split(/\r?\n/).map(l => l.replace(/;.*/, '').split('|').map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite));

// ------------------------------------------------------------------ donors: on the US and European discs and in Spec II
// label, name, drive, kW, kg, racing car. Power and weight are round figures, only used to rank them.
const DONORS = [
  ['rx8_03', 'Mazda RX-8 Type S', 'FR', 184, 1310], ['_350z_03', 'Nissan 350Z', 'FR', 206, 1440], ['s2000_01', 'Honda S2000', 'FR', 184, 1240],
  ['m3_04', 'BMW M3', 'FR', 252, 1570], ['viper_gts_99', 'Dodge Viper GTS', 'FR', 335, 1530], ['corvette_z06_00', 'Corvette Z06', 'FR', 287, 1415],
  ['supra_rz_97', 'Toyota Supra RZ', 'FR', 206, 1510], ['mustang_gt_05', 'Ford Mustang GT', 'FR', 224, 1580], ['slr_mclaren_03', 'Mercedes-Benz SLR McLaren', 'FR', 460, 1768],
  ['s15_silvia_specs_aero_99', 'Nissan Silvia spec-S Aero', 'FR', 121, 1200], ['griffith_500_94', 'TVR Griffith 500', 'FR', 250, 1060], ['z4_30i_03', 'BMW Z4 3.0i', 'FR', 170, 1365],
  ['castrol_supra_01', 'Castrol Tom\'s Supra', 'FR', 350, 1100, 1], ['tt_dtm_02', 'Audi Abt TT-R', 'FR', 330, 1000, 1],
  ['nsx_r_02', 'Honda NSX-R', 'MR', 206, 1270], ['elise_111r_04', 'Lotus Elise 111R', 'MR', 141, 860], ['ford_gt_05', 'Ford GT', 'MR', 410, 1500],
  ['zonda_c12s_00', 'Pagani Zonda C12S', 'MR', 410, 1250], ['clio_sport_v6_2_03', 'Renault Clio V6', 'MR', 187, 1400], ['mr2_spyder_eu_99', 'Toyota MR2 Roadster', 'MR', 103, 1000],
  ['raybrig_nsx_00', 'Raybrig NSX', 'MR', 350, 1150, 1], ['gt_one_race_99', 'Toyota GT-ONE', 'MR', 441, 900, 1], ['btr_86', 'RUF BTR', 'RR', 275, 1250],
  ['civic_r_01', 'Honda Civic Type R', 'FF', 158, 1190], ['integra_r_98', 'Honda Integra Type R', 'FF', 147, 1080], ['golf_gti_05', 'Volkswagen Golf GTI', 'FF', 147, 1330],
  ['mini_cooper_s_02', 'MINI Cooper S', 'FF', 120, 1140], ['lupo_gti_01', 'Volkswagen Lupo GTI', 'FF', 92, 975], ['focus_rs_02', 'Ford Focus RS', 'FF', 158, 1278],
  ['impreza_wrx_sti_02', 'Subaru Impreza WRX STi', 'AWD', 206, 1430], ['lancer_evo8_gsr_03', 'Mitsubishi Lancer Evolution VIII', 'AWD', 206, 1410],
  ['r34_gtr_v_99', 'Nissan Skyline GT-R V-spec (R34)', 'AWD', 206, 1560], ['rs6_02', 'Audi RS 6', 'AWD', 331, 1840], ['tt_coupe_32_03', 'Audi TT 3.2 quattro', 'AWD', 184, 1490],
].map(([label, name, drive, kw, kg, race]) => ({ label, name, drive, kw, kg, race: !!race }));
function pickDonor(s) {
  const kw = (s.power || 250) * .7355, kg = s.weight || 1300, race = s.category === 'racing';
  return DONORS.map(d => [(d.drive === s.drive ? 0 : 3) + (d.race === race ? 0 : 1) + Math.abs(Math.log(d.kw / kw)) + Math.abs(Math.log(d.kg / kg)), d.label]).sort((a, b) => a[0] - b[0])[0][1];
}
const MAKERS = ['Acura','Alfa Romeo','Alpine','Aston Martin','Audi','Bentley','BMW','Buick','Cadillac','Caterham','Chaparral','Chevrolet','Chrysler','Citroen','Daihatsu','Dodge','Fiat','Ford','Ginetta','Honda','HPA','Hyundai','Infiniti','Isuzu','Jaguar','Jensen','Lancia','Land Rover','Lexus','Lister','Lotus','Marcos','Mazda','Mercedes-Benz','MG','MINI','Mitsubishi','Nissan','Opel','Pagani','Panoz','Pescarolo','Peugeot','Plymouth','Pontiac','Renault','RUF','Saleen','Scion','SEAT','Shelby','Skoda','Spyker','Subaru','Suzuki','Toyota','Triumph','TVR','Volkswagen','Volvo'];

// ------------------------------------------------------------------ specs from ui_car.json and the unpacked data folder
async function readSpecs(folder) {
  const get = async p => folder.has(p) ? folder.get(p)() : null;
  const uiRaw = await get('ui/ui_car.json'), ui = uiRaw && looseJSON(uiRaw) || {}, sp = ui.specs || {};
  const data = {}; for (const f of ['car', 'drivetrain', 'engine', 'suspensions', 'tyres', 'lods']) { const d = await get(`data/${f}.ini`); data[f] = d ? ini(d) : {}; }
  const tags = [ui.class, ...(Array.isArray(ui.tags) ? ui.tags : [])].join(' ').toLowerCase();
  const s = { from: {} }, set = (k, v, src) => { if (v != null && v !== '' && !(typeof v === 'number' && !(v > 0))) { s[k] = v; s.from[k] = src; } };
  s.name = String(ui.name || folder.name).trim(); s.maker = String(ui.brand || '').trim(); s.author = String(ui.author || '').trim(); s.year = num(ui.year); s.hasUi = !!uiRaw; s.hasData = !!data.car.BASIC;
  s.packed = !s.hasData && folder.has('data.acd');
  set('power', num(sp.bhp), 'car card'); set('weight', num(sp.weight), 'car card');
  const curve = a => (Array.isArray(a) ? a : []).map(p => [num(p[0]), num(p[1])]).filter(p => p[0] > 0 && p[1] > 0);
  let tq = curve(ui.torqueCurve), src = 'car card';
  if (tq.length < 3) { // power.lut, with the turbos of engine.ini
    const f = data.engine.HEADER?.POWER_CURVE, d = f && await get('data/' + f.toLowerCase());
    if (d) { const T = Object.keys(data.engine).filter(k => /^TURBO_\d/.test(k)).map(k => data.engine[k]);
      tq = lut(d).filter(p => p[0] > 0 && p[1] > 0).map(([r, t]) => [r, t * (1 + T.reduce((a, b) => a + Math.min(+b.WASTEGATE || 9, (+b.MAX_BOOST || 0) * Math.min(1, (r / (+b.REFERENCE_RPM || 3000)) ** (+b.GAMMA || 1))), 0))]); src = 'physics files'; }
  }
  tq.sort((a, b) => a[0] - b[0]); tq = tq.filter((p, i) => !i || p[0] > tq[i - 1][0]);
  const limiter = num(data.engine.ENGINE_DATA?.LIMITER);
  if (tq.length >= 3) {
    const at = r => { let i = tq.findIndex(p => p[0] >= r); if (i < 0) return tq.at(-1)[1]; if (!i) return tq[0][1]; const [a, b] = [tq[i - 1], tq[i]]; return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]); };
    const hi = Math.min(tq.at(-1)[0], limiter ? limiter + 300 : 1e9), lo = Math.min(Math.max(tq[0][0], 500), hi * .5), n = 18;
    let pts = Array.from({ length: n }, (_, i) => { const r = lo + (hi - lo) * i / (n - 1); return [Math.round(r), at(r)]; });
    const peak = Math.max(...pts.map(p => p[0] * p[1])) / 7023.5; // metric hp
    if (!s.power) set('power', Math.round(peak), src); else if (peak > 0 && Math.abs(s.power / peak - 1) < .5) pts = pts.map(p => [p[0], p[1] * s.power / peak]); // wheel figures raised to the quoted power
    s.curve = pts.map(p => [p[0], Math.round(p[1])]); s.from.curve = src;
    set('rev', limiter || Math.round(hi / 100) * 100, limiter ? 'physics files' : src);
  } else set('rev', limiter, 'physics files');
  const basic = data.car.BASIC || {}; if (+basic.TOTALMASS) set('weight', Math.round(basic.TOTALMASS - 75), 'physics files');
  const sus = data.suspensions; if (+sus.BASIC?.CG_LOCATION) set('front', Math.round(sus.BASIC.CG_LOCATION * 100), 'physics files');
  const G = data.drivetrain.GEARS || {}, gears = []; for (let i = 1; i <= (+G.COUNT || 11) && i <= 11; i++) if (+G['GEAR_' + i] > 0) gears.push(+G['GEAR_' + i]);
  if (gears.length) { set('gears', gears.join(' '), 'physics files'); set('final', +G.FINAL, 'physics files'); }
  const T = (data.drivetrain.TRACTION?.TYPE || (/\bawd\b|\b4wd\b|quattro/.test(tags) ? 'AWD' : /\bfwd\b/.test(tags) ? 'FWD' : 'RWD')).toUpperCase();
  const known = data.drivetrain.TRACTION?.TYPE ? 'physics files' : /\b(awd|4wd|fwd|rwd)\b|quattro/.test(tags) ? 'car card' : 'guess';
  s.drive = /AWD|4WD/.test(T) ? 'AWD' : T === 'FWD' ? 'FF' : s.front && s.front < 41 && /porsche|ruf/i.test(s.maker + s.name) ? 'RR' : s.front && s.front < 47 ? 'MR' : 'FR'; s.from.drive = known;
  if (T.startsWith('AWD') && +data.drivetrain.AWD?.FRONT_SHARE) s.share = Math.round(+data.drivetrain.AWD.FRONT_SHARE);
  s.category = /\brace\b|racing|gt3|gt4|gte|gt2|lmp|prototype|formula|dtm/.test(tags) ? 'racing' : /drift|tuned|tuning/.test(tags) ? 'tuning' : 'normal';
  s.turbo = /turbo/.test(tags) || Object.keys(data.engine).some(k => /^TURBO_/.test(k));
  s.tyres = data.tyres; s.lods = data.lods;
  return s;
}

// ------------------------------------------------------------------ reading a car folder
// folder: Map of lower-case path -> async () => Uint8Array, with .name and .bytes(path)
async function load(folder, say = () => {}) {
  say('Reading the car card and physics');
  const spec = await readSpecs(folder), kn5s = [...folder.keys()].filter(p => /^[^/]+\.kn5$/.test(p) && !/^collider/.test(p));
  if (!kn5s.length) throw Error('There is no .kn5 car model in this folder. Drop the car\'s own folder: the one that holds "ui", "skins" and a .kn5 file.');
  const L = Object.keys(spec.lods).filter(k => /^LOD_\d/.test(k)).sort((a, b) => a.slice(4) - b.slice(4)).map(k => (spec.lods[k].FILE || '').toLowerCase()).filter(f => kn5s.includes(f));
  const list = L.length ? L : kn5s.sort((a, b) => folder.bytes(b) - folder.bytes(a));
  say('Reading the 3D model'); const lods = [];
  for (const [i, f] of list.slice(0, 5).entries()) {
    try { const k = readKn5(await folder.get(f)()); k.file = f; k.tris = k.meshes.reduce((a, m) => a + (m.show ? m.idx.length / 3 : 0), 0); if (!i || k.tris && k.tris < lods.at(-1).tris) lods.push(k); }
    catch (e) { if (!i) throw Error(e.message === 'ENCRYPTED' ? 'This model is encrypted by its author, so it cannot be converted. That is the author\'s choice to protect their work. Try a car without encryption.' : e.message); }
  }
  const car = { folder, spec, lods, main: lods[0], notes: [] };
  measure(car); if (!spec.donor) spec.donor = pickDonor(spec);
  if (spec.packed) car.notes.push('The physics are packed in data.acd, so gear ratios come from the donor car. To carry them over: in Content Manager open the car, choose "Unpack data", then drop the folder again.');
  say('Looking at the paints'); await skins(car); classify(car); findLamps(car);
  return car;
}

// ------------------------------------------------------------------ wheels, scale, axes
const CORNER = /^(WHEEL|TYRE|TIRE|RIM|RIM_BLUR|HUB|SUSP|DISC|BRAKE|CALIPER)_?(LF|RF|LR|RR)(?![a-z])/i;
const cornerOf = p => { for (const n of p) { const m = n.match(CORNER); if (m) return m; } return null; };
const at = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const TYRE = /tyre|tire|tread|sidewall|gomma|pneu/i, BLUR = /blur/i;
const box = () => ({ lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }), grow = (b, p) => { for (let k = 0; k < 3; k++) { if (p[k] < b.lo[k]) b.lo[k] = p[k]; if (p[k] > b.hi[k]) b.hi[k] = p[k]; } };
function measure(car) {
  const k = car.main, hub = {}, parts = {};
  for (const m of k.meshes) { const c = cornerOf(m.path); m.corner = c && c[2].toUpperCase(); m.kind = c && c[1].toUpperCase(); m.matName = k.materials[m.mat]?.name || ''; }
  for (const n of k.nodes) { const m = n.name.match(/^WHEEL_(LF|RF|LR|RR)$/i); if (m) hub[m[1].toUpperCase()] = [n.m[12], n.m[13], n.m[14]]; }
  for (const m of k.meshes) if (m.corner && !BLUR.test(m.path.join('/')) && /WHEEL|TYRE|TIRE|RIM/.test(m.kind)) (parts[m.corner] ??= []).push(m);
  for (const c of ['LF', 'RF', 'LR', 'RR']) if (!hub[c]) { if (!parts[c]) throw Error('The four wheels could not be found in this model (parts named WHEEL_LF, WHEEL_RF, WHEEL_LR and WHEEL_RR). Is it a car?');
    const b = box(); for (const m of parts[c]) for (let i = 0; i < m.pos.length; i += 3) grow(b, at(m.m, m.pos[i], m.pos[i + 1], m.pos[i + 2])); hub[c] = b.lo.map((v, i) => (v + b.hi[i]) / 2); }
  const front = (hub.LF[2] + hub.RF[2]) / 2, rear = (hub.LR[2] + hub.RR[2]) / 2, turn = front < rear, left = (hub.LF[0] + hub.LR[0] - hub.RF[0] - hub.RR[0]) * (turn ? -1 : 1);
  const sz = turn ? -1 : 1, sx = left > 0 ? sz : -sz; // glTF: forward +z, left +x
  car.flip = sx * sz < 0;
  const wheel = c => { // tyre and rim size from the model
    const r = { R: 0, rim: 0, w: 0 }, all = parts[c] || [], ty = all.filter(m => TYRE.test(m.matName + m.name + m.kind)), rest = all.filter(m => !ty.includes(m)), h = hub[c];
    const span = ms => { let R = 0, a = 1e9, b = -1e9; for (const m of ms) for (let i = 0; i < m.pos.length; i += 3) { const p = at(m.m, m.pos[i], m.pos[i + 1], m.pos[i + 2]); R = Math.max(R, Math.hypot(p[1] - h[1], p[2] - h[2])); a = Math.min(a, p[0]); b = Math.max(b, p[0]); } return [R, b - a]; };
    [r.R, r.w] = span(ty.length ? ty : all); r.rim = rest.length && ty.length ? span(rest)[0] : r.R * .7; if (!(r.R > .1 && r.R < .8)) r.R = .32; return r;
  };
  const F = wheel('LF'), B = wheel('LR'), T = car.spec.tyres, size = (g, sec) => {
    const t = T[sec] || {}, w = (+t.WIDTH || g.w) * 1000, R = +t.RADIUS || g.R, rim = +t.RIM_RADIUS || g.rim;
    const W = clamp(Math.round(w / 5) * 5, 125, 395), inch = clamp(Math.round((rim - .012) * 2 / .0254), 10, 22), asp = clamp(Math.round((R - inch * .0127) / (W / 1000) * 20) * 5, 20, 85); return `${W}/${asp}R${inch}`;
  };
  const ground = (hub.LF[1] + hub.RF[1]) / 4 + (hub.LR[1] + hub.RR[1]) / 4 - (F.R + B.R) / 2, cx = (hub.LF[0] + hub.RF[0] + hub.LR[0] + hub.RR[0]) / 4, cz = (front + rear) / 2;
  car.place = p => [(p[0] - cx) * sx, p[1] - ground, (p[2] - cz) * sz]; car.sx = sx; car.sz = sz; car.hub = Object.fromEntries(Object.entries(hub).map(([c, p]) => [c, car.place(p)])); car.wheels = { F, B };
  const s = car.spec; s.front_tyre = size(F, 'FRONT'); s.rear_tyre = size(B, 'REAR');
  // triangles that face away from their normals: the file is wound the other way
  let ok = 0, bad = 0; for (const m of k.meshes) for (let i = 0; i < m.idx.length; i += 3 * Math.max(1, m.idx.length / 900 | 0)) {
    const q = [0, 1, 2].map(j => m.idx[i + j] * 3), P = m.pos, e = [0, 1, 2].map(j => P[q[1] + j] - P[q[0] + j]), f = [0, 1, 2].map(j => P[q[2] + j] - P[q[0] + j]), d = (e[1] * f[2] - e[2] * f[1]) * m.nrm[q[0]] + (e[2] * f[0] - e[0] * f[2]) * m.nrm[q[0] + 1] + (e[0] * f[1] - e[1] * f[0]) * m.nrm[q[0] + 2]; d >= 0 ? ok++ : bad++; }
  car.wound = bad > ok;
  const b = box(); for (const m of k.meshes) if (m.show && !m.corner) for (let i = 0; i < m.pos.length; i += 3) grow(b, car.place(at(m.m, m.pos[i], m.pos[i + 1], m.pos[i + 2])));
  car.box = b; const mm = v => Math.round(v * 1000);
  Object.assign(s, { length: mm(b.hi[2] - b.lo[2]), width: mm(b.hi[0] - b.lo[0]), height: mm(b.hi[1]), wheelbase: mm(Math.abs(front - rear)), track_f: mm(Math.abs(hub.LF[0] - hub.RF[0])), track_r: mm(Math.abs(hub.LR[0] - hub.RR[0])) });
}

// ------------------------------------------------------------------ skins and paints
const texName = s => (s || '').toLowerCase().split(/[\\/]/).pop();
async function flat(car, d) { // the colour of a one-colour texture, 0..255, else null
  if (!d || d.length < 60) return null; let im; try { im = Tex.shrink(await Tex.decode(d), 64); } catch { return null; }
  const lo = [255, 255, 255], hi = [0, 0, 0], sum = [0, 0, 0], n = im.w * im.h; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const v = im.rgba[i * 4 + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; sum[c] += v; }
  return hi.every((v, c) => v - lo[c] <= 24) ? sum.map(v => v / n) : null; // (metal flake averages out)
}
async function skins(car) {
  car.skins = []; const by = new Map();
  for (const p of car.folder.keys()) { const m = p.match(/^skins\/([^/]+)\/([^/]+)$/); if (m) { if (!by.has(m[1])) by.set(m[1], new Map()); by.get(m[1]).set(m[2], p); } }
  for (const [id, files] of by) { const u = files.get('ui_skin.json'), j = u && looseJSON(await car.folder.get(u)()); car.skins.push({ id, files, name: String(j?.skinname || id.replace(/^\d+_/, '').replace(/_/g, ' ')).trim() }); }
  car.skins.sort((a, b) => a.id < b.id ? -1 : 1); car.skin = car.skins[0]?.id || '';
}
const skinOf = car => car.skins.find(s => s.id === car.skin);
async function texture(car, k, name, skin = skinOf(car)) { name = texName(name); const p = skin?.files.get(name); return p ? car.folder.get(p)() : k.textures.get(name) || car.main.textures.get(name); }

// ------------------------------------------------------------------ what each material is
const ROLES = { paint: 'Car paint', gloss: 'Other gloss', glass: 'Glass', chrome: 'Chrome, metal', brake: 'Tail / brake lamp', lamp: 'Headlamp lens', trim: 'Plain', hide: 'Leave out' };
function classify(car) {
  const area = new Map(), used = new Map();
  for (const k of car.lods) for (const m of k.meshes) if (m.show && !cornerOf(m.path)) { const mt = k.materials[m.mat]; if (!mt) continue; area.set(mt.name, (area.get(mt.name) || 0) + (k === car.main ? m.idx.length / 3 : 0)); if (!used.has(mt.name)) used.set(mt.name, { mt, meshes: '' }); used.get(mt.name).meshes += ' ' + m.path.slice(-2).join(' '); }
  car.mats = [...used].map(([name, { mt, meshes }]) => {
    const n = name.toLowerCase(), sh = mt.shader.toLowerCase(), all = n + meshes.toLowerCase(), inside = /\bint_|^int|interior|cockpit|dash|gauge|seat|steer|leather|carpet|belt/.test(n); let r = 'trim';
    if (/windscreen/.test(sh) && mt.blend || /glass|vetr|window|windscreen|windshield/.test(n) && !/plexi_int/.test(n)) r = 'glass';
    if (!inside && /light|lamp|lens|faro|fanal|optic|phare|\bled|stop/.test(n)) r = /rear|tail|brake|stop|post|retro|\bred\b|_r\b/.test(n) ? 'brake' : /front|head|xenon|ant\b/.test(n) ? 'lamp' : r;
    if (r === 'trim' && /chrome|cromo|mirror(?!.*(paint|body))/.test(n)) r = 'chrome';
    if (r === 'trim' && !inside && !mt.blend && (/car_?paint|carpaint|paint|livery|vernice|carross|bodywork|skin/.test(n) || /^(ext_)?body\b/.test(n))) r = 'paint';
    if (r !== 'glass' && /damage_glass|broken|crack/.test(all)) r = 'hide';
    return { name, role: r, tris: area.get(name), mt, inside };
  }).sort((a, b) => b.tris - a.tris);
  const damage = car.mats.filter(m => !m.inside && !m.mt.blend && !m.mt.test && /damage|multimap/i.test(m.mt.shader));
  if (!car.mats.some(m => m.role === 'paint') && damage.length) damage[0].role = 'paint';
  const paint = car.mats.filter(m => m.role === 'paint'), p0 = paint.find(m => m.mt.props.useDetail > 0) || paint[0];
  if (p0) for (const m of paint) if (m !== p0 && (m.mt.props.useDetail > 0) && texName(m.mt.tex.txDetail) !== texName(p0.mt.tex.txDetail)) m.role = 'gloss'; // painted in a colour of its own
}
async function paints(car) { // -> [[name, [r, g, b]]]: the skins' colours, or white where the skin is a livery
  const p0 = car.mats.find(m => m.role === 'paint' && m.mt.props.useDetail > 0) || car.mats.find(m => m.role === 'paint'); if (!p0) return [];
  const det = p0.mt.props.useDetail > 0 && texName(p0.mt.tex.txDetail), dif = car.mats.filter(m => m.role === 'paint').map(m => texName(m.mt.tex.txDiffuse));
  const colour = async s => { const c = det && await flat(car, await texture(car, car.main, det, s)); return c ? c.map(v => Math.round(clamp(v * 2, 0, 255))) : [255, 255, 255]; };
  const cur = skinOf(car), livery = car.skins.some(s => dif.some(d => s.files.has(d)));
  car.livery = livery; if (livery || !cur || !det) return [[cur?.name || 'Original', await colour(cur)]];
  const out = [], seen = new Set(); for (const s of [cur, ...car.skins.filter(s => s !== cur)]) { const c = await colour(s); if (!seen.has(c + '') && out.length < 64) seen.add(c + ''), out.push([s.name, c]); } return out;
}

// ------------------------------------------------------------------ lamps
function findLamps(car) {
  const find = (re, sign) => { const pts = [[], []]; let w = [0, 0];
    for (const m of car.main.meshes) { if (!m.show || m.corner) continue; const n = (m.matName + ' ' + m.path.slice(-2).join(' ')).toLowerCase(); if (!re.test(n) || /\bint_|interior|cockpit|dash|gauge|button|brake_?(disc|disk|pad|pedal|cal)/.test(n)) continue;
      for (let i = 0; i < m.pos.length; i += 3) { const p = car.place(at(m.m, m.pos[i], m.pos[i + 1], m.pos[i + 2])); if (p[2] * sign > car.box.hi[2] * .45 && Math.abs(p[0]) > .25) pts[p[0] > 0 ? 0 : 1].push(p); } }
    const s = pts[0].length ? pts[0] : pts[1].map(p => [-p[0], p[1], p[2]]); if (s.length < 3) return null; const c = [0, 1].map(k => s.reduce((a, p) => a + p[k], 0) / s.length); return c; };
  const b = car.box, H = b.hi[1], W = b.hi[0] - b.lo[0];
  const h = find(/head|light|lamp|lens|faro|optic|phare|xenon/, 1), t = find(/tail|rear|light|lamp|lens|stop|brake|fanal/, -1);
  car.lampsFound = [!!h, !!t]; const r = v => Math.round(v * 100) / 100;
  car.lamps = { hx: r(h ? h[0] : W * .37), hy: r(h ? h[1] : H * .5), tx: r(t ? t[0] : W * .37), ty: r(t ? t[1] : H * .6) };
}
function lampPoints(car) { // set on the body's surface at the front and the back
  const surf = (x, y, s) => { let z = 0; for (const m of car.main.meshes) if (m.show && !m.corner) for (let i = 0; i < m.pos.length; i += 3) { const p = car.place(at(m.m, m.pos[i], m.pos[i + 1], m.pos[i + 2])); if (Math.abs(Math.abs(p[0]) - x) < .12 && Math.abs(p[1] - y) < .09 && p[2] * s > z) z = p[2] * s; } return s * (z || (s > 0 ? car.box.hi[2] : -car.box.lo[2])); };
  const L = car.lamps; return { head: [L.hx, L.hy, surf(L.hx, L.hy, 1)], tail: [L.tx, L.ty, surf(L.tx, L.ty, -1)] };
}

// ------------------------------------------------------------------ geometry and .glb
const DROP = /damage_glass|glass_?damage|_blur|blur_|flare|cinture_on|belt_on|shadow|collider/i;
function gather(car, k, opt, main) { // material index -> merged geometry, in the glTF frame
  const hasLR = k.meshes.some(m => /cockpit_lr/i.test(m.path.join('/'))), groups = new Map(), flip = car.flip !== car.wound;
  const roles = Object.fromEntries(car.mats.map(m => [m.name, m.role]));
  for (const m of k.meshes) {
    const path = m.path.join('/'), mt = k.materials[m.mat]; if (!m.show || !mt || cornerOf(m.path) || DROP.test(path) || roles[mt.name] === 'hide') continue;
    if (/cockpit_hr|steer_hr/i.test(path) && (opt.interior === 'none' || opt.interior === 'simple' && hasLR)) continue;
    if (/cockpit_lr|steer_lr/i.test(path) && (opt.interior === 'none' || opt.interior === 'full' && k.meshes.some(x => /cockpit_hr/i.test(x.path.join('/'))))) continue;
    if (!groups.has(mt.name)) groups.set(mt.name, { mt, list: [] }); groups.get(mt.name).list.push(m);
  }
  return [...groups.values()].map(g => merge(g.mt, g.list, m => (x, y, z) => car.place(at(m.m, x, y, z)), car, flip));
}
function merge(mt, list, tf, car, flip) {
  let nv = 0, ni = 0; for (const m of list) nv += m.pos.length / 3, ni += m.idx.length;
  const g = { mt, pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), idx: new Uint32Array(ni) }; let a = 0, b = 0;
  for (const m of list) {
    const f = tf(m), M = m.m, c = [M[5] * M[10] - M[6] * M[9], M[6] * M[8] - M[4] * M[10], M[4] * M[9] - M[5] * M[8], M[2] * M[9] - M[1] * M[10], M[0] * M[10] - M[2] * M[8], M[1] * M[8] - M[0] * M[9], M[1] * M[6] - M[2] * M[5], M[2] * M[4] - M[0] * M[6], M[0] * M[5] - M[1] * M[4]]; // cofactors: normals
    const det = M[0] * c[0] + M[1] * c[1] + M[2] * c[2], ds = det < 0 ? -1 : 1;
    for (let i = 0; i < m.pos.length; i += 3) {
      const p = f(m.pos[i], m.pos[i + 1], m.pos[i + 2]), x = m.nrm[i], y = m.nrm[i + 1], z = m.nrm[i + 2]; for (let k = 0; k < 3; k++) g.pos[a * 3 + i + k] = Number.isFinite(p[k]) ? p[k] : 0;
      const n = [(c[0] * x + c[3] * y + c[6] * z) * ds * car.sx, (c[1] * x + c[4] * y + c[7] * z) * ds, (c[2] * x + c[5] * y + c[8] * z) * ds * car.sz], l = Math.hypot(...n); for (let k = 0; k < 3; k++) g.nrm[a * 3 + i + k] = l > 0 ? n[k] / l : k === 1 ? 1 : 0;
    }
    for (let i = 0; i < m.uv.length; i++) g.uv[a * 2 + i] = Number.isFinite(m.uv[i]) ? m.uv[i] : 0;
    const fl = flip !== det < 0; for (let i = 0; i < m.idx.length; i += 3) { g.idx[b + i] = a + m.idx[i]; g.idx[b + i + 1] = a + m.idx[i + (fl ? 2 : 1)]; g.idx[b + i + 2] = a + m.idx[i + (fl ? 1 : 2)]; }
    a += m.pos.length / 3; b += m.idx.length;
  }
  return g;
}
function gatherRim(car) { // 1 unit = the rim's radius, axle along x, outer face on x = 0 facing +x
  const h = car.hub.LF, ms = car.main.meshes.filter(m => m.corner === 'LF' && m.show && /^(WHEEL|RIM|DISC|BRAKE)$/.test(m.kind) && !BLUR.test(m.path.join('/')) && !TYRE.test(m.matName + m.name) && !/calip|pinz/i.test(m.matName + m.name));
  if (!ms.length) return null; let R = 0, face = -1e9;
  const P = m => (x, y, z) => { const p = car.place(at(m.m, x, y, z)); return [p[0] - h[0], p[1] - h[1], p[2] - h[2]]; };
  for (const m of ms) { const f = P(m); for (let i = 0; i < m.pos.length; i += 3) { const p = f(m.pos[i], m.pos[i + 1], m.pos[i + 2]), r = Math.hypot(p[1], p[2]); if (r > R) R = r; if (p[0] > face) face = p[0]; } }
  if (R < .08) return null;
  const by = new Map(); for (const m of ms) { const mt = car.main.materials[m.mat]; if (!mt) continue; if (!by.has(mt.name)) by.set(mt.name, { mt, list: [] }); by.get(mt.name).list.push(m); }
  return [...by.values()].map(g => merge(g.mt, g.list, m => { const f = P(m); return (x, y, z) => { const p = f(x, y, z); return [(p[0] - face) / R, p[1] / R, p[2] / R]; }; }, car, car.flip !== car.wound));
}
async function finishMaterials(car, opt, sets, say) { // -> looks by "kn5|material": game name, colour, alpha, picture
  const looks = new Map(), pics = new Map(); let id = 0;
  const jobs = []; for (const { k, groups, rim } of sets) for (const g of groups) { const key = g.mt.name + (rim ? '|rim' : ''); if (!looks.has(key)) { looks.set(key, null); jobs.push([key, k, g.mt, rim]); } g.key = key; }
  for (const [j, [key, k, mt, rim]] of jobs.entries()) {
    say(`Converting textures (${j + 1} of ${jobs.length})`, j / jobs.length); await new Promise(r => setTimeout(r));
    const role = rim ? (/disc|disk|brake/i.test(mt.name) ? 'trim' : /chrome|metal|alu/i.test(mt.name) ? 'chrome' : 'gloss') : car.mats.find(m => m.name === mt.name)?.role || 'trim';
    // The game picks the look by words in the name, so the original name is left out: only the word wanted is there.
    const L = { role, name: `${{ paint: 'paint', gloss: 'gloss', glass: 'glass', chrome: 'chrome', brake: 'brake', lamp: 'glass_lens', trim: 'trim' }[role] || 'trim'}_${++id}`, color: [1, 1, 1], alpha: 1, mode: 'OPAQUE', pic: null };
    const see = mt.blend || role === 'glass', keep = see || mt.test, tn = texName(mt.tex.txDiffuse), pk = tn + (keep ? '|a' : '');
    if (tn && !pics.has(pk)) { let im = null; const d = await texture(car, k, tn); try { if (d && d.length > 60) im = Tex.shrink(await Tex.decode(d), opt.tex); } catch (e) { car.warn.push(`Texture ${tn} could not be read (${e.message}); that part is plain grey.`); }
      if (im) { let min = 255; if (keep) for (let i = 3; i < im.rgba.length; i += 4) if (im.rgba[i] < min) min = im.rgba[i]; pics.set(pk, { name: tn.replace(/\.\w+$/, ''), im, see: min < 250, png: Tex.encodePNG(im, keep && min < 250) }); } else pics.set(pk, null); }
    L.pic = tn && pics.get(pk) || null;
    if (!L.pic) L.color = role === 'glass' ? [.02, .03, .03] : [.2, .2, .2];
    if (mt.props.useDetail > 0 && role !== 'paint') { const c = await flat(car, await texture(car, k, mt.tex.txDetail)); if (c) L.color = c.map(v => lin(Math.min(1, v * 2 / 255))); }
    if (mt.test && !see) L.mode = 'MASK'; else if (see) { L.mode = 'BLEND'; if (!L.pic?.see) L.alpha = role === 'glass' ? .35 : clamp(mt.props.ksAlphaRef > 0 ? mt.props.ksAlphaRef : .5, .1, 1); }
    looks.set(key, L);
  }
  return looks;
}
function glb(levels, looks) {
  const parts = [], views = [], acc = [], mats = [], matId = new Map(), images = [], texId = new Map(), nodes = [], meshes = []; let off = 0;
  const view = (a, target) => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); parts.push([off, u]); views.push({ buffer: 0, byteOffset: off, byteLength: u.length, ...(target && { target }) }); off += u.length + 3 & ~3; return views.length - 1; };
  for (const [name, groups] of levels) {
    const prims = groups.filter(g => g.idx.length).map(g => {
      const L = looks.get(g.key); if (!matId.has(L)) {
        const pbr = { baseColorFactor: [...L.color, L.alpha], metallicFactor: 0, roughnessFactor: .7 };
        if (L.pic) { if (!texId.has(L.pic)) { images.push({ name: L.pic.name, mimeType: 'image/png', bufferView: view(L.pic.png) }); texId.set(L.pic, images.length - 1); } pbr.baseColorTexture = { index: texId.get(L.pic) }; }
        matId.set(L, mats.push({ name: L.name, pbrMetallicRoughness: pbr, alphaMode: L.mode, ...(L.mode === 'MASK' && { alphaCutoff: .5 }), doubleSided: L.mode !== 'OPAQUE' }) - 1); }
      const b = box(); for (let i = 0; i < g.pos.length; i += 3) grow(b, g.pos.subarray(i, i + 3));
      const A = (arr, type, n, target, x) => acc.push({ bufferView: view(arr, target), componentType: arr instanceof Uint32Array ? 5125 : 5126, count: arr.length / n, type, ...x }) - 1;
      return { attributes: { POSITION: A(g.pos, 'VEC3', 3, 34962, { min: b.lo, max: b.hi }), NORMAL: A(g.nrm, 'VEC3', 3, 34962), TEXCOORD_0: A(g.uv, 'VEC2', 2, 34962) }, indices: A(g.idx, 'SCALAR', 1, 34963), material: matId.get(L) };
    });
    if (prims.length) { meshes.push({ name, primitives: prims }); nodes.push({ name, mesh: meshes.length - 1 }); }
  }
  const doc = { asset: { version: '2.0', generator: 'AC to GT4R' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, materials: mats, accessors: acc, bufferViews: views, buffers: [{ byteLength: off }] };
  if (images.length) Object.assign(doc, { images, textures: images.map((_, i) => ({ source: i, sampler: 0 })), samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }] });
  let j = new TextEncoder().encode(JSON.stringify(doc)); const jl = j.length + 3 & ~3, out = new Uint8Array(28 + jl + off), v = new DataView(out.buffer);
  out.fill(32, 20 + j.length, 20 + jl); out.set(j, 20); [[0, 0x46546c67], [4, 2], [8, out.length], [12, jl], [16, 0x4e4f534a], [20 + jl, off], [24 + jl, 0x4e4942]].forEach(([o, x]) => v.setUint32(o, x, true)); for (const [o, u] of parts) out.set(u, 28 + jl + o); return out;
}

// ------------------------------------------------------------------ the whole conversion
const tris = gs => gs.reduce((a, g) => a + g.idx.length / 3, 0);
async function build(car, opt = {}, say = () => {}) {
  opt = { tex: 1024, interior: 'simple', lods: true, ...opt }; car.warn = [];
  say('Placing the body'); const sets = [{ k: car.main, groups: gather(car, car.main, opt, true) }];
  if (!tris(sets[0].groups)) throw Error('No visible body parts were found in this model.');
  if (opt.lods) { // Assetto Corsa's own simpler models for the middle and far distance
    const t0 = tris(sets[0].groups), rest = car.lods.slice(1).map(k => ({ k, groups: gather(car, k, { ...opt, interior: 'simple' }) })).map(s => ({ ...s, n: tris(s.groups) })).filter(s => s.n > 300 && s.n < t0 * .75);
    const mid = rest.find(s => s.n <= 30000) || rest[0], far = rest.filter(s => s !== mid && mid && s.n < mid.n && s.n < 12000)[0]; if (mid) sets.push(mid); if (far) sets.push(far);
  }
  const rim = gatherRim(car), all = rim ? [...sets, { k: car.main, groups: rim, rim: true }] : sets;
  const looks = await finishMaterials(car, opt, all, say); const colours = await paints(car);
  say('Writing the model');
  const r = { sets, rim, looks, paints: colours, lamps: lampPoints(car), tris: sets.map(s => Math.round(tris(s.groups))), body: glb(sets.map((s, i) => ['LOD ' + i, s.groups]), looks), rimGlb: rim && glb([['rim', rim]], looks) };
  r.bodyMB = r.body.length / 1048576; if (r.tris[0] > 250000) car.warn.push(`This is a very detailed model (${r.tris[0].toLocaleString('en')} triangles). It may run slowly with many of them on track.`);
  return r;
}
const slug = s => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const plain = s => String(s).normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/[;#=\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
function carIni(car, res, label, wheel, pics) {
  const s = car.spec, L = [], add = (t, rows) => { rows = rows.filter(r => r[1] != null && r[1] !== '' && r[1] !== 0); if (rows.length) L.push(`[${t}]`, ...rows.map(r => `${r[0]} = ${r[1]}`), ''); };
  const maker = MAKERS.find(m => slug(m) === slug(s.maker || '')) || plain(s.maker || ''), yn = b => b ? 'yes' : 'no', f2 = v => v.toFixed(3);
  add('car', [['label', label], ['name', plain(s.name) || label], ['maker', maker], ['year', s.year], ['price', s.price], ['category', s.category], ['donor', s.donor], ['fit_body', 'no']]);
  add('body', [['weight_kg', s.weight], ['front_weight_pct', s.front], ['length_mm', s.length], ['width_mm', s.width], ['height_mm', s.height], ['wheelbase_mm', s.wheelbase], ['front_track_mm', s.track_f], ['rear_track_mm', s.track_r]]);
  const peak = s.curve ? Math.max(...s.curve.map(p => p[0] * p[1])) / 7023.5 : 0, cv = s.curve?.map(p => `${p[0]}:${Math.round(p[1] * (s.power && peak ? s.power / peak : 1))}`).join(' ');
  add('powertrain', [cv ? ['curve', cv] : ['power_ps', s.power], ['max_rpm', s.rev && clamp(s.rev, 1000, 25500)], ['aspiration', s.turbo ? 'Turbo' : '']]);
  add('drivetrain', [['drive', s.drive], ['front_torque_pct', s.drive === 'AWD' ? s.share : ''], ['gears', s.gears], ['final_drive', s.gears ? s.final : '']]);
  add('tires', [['front', s.front_tyre], ['rear', s.rear_tyre]]);
  add('model', [['file', `models/${label}.glb`], ['wheel', wheel]]);
  if ([...res.looks.values()].some(l => l.role === 'gloss')) add('material.gloss', [['specular', 1], ['shininess', 8], ['reflection', .4]]);
  const pair = (p, z, look) => [1, -1].map(m => { const q = [p[0] * m, p[1], p[2]].map(f2).join(' '), t = [p[0] * m, p[1], p[2] + z * .05].map(f2).join(' '); return `${q} faces 0 0 ${z} test ${t} ${look}`; }).join(', ');
  add('lamps', [['head', pair(res.lamps.head, 1, 'color 1 0.96 0.88 power 16 scale 0.8')], ['tail', pair(res.lamps.tail, -1, 'color 1 0.03 0.01 power 4 scale 0.55')], ['brake', pair(res.lamps.tail, -1, 'color 1 0.02 0.01 power 4 scale 0.7 fade 1')]]);
  const seen = {}; add('paints', res.paints.map(([n, c], i) => { n = plain(n) || `Paint ${i + 1}`; if (seen[n.toLowerCase()]) n += ' ' + (i + 1); seen[n.toLowerCase()] = 1; return [n, hex(c)]; }));
  add('dealer', [['for_sale', yn(true)], ['picture', pics?.picture && `images/${label}.png`], ['thumb', pics?.thumb && `images/${label}_thumb.png`]]);
  return L.join('\n');
}
function pack(car, res, pics) { // -> { name, zip, files }
  const enc = s => new TextEncoder().encode(s), s = car.spec, label = (/^\d/.test(slug(s.name)) ? 'c' : '') + (slug(s.name).slice(0, 26) || 'my_car'), rim = res.rimGlb && label.slice(0, 27) + '_rim', store = d => [d, { level: 0 }];
  const who = plain(s.author || 'unknown'), title = plain(s.name) || label, mod = (n, d) => enc(`[mod]\nname = ${n}\nversion = 1.0\nauthor = ${who} (original Assetto Corsa mod)\ndescription = ${d}\n`), files = {};
  files[`${label}/mod.ini`] = mod(title, 'Converted from an Assetto Corsa car mod.'); files[`${label}/cars/${label}.ini`] = enc(carIni(car, res, label, rim, pics)); files[`${label}/models/${label}.glb`] = store(res.body);
  if (pics?.picture) files[`${label}/images/${label}.png`] = store(pics.picture); if (pics?.thumb) files[`${label}/images/${label}_thumb.png`] = store(pics.thumb);
  if (rim) { files[`${label}_wheels/mod.ini`] = mod(title + ' wheels', 'The wheels of this car. Keep it switched on with the car.'); files[`${label}_wheels/wheels/${rim}.ini`] = enc(`[wheel]\nlabel = ${rim}\nmodel = models/${rim}.glb\nfor_sale = no\n`); files[`${label}_wheels/models/${rim}.glb`] = store(res.rimGlb); }
  files[`${label}/README.txt`] = enc(`${title} for GT4 Revisited\r\n\r\nConverted from an Assetto Corsa mod by: ${who}\r\nBase car on your own Gran Turismo 4 disc: ${s.donor}\r\n\r\nInstall: in GT4 Revisited open Settings > Mods and add this ZIP. Keep both mods on (the car and its wheels).\r\n\r\nThe model belongs to its original author. For personal use; ask the author before you share it.\r\n`);
  return { label, name: label + '_GT4R.zip', files, zip: root.fflate.zipSync(files, { level: 6 }) };
}
root.Core = { ini, looseJSON, plain, slug, texName, box, grow, at, num, lin, load, build, pack, paints, carIni, readKn5, lampPoints, pickDonor, DONORS, MAKERS, ROLES, hex };
})(typeof window === 'undefined' ? globalThis : window);
