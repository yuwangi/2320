const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Add any IPC bridges here if needed
  // For now, the frontend communicates with the Docker backend via HTTP/WS
});
