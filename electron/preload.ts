import { ipcRenderer, contextBridge } from 'electron'

contextBridge.exposeInMainWorld('ipcRenderer', {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args
    return ipcRenderer.on(channel, (event, ...args) => listener(event, ...args))
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args
    return ipcRenderer.off(channel, ...omit)
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args
    return ipcRenderer.send(channel, ...omit)
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args
    return ipcRenderer.invoke(channel, ...omit)
  },
  removeAllListeners(...args: Parameters<typeof ipcRenderer.removeAllListeners>) {
    const [channel] = args
    return ipcRenderer.removeAllListeners(channel)
  }
})

contextBridge.exposeInMainWorld('api', {
  loginGoogle: () => ipcRenderer.invoke('login-google'),
  logoutGoogle: () => ipcRenderer.invoke('logout-google'),
  getUser: () => ipcRenderer.invoke('get-user'),
  syncEmails: () => ipcRenderer.invoke('sync-emails'),
  confirmEvent: (eventDetails: any) => ipcRenderer.invoke('confirm-event', eventDetails),
  getEmails: (category?: string) => ipcRenderer.invoke('get-emails', category),

  onSyncComplete: (callback: (data: any) => void) => {
    const listener = (_: any, data: any) => callback(data);
    ipcRenderer.on('sync-complete', listener);
    return () => ipcRenderer.off('sync-complete', listener);
  },
  onSyncError: (callback: (msg: string) => void) => {
    const listener = (_: any, msg: string) => callback(msg);
    ipcRenderer.on('sync-error', listener);
    return () => ipcRenderer.off('sync-error', listener);
  },
  onConfirmEvent: (callback: (event: any) => void) => {
    const listener = (_: any, event: any) => callback(event);
    ipcRenderer.on('confirm-event-creation', listener);
    return () => ipcRenderer.off('confirm-event-creation', listener);
  }
})
