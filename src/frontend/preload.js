const { contextBridge, ipcRenderer } = require('electron');
const path = require('path');
const fs = require('fs');
const configPath = path.join(__dirname, '../../config.json');

// Load config once
let config = {};
try {
  const configData = fs.readFileSync(configPath, 'utf8');
  config = JSON.parse(configData);
} catch (error) {
  console.error('Error reading config:', error);
}

contextBridge.exposeInMainWorld('Bridge', {
  getConfig: () => ipcRenderer.sendSync('getConfig'),
  local_token_username: (token, username) => ipcRenderer.send('local_token_username', token, username),
  getTokenAndUsernameFromLocalJson: () => ipcRenderer.sendSync('getTokenAndUsernameFromLocalJson'),
  local_storage_token: (token) => ipcRenderer.send('local_storage_token', token),
  manual_client_token: (token, username) => ipcRenderer.send('manual_client_token', token, username),
  bridge_retrive_alert: (alert_id) => ipcRenderer.send('bridge_retrive_alert', alert_id),
  system_username: () => config.logon_name || 'alex', // Use config username
  system_hostname: () => ipcRenderer.sendSync('system_hostname'),
  registry_reset: () => ipcRenderer.send('registry-reset'),
  logout: () => ipcRenderer.send('logout'),
  hide_main_window: () => ipcRenderer.send('hide-main-window')
});