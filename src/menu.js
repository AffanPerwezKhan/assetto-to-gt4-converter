// The track's page in the game's own menus: which list it is in, its short name, its text, its pictures (R-Spec 1.2: courses/<label>.ini, [course] and [pictures]).
(() => {
const $ = id => document.getElementById(id), PAGES = { circuit: 'World Circuits', road: 'Original Circuits', city: 'City Courses', dirt: 'Dirt and Snow' }, W = 960, H = 672;
let A = null; const clean = o => { const s = (v, n) => typeof v === 'string' ? v.replace(/[\r\n;]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '', pic = v => typeof v === 'string' && /^data:image\/(png|jpeg);base64,/.test(v) ? v : null; o = o && typeof o === 'object' ? o : {}; return { page: PAGES[String(o.page).toLowerCase()] ? String(o.page).toLowerCase() : 'circuit', short: s(o.short, 14), about: s(o.about, 240), version: s(o.version, 10) || '1.0', photo: pic(o.photo), logo: pic(o.logo) }; };
const now = () => clean(A.P()?.menu), set = q => { const P = A.P(); if (!P) return; P.menu = { ...now(), ...q }; A.touch(); fill(); };
const shortOf = name => { const w = name.replace(/\([^)]*\)/g, ' ').replace(/\b(international|circuit|grand prix|autodromo|raceway|racing|track)\b/gi, ' ').replace(/\s+/g, ' ').trim() || name, l = w.split(' '); let s = ''; for (const q of l) { if ((s + ' ' + q).trim().length > 14) break; s = (s + ' ' + q).trim(); } return (s || w.slice(0, 14)).replace(/[\s-]+$/, ''); };
const load = url => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = url; }), sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const cover = (im, w, h) => { const c = sheet(w, h), x = c.getContext('2d'), iw = im.width, ih = im.height, k = Math.max(w / iw, h / ih); x.imageSmoothingQuality = 'high'; x.drawImage(im, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k); return c; };
const small = (im, w, h) => { const k = Math.min(1, w / im.width, h / im.height), c = sheet(Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k))), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return c; };
const png = c => new Promise((a, b) => c.toBlob(q => q ? q.arrayBuffer().then(d => a(new Uint8Array(d))) : b(Error('picture')), 'image/png'));
const picked = f => { const u = URL.createObjectURL(f); return load(u).finally(() => setTimeout(() => URL.revokeObjectURL(u), 1000)); };
let auto = null, autoOf = null, turn = 0; const start = () => { if (autoOf !== A.res() || !auto) { auto = A.photo(true); autoOf = A.res(); } return auto; };
async function fill() {
  const T = A.T(), me = ++turn; if (!T || !A.P()) return; const M = now(), put = (i, v) => { if (document.activeElement !== $(i)) $(i).value = v; }; $('gPage').value = M.page; put('gShort', M.short); $('gShort').placeholder = shortOf(T.info.name); put('gAbout', M.about); put('gVersion', M.version); $('gPhotoIs').textContent = M.photo ? '' : 'Taken at the start line. It is taken again if you change the light or the time of day.'; $('gAuto').hidden = !M.photo; $('gLogoIs').textContent = M.logo ? '' : 'The name in the game\u2019s own font.'; $('gLogo').hidden = $('gNoLogo').hidden = !M.logo;
  if ($('gPhoto').closest('[data-panel]').hidden) return; const x = $('gPhoto').getContext('2d'), im = M.photo ? await load(M.photo).catch(() => null) : start(); if (me !== turn) return; x.fillStyle = '#0e1017'; x.fillRect(0, 0, 640, 448); if (im) x.drawImage(im, 0, 0, 640, 448); if (M.logo) $('gLogo').src = M.logo;
}
const jpg = c => c.toDataURL('image/jpeg', .92), fault = t => { $('gSay').textContent = t; };
function wire() {
  $('gPage').onchange = () => set({ page: $('gPage').value }); $('gShort').onchange = () => { set({ short: $('gShort').value }); $('gShort').value = now().short; }; $('gAbout').onchange = () => { set({ about: $('gAbout').value }); $('gAbout').value = now().about; }; $('gVersion').onchange = () => { set({ version: $('gVersion').value }); $('gVersion').value = now().version; };
  $('gView').onclick = () => { fault(''); const c = A.photo(false); if (c) set({ photo: jpg(c) }); else fault('Open the Ride or 3D view first.'); }; $('gAuto').onclick = () => set({ photo: null }); $('gNoLogo').onclick = () => set({ logo: null }); $('gPick').onclick = () => $('gFile').click(); $('gPickLogo').onclick = () => $('gLogoFile').click();
  $('gFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { set({ photo: jpg(cover(await picked(f), W, H)) }); fault(''); } catch { fault('That file is not a picture this browser can read. Try a PNG or JPG.'); } }; $('gLogoFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { set({ logo: small(await picked(f), 510, 180).toDataURL('image/png') }); fault(''); } catch { fault('That file is not a picture this browser can read. Try a PNG.'); } };
}
async function pack(T) { // -> what goes into the mod: the lines of [course], the pictures
  const M = now(), pics = {}, im = M.photo ? await load(M.photo).catch(() => null) : start(); if (im) { pics.photo = await png(cover(im, W, H)); pics.thumb = await png(cover(im, 88, 44)); } if (M.logo) pics.logo = await png(await load(M.logo)
    .then(i => small(i, 510, 180))); return { page: M.page, short: M.short || shortOf(T.info.name), about: M.about, version: M.version, pics };
}
async function from(o) { // a finished mod's own page, when it is opened again
  const url = async (d, f) => { if (!d) return null; try { return f(await picked(new Blob([d], { type: 'image/png' }))); } catch { return null; } }; return clean({ ...o, photo: await url(o.photo, i => jpg(cover(i, W, H))), logo: await url(o.logo, i => small(i, 510, 180).toDataURL('image/png')) });
}
window.GameMenu = { PAGES, init(a) { A = a; wire(); }, fill, fresh() { auto = null; }, pack, from, clean, shortOf, next() { const v = String(now().version || '1.0').split('.'), k = v.length - 1; if (/^\d+$/.test(v[k])) v[k] = +v[k] + 1; else v.push(1); set({ version: k ? v.join('.') : v[0] + '.0' }); } };
})();
