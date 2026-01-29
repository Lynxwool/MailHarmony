/// <reference types="vite-plugin-electron/electron-env" />

declare namespace NodeJS {
  interface ProcessEnv {
    /**
     * The built directory structure
     *
     * ```tree
     * ├─┬─┬ dist
     * │ │ └── index.html
     * │ │
     * │ ├─┬ dist-electron
     * │ │ ├── main.js
     * │ │ └── preload.js
     * │
     * ```
     */
    APP_ROOT: string
    /** /dist/ or /public/ */
    VITE_PUBLIC: string
  }
}

// Used in Renderer process, expose in `preload.ts`
// Used in Renderer process, expose in `preload.ts`
interface Window {
  ipcRenderer: import('electron').IpcRenderer
  api: {
    loginGoogle: () => Promise<{ success: boolean; email?: string; error?: string }>;
    logoutGoogle: () => Promise<{ success: boolean; error?: string }>;
    getUser: () => Promise<{ isAuthenticated: boolean; email?: string }>;
    syncEmails: () => Promise<{ success: boolean; newCount?: number; proposedEvents?: any[]; error?: string }>;
    confirmEvent: (eventDetails: any) => Promise<{ success: boolean; link?: string; error?: string }>;
    getEmails: (category?: string) => Promise<any[]>;
    onSyncComplete: (callback: (data: any) => void) => () => void;
    onSyncError: (callback: (msg: string) => void) => () => void;
    onConfirmEvent: (callback: (event: any) => void) => () => void;
  }
}
