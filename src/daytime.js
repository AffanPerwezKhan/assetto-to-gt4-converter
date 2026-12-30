// The time of day of a converted track: its light, its fog and a sky of its own. Day is the game's Autumn Ring, from the player's disc;
// evening and night are made here from nothing of a disc. The fields are those the game's own notes name (docs/formats/course.md, "Env0").
(root => {
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }, ease = t => t * t * (3 - 2 * t);
const noise = (x, y, wrap, s) => { const a = Math.floor(x), b = Math.floor(y), u = ease(x - a), v = ease(y - b), m = k => ((k % wrap) + wrap) % wrap; return (hash(m(a), b, s) * (1 - u) + hash(m(a + 1), b, s) * u) * (1 - v) + (hash(m(a), b + 1, s) * (1 - u) + hash(m(a + 1), b + 1, s) * u) * v; };
const ramp = (list, t) => { let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++; const [a, p] = list[i], [b, q] = list[i + 1], k = clamp((t - a) / (b - a), 0, 1); return p.map((v, j) => v + (q[j] - v) * k); };
const TIMES = {
  evening: { name: 'Evening', tint: [1, .85, .76], fog: [.6, .42, .34], far: 420, least: .4, sun: { rgb: [1, .62, .3], weight: .55, glare: .55, size: .035, gain: 1.6, up: 7, az: 236 },
    car: { dir: [7, 236], amb: [.36, .3, .33], dif: [.98, .68, .44], spec: [.95, .68, .45], all: [0, 0, 0] }, shadow: [.45, 24, 236, .9], pool: .35, lamps: [.6, .6, .5], smoke: [.72, .58, .5], view: { top: '#3f4a78', mid: '#c98a72', low: '#f2b070' } },
  night: { name: 'Night', tint: [.48, .53, .7], fog: [.035, .045, .08], far: 260, least: .25, sun: null,
    car: { dir: [21, 128], amb: [.13, .15, .21], dif: [.24, .28, .4], spec: [.36, .4, .52], all: [.03, .03, .04] }, shadow: [.25, 48, 128, 1], pool: 1, lamps: [1, .7, .6], smoke: [.24, .26, .32], view: { top: '#070a16', mid: '#0d1326', low: '#1a2138' } },
};
const dirOf = (up, az) => { const e = up * Math.PI / 180, a = -az * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; }; // as the game turns its two angles into a direction
// By day the light is the game's own, but for a track with dust of its own: the dust is kept in the same block as the light, so both are made here.
const DAY = { fog: [.66, .74, .82], far: 140, least: .6, sun: { rgb: [1, .95, .84], weight: .6, glare: .4, size: .02, gain: 1.4, up: 46, az: 220 }, car: { dir: [46, 220], amb: [.42, .44, .48], dif: [.9, .87, .8], spec: [.9, .88, .82], all: [0, 0, 0] }, shadow: [.55, 60, 220, 1], pool: 0, lamps: [0, .6, .5], smoke: [1, 1, 1] };
// what the wheels throw up: tarmac, grass, gravel, sand, dirt, water. color, thickness, size at first (m), growth (m a second), rise (m a second), how long it stays (s), how fast it falls back
const DUST = [['#ffffff', .42, .45, 1.1, .5, .9, 0], ['#9e8c6b', .3, .4, .8, .4, .7, 0], ['#b8ad9e', .42, .45, 1, .4, .8, 0], ['#d9c299', .45, .5, 1.1, .4, .9, 0], ['#ad8f70', .45, .5, 1.1, .4, .9, 0], ['#e6f0ff', .34, .4, 1.2, .9, .8, .12]].map(([color, thick, size, grow, rise, stay, fall]) => ({ color, thick, size, grow, rise, stay, fall }));
const rgbOf = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
const LIT = { fog: [.05, .05, .085], far: 500, least: .82, sun: null, car: { dir: [68, 128], amb: [.34, .34, .38], dif: [.72, .72, .69], spec: [.8, .8, .78], all: [0, 0, 0] }, shadow: [.4, 68, 128, 1], pool: .3, lamps: [.5, .6, .5], smoke: [.72, .72, .74] }; // a night under floodlights
function env(time, dust = null, lit = false) { // the light block
  const t = lit && time === 'night' ? LIT : TIMES[time] || DAY, b = new Uint8Array(0x17D0), v = new DataView(b.buffer), f = (o, ...x) => x.forEach((q, i) => v.setFloat32(o + 4 * i, q, true)), u = (o, x) => v.setUint32(o, x >>> 0, true); b.set([69, 110, 118, 48]);
  u(0x10, 1 | 1 << 6 | 1 << 8 | (t.sun ? 1 << 10 : 0) | 1 << 11 | (TIMES[time] ? 1 << 15 : 0)); // (bit 15: the cars drive with their lamps on)
  f(0x20, 5000, 1, 0, 1, .8, 1, 2, 1); f(0x4C, 1); f(0x54, 200, t.pool); f(0x60, ...t.fog); f(0x70, t.far, t.least); u(0xB0, 400); f(0xB4, .1, 1, 1, 40, .1, .01);
  const light = dirOf(...t.car.dir); for (let i = 0; i < 4; i++) { const o = 0xD0 + 0x80 * i; f(o, ...light, 0, ...t.car.amb, 1, ...t.car.dif, 1, ...t.car.spec, 1); f(o + 0x40, 2); f(o + 0x4C, 1, 90, 1, .1, .01, 0, 0, 0, .4, 1, 1, 1, 1); }
  // the tires' smoke and the dust: tarmac, grass, gravel, sand, dirt, spray
  DUST.forEach((own, i) => { const k = { ...own, ...dust?.[i] }, c = rgbOf(k.color), o = 0x4D0 + 0x44 * i, set = !!dust?.[i]; f(o, ...c.map((v, j) => v * t.smoke[j]), k.thick, k.size, k.grow, k.rise, .5, set ? 1 / Math.max(.15, k.stay) : .8); f(o + 0x2C, k.fall, .5); u(o + 0x40, set ? 0 : 1); });
  f(0x910, .6); u(0x914, 1); u(0x918, 0x44); u(0x91C, 1); f(0x930, 10, 35, 4); f(0x950, 420, 200, 0, 0, 0, .4, 0, 0, 0, 0); f(0x980, .5, .5, .5, 0, 1, 1);
  const s = t.sun; f(0x9C0, ...(s ? [...s.rgb, s.weight, s.glare, s.size, s.gain, s.up, s.az] : [0, 0, 0, 0, 0, 0, 0, 40, 128])); u(0x9E4, 0); f(0x9E8, 16);
  f(0x9F0, 1, 1, 1, 1, .16, 1.6, .5, 1, .02, .0004, 400, 1); f(0xA60, 0, 0, 0, t.shadow[0], t.shadow[1], t.shadow[2], t.shadow[3]); f(0xA90, ...t.fog); f(0xAA0, t.far, t.least);
  f(0xAB0, 1, .55, .5, .15, .4, .1, .7, .3); for (let i = 0; i < 4; i++) f(0xAD0 + 0x50 * i, ...light, 0, ...t.car.amb, 1, ...t.car.dif, 1, ...t.car.spec, 1);
  f(0xC10, 1, 1, 1, .3); u(0xC20, 0x58); u(0xC24, 64); u(0xC28, 64); u(0xC2C, 0); f(0xC40, ...t.fog); f(0xC50, t.far, t.least); for (let i = 0; i < 8; i++) { f(0xC60 + 0x40 * i, 1, .85, .6, 1, .1, 1, .5, 0, 1, .02, .0004, 300, .08); }
  f(0xE60, 1, .9, .8, .5, .1, .05, .5, 2); f(0xEA0, 1, 0); f(0xEC0, 4, .25); f(0xEF0, ...t.car.all); u(0xF30, 0xffffffff); u(0xF34, 0xffffffff); u(0xF38, 0xffffffff); f(0x1794, ...t.lamps); f(0x17A0, 1); return b;
}
const picture = (name, w, h, see, fn) => { const rgba = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn((x + .5) / w, (y + .5) / h, x, y), d = see ? 0 : hash(x, y, 5) + hash(x, y, 9) - 1; for (let j = 0; j < 4; j++) rgba[(y * w + x) * 4 + j] = clamp(Math.round((c[j] ?? 255) + (j < 3 ? d : 0)), 0, 255); } const im = { w, h, rgba }; return { name, see, png: root.Tex.encodePNG(im, see), im, avg: [90, 90, 90], cut: null }; };
const LOW = -14; // the lowest edge of the dome, degrees
function sunset(x, y) { // x: round the horizon, the sun at .5; y: 0 straight up, 1 the lowest edge
  const up = 90 - y * (90 - LOW), side = Math.abs(x - .5) * 2, near = Math.exp(-((side / .34) ** 2)), h = clamp(up / 90, 0, 1);
  const lit = ramp([[0, [255, 172, 88]], [.07, [246, 150, 92]], [.2, [198, 124, 118]], [.42, [112, 98, 138]], [1, [48, 58, 104]]], h), away = ramp([[0, [176, 128, 128]], [.1, [146, 116, 140]], [.3, [92, 92, 138]], [1, [44, 54, 100]]], h); let c = lit.map((v, i) => away[i] + (v - away[i]) * (.25 + .75 * near));
  const r = Math.hypot(side * 180, (up - 7) * 1.3), g = Math.exp(-r / 11) * .9; c = c.map((v, i) => v + ([255, 226, 170][i] - v) * g);
  const band = clamp((up - 4) / 10, 0, 1) * clamp((58 - up) / 34, 0, 1), n = .55 * noise(x * 10, up / 5.5, 10, 2) + .3 * noise(x * 24, up / 2.6, 24, 3) + .15 * noise(x * 60, up / 1.2, 60, 4), k = ease(clamp((n - .5) / .2, 0, 1)) * band * .75, cl = [150 + 100 * near, 96 + 66 * near, 104 + 6 * near]; c = c.map((v, i) => v + (cl[i] - v) * k);
  if (up < 0) c = c.map((v, i) => v + ([128, 92, 80][i] - v) * clamp(-up / 5, 0, 1)); return c;
}
function starry(x, y, px, py) { // a third of the way round, three times
  const up = 90 - y * (90 - LOW), h = clamp(up / 90, 0, 1); let c = ramp([[0, [30, 36, 58]], [.08, [22, 28, 50]], [.3, [12, 16, 34]], [1, [6, 8, 20]]], h); const cloud = ease(clamp((.6 * noise(x * 4, up / 9, 4, 11) + .4 * noise(x * 11, up / 4, 11, 12) - .5) / .28, 0, 1)) * clamp((50 - up) / 40, 0, 1) * clamp(up / 6, 0, 1); c = c.map((v, i) => v + ([34, 40, 60][i] - v) * cloud * .7);
  const s = hash(px, py, 21); if (up > 5 && up < 80 && s > .9965) { const m = (s - .9965) / .0035, b = (30 + 190 * m ** 4) * (1 - cloud) * clamp((up - 5) / 14, 0, 1), w = hash(px, py, 22); c = c.map((v, i) => v + b * [.86 + .14 * w, .92, 1.06 - .2 * w][i]); } if (up < 0) c = c.map((v, i) => v + ([14, 18, 30][i] - v) * clamp(-up / 5, 0, 1)); return c;
}
const kept = {};
function sky(time) { // the dome (and the moon), round the camera
  if (kept[time]) return kept[time]; const R = 80, N = 36, ups = [90, 72, 54, 38, 26, 17, 10, 5, 1.5, 0, -5, LOW], turns = time === 'night' ? 3 : 1, pos = [], uv = [], idx = [], az0 = (() => { const d = dirOf(TIMES[time].sun?.up || 0, TIMES[time].sun?.az || 0); return Math.atan2(-d[0], -d[2]); })(); // (the game holds a converted track turned half round)
  ups.forEach((up, r) => { for (let i = 0; i <= N; i++) { const e = up * Math.PI / 180, a = az0 + (i / N - .5) * 2 * Math.PI; pos.push(Math.sin(a) * Math.cos(e) * R, Math.sin(e) * R, Math.cos(a) * Math.cos(e) * R); uv.push(i / N * turns, clamp((90 - up) / (90 - LOW), .002, .998)); if (r && i) { const q = r * (N + 1) + i; idx.push(q - N - 2, q - 1, q, q - N - 2, q, q - N - 1); } } });
  const make = (name, pic, mode, p, t, x) => ({ cell: name, look: { name, pic, mode, two: true }, pos: Float32Array.from(p), uv: Float32Array.from(t), sh: new Uint8Array(p.length).fill(255), idx: Uint32Array.from(x) }), list = [make('sky ' + time, picture('sky_' + time, 512, 256, false, time === 'night' ? starry : sunset), 'OPAQUE', pos, uv, idx)];
  if (time === 'night') { const d = dirOf(...TIMES.night.car.dir), c = [-d[0], d[1], -d[2]], len = Math.hypot(c[0], c[2]), r = [c[2] / len, 0, -c[0] / len], up = [-c[1] * c[0] / len, len, -c[1] * c[2] / len], p = [], at = 70, s = 5.2; for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) p.push(...[0, 1, 2].map(j => c[j] * at + r[j] * a * s + up[j] * b * s));
    list.push(make('moon', picture('sky_moon', 128, 128, true, (x, y) => { const q = Math.hypot(x - .5, y - .5) * 2, disc = clamp((.3 - q) / .02, 0, 1), m = 1 - .3 * ease(clamp((noise(x * 22, y * 22, 64, 31) - .42) / .3, 0, 1)), halo = Math.exp(-Math.max(0, q - .28) * 6.5) * .34 * clamp((1 - q) / .3, 0, 1); return [226 * m * disc + 120 * (1 - disc), 230 * m * disc + 136 * (1 - disc), 226 * m * disc + 178 * (1 - disc), 255 * Math.max(disc, halo)]; }), 'BLEND', p, [0, 0, 1, 0, 0, 1, 1, 1], [0, 2, 1, 1, 2, 3])); }
  return kept[time] = list;
}
function dustOf(b, time) { // the dust of a finished track's light block, as the editor has it; null where it is this file's own
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), t = TIMES[time] || DAY, f = o => v.getFloat32(o, true), D = DUST.map((own, i) => { const o = 0x4D0 + 0x44 * i, hex = [0, 1, 2].map(j => Math.round(clamp(f(o + 4 * j) / t.smoke[j], 0, 1) * 255).toString(16).padStart(2, '0')).join(''), r = x => Math.round(x * 100) / 100; if (v.getUint32(o + 0x40, true)) return null; return { color: '#' + hex, thick: r(f(o + 12)), size: r(f(o + 16)), grow: r(f(o + 20)), rise: r(f(o + 24)), stay: r(1 / Math.max(.1, f(o + 0x20))), fall: r(f(o + 0x2C)) }; }); return D.some(Boolean) ? D : null;
}
root.Daytime = { dustOf, TIMES, DUST,  env, sky, tint: t => TIMES[t]?.tint || null };
})(typeof window === 'undefined' ? globalThis : window);
