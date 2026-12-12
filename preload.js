const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('chauvin', {
  onOpenFile: (cb) => ipcRenderer.on('open-file', (_e, name, bytes) => cb(name, bytes)),
  getVersion: () => ipcRenderer.invoke('app-version'),
  checkUpdate: () => ipcRenderer.invoke('check-update'),
  explore: {
    search: (src, q, page) => ipcRenderer.invoke('explore:search', src, q, page),
    download: (src, id) => ipcRenderer.invoke('explore:download', src, id),
    open: (url) => ipcRenderer.invoke('explore:open', url),
    onProgress: (cb) => ipcRenderer.on('explore:progress', (_e, id, got, total) => cb(id, got, total))
  }
});
