import { google } from 'googleapis';
import { authService } from './authService';

export interface EmailMessage {
    id: string;
    threadId: string;
    snippet: string;
    internalDate: string; // string representation of long
    payload: {
        headers: { name: string; value: string }[];
        body: { data?: string };
        parts?: any[];
    };
    // Parsed fields
    subject?: string;
    sender?: string;
    body_summary?: string;
    received_at?: number;
}

export class MailService {
    async getRecentEmails(days: number = 7): Promise<EmailMessage[]> {
        const auth = authService.getClient();
        if (!auth) throw new Error('Not authenticated');

        const gmail = google.gmail({ version: 'v1', auth });

        // Calculate timestamp for 7 days ago
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - days);
        const seconds = Math.floor(oneWeekAgo.getTime() / 1000);

        try {
            // 1. List messages
            const res = await gmail.users.messages.list({
                userId: 'me',
                q: `after:${seconds}`,
                maxResults: 50, // Limit for performance demo
            });

            const messages = res.data.messages || [];
            if (messages.length === 0) return [];

            console.log(`Found ${messages.length} messages`);

            // 2. Fetch details (Batch / Parallel)
            // Note: For true batching we'd use a multipart request, but Promise.all is often sufficient for <100 items
            const emailDetails = await Promise.all(
                messages.map(async (msg) => {
                    try {
                        const detail = await gmail.users.messages.get({
                            userId: 'me',
                            id: msg.id!,
                            format: 'full',
                        });
                        return this.parseEmail(detail.data as any);
                    } catch (e) {
                        console.error(`Failed to fetch message ${msg.id}`, e);
                        return null;
                    }
                })
            );

            return emailDetails.filter((e): e is EmailMessage => e !== null);

        } catch (error) {
            console.error('Error fetching emails:', error);
            throw error;
        }
    }

    private parseEmail(data: any): EmailMessage {
        const headers = data.payload?.headers || [];
        const subject = headers.find((h: any) => h.name.toLowerCase() === 'subject')?.value || '(No Subject)';
        const sender = headers.find((h: any) => h.name.toLowerCase() === 'from')?.value || 'Unknown';

        // Body extraction logic
        let body = data.snippet || '';
        // If we wanted full body, we'd traverse payload.parts. 
        // For now snippet is good for summary, or we can decode payload.body.data if needed.

        return {
            id: data.id,
            threadId: data.threadId,
            snippet: data.snippet,
            internalDate: data.internalDate,
            payload: data.payload,
            subject,
            sender,
            body_summary: body,
            received_at: parseInt(data.internalDate, 10)
        };
    }
}

export const mailService = new MailService();
