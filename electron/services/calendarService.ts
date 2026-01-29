import { google } from 'googleapis';
import { authService } from './authService';

export interface CalendarEvent {
    summary: string;
    description: string;
    location?: string;
    start: {
        dateTime: string; // ISO string
        timeZone?: string;
    };
    end: {
        dateTime: string; // ISO string
        timeZone?: string;
    };
}

export class CalendarService {
    async createEvent(event: CalendarEvent): Promise<any> {
        const auth = authService.getClient();
        if (!auth) throw new Error('Not authenticated');

        const calendar = google.calendar({ version: 'v3', auth });

        try {
            const res = await calendar.events.insert({
                calendarId: 'primary',
                requestBody: event,
            });
            console.log('Event created:', res.data.htmlLink);
            return res.data;
        } catch (error) {
            console.error('Error creating calendar event:', error);
            throw error;
        }
    }

    async listUpcomingEvents(maxResults: number = 10): Promise<any[]> {
        const auth = authService.getClient();
        if (!auth) throw new Error('Not authenticated');

        const calendar = google.calendar({ version: 'v3', auth });

        try {
            const res = await calendar.events.list({
                calendarId: 'primary',
                timeMin: (new Date()).toISOString(),
                maxResults,
                singleEvents: true,
                orderBy: 'startTime',
            });
            return res.data.items || [];
        } catch (error) {
            console.error('Error listing events:', error);
            throw error;
        }
    }
}

export const calendarService = new CalendarService();
