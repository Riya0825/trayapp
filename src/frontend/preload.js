const { contextBridge, ipcRenderer } = require("electron");


contextBridge.exposeInMainWorld("Bridge", {
    bridge_retrive_alert: (alert_id) => {
    ipcRenderer.send("bridge_retrive_alert",alert_id);
  },
  getConfig: () => {
    return ipcRenderer.sendSync("getConfig");
  },
  registry_reset: () => {
    return ipcRenderer.sendSync("registry-reset");
  },
  local_token_username: (token, username) => {
    ipcRenderer.send("local_token_username",token,username)
  },
  system_username: () => {
    return ipcRenderer.sendSync("system_username");
  },
  system_hostname: () => {
    return ipcRenderer.sendSync("system_hostname");
  },
  getTokenAndUsernameFromLocalJson: () => {
    return ipcRenderer.sendSync("getTokenAndUsernameFromLocalJson");
  },
  logout: () => {
  return ipcRenderer.sendSync("logout");
},
});