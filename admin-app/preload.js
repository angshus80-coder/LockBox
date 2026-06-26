const { contextBridge, clipboard } = require('electron');

contextBridge.exposeInMainWorld('lockbox', {
  copyText: (text) => clipboard.writeText(String(text || ''))
});

