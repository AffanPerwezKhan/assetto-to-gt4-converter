// The places the cars stand on at the start: found clear of rails, posts and banks, and moved by hand on the page.
(root => {
const hyp = Math.hypot, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), HALF = .95, LONG = 2.25, MANY = 16;
const span = T => T.sprint ? [12, Math.min(310, T.finish * T.line.step * .4)] : [-Math.min(420, T.line.length * T.line.step * .4), -3.5]; // metres along: from the road's end (one way), or to the line
function station(T, u) { // the road there: its middle line, directions, widths and slope
  const S = T.line, n = S.length, f = u / S.step, i = Math.floor(f), t = f - i, at = k => T.sprint ? S[clamp(k, 0, n - 1)] : S[((k % n) + n) % n], a = at(i), b = at(i + 1), mix = (p, q) => p + (q - p) * t, d = [mix(a.d[0], b.d[0]), mix(a.d[1], b.d[1])], l = hyp(...d) || 1, w = k => Math.min(a[k], b[k]); d[0] /= l; d[1] /= l;
  return { p: [mix(a.p[0], b.p[0]), mix(a.y ?? a.p[1], b.y ?? b.p[1]), mix(a.p[2], b.p[2])], d, n: [mix(a.n[0], b.n[0]), mix(a.n[1], b.n[1])], l: w('l') || w('wl'), r: w('r') || w('wr'), wl: w('wl'), wr: w('wr'), rise: ((b.y ?? b.p[1]) - (a.y ?? a.p[1])) / S.step };
}
function place(T, c) { const s = station(T, c.u), x = s.p[0] + s.n[0] * c.side, z = s.p[2] + s.n[1] * c.side, h = T.ground.under(x, z, s.p[1]); return { p: [x, h ? h.y : s.p[1], z], d: s.d, rise: s.rise }; }
function around(T, list) { // the drawn things near the start
  const [a, b] = span(T), pts = []; for (let u = a; u <= b; u += 8) pts.push(station(T, u).p); const lo = [0, 2].map(k => Math.min(...pts.map(p => p[k])) - 25), hi = [0, 2].map(k => Math.max(...pts.map(p => p[k])) + 25), o = [];
  for (const g of list) { if (g.look.mode === 'BLEND' || g.cell === 'far ground') continue; const p = g.pos, I = g.idx; for (let i = 0; i < I.length; i += 3) { const x = I[i] * 3, y = I[i + 1] * 3, z = I[i + 2] * 3; if (Math.max(p[x], p[y], p[z]) < lo[0] || Math.min(p[x], p[y], p[z]) > hi[0] || Math.max(p[x + 2], p[y + 2], p[z + 2]) < lo[1] || Math.min(p[x + 2], p[y + 2], p[z + 2]) > hi[1]) continue; o.push([p[x], p[x + 1], p[x + 2], p[y], p[y + 1], p[y + 2], p[z], p[z + 1], p[z + 2]]); } } return o;
}
function across(things, g, n) { // how far to each side the things lie that a car standing at g would meet: [from, to] pairs, metres to the left
  const o = [], cut = (P, k, s, m) => { const q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = (a[k] - m) * s, db = (b[k] - m) * s; if (da <= 0) q.push(a); if (da < 0 !== db < 0 && da !== db) { const t = da / (da - db); q.push(a.map((v, j) => v + (b[j] - v) * t)); } } return q; };
  for (const t of things) { let P = [], far = true; for (let j = 0; j < 9; j += 3) { const x = t[j] - g.p[0], z = t[j + 2] - g.p[2], f = x * g.d[0] + z * g.d[1]; P.push([f, t[j + 1] - g.p[1] - g.rise * f, x * n[0] + z * n[1]]); } const F = P.map(v => v[0]), H = P.map(v => v[1]); if (Math.min(...F) > LONG || Math.max(...F) < -LONG || Math.max(...H) < .3 || Math.min(...H) > 1.3) continue;
    P = cut(P, 0, 1, LONG); P = cut(P, 0, -1, -LONG); P = cut(P, 1, 1, 1.3); P = cut(P, 1, -1, .3); if (P.length) o.push([Math.min(...P.map(v => v[2])), Math.max(...P.map(v => v[2]))]); } return o;
}
const touches = (things, g) => across(things, g, [g.d[1], -g.d[0]]).some(([a, b]) => b > -HALF && a < HALF);
function auto(T, things) { // two staggered rows, inside the clear part of the road
  const N = T.gridCount || MANY, all = !T.sprint && T.grid ? T.grid.map(g => find(T, g.p)) : null, own = all && all.every(Boolean) ? all.slice(0, N).map((c, i) => ({ ...c, own: i })) : [], [a0, b0] = span(T), last = own.length ? Math.min(...own.map(c => c.u)) : -1, room = T.sprint ? b0 - 22 : last - a0, gap = Math.min(8, room / Math.max(1, N - own.length));
  return Array.from({ length: N }, (_, k) => { if (k < own.length) return own[k]; const u = T.sprint ? 22 + gap * (N - 1 - k) : last - gap * (k - own.length + 1), s = station(T, u), c0 = (s.l - s.r) / 2, g = { p: [s.p[0] + s.n[0] * c0, s.p[1], s.p[2] + s.n[1] * c0], d: s.d, rise: s.rise }; let lo = -Math.min(s.r, s.wr - .3), hi = Math.min(s.l, s.wl - .3); const near = across(things, g, s.n).map(([a, b]) => [a + c0, b + c0]); for (const [a, b] of near) { if (a <= c0 && b >= c0) continue; if (a > c0) hi = Math.min(hi, a); else lo = Math.max(lo, b); }
    const mid = (lo + hi) / 2, off = Math.max(0, Math.min(2.4, (hi - lo) / 2 - HALF - .3)); const c = { u, side: mid + (k & 1 ? -off : off) }, ok = c => !touches(things, place(T, c)); if (ok(c)) return c; for (let far = .25; far <= 3; far += .25) for (const [f, l] of [[0, 1], [0, -1], [.8, 0], [-.8, 0], [.8, 1], [.8, -1], [-.8, 1], [-.8, -1]]) { const q = { u: u + f * far, side: c.side + l * far * .8 }; if (q.side < s.l - HALF && q.side > -s.r + HALF && ok(q)) return q; } return c; });
}
function find(T, p) { // the place along and across of a point near the start
  const [a, b] = span(T); let best = null, bd = 1e9; for (let u = a; u <= b; u += 2) { const s = station(T, u), d = hyp(s.p[0] - p[0], s.p[2] - p[2]); if (d < bd) bd = d, best = u; } if (best == null || bd > 45) return null; for (let k = 0; k < 4; k++) { const s = station(T, best); best = clamp(best + (p[0] - s.p[0]) * s.d[0] + (p[2] - s.p[2]) * s.d[1], a, b); } const s = station(T, best); return { u: best, side: (p[0] - s.p[0]) * s.n[0] + (p[2] - s.p[2]) * s.n[1] };
}
function keep(T, c) { const [a, b] = span(T), u = clamp(c.u, a, b), s = station(T, u); return { u, side: clamp(c.side, -Math.max(0, s.wr - 1.1), Math.max(0, s.wl - 1.1)) }; } // between the walls
function set(T, res, places) { // the places into a finished conversion
  T.places = places; res.layout.grid = places.map(c => { const g = c.own != null && T.grid ? { ...T.grid[c.own], rise: station(T, c.u).rise } : place(T, c); return g; }); const G = res.layout.grid, th = T.things; res.layout.badGrid = G.map((g, i) => (places[i].hit ??= touches(th, g)) ? 'thing' : G.some((q, j) => { if (i === j) return false; const x = q.p[0] - g.p[0], z = q.p[2] - g.p[2]; return Math.abs(x * g.d[0] + z * g.d[1]) < 2 * LONG + .2 && Math.abs(x * g.d[1] - z * g.d[0]) < 2 * HALF + .1; }) ? 'car' : ''); return res;
}
function lay(T, res) { T.things = around(T, res.scenery.list); const p = T.places && T.placesFor === (T.from || '') && T.places.length === (T.gridCount || MANY) ? T.places.map(c => c.own != null ? { u: c.u, side: c.side, own: c.own } : keep(T, c)) : auto(T, T.things); T.placesFor = T.from || ''; T.moved ??= false; return set(T, res, p); }
root.Grid = { lay, set, auto, find, keep, station, span, across, HALF, LONG };
})(typeof window === 'undefined' ? globalThis : window);
