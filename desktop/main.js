// The converter as a desktop app: one window on the offline page. The page gets no access to the computer beyond what a browser gives it.
const { app, BrowserWindow, Menu, shell, session, dialog } = require('electron');
const path = require('path');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=4096'); // very large maps
app.commandLine.appendSwitch('ignore-gpu-blocklist');
const page = path.join(__dirname, 'app', 'index.html');
let win = null;
function open() {
  win = new BrowserWindow({ width: 1280, height: 760, minWidth: 380, minHeight: 480, backgroundColor: '#1b1e1e', title: 'Assetto to GT4 converter', icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } });
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('render-process-gone', (_, d) => { if (d.reason === 'clean-exit') return; dialog.showErrorBox('The converter had to stop', d.reason === 'oom' ? 'This track needed more memory than this computer could give. Close other programs, choose lighter scenery and try again.' : 'Something went wrong. The converter will open again.'); win?.reload(); });
  win.loadFile(page);
}
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
    session.defaultSession.setSpellCheckerEnabled(false);
    session.defaultSession.setPermissionRequestHandler((_, what, done) => done(what === 'fullscreen'));
    session.defaultSession.on('will-download', (_, item) => { const to = process.env.CONVERTER_SAVE_TO; if (to) item.setSavePath(path.join(to, item.getFilename())); else item.setSaveDialogOptions({ title: 'Save the GT4 mod', defaultPath: path.join(app.getPath('downloads'), item.getFilename()), filters: [{ name: 'GT4 Revisited mod', extensions: ['zip'] }] }); });
    open(); app.on('activate', () => { if (!win) open(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
