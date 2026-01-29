import { mailService } from './mailService';
import { classifyEmail, generateSummary, extractEvents } from './nlpService';
import { dbService } from './dbService';
import { BrowserWindow } from 'electron';
import { calendarService } from './calendarService';

export class SyncService {
    async sync(mainWindow?: BrowserWindow) {
        try {
            console.log('Starting sync...');

            // 1. Fetch recent emails
            const emails = await mailService.getRecentEmails(7);
            console.log(`Fetched ${emails.length} emails`);

            let newCount = 0;
            const proposedEvents: any[] = [];

            for (const email of emails) {
                // Check if exists
                if (dbService.emailExists(email.id)) {
                    continue;
                }

                // Process
                const category = classifyEmail(email.subject || '', email.body_summary || '', email.sender || '');
                const summary = generateSummary(email.body_summary || email.snippet || '');
                const events = extractEvents(email.subject || '', email.body_summary || email.snippet || '');

                // Save to DB
                dbService.saveEmail({
                    id: email.id,
                    subject: email.subject || '',
                    sender: email.sender || '',
                    snippet: email.snippet || '',
                    body_summary: summary,
                    category: category,
                    received_at: email.received_at || Date.now(),
                });
                newCount++;

                // Collect events
                if (events && events.length > 0) {
                    events.forEach(e => {
                        proposedEvents.push({
                            originalEmailId: email.id,
                            ...e
                        });
                    });
                }
            }

            console.log(`Sync complete. ${newCount} new emails saved.`);

            // Notify UI about new emails immediately
            if (mainWindow) {
                mainWindow.webContents.send('sync-complete', { newCount });
            }

            // Handle Events Confirmation
            // For each proposed event, ask user (sequentially for now or all at once)
            // Here we act on the prompt's "via ipc popup... confirm"
            // We will send an event to renderer to open the dialog.
            if (proposedEvents.length > 0 && mainWindow) {
                proposedEvents.forEach(event => {
                    mainWindow.webContents.send('confirm-event-creation', event);
                });
            }

            return { newCount, proposedEvents };

        } catch (error) {
            console.error('Sync failed:', error);
            if (mainWindow) {
                mainWindow.webContents.send('sync-error', (error as Error).message);
            }
            throw error;
        }
    }
}

export const syncService = new SyncService();
