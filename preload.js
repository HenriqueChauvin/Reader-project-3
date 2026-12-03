const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('chauvin', {
  onOpenFile: (cb) => ipcRenderer.on('open-file', (_e, name, bytes) => cb(name, bytes)),
  getVersion: () => ipcRenderer.invoke('app-version'),
  checkUpdate: () => ipcRenderer.invoke('check-update')
});
