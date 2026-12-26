// The example: a small coupe invented for this tool, written as a real Assetto Corsa folder (.kn5, data, ui, skins).
(function (root) {
const enc = s => new TextEncoder().encode(s);
class W { constructor() { this.p = []; this.n = 0; } add(u) { this.p.push(u); this.n += u.length; return this; } u8(...v) { return this.add(new Uint8Array(v)); } u32(v) { return this.add(new Uint8Array(new Uint32Array([v]).buffer)); }
  f(...v) { return this.add(new Uint8Array(new Float32Array(v).buffer)); } s(t) { const b = enc(t); return this.u32(b.length).add(b); } out() { const o = new Uint8Array(this.n); let k = 0; for (const u of this.p) o.set(u, k), k += u.length; return o; } }
function dds(w, h, px) { const d = new Uint8Array(128 + w * h * 4), v = new DataView(d.buffer); d.set(enc('DDS ')); [[4, 124], [8, 0x100f], [12, h], [16, w], [20, w * 4], [76, 32], [80, 0x41], [88, 32], [92, 0xff0000], [96, 0xff00], [100, 0xff], [104, 0xff000000], [108, 0x1000]].forEach(([o, x]) => v.setUint32(o, x, true));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b, a = 255] = px(x, y); d.set([b, g, r, a], 128 + (y * w + x) * 4); } return d; }
const solid = (r, g, b, a) => dds(8, 8, () => [r, g, b, a]);
const T = (z, pts) => { let i = pts.findIndex(p => p[0] >= z); if (i < 0) return pts.at(-1)[1]; if (!i) return pts[0][1]; const [a, b] = [pts[i - 1], pts[i]], t = (z - a[0]) / (b[0] - a[0]), s = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * s; };
const FZ = 1.27, RZ = -1.23, R = .315;
const MATS = [['EXT_Carpaint', 'ksPerPixelMultiMap_damage_dirt', { useDetail: 1, ksAmbient: .4 }, { txDiffuse: 'body_ao.dds', txDetail: 'metal_detail.dds' }], ['EXT_Glass', 'ksWindscreen', {}, { txDiffuse: 'glass.dds' }, 1], ['EXT_Lights_Front', 'ksPerPixelReflection', {}, { txDiffuse: 'lamp.dds' }],
  ['EXT_Lights_Rear', 'ksPerPixelReflection', {}, { txDiffuse: 'tail.dds' }], ['EXT_Plastic', 'ksPerPixel', {}, { txDiffuse: 'black.dds' }], ['Tyre', 'ksTyres', {}, { txDiffuse: 'black.dds' }], ['RIM_Alloy', 'ksPerPixelReflection', {}, { txDiffuse: 'alloy.dds' }], ['Brake_disc', 'ksPerPixel', {}, { txDiffuse: 'disc.dds' }], ['INT_Dark', 'ksPerPixel', {}, { txDiffuse: 'black.dds' }]];
