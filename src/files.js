// Files the person picks or drops, as a list of { path, size, read }, and saving a file for them.
window.Files = {
  one: (f, path) => ({ path, size: f.size, blob: f, read: async () => new Uint8Array(await f.arrayBuffer()) }),
  picked: list => [...list].map(f => Files.one(f, f.webkitRelativePath || f.name)),
  async zip(file) { const buf = new Uint8Array(await file.arrayBuffer()), list = []; fflate.unzipSync(buf, { filter: f => { if (!f.name.endsWith('/')) list.push({ path: f.name, size: f.originalSize, read: async () => fflate.unzipSync(buf, { filter: g => g.name === f.name })[f.name] }); return false; } }); return list; },
  async dropped(e) { // -> { folder: true, files } or { file }
    const ent = [...e.dataTransfer.items].map(i => i.webkitGetAsEntry?.()).filter(Boolean), one = e.dataTransfer.files[0]; if (!ent.some(x => x.isDirectory)) return { file: one };
    const files = [], walk = async x => { if (x.isFile) files.push(Files.one(await new Promise((a, b) => x.file(a, b)), x.fullPath)); else { const r = x.createReader(); for (;;) { const l = await new Promise((a, b) => r.readEntries(a, b)); if (!l.length) break; for (const y of l) await walk(y); } } }; for (const x of ent) await walk(x); return { folder: true, files };
  },
  downloads: window.claude?.use ? window.claude.use('downloads').catch(() => null) : null,
  async save(name, data, type = 'application/zip') { // -> '' or what went wrong
    try { const blob = new Blob([data], { type }), d = await Files.downloads; if (d) await d.save({ filename: name, data: blob }); else if (window.claude?.use) return 'This view cannot save files. Open the page in a desktop browser on claude.ai and try again.'; else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); } return ''; }
    catch (e) { return e?.code === 'declined' ? '' : 'The file could not be saved: ' + (e?.message || e); }
  },
};
