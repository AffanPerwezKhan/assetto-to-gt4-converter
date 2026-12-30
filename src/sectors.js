// The lines where section times are taken ("T1 0'35.1", and how far ahead or behind): the track author's own where the track marks them, or as set here.
(root => {
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), KEEP = 60; // (metres free before and after the finish line, and between two lines)
const tidy = (l, lap) => { const out = []; for (const d of l.filter(d => Number.isFinite(d) && d >= KEEP && d <= lap - KEEP).sort((a, b) => a - b)) if (!out.length || d - out.at(-1) >= KEEP) out.push(d); return out.slice(0, 15); }; // (the game keeps 16 times to a lap)
// all in metres of the game's own lap
function own(T, res) { // AC_TIME_1_L and _R, AC_TIME_2_L ...: a post at each side of the road
  if (T.opened || T.apart || !T.nodes) return []; const D = root.Cameras.distances(T, res.layout), l = []; for (const k in T.nodes) { const m = /^AC_TIME_(\d+)_L$/.exec(k); if (!m || !+m[1]) continue; const a = T.nodes[k].p, b = T.nodes[`AC_TIME_${m[1]}_R`]?.p || a, p = a.map((v, i) => (v + b[i]) / 2); let at = -1, bd = 40 * 40; T.line.forEach((s, i) => { const d = (s.p[0] - p[0]) ** 2 + (s.p[2] - p[2]) ** 2 + 9 * Math.max(0, Math.abs(s.p[1] - p[1]) - 4) ** 2; if (d < bd) bd = d, at = i; }); if (at >= 0) l.push(D.at[at]); } return tidy(l, D.lap);
}
const even = (lap, n) => Array.from({ length: n - 1 }, (_, i) => lap * (i + 1) / n);
function read(d) { if (!d || d.length < 0x60) return []; const v = new DataView(d.buffer, d.byteOffset, d.byteLength); if (!v.getUint16(0x38, true)) return []; const t = v.getUint32(0x58, true); if (t + 8 > d.length) return []; const n = v.getUint32(t, true), p = v.getUint32(t + 4, true); if (n > 256 || p + n * 4 > d.length) return []; return Array.from({ length: n }, (_, i) => v.getFloat32(p + i * 4, true)); }
function put(d, list) { // d: the road section. Its first list of distances is written behind everything else; the rest stays byte for byte
  const l = tidy(list, new DataView(d.buffer, d.byteOffset, d.byteLength).getFloat32(0x14, true)); if (!l.length && !read(d).length) return d; const start = d.length + 15 & ~15, out = new Uint8Array(start + 16 + l.length * 4 + 15 & ~15), v = new DataView(out.buffer); out.set(d);
  v.setUint32(start, l.length, true); v.setUint32(start + 4, start + 16, true); l.forEach((x, i) => v.setFloat32(start + 16 + i * 4, x, true)); v.setUint16(0x38, 1, true); v.setUint32(0x58, start, true); v.setUint32(8, out.length, true); return out;
}
function list(T, res, o = {}) { const { lap } = root.Cameras.distances(T, res.layout), was = T.opened ? read(T.opened.keep?.get(55)) : own(T, res), n = clamp(Math.round(o.n) || 3, 2, 8); let mode = o.mode; if (!mode || mode === 'track' && !was.length) mode = was.length || T.opened ? 'track' : 'even'; if (mode === 'mine' && !o.at?.length) mode = 'even'; return { mode, n, lap, was, at: mode === 'none' ? [] : mode === 'track' ? was : tidy(mode === 'mine' ? o.at.map(a => a * lap) : even(lap, n), lap) }; }
root.Sectors = { own, read, put, list, even, tidy };
if (typeof document === 'undefined') return;
// ---- the page
const $ = id => document.getElementById(id), MODES = ['track', 'even', 'mine', 'none']; let A = null;
const clean = o => ({ mode: MODES.includes(o?.mode) ? o.mode : '', n: clamp(Math.round(o?.n) || 3, 2, 8), at: (Array.isArray(o?.at) ? o.at : []).filter(v => Number.isFinite(v) && v > 0 && v < 1).slice(0, 7) }), all = () => { const P = A.P(); return P ? P.splits ||= {} : {}; }, key = T => T.id || 'main';
const opt = T => clean(all()[key(T)]), now = () => { const T = A?.T(), res = A?.res(); return T && res ? list(T, res, opt(T)) : null; };
function change(q) { const T = A.T(); if (!T) return; all()[key(T)] = { ...opt(T), ...q }; A.touch(); fill(); A.map(); }
const say = d => `${Math.round(d)} m`;
function fill() {
  const T = A.T(), o = now(); if (!o) return; const l = []; if (o.was.length) l.push(['track', T.opened ? 'As the mod has them' : 'The track\u2019s own lines']); else if (T.opened) l.push(['track', 'None, as the mod was made']); l.push(['even', 'Equal lengths']); if (opt(T).at.length) l.push(['mine', 'My lines']); if (!T.opened || o.was.length) l.push(['none', 'None']);
  $('sMode').replaceChildren(...l.map(([v, t]) => new Option(t, v))); $('sMode').value = o.mode; $('sCountWrap').hidden = o.mode !== 'even'; $('sCount').value = o.n; $('sIs').textContent = o.at.length ? `${o.at.length + 1} sectors: ${[0, ...o.at].map((a, i) => say((o.at[i] ?? o.lap) - a)).join(', ')}.` : 'Only the whole lap is timed.';
  const box = $('sList'); if (box.children.length !== o.at.length) box.replaceChildren(...o.at.map((_, i) => { const w = document.createElement('div'), t = document.createElement('label'), r = document.createElement('input'), s = document.createElement('small'); w.className = 'set'; t.htmlFor = r.id = 'sAt' + i; t.textContent = `End of sector ${i + 1}`; r.type = 'range'; r.step = 5; r.oninput = () => { s.textContent = `${say(+r.value)} after the start line`; const c = now(); c.at[i] = +r.value; A.map(c.at); }; r.onchange = () => { const c = now(), a = c.at.slice(); a[i] = clamp(+r.value, (a[i - 1] ?? 0) + KEEP, (a[i + 1] ?? c.lap) - KEEP); change({ mode: 'mine', at: a.map(v => v / c.lap) }); }; w.append(t, r, s); return w; }));
  o.at.forEach((d, i) => { const w = box.children[i], r = w.children[1]; r.min = KEEP; r.max = Math.floor(o.lap - KEEP); r.value = d; w.children[2].textContent = `${say(d)} after the start line`; });
}
// their places on the map: station and number
function marks(at) { const T = A?.T(), res = A?.res(), o = at ? { at } : now(); if (!o || !T) return []; const D = root.Cameras.distances(T, res.layout); return o.at.map((d, k) => { let b = 0, bd = 1e9; for (let i = 0; i < T.line.length; i++) { const e = Math.abs(D.at[i] - d); if (e < bd) bd = e, b = i; } return { i: b, n: k + 1 }; }); }
Object.assign(root.Sectors, { init(a) { A = a; $('sMode').onchange = () => change({ mode: $('sMode').value }); $('sCount').onchange = () => change({ mode: 'even', n: +$('sCount').value }); }, fill, marks, now, clean, set: change });
})(typeof window === 'undefined' ? globalThis : window);
