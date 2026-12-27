// The page: opening files, the form, the 3D preview and the download.
{
const $ = id => document.getElementById(id), FIELDS = ['name', 'maker', 'year', 'donor', 'category', 'price', 'power', 'weight', 'drive', 'rev', 'gears', 'final', 'front', 'front_tyre', 'rear_tyre'], NUM = ['year', 'price', 'power', 'weight', 'rev', 'final', 'front'];
let P = null, car = null, res = null, paint = 0, isSample = true, donorTouched = false, packs = [], job = 0;
const downloads = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;

// ---- preview
const THREE = window.THREE, R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 2, .1, 60);
scene.background = new THREE.Color('#4a5257'); scene.add(new THREE.HemisphereLight('#ffffff', '#51585c', 2.1)); const sun = new THREE.DirectionalLight('#fff4e6', 2.4); sun.position.set(3, 6, 4); scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshBasicMaterial({ color: '#363c40' })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
let model = null, dots = [], mats3 = new Map(), yaw = .72, pitch = .2, dist = 7.8, queued = false;
function place() { const w = cam.aspect < 1.5 ? 1.5 / cam.aspect : 1, d = dist * w; cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, .6 + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(0, .55, 0); }
function draw() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; place(); R.render(scene, cam); }); }
function fit() { const c = $('view'), w = c.clientWidth, h = c.clientHeight; if (!w) return; R.setPixelRatio(Math.min(2, devicePixelRatio)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
const sizeWatch = new ResizeObserver(fit); sizeWatch.observe($('view'));
{ let p = null; const c = $('view'); c.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!p) return; yaw -= (e.clientX - p[0]) * .008; pitch = Math.min(1.3, Math.max(-.02, pitch + (e.clientY - p[1]) * .006)); p = [e.clientX, e.clientY]; draw(); }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => p = null);
  c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.shiftKey) return; e.preventDefault(); dist = Math.min(20, Math.max(5, dist * (1 + e.deltaY * .001))); draw(); }, { passive: false });
  c.tabIndex = 0; c.addEventListener('keydown', e => { const d = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (d) { e.preventDefault(); yaw += d[0]; pitch = Math.min(1.3, Math.max(-.02, pitch + d[1])); draw(); } if (e.key === '+' || e.key === '-') { dist = Math.min(20, Math.max(5, dist * (e.key === '+' ? .9 : 1.1))); draw(); } }); }
const colour = c => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
function material(L) {
  const shiny = { paint: 70, gloss: 50, glass: 120, chrome: 90, lamp: 90, brake: 60 }[L.role] || 8, m = new THREE.MeshPhongMaterial({ color: new THREE.Color().setRGB(...L.color), shininess: shiny, specular: new THREE.Color(L.role === 'trim' ? '#111111' : '#666666'), side: L.mode === 'OPAQUE' ? THREE.FrontSide : THREE.DoubleSide, transparent: L.mode === 'BLEND', opacity: L.alpha, alphaTest: L.mode === 'MASK' ? .5 : 0, depthWrite: L.mode !== 'BLEND' });
  if (L.role === 'paint') m.color = colour(res.paints[paint]?.[1] || [255, 255, 255]);
  if (L.pic) { const t = new THREE.DataTexture(L.pic.im.rgba, L.pic.im.w, L.pic.im.h); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; m.map = t; }
  return m;
}
function show() {
  if (model) { scene.remove(model); model.traverse(o => { o.geometry?.dispose(); }); for (const m of mats3.values()) { m.map?.dispose(); m.dispose(); } }
  model = new THREE.Group(); mats3 = new Map(); const mat = k => { if (!mats3.has(k)) mats3.set(k, material(res.looks.get(k))); return mats3.get(k); };
  const mesh = g => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(g.pos, 3)); b.setAttribute('normal', new THREE.BufferAttribute(g.nrm, 3)); b.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2)); b.setIndex(new THREE.BufferAttribute(g.idx, 1)); return new THREE.Mesh(b, mat(g.key)); };
  for (const g of res.sets[0].groups) model.add(mesh(g));
  const rubber = new THREE.MeshPhongMaterial({ color: '#17191a', shininess: 6, side: THREE.DoubleSide }); mats3.set('tyre', rubber); const rim = res.rim?.map(mesh);
  for (const [c, h] of Object.entries(car.hub)) { // the game's own tyre, sized from the tyre fields, round the converted rim
    const t = (c[1] === 'F' ? car.spec.front_tyre : car.spec.rear_tyre).match(/(\d+)\/(\d+)R(\d+)/) || [0, 215, 45, 17], w = t[1] / 1000, side = w * t[2] / 100, rr = t[3] * .0127 + side * .25, R0 = t[3] * .0127 + side, g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.LatheGeometry([[rr * .97, w * .42], [R0 * .9, w * .52], [R0 * .985, w * .46], [R0, w * .38], [R0, -w * .38], [R0 * .985, -w * .46], [R0 * .9, -w * .52], [rr * .97, -w * .42]].map(p => new THREE.Vector2(...p)), 40).rotateZ(-Math.PI / 2), rubber));
    if (rim) { const q = new THREE.Group(); for (const m of rim) q.add(new THREE.Mesh(m.geometry, m.material)); q.scale.setScalar(rr); q.position.x = w * .44; g.add(q); }
    g.position.set(...h); if (h[0] < 0) g.rotation.y = Math.PI; model.add(g);
  }
  dots = [0, 1, 2, 3].map(i => { const d = new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshBasicMaterial({ color: i < 2 ? '#ffffff' : '#ff2a1a' })); model.add(d); return d; }); putDots(); scene.add(model); draw();
}
function putDots() { const L = res.lamps; dots.forEach((d, i) => { const p = i < 2 ? L.head : L.tail; d.position.set(p[0] * (i % 2 ? -1 : 1), p[1], p[2]); }); }
async function picture(w, h) { // a dealer picture: the car on its own, on the dark stage
  const old = [yaw, pitch, dist], bg = scene.background; [yaw, pitch, dist] = [.72, .13, w / h > 1.45 ? 7.4 : 8]; dots.forEach(d => d.visible = false); scene.background = new THREE.Color('#0b1316'); floor.material.color.set('#141f23');
  R.setPixelRatio(1); R.setSize(w * 2, h * 2, false); cam.aspect = w / h; cam.updateProjectionMatrix(); place(); R.render(scene, cam);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage($('view'), 0, 0, w, h);
  [yaw, pitch, dist] = old; dots.forEach(d => d.visible = true); scene.background = bg; floor.material.color.set('#363c40'); fit(); return new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer());
}

