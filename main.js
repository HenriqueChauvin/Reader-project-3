const { app, BrowserWindow, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, 'src');
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

let win = null;
let loaded = false;
const pending = [];
const pdfArgs = (argv) => argv.slice(1).filter((a) => /\.pdf$/i.test(a) && fs.existsSync(a));

function sendFile(p) {
  try { win.webContents.send('open-file', path.basename(p), fs.readFileSync(p)); } catch (e) { /* ignora */ }
}
function openPaths(list) {
  list.forEach((p) => (win && loaded ? sendFile(p) : pending.push(p)));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 640, minHeight: 480,
    title: 'Chauvin Reading', backgroundColor: '#0f1720', autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('did-finish-load', () => {
    loaded = true;
    pending.splice(0).forEach(sendFile);
  });
  win.loadURL('app://local/index.html');
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); openPaths(pdfArgs(argv)); }
  });
  app.on('open-file', (e, p) => { e.preventDefault(); openPaths([p]); }); // macOS
  app.whenReady().then(() => {
    protocol.handle('app', (req) => {
      let p = decodeURIComponent(new URL(req.url).pathname);
      if (p === '/') p = '/index.html';
      const full = path.normalize(path.join(ROOT, p));
      if (!full.startsWith(ROOT)) return new Response('Acesso negado', { status: 403 });
      return net.fetch(pathToFileURL(full).toString());
    });
    openPaths(pdfArgs(process.argv));
    createWindow();
    app.on('window-all-closed', () => app.quit());
  });
}
