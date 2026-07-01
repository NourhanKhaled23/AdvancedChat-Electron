const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
  quit: () => ipcRenderer.send('window:quit'),

  // Notifications
  showNotification: (title, body) => ipcRenderer.send('notification:show', { title, body }),

  // Platform info
  platform: process.platform,
  version: process.env.npm_package_version,
});
