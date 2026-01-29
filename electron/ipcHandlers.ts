import { ipcMain, BrowserWindow } from 'electron';
import { authService } from './services/authService';
import { syncService } from './services/syncService';
import { dbService } from './services/dbService';
import { calendarService } from './services/calendarService';


export function registerIpcHandlers() {
    ipcMain.handle('login-google', async () => {
        try {
            await authService.authorize();
            const email = await authService.getUserEmail();
            return { success: true, email };
        } catch (error: any) {
            console.error('Login failed:', error);
            // If error is about credentials, notify UI
            let errorMessage = error.message;
            if (error.response?.data?.error_description) {
                errorMessage = error.response.data.error_description;
            }

            if (errorMessage.includes('No credentials found')) {
                return { success: false, error: 'Credentials missing. Check README.' };
            }
            return { success: false, error: errorMessage };
        }
    });

    ipcMain.handle('logout-google', async () => {
        try {
            authService.logout();
            return { success: true };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('get-user', async () => {
        if (authService.isAuthenticated()) {
            const email = await authService.getUserEmail();
            return { isAuthenticated: true, email };
        }
        return { isAuthenticated: false };
    });

    // We used 'mail:sync' before, but prompt requested 'sync-emails'
    ipcMain.handle('sync-emails', async (event) => {
        try {
            const win = BrowserWindow.fromWebContents(event.sender);
            const result = await syncService.sync(win || undefined);
            return { success: true, ...result };
        } catch (error: any) {
            console.error('Sync error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('confirm-event', async (_, eventDetails) => {
        try {
            const res = await calendarService.createEvent(eventDetails);
            return { success: true, link: res.htmlLink };
        } catch (error: any) {
            console.error('Create event error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('get-emails', async (_, category) => {
        try {
            return dbService.getEmails(category);
        } catch (error) {
            console.error('Get emails error:', error);
            return [];
        }
    });
}