function mesh() { const V = [], by = new Map(); return { v(p, u) { V.push({ p, u, n: [0, 0, 0] }); return V.length - 1; }, tri(m, a, b, c) { if (!by.has(m)) by.set(m, []); const [A, B, C] = [V[a].p, V[b].p, V[c].p], e = A.map((x, i) => B[i] - x), f = A.map((x, i) => C[i] - x), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const i of [a, b, c]) for (let k = 0; k < 3; k++) V[i].n[k] += n[k]; by.get(m).push(a, b, c); }, quad(m, a, b, c, d) { this.tri(m, a, b, c); this.tri(m, a, c, d); }, V, by }; }
function body(nz, ns) {
  const g = mesh(), L = 4.12, z0 = -2.06, W = z => T(z, [[-2.06, .66], [-1.85, .8], [-1.2, .865], [0, .83], [1.2, .85], [1.8, .74], [2.06, .5]]);
  const belt = z => T(z, [[-2.06, .74], [-1.4, .83], [-.2, .78], [1, .73], [1.8, .6], [2.06, .44]]), top = z => T(z, [[-2.06, .8], [-1.72, .9], [-.5, 1.2], [-.05, 1.215], [.95, .82], [1.7, .67], [2.06, .46]]), sill = z => T(z, [[-2.06, .36], [-1.75, .2], [1.75, .16], [2.06, .24]]);
  const row = []; for (let i = 0; i <= nz; i++) { const z = z0 + L * i / nz, r = []; for (let j = 0; j <= 2 * ns; j++) { const s = j <= ns ? 1 : -1, t = 1 - Math.abs(j - ns) / ns, k = T(t, [[0, 0], [1, 1]]) * 0 + t; // 0 = sill, 1 = centre line
      const q = 1 - k, split = .5; let x, y; const w = W(z), b = belt(z), h = top(z), cab = Math.max(0, h - b - .06);
      if (q > split) { const u = (1 - q) / (1 - split); y = sill(z) + (b - sill(z)) * u; x = w * (1 - .13 * (u - .55) ** 2 * 2.2 - (u > .8 ? (u - .8) * .25 : 0)); } else { const u = 1 - q / split; const a = u * Math.PI / 2; x = w * .94 * (cab > .1 ? (1 - .3 * Math.min(1, u * 2.4)) * Math.cos(Math.max(0, (u - .42) / .58) * Math.PI / 2) : Math.cos(a)); y = cab > .1 ? b + (h - b) * (u < .42 ? u / .42 * .86 : .86 + .14 * Math.sin((u - .42) / .58 * Math.PI / 2)) : b + (h - b) * Math.sin(a); }
      for (const c of [FZ, RZ]) { const d = R + .055, dz = z - c; if (Math.abs(dz) < d) { const e = R + Math.sqrt(d * d - dz * dz); if (y < e && q > split) y = Math.max(y, Math.min(e, b - .02)); } }
      r.push(g.v([x * s, y, z], [(z - z0) / L, 1 - t])); } row.push(r); }
  for (let i = 0; i < nz; i++) for (let j = 0; j < 2 * ns; j++) { const [a, b, c, d] = [row[i][j], row[i + 1][j], row[i + 1][j + 1], row[i][j + 1]], p = [a, b, c, d].map(k => g.V[k].p), m = [0, 1, 2].map(k => p.reduce((s, q) => s + q[k], 0) / 4), h = top(m[2]), bl = belt(m[2]), cab = h - bl > .12;
      let M = 0; const f = (m[1] - bl) / (h - bl), ax = Math.abs(m[0]); if (cab && f > .06 && f < .84 && m[2] > -1.15 && m[2] < .72) M = 1; else if (m[2] > .12 && m[2] < .88 && ax < .6 && m[1] > bl + .03) M = 1; else if (m[2] < -.68 && m[2] > -1.4 && ax < .5 && m[1] > bl + .05) M = 1;
      const t = 1 - Math.abs(j + .5 - ns) / ns; if (m[2] > 1.62 && m[2] < 1.93 && t > .5 && t < .64) M = 2; if (m[2] < -1.9 && t > .3 && t < .5) M = 3; if (m[1] < .27) M = 4; g.quad(M, a, d, c, b); }
  for (const [i, s] of [[0, -1], [nz, 1]]) { const c = g.v([0, .48, z0 + L * i / nz], [.5, .5]); for (let j = 0; j < 2 * ns; j++) s > 0 ? g.tri(0, c, row[i][j], row[i][j + 1]) : g.tri(0, c, row[i][j + 1], row[i][j]); }
  const f = []; for (const x of [.8, -.8]) for (const z of [-1.9, 1.85]) f.push(g.v([x, .21, z], [0, 0])); g.quad(4, f[0], f[2], f[3], f[1]); const u = [[.7, 1.2], [-.7, 1.2], [-.7, -1.45], [.7, -1.45]].map(([x, z]) => g.v([x, .66, z], [0, 0])); g.quad(8, u[0], u[3], u[2], u[1]); return g;
}
function lathe(g, m, prof, n, side) { const r = prof.map(([x, y]) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * Math.PI; return g.v([x * side, y * Math.cos(a), y * Math.sin(a)], [i / n, y / R]); })); for (let k = 0; k + 1 < r.length; k++) for (let i = 0; i < n; i++) { const q = [r[k][i], r[k][i + 1], r[k + 1][i + 1], r[k + 1][i]]; side > 0 ? g.quad(m, ...q) : g.quad(m, ...q.reverse()); } }
function wheel(n, side) {
  const g = mesh(); lathe(g, 5, [[.085, .225], [.105, .25], [.105, .29], [.085, R], [-.085, R], [-.105, .29], [-.105, .25], [-.085, .225]], n, side);
  lathe(g, 6, [[.06, .195], [.085, .205], [.098, .226], [.085, .232], [-.085, .232]], n, side); lathe(g, 6, [[-.085, .226], [.06, .195]], n, side); lathe(g, 7, [[.0, .05], [.0, .155], [-.02, .155]], n, side); lathe(g, 6, [[.072, .001], [.07, .04], [.03, .05]], n, side);
  for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * Math.PI + (k % 2 ? .13 : -.13) * -1, c = Math.cos(a), s = Math.sin(a), P = (r, t, x) => g.v([x * side, r * c - t * s, r * s + t * c], [t * 9 + .5, r]);
    const q = [[.03, .017, .068], [.2, .011, .074]].map(([r, t, x]) => [P(r, -t, x), P(r, t, x), P(r, t * 1.2, x - .035), P(r, -t * 1.2, x - .035)]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, z = [q[0][i], q[0][j], q[1][j], q[1][i]]; side > 0 ? g.quad(6, ...z) : g.quad(6, ...z.reverse()); } }
  return g;
}
function kn5(d) { // d: detail 1, .5, .25
  const w = new W().add(enc('sc6969')).u32(5), tex = { 'body_ao.dds': dds(128, 128, (x, y) => { const v = 214 - 40 * Math.max(0, 1 - Math.min(Math.abs(x - 52), Math.abs(x - 78)) / 1.2) - (y > 122 ? 30 : 0); return [v, v, v, 0]; }), 'metal_detail.dds': solid(118, 28, 22), 'glass.dds': solid(20, 26, 28, 120), 'lamp.dds': dds(32, 32, (x, y) => (x + y) % 8 < 1 ? [170, 175, 180] : [226, 230, 232]), 'tail.dds': dds(32, 32, (x) => x % 6 < 1 ? [95, 8, 8] : [170, 14, 12]), 'black.dds': solid(26, 26, 28), 'alloy.dds': solid(188, 190, 194), 'disc.dds': solid(96, 94, 92) };
  w.u32(Object.keys(tex).length); for (const [n, b] of Object.entries(tex)) w.u32(1).s(n).u32(b.length).add(b);
  w.u32(MATS.length); for (const [n, sh, props, tx, bl] of MATS) { w.s(n).s(sh).u8(bl ? 1 : 0, 0).u32(0).u32(Object.keys(props).length); for (const [k, v] of Object.entries(props)) w.s(k).f(v).add(new Uint8Array(36)); w.u32(Object.keys(tx).length); for (const [k, v] of Object.entries(tx)) w.s(k).u32(0).s(v); }
  const dummy = (n, kids, x = 0, y = 0, z = 0) => () => { w.u32(1).s(n).u32(kids.length).u8(1).f(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1); kids.forEach(k => k()); };
  const geo = (n, g) => [...g.by].map(([m, idx]) => () => { const map = new Map(), vs = [], id = idx.map(i => { if (!map.has(i)) map.set(i, vs.push(g.V[i]) - 1); return map.get(i); }); w.u32(2).s(n + '_' + m).u32(0).u8(1, 1, 1, MATS[m][4] ? 1 : 0).u32(vs.length); for (const v of vs) { const l = Math.hypot(...v.n) || 1; w.f(...v.p, ...v.n.map(x => x / l), ...v.u, 1, 0, 0); } w.u32(id.length).add(new Uint8Array(new Uint16Array(id).buffer)).u32(m).u32(0).f(0, 0).f(0, 0, 0, 3).u8(1); });
  const wh = (c, x, z) => dummy('WHEEL_' + c, geo('GEO_' + c, wheel(Math.round(48 * d), Math.sign(x))), x, R, z);
  dummy('sample_coupe', [dummy('BODY', geo('GEO_Body', body(Math.round(110 * d), Math.round(26 * d)))), wh('LF', .74, FZ), wh('RF', -.74, FZ), wh('LR', .75, RZ), wh('RR', -.75, RZ)])(); return w.out();
}
const PAINTS = [['00_signal_red', 'Signal Red', 118, 28, 22], ['01_harbour_blue', 'Harbour Blue', 18, 52, 92], ['02_bone_white', 'Bone White', 122, 120, 112], ['03_graphite', 'Graphite', 34, 36, 40], ['04_mustard', 'Mustard', 116, 84, 14]];
function folder() {
  const f = new Map(), put = (p, b) => f.set(p, async () => b), rd = [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000], nm = [150, 178, 196, 214, 226, 224, 208, 176];
  put('sample.kn5', kn5(1)); put('sample_lod_b.kn5', kn5(.5)); put('sample_lod_c.kn5', kn5(.22));
  put('ui/ui_car.json', enc(JSON.stringify({ name: 'Sample Coupe', brand: 'Mazda', author: 'Built-in example', year: 2004, class: 'street', tags: ['rwd', 'manual'], specs: { bhp: '212bhp', torque: '226Nm', weight: '1,120kg' }, torqueCurve: rd.map((r, i) => ['' + r, '' + nm[i]]) })));
  put('data/lods.ini', enc('[LOD_0]\nFILE=sample.kn5\nIN=0\nOUT=15\n[LOD_1]\nFILE=sample_lod_b.kn5\n[LOD_2]\nFILE=sample_lod_c.kn5\n')); put('data/car.ini', enc('[BASIC]\nTOTALMASS=1195 ; with driver\n')); put('data/drivetrain.ini', enc('[TRACTION]\nTYPE=RWD\n[GEARS]\nCOUNT=6\nGEAR_R=-3.2\nGEAR_1=3.13\nGEAR_2=2.04\nGEAR_3=1.48\nGEAR_4=1.16\nGEAR_5=0.97\nGEAR_6=0.81\nFINAL=4.1\n'));
  put('data/engine.ini', enc('[ENGINE_DATA]\nLIMITER=8000\nMINIMUM=900\n')); put('data/suspensions.ini', enc('[BASIC]\nWHEELBASE=2.5\nCG_LOCATION=0.52\n')); put('data/tyres.ini', enc('[FRONT]\nWIDTH=0.215\nRADIUS=0.315\nRIM_RADIUS=0.2286\n[REAR]\nWIDTH=0.225\nRADIUS=0.315\nRIM_RADIUS=0.2286\n'));
  for (const [id, n, r, g, b] of PAINTS) { put(`skins/${id}/ui_skin.json`, enc(JSON.stringify({ skinname: n }))); put(`skins/${id}/metal_detail.dds`, solid(r, g, b)); }
  f.name = 'sample_coupe'; f.bytes = p => p === 'sample.kn5' ? 3 : p.includes('_b') ? 2 : 1; return f;
}
root.Sample = { folder, kn5, W };
})(typeof window === 'undefined' ? globalThis : window);
