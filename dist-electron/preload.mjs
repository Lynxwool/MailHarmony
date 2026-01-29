"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("ipcRenderer", {
  on(...args) {
    const [channel, listener] = args;
    return electron.ipcRenderer.on(channel, (event, ...args2) => listener(event, ...args2));
  },
  off(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.off(channel, ...omit);
  },
  send(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.send(channel, ...omit);
  },
  invoke(...args) {
    const [channel, ...omit] = args;
    return electron.ipcRenderer.invoke(channel, ...omit);
  },
  removeAllListeners(...args) {
    const [channel] = args;
    return electron.ipcRenderer.removeAllListeners(channel);
  }
});
electron.contextBridge.exposeInMainWorld("api", {
  loginGoogle: () => electron.ipcRenderer.invoke("login-google"),
  logoutGoogle: () => electron.ipcRenderer.invoke("logout-google"),
  getUser: () => electron.ipcRenderer.invoke("get-user"),
  syncEmails: () => electron.ipcRenderer.invoke("sync-emails"),
  confirmEvent: (eventDetails) => electron.ipcRenderer.invoke("confirm-event", eventDetails),
  getEmails: (category) => electron.ipcRenderer.invoke("get-emails", category),
  onSyncComplete: (callback) => {
    const listener = (_, data) => callback(data);
    electron.ipcRenderer.on("sync-complete", listener);
    return () => electron.ipcRenderer.off("sync-complete", listener);
  },
  onSyncError: (callback) => {
    const listener = (_, msg) => callback(msg);
    electron.ipcRenderer.on("sync-error", listener);
    return () => electron.ipcRenderer.off("sync-error", listener);
  },
  onConfirmEvent: (callback) => {
    const listener = (_, event) => callback(event);
    electron.ipcRenderer.on("confirm-event-creation", listener);
    return () => electron.ipcRenderer.off("confirm-event-creation", listener);
  }
});
