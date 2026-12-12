const { app, BrowserWindow, protocol, dialog, ipcMain, shell } = require('electron');
const explore = require('./explore');
let autoUpdater = null;
try { autoUpdater = require('electron-updater').autoUpdater; } catch (e) { /* sem atualização automática */ }
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, 'src');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.pfb': 'application/octet-stream'
};

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
]);

// Registro de erros: <pasta de dados do app>/log.txt
function logFile() { return path.join(app.getPath('userData'), 'log.txt'); }
function log(msg) {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.appendFileSync(logFile(), new Date().toISOString() + ' ' + msg + '\n');
  } catch (e) { /* ignora */ }
}
process.on('uncaughtException', (e) => {
  log('uncaughtException ' + (e && e.stack || e));
  try { dialog.showErrorBox('Akademia', String(e && e.stack || e) + '\n\nRegistro: ' + logFile()); } catch (_) { /* ignora */ }
});
process.on('unhandledRejection', (e) => log('unhandledRejection ' + (e && e.stack || e)));

let win = null;
let loaded = false;
const pending = [];
const pdfArgs = (argv) => argv.slice(1).filter((a) => /\.pdf$/i.test(a) && fs.existsSync(a));

function sendFile(p) {
  try { win.webContents.send('open-file', path.basename(p), fs.readFileSync(p)); } catch (e) { log('sendFile ' + e); }
}
function openPaths(list) {
  list.forEach((p) => (win && loaded ? sendFile(p) : pending.push(p)));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 640, minHeight: 480,
    title: 'Akademia', backgroundColor: '#0f1720', autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.removeMenu();
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('did-finish-load', () => {
    loaded = true;
    pending.splice(0).forEach(sendFile);
  });
  win.webContents.on('did-fail-load', (_e, code, desc, url) => log('did-fail-load ' + code + ' ' + desc + ' ' + url));
  win.webContents.on('render-process-gone', (_e, d) => log('render-process-gone ' + JSON.stringify(d)));
  win.webContents.on('console-message', (_e, level, message) => { if (level >= 2) log('pagina: ' + message); });
  // Ctrl+Shift+I abre as ferramentas de diagnóstico
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.control && input.shift && input.key.toLowerCase() === 'i') win.webContents.toggleDevTools();
  });
  win.loadURL('app://local/index.html');
}

// Atualização automática: confere as versões publicadas no GitHub
function setupUpdates() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.logger = { info: (m) => log('atualizador: ' + m), warn: (m) => log('atualizador: ' + m), error: (m) => log('atualizador: ' + m), debug: () => {} };
  autoUpdater.on('error', (e) => log('atualizador erro: ' + (e && e.message || e)));
  autoUpdater.on('update-downloaded', async (info) => {
    const r = await dialog.showMessageBox(win, {
      type: 'info', buttons: ['Reiniciar agora', 'Depois'], defaultId: 0, cancelId: 1,
      title: 'Atualização pronta',
      message: 'A versão ' + info.version + ' do Akademia foi baixada.',
      detail: 'Reiniciar agora para instalar? Se escolher Depois, ela será instalada quando você fechar o app.'
    });
    if (r.response === 0) autoUpdater.quitAndInstall();
  });
  const check = () => autoUpdater.checkForUpdates().catch((e) => log('atualizador falhou: ' + (e && e.message || e)));
  check();
  setInterval(check, 6 * 60 * 60 * 1000);
}

ipcMain.handle('app-version', () => app.getVersion());
ipcMain.handle('check-update', async () => {
  if (!autoUpdater || !app.isPackaged) return { ok: false, error: 'indisponível nesta execução' };
  try {
    const r = await autoUpdater.checkForUpdates();
    return { ok: true, current: app.getVersion(), latest: r && r.updateInfo && r.updateInfo.version };
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
});

ipcMain.handle('explore:search', (e, src, q, page) => explore.search(src, q, page).catch((err) => ({ error: String((err && err.message) || err) })));
ipcMain.handle('explore:download', async (e, src, id) => {
  try { const r = await explore.download(src, id, (got, total) => { try { e.sender.send('explore:progress', id, got, total); } catch (x) { /* janela fechada */ } }); return { ok: true, name: r.name, bytes: r.bytes }; }
  catch (err) { log('explore: ' + ((err && err.message) || err)); return { ok: false, error: String((err && err.message) || err) }; }
});
ipcMain.handle('explore:open', (e, url) => { if (explore.canOpen(url)) shell.openExternal(url); });

app.on('child-process-gone', (_e, d) => log('child-process-gone ' + JSON.stringify(d)));

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); openPaths(pdfArgs(argv)); }
  });
  app.on('open-file', (e, p) => { e.preventDefault(); openPaths([p]); }); // macOS
  app.whenReady().then(() => {
    log('iniciado, raiz=' + ROOT);
    protocol.handle('app', (req) => {
      try {
        let p = decodeURIComponent(new URL(req.url).pathname);
        if (p === '/') p = '/index.html';
        const full = path.normalize(path.join(ROOT, p));
        if (!full.startsWith(ROOT)) return new Response('Acesso negado', { status: 403 });
        const body = fs.readFileSync(full);
        return new Response(body, { headers: { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' } });
      } catch (e) {
        log('arquivo nao encontrado: ' + req.url + ' ' + e.message);
        return new Response('Nao encontrado', { status: 404 });
      }
    });
    openPaths(pdfArgs(process.argv));
    createWindow();
    setupUpdates();
    app.on('window-all-closed', () => app.quit());
  });
}