// ---- messages and progress
const busy = (t, v) => { $('busy').hidden = !t; if (t) { $('busyText').textContent = t; v == null ? $('prog').removeAttribute('value') : $('prog').value = v; } };
const note = list => { $('msgs').replaceChildren(...list.map(t => { const p = document.createElement('p'); p.textContent = t; return p; })); $('msgsWrap').hidden = !list.length; }, tell = list => { note(list); if (list.length) Shell.say(list[0]); };
const pause = () => new Promise(r => setTimeout(r, 20));

// ---- the form
const option = (v, t) => new Option(t, v);
$('makers').append(...Core.MAKERS.map(m => option(m, m))); $('donor').append(...[['FR', 'Front engine, rear drive'], ['MR', 'Mid engine'], ['RR', 'Rear engine'], ['FF', 'Front drive'], ['AWD', 'All-wheel drive']].map(([d, t]) => { const g = document.createElement('optgroup'); g.label = t; g.append(...Core.DONORS.filter(x => x.drive === d).map(x => option(x.label, x.name))); return g; }));
function fill() {
  const s = car.spec; for (const f of FIELDS) $(f).value = s[f] ?? ''; for (const f of ['power', 'weight', 'drive', 'rev', 'gears']) $('s_' + f).textContent = s.from[f] ? { 'car card': 'From the car\'s card', 'physics files': 'From its physics', guess: 'A guess: please check' }[s.from[f]] : 'Not in the mod';
  for (const k of ['hx', 'hy', 'tx', 'ty']) $(k).value = car.lamps[k];
  $('skinWrap').hidden = !car.skins.length; $('skin').replaceChildren(...car.skins.map(k => option(k.id, k.name))); $('skin').value = car.skin;
  $('mlist').replaceChildren(...car.mats.map((m, i) => { const l = document.createElement('label'), n = document.createElement('span'), q = document.createElement('select'); n.textContent = m.name; n.title = m.name; q.id = 'mat-' + i; q.append(...Object.entries(Core.ROLES).map(([v, t]) => option(v, t))); q.value = m.role; q.onchange = () => { m.role = q.value; rebuild(); }; const glow = on => { const x = mats3.get(m.name); if (x) x.emissive.set(on ? '#cb7d26' : '#000000'), draw(); }; l.onpointerenter = q.onfocus = () => glow(1); l.onpointerleave = q.onblur = () => glow(0); l.append(n, q); return l; }));
}
function facts() {
  const s = car.spec; $('fName').textContent = s.name; $('fPow').textContent = s.power || '–'; $('fKg').textContent = s.weight || '–'; $('fTri').textContent = res.tris[0].toLocaleString('en'); $('fMB').textContent = (res.body.length / 1048576).toFixed(1);
  $('fNote').textContent = isSample ? 'Example car. Yours stays on this computer; nothing is uploaded.' : s.author ? 'Original mod by ' + s.author : 'Author not named in the mod';
  $('skinNote').textContent = car.livery ? 'This car\'s skins are full liveries, so the chosen one goes into the mod.' : res.paints.length > 1 ? `All ${res.paints.length} colours go into the mod.` : '';
  $('paints').replaceChildren(...(res.paints.length > 1 ? res.paints.map(([n, c], i) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = Core.hex(c); b.title = n; b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', i === paint); b.onclick = () => { paint = i; for (const [k, m] of mats3) if (res.looks.get(k)?.role === 'paint') m.color = colour(c); facts(); draw(); }; return b; }) : []));
  $('save').disabled = false; Shell.facts({ power: s.power, weight: s.weight, author: s.author || '' }); note([...car.notes, ...(car.lampsFound.every(Boolean) ? [] : ['The lamps have no clear names in this model, so their glow is placed by eye. Check the dots under Lamps.']), ...(car.mats.some(m => m.role === 'paint') ? [] : ['No car paint was recognised. Open Materials and mark the bodywork as Car paint.']), ...car.warn.slice(0, 6)]);
}
for (const f of FIELDS) $(f).addEventListener('change', () => { if (!car) return; const t = $(f).value.trim(), v = NUM.includes(f) ? (Number.isFinite(parseFloat(t)) && parseFloat(t) > 0 ? parseFloat(t) : null) : t;
  if (/_tyre$/.test(f)) { const m = t.toUpperCase().match(/^(\d{3})\s*\/\s*(\d{2})\s*R\s*(\d{2})$/); if (!m) { $(f).value = car.spec[f]; return; } const five = x => Math.round(x / 5) * 5; car.spec[f] = $(f).value = `${five(m[1])}/${five(m[2])}R${m[3]}`; show(); return; }
  if (f === 'gears') { const g = (t.match(/\d+(\.\d+)?/g) || []).map(Number).filter(x => x > 0 && x <= 65).slice(0, 11).join(' '); car.spec.gears = $(f).value = g; return; }
  if (f === 'name' && !t) { $(f).value = car.spec.name; return; }
  car.spec[f] = v; if (NUM.includes(f) && f !== 'final') { car.spec[f] = v && Math.round(v); $(f).value = car.spec[f] ?? ''; } if (f === 'donor') donorTouched = true; else if (!donorTouched && ['drive', 'power', 'weight', 'category'].includes(f)) $('donor').value = car.spec.donor = Core.pickDonor(car.spec); facts(); });
for (const f of ['tex', 'interior']) $(f).addEventListener('change', () => car && rebuild()); $('skin').addEventListener('change', () => { if (!car) return; car.skin = $('skin').value; paint = 0; rebuild(); });
for (const k of ['hx', 'hy', 'tx', 'ty']) $(k).addEventListener('input', () => { if (!res) return; car.lamps[k] = +$(k).value; clearTimeout(putDots.t); putDots.t = setTimeout(() => { res.lamps = Core.lampPoints(car); putDots(); draw(); }, 40); });

// ---- opening and converting
async function rebuild() {
  const me = ++job; $('save').disabled = true; busy('Converting'); await pause();
  try { const r = await Core.build(car, { tex: +$('tex').value, interior: $('interior').value }, (t, v) => { if (me === job) busy(t, v); }); if (me !== job) return; res = r; paint = Math.min(paint, r.paints.length - 1); if (paint < 0) paint = 0; show(); facts(); busy(''); }
  catch (e) { if (me === job) { busy(''); tell([e.message]); } }
}
async function open(folder, sample = false) {
  const me = ++job; busy('Opening ' + folder.name); await pause();
  try { const c = await Core.load(folder, t => { if (me === job) busy(t); }); if (me !== job) return; car = c; isSample = sample; donorTouched = false; paint = 0; const o = P?.car; if (o && (o.pack == null || o.pack === folder.name)) { Object.assign(car.spec, o.spec, { from: car.spec.from }); Object.assign(car.lamps, o.lamps); if (o.skin && car.skins.some(k => k.id === o.skin)) car.skin = o.skin; for (const m of car.mats) if (o.roles?.[m.name]) m.role = o.roles[m.name]; donorTouched = true; } car.pack = folder.name; fill(); await rebuild(); }
  catch (e) { if (me === job) { busy(''); tell([e instanceof RangeError ? 'This car is too large for the memory of this browser tab. Close other tabs and try again.' : e.message]); } }
}
function cars(files) { // [{ path, size, read }] -> the car folders among them
  const dirs = new Map(); for (const f of files) { const p = f.path.replace(/\\/g, '/').replace(/^\/+/, ''), l = p.toLowerCase(); if (/__macosx|\/\._/.test(l)) continue; f.path = p; if (l.endsWith('.kn5')) { const d = p.slice(0, p.lastIndexOf('/') + 1); if (!dirs.has(d)) dirs.set(d, []); } }
  const has = (d, re) => files.some(f => f.path.startsWith(d) && re.test(f.path.slice(d.length))); let roots = [...dirs.keys()].filter(d => has(d, /^(ui\/ui_car\.json|data\/car\.ini|data\.acd|skins\/)/i)); if (!roots.length) roots = [...dirs.keys()].filter(d => !has(d, /^(ui\/ui_track|models.*\.ini|data\/surfaces)/i));
  return roots.map(d => { const m = new Map(), size = new Map(); for (const f of files) if (f.path.startsWith(d)) { const k = f.path.slice(d.length).toLowerCase(); m.set(k, f.read); size.set(k, f.size); } m.name = d.split('/').filter(Boolean).pop() || [...m.keys()].find(k => k.endsWith('.kn5')).replace('.kn5', ''); m.bytes = k => size.get(k) || 0; return m; });
}
function choose(files) {
  packs = cars(files); $('carsWrap').hidden = packs.length < 2; if (!packs.length) { busy(''); tell(['No Assetto Corsa car was found there. Choose the car\'s own folder (inside content/cars), or a ZIP that holds it.']); return; }
  $('cars').replaceChildren(...packs.map((p, i) => option(i, p.name))); const at = Math.max(0, packs.findIndex(p => p.name === P?.car?.pack)); $('cars').value = at; open(packs[at]);
}
$('cars').addEventListener('change', () => open(packs[$('cars').value]));
window.CarPage = {
  start(p, files) { P = p; car = res = null; if (P.car) { $('tex').value = P.car.tex; $('interior').value = P.car.interior; } else { $('tex').value = '1024'; $('interior').value = 'simple'; } fit(); if (files) choose(files); else open(Sample.folder(), true); },
  snapshot() { if (!P || !car) return; if (res && model) { const old = [yaw, pitch, dist], bg = scene.background; [yaw, pitch, dist] = [.8, .16, 7.2]; dots.forEach(d => { d.visible = false; }); scene.background = null; floor.visible = false; R.setPixelRatio(1); R.setSize(1000, 520, false); cam.aspect = 1000 / 520; cam.updateProjectionMatrix(); place(); R.render(scene, cam); try { P.shot = $('view').toDataURL('image/webp', .85); } catch { /* no picture then */ } [yaw, pitch, dist] = old; dots.forEach(d => { d.visible = true; }); scene.background = bg; floor.visible = true; fit(); } const { from, ...spec } = car.spec; P.car = { pack: car.pack, spec: JSON.parse(JSON.stringify(spec)), lamps: { ...car.lamps }, skin: car.skin, roles: Object.fromEntries(car.mats.map(m => [m.name, m.role])), tex: $('tex').value, interior: $('interior').value }; },
  fit, get id() { return P?.id; }, ready: () => !!(car && res),
};

// ---- download
$('save').onclick = async () => {
  $('save').disabled = true; let fault = '', done = '';
  try {
    const pics = { picture: await picture(640, 448), thumb: await picture(128, 84) }, p = Core.pack(car, res, pics), blob = new Blob([p.zip], { type: 'application/zip' }), d = await downloads;
    done = p.name; if (d) await d.save({ filename: p.name, data: blob });
    else if (window.claude?.use) fault = 'This view cannot save files. Open the page in a desktop browser on claude.ai and try again.';
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = p.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
  } catch (e) { done = ''; if (e?.code !== 'declined') fault = 'The mod could not be saved: ' + (e?.message || e); }
  $('save').disabled = false; if (fault) tell([fault]); else if (done) Shell.exported(done);
};
// ---- installing as a desktop app (offered only where the Claude desktop app can do it)
if (window.claude?.use) (async () => {
  const d = await window.claude.use('desktop');
  if (d?.app) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256; x.fillStyle = '#4a5257'; x.beginPath(); x.roundRect(8, 8, 240, 240, 52); x.fill(); // a coupe from the side
    x.fillStyle = '#cb7d26'; x.beginPath(); x.moveTo(30, 158); x.quadraticCurveTo(32, 128, 62, 124); x.quadraticCurveTo(92, 84, 132, 84); x.quadraticCurveTo(164, 86, 186, 120); x.quadraticCurveTo(224, 126, 228, 158); x.closePath(); x.fill(); for (const [r, f] of [[25, '#4a5257'], [19, '#ffffff'], [8, '#4a5257']]) for (const w of [76, 182]) { x.fillStyle = f; x.beginPath(); x.arc(w, 158, r, 0, 7); x.fill(); } d.app.dock.setIcon(c.toDataURL('image/png')).catch(() => {}); }
  const i = d?.install, b = $('install'); if (!i) return; const s = await i.state(); if (s !== 'available') return; b.hidden = false;
  b.onclick = async () => { try { await i.request(); if (await i.state() === 'installed') b.hidden = true; } catch { Shell.say('The app was not installed. You can try again, or keep using this page.'); } };
})().catch(() => {});
}
