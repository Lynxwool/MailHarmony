/// <reference types="vite/client" />

interface SyncResult {
    success: boolean;
    needsAuth?: boolean;
    error?: string;
}

interface AuthResult {
    success: boolean;
    needsAuth?: boolean;
    error?: string;
}

interface Window {
    ipcRenderer: import('electron').IpcRenderer
    api: {
        login: () => Promise<AuthResult>
        checkAuth: () => Promise<boolean>
        syncEmails: () => Promise<SyncResult>
        getEmails: (category?: string) => Promise<any[]>
        getStats: () => Promise<any[]>
    }
}
