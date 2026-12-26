// Texture reading (DDS, and PNG/JPEG through the browser) and PNG writing.
// The BC7 decoding follows tex-decoder (MIT, hearhellacopters) and texture2ddecoder.
(function (root) {
const A2=[15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,2,8,2,2,8,8,15,2,8,2,2,8,8,2,2,15,15,6,8,2,8,15,15,2,8,2,2,2,15,15,6,6,2,6,8,15,15,2,2,15,15,15,15,15,2,2,15];
const A3=[[3,3,15,15,8,3,15,15,8,8,6,6,6,5,3,3,3,3,8,15,3,3,6,10,5,8,8,6,8,5,15,15,8,15,3,5,6,10,8,15,15,3,15,5,15,15,15,15,3,15,5,5,5,8,5,10,5,10,8,13,15,12,3,3],[15,8,8,3,15,15,3,8,15,15,15,15,15,15,15,8,15,8,15,3,15,8,15,8,3,15,6,10,15,15,10,8,15,3,15,10,10,8,9,10,6,15,8,15,3,6,6,8,15,3,15,15,15,15,15,15,15,15,15,15,3,15,15,8]];
const FAC={2:[0,21,43,64],3:[0,9,18,27,37,46,55,64],4:[0,4,9,13,17,21,26,30,34,38,43,47,51,55,60,64]};
const P2=[0xcccc,0x8888,0xeeee,0xecc8,0xc880,0xfeec,0xfec8,0xec80,0xc800,0xffec,0xfe80,0xe800,0xffe8,0xff00,0xfff0,0xf000,0xf710,0x008e,0x7100,0x08ce,0x008c,0x7310,0x3100,0x8cce,0x088c,0x3110,0x6666,0x366c,0x17e8,0x0ff0,0x718e,0x399c,0xaaaa,0xf0f0,0x5a5a,0x33cc,0x3c3c,0x55aa,0x9696,0xa55a,0x73ce,0x13c8,0x324c,0x3bdc,0x6996,0xc33c,0x9966,0x0660,0x0272,0x04e4,0x4e40,0x2720,0xc936,0x936c,0x39c6,0x639c,0x9336,0x9cc6,0x817e,0xe718,0xccf0,0x0fcc,0x7744,0xee22];
const P3=[0xaa685050,0x6a5a5040,0x5a5a4200,0x5450a0a8,0xa5a50000,0xa0a05050,0x5555a0a0,0x5a5a5050,0xaa550000,0xaa555500,0xaaaa5500,0x90909090,0x94949494,0xa4a4a4a4,0xa9a59450,0x2a0a4250,0xa5945040,0x0a425054,0xa5a5a500,0x55a0a0a0,0xa8a85454,0x6a6a4040,0xa4a45000,0x1a1a0500,0x0050a4a4,0xaaa59090,0x14696914,0x69691400,0xa08585a0,0xaa821414,0x50a4a450,0x6a5a0200,0xa9a58000,0x5090a0a8,0xa8a09050,0x24242424,0x00aa5500,0x24924924,0x24499224,0x50a50a50,0x500aa550,0xaaaa4444,0x66660000,0xa5a0a5a0,0x50a050a0,0x69286928,0x44aaaa44,0x66666600,0xaa444444,0x54a854a8,0x95809580,0x96969600,0xa85454a8,0x80959580,0xaa141414,0x96960000,0xaaaa1414,0xa05050a0,0xa0a5a5a0,0x96000000,0x40804080,0xa9a8a9a8,0xaaaaaa44,0x2a4a5254];
// subsets, partition bits, rotation bits, index selection bits, color bits, alpha bits, endpoint p-bits, shared p-bits, index bits
const MODES=[[3,4,0,0,4,0,1,0,3,0],[2,6,0,0,6,0,0,1,3,0],[3,6,0,0,5,0,0,0,2,0],[2,6,0,0,7,0,1,0,2,0],[1,0,2,1,5,6,0,0,2,3],[1,0,2,0,7,8,0,0,2,2],[1,0,0,0,7,7,1,0,4,0],[2,6,0,0,5,5,1,0,2,0]];

function bc7Block(d, o, out) {
  let pos = 0;
  const bits = n => { let v = 0; for (let i = 0; i < n; i++, pos++) v |= ((d[o + (pos >> 3)] >> (pos & 7)) & 1) << i; return v; };
  let mode = 0; while (mode < 8 && !bits(1)) mode++;
  if (mode === 8) { out.fill(0); return; }
  const [ns, pb, rb, isb, cb, ab, epb, spb, ib0, ib1] = MODES[mode];
  const part = bits(pb), rot = bits(rb), isel = bits(isb);
  const ep = [[], [], [], []];
  for (let c = 0; c < 4; c++) for (let i = 0; i < ns * 2; i++) ep[c][i] = c < 3 ? bits(cb) : ab ? bits(ab) : 255;
  let cbits = cb, abits = ab;
  if (epb || spb) {
    const p = []; for (let i = 0; i < ns * 2; i++) p[i] = epb || !(i & 1) ? bits(1) : p[i - 1];
    for (let c = 0; c < 4; c++) if (c < 3 || ab) for (let i = 0; i < ns * 2; i++) ep[c][i] = ep[c][i] << 1 | p[i];
    cbits++; if (ab) abits++;
  }
  for (let c = 0; c < 4; c++) { const b = c < 3 ? cbits : abits; if (b) for (let i = 0; i < ns * 2; i++) { const s = (ep[c][i] << (8 - b)) & 255; ep[c][i] = s | s >> b; } }
  const sub = i => ns === 1 ? 0 : ns === 2 ? P2[part] >> i & 1 : P3[part] >>> 2 * i & 3;
  const read = n => { const r = new Uint8Array(16); for (let i = 0; i < 16; i++) { const s = sub(i), a = s ? ns === 2 ? A2[part] : A3[s - 1][part] : 0; r[i] = bits(n - (i === a ? 1 : 0)); } return r; };
  const i0 = read(ib0), i1 = ib1 ? read(ib1) : i0;
  const ci = isel ? i1 : i0, ai = isel ? i0 : i1, cf = FAC[isel ? ib1 : ib0], af = FAC[isel ? ib0 : ib1 || ib0];
  for (let i = 0; i < 16; i++) {
    const s = sub(i) * 2, f = cf[ci[i]], g = af[ai[i]], px = [0, 0, 0, 0];
    for (let c = 0; c < 4; c++) { const w = c < 3 ? f : g; px[c] = ep[c][s] * (64 - w) + ep[c][s + 1] * w + 32 >> 6; }
    if (rot) { const t = px[3]; px[3] = px[rot - 1]; px[rot - 1] = t; }
    out.set(px, i * 4);
  }
}
const PAL = new Uint8ClampedArray(16);
function bc1(d, o, out, four) {
  const a = d[o] | d[o + 1] << 8, b = d[o + 2] | d[o + 3] << 8, P = PAL, r0 = (a >> 11) * 255 / 31, g0 = (a >> 5 & 63) * 255 / 63, b0 = (a & 31) * 255 / 31, r1 = (b >> 11) * 255 / 31, g1 = (b >> 5 & 63) * 255 / 63, b1 = (b & 31) * 255 / 31;
  P[0] = r0; P[1] = g0; P[2] = b0; P[3] = 255; P[4] = r1; P[5] = g1; P[6] = b1; P[7] = 255; P[11] = 255;
  if (four || a > b) { P[8] = (2 * r0 + r1) / 3; P[9] = (2 * g0 + g1) / 3; P[10] = (2 * b0 + b1) / 3; P[12] = (r0 + 2 * r1) / 3; P[13] = (g0 + 2 * g1) / 3; P[14] = (b0 + 2 * b1) / 3; P[15] = 255; } else { P[8] = (r0 + r1) / 2; P[9] = (g0 + g1) / 2; P[10] = (b0 + b1) / 2; P[12] = P[13] = P[14] = P[15] = 0; }
  for (let y = 0, t = 0; y < 4; y++) for (let x = 0, q = d[o + 4 + y]; x < 4; x++, q >>= 2, t += 4) { const k = (q & 3) << 2; out[t] = P[k]; out[t + 1] = P[k + 1]; out[t + 2] = P[k + 2]; out[t + 3] = P[k + 3]; }
}
function bc4(d, o, out, ch) {
  const a = d[o], b = d[o + 1], p = [a, b];
  if (a > b) for (let i = 1; i < 7; i++) p.push(((7 - i) * a + i * b) / 7); else { for (let i = 1; i < 5; i++) p.push(((5 - i) * a + i * b) / 5); p.push(0, 255); }
  for (let i = 0; i < 16; i++) { const bit = i * 3, k = o + 2 + (bit >> 3); out[i * 4 + ch] = p[(d[k] | (k + 1 < o + 8 ? d[k + 1] << 8 : 0)) >> (bit & 7) & 7]; }
}
function decodeDDS(d, max = 0) { // max: the picture's own smaller copy may do
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength); let h = v.getUint32(12, true), w = v.getUint32(16, true);
  if (!w || !h || w > 16384 || h > 16384) throw Error('bad DDS size');
  const flags = v.getUint32(80, true), cc = String.fromCharCode(...d.subarray(84, 88)), bpp = v.getUint32(88, true), masks = [92, 96, 100, 104].map(o => v.getUint32(o, true));
  let off = 128, kind = '';
  if (flags & 4) {
    if (cc === 'DX10') {
      const f = v.getUint32(128, true); off = 148;
      kind = f >= 70 && f <= 72 ? 'bc1' : f >= 73 && f <= 75 ? 'bc2' : f >= 76 && f <= 78 ? 'bc3' : f >= 79 && f <= 81 ? 'bc4' : f >= 82 && f <= 84 ? 'bc5' : f >= 97 && f <= 99 ? 'bc7' : f >= 27 && f <= 32 ? 'rgba' : f >= 87 && f <= 93 ? 'bgra' : '';
    } else kind = { DXT1: 'bc1', DXT2: 'bc2', DXT3: 'bc2', DXT4: 'bc3', DXT5: 'bc3', ATI1: 'bc4', BC4U: 'bc4', ATI2: 'bc5', BC5U: 'bc5' }[cc] || '';
    if (!kind) throw Error('DDS format ' + cc + ' not supported');
  }
  for (let left = max && v.getUint32(28, true) - 1; left > 0 && (w > max || h > max); left--) { const n = kind.startsWith('bc') ? Math.ceil(w / 4) * Math.ceil(h / 4) * (kind === 'bc1' || kind === 'bc4' ? 8 : 16) : w * h * (kind ? 32 : bpp) / 8, w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1); if (off + n * 1.24 > d.length) break; off += n; w = w2; h = h2; }
  const rgba = new Uint8Array(w * h * 4);
  if (kind.startsWith('bc')) {
    const size = kind === 'bc1' || kind === 'bc4' ? 8 : 16, b = new Uint8ClampedArray(64);
    if (off + Math.ceil(w / 4) * Math.ceil(h / 4) * size > d.length) throw Error('DDS cut short');
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4, off += size) {
      if (kind === 'bc7') bc7Block(d, off, b);
      else if (kind === 'bc1') bc1(d, off, b);
      else if (kind === 'bc2') { bc1(d, off + 8, b, true); for (let i = 0; i < 16; i++) b[i * 4 + 3] = (d[off + (i >> 1)] >> (i & 1) * 4 & 15) * 17; }
      else if (kind === 'bc3') { bc1(d, off + 8, b, true); bc4(d, off, b, 3); }
      else { for (let i = 0; i < 16; i++) b[i * 4 + 2] = 0, b[i * 4 + 3] = 255; bc4(d, off, b, 0); if (kind === 'bc5') bc4(d, off + 8, b, 1); else for (let i = 0; i < 16; i++) b[i * 4 + 1] = b[i * 4 + 2] = b[i * 4]; }
      const cw = Math.min(4, w - x), ch = Math.min(4, h - y);
      for (let r = 0; r < ch; r++) rgba.set(b.subarray(r * 16, r * 16 + cw * 4), ((y + r) * w + x) * 4);
    }
  } else {
    const B = (kind ? 32 : bpp) / 8;
    let m = kind === 'rgba' ? [0xff, 0xff00, 0xff0000, 0xff000000] : kind === 'bgra' ? [0xff0000, 0xff00, 0xff, 0xff000000] : masks;
    if (!kind && !(flags & 0x40)) m = [m[0] || 0xff, m[0] || 0xff, m[0] || 0xff, m[3]];
    if (!B || off + w * h * B > d.length) throw Error('DDS cut short');
    const ch = m.map(k => { k >>>= 0; if (!k) return null; const s = 31 - Math.clz32(k & -k); return [k, s, k >>> s]; });
    if (!(flags & 1) && !kind) ch[3] = null;
    for (let i = 0, n = w * h; i < n; i++, off += B) {
      let p = 0; for (let k = 0; k < B; k++) p |= d[off + k] << 8 * k;
      for (let c = 0; c < 4; c++) rgba[i * 4 + c] = ch[c] ? ((p & ch[c][0]) >>> ch[c][1]) * 255 / ch[c][2] : c === 3 ? 255 : 0;
    }
  }
  return { w, h, rgba };
}
const isDDS = d => d[0] === 68 && d[1] === 68 && d[2] === 83 && d[3] === 32;
async function decode(d, max) {
  if (isDDS(d)) return decodeDDS(d, max);
  if (root.decodeOther) return root.decodeOther(d);
  const bmp = await createImageBitmap(new Blob([d]), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0);
  const id = x.getImageData(0, 0, c.width, c.height); return { w: c.width, h: c.height, rgba: new Uint8Array(id.data.buffer) };
}
function shrink(im, max) { // halve (box filter) until it fits; colours weighted by alpha
  while (im.w > max || im.h > max) {
    const w = Math.max(1, im.w >> 1), h = Math.max(1, im.h >> 1), o = new Uint8Array(w * h * 4), s = im.rgba, W = im.w;
    const dx = im.w > 1 ? 1 : 0, dy = im.h > 1 ? W : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = (y * (dy ? 2 : 1) * W + x * (dx ? 2 : 1)) * 4, q = [a, a + dx * 4, a + dy * 4, a + (dx + dy) * 4], t = (y * w + x) * 4;
      const al = q.map(i => s[i + 3]), sum = al[0] + al[1] + al[2] + al[3];
      for (let c = 0; c < 3; c++) o[t + c] = sum ? (s[q[0] + c] * al[0] + s[q[1] + c] * al[1] + s[q[2] + c] * al[2] + s[q[3] + c] * al[3]) / sum : (s[q[0] + c] + s[q[1] + c] + s[q[2] + c] + s[q[3] + c]) / 4;
      o[t + 3] = sum / 4;
    }
    im = { w, h, rgba: o };
  }
  return im;
}
const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
function encodePNG(im, alpha) {
  const n = alpha ? 4 : 3, row = im.w * n, raw = new Uint8Array((row + 1) * im.h);
  for (let y = 0, o = 0; y < im.h; y++) { // "Up" filter
    raw[o++] = 2;
    for (let x = 0; x < im.w; x++) { const s = (y * im.w + x) * 4; for (let c = 0; c < n; c++) raw[o++] = im.rgba[s + c] - (y ? im.rgba[s - im.w * 4 + c] : 0); }
  }
  const z = root.fflate.zlibSync(raw, { level: 5 }), out = new Uint8Array(57 + z.length), v = new DataView(out.buffer);
  out.set([137, 80, 78, 71, 13, 10, 26, 10]); let p = 8;
  const chunk = (t, d) => { v.setUint32(p, d.length); for (let i = 0; i < 4; i++) out[p + 4 + i] = t.charCodeAt(i); out.set(d, p + 8); let c = -1; for (let i = p + 4; i < p + 8 + d.length; i++) c = CRC[(c ^ out[i]) & 255] ^ c >>> 8; v.setUint32(p + 8 + d.length, ~c >>> 0); p += 12 + d.length; };
  const h = new Uint8Array(13), hv = new DataView(h.buffer); hv.setUint32(0, im.w); hv.setUint32(4, im.h); h[8] = 8; h[9] = alpha ? 6 : 2;
  chunk('IHDR', h); chunk('IDAT', z); chunk('IEND', new Uint8Array(0)); return out;
}
root.Tex = { decode, decodeDDS, shrink, encodePNG, bc7Block };
})(typeof window === 'undefined' ? globalThis : window);
