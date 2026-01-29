import nlp from 'compromise';

// Classification Categories
export enum Category {
    URGENT = 'urgent',
    SHOPPING = 'shopping',
    SOCIAL = 'social',
    WORK = 'work',
    OTHER = 'other'
}

export function classifyEmail(subject: string, body: string, _sender: string): Category {
    const text = (subject + " " + body).toLowerCase();
    const doc = nlp(text);

    if (doc.has('urgent') || doc.has('asap') || doc.has('immediately')) {
        return Category.URGENT;
    }

    if (doc.has('order') || doc.has('receipt') || doc.has('invoice') || doc.has('confirming order')) {
        return Category.SHOPPING;
    }

    if (doc.has('invite') || doc.has('party') || doc.has('friend') || doc.has('beer') || doc.has('dinner')) {
        return Category.SOCIAL;
    }

    if (doc.has('meeting') || doc.has('report') || doc.has('project') || doc.has('deadline') || doc.has('client')) {
        return Category.WORK;
    }

    return Category.WORK; // Default to work for productivity app? Or Other. Let's default to Work for now as per user persona.
}

export function generateSummary(body: string): string {
    // Simple summary: First 3 sentences + any sentence with money or date
    const doc = nlp(body);
    const sentences = doc.sentences().out('array');

    // Custom logic
    const importantSentences = sentences.filter((s: string) => {
        const d = nlp(s);
        return d.has('#Money') || d.has('#Date');
    });

    const firstFew = sentences.slice(0, 3);

    // Combine unique sentences
    const summarySet = new Set([...firstFew, ...importantSentences]);
    return Array.from(summarySet).join(' ').slice(0, 300); // Limit to 300 chars approx
}

export function extractEvents(subject: string, body: string) {
    const doc = nlp(body);
    const dates = doc.dates().json();

    // Very basic extraction - improvement needed for production
    if (dates.length > 0) {
        return (dates as any[]).map((d: any) => ({
            summary: subject,
            start: d.date, // compromise date object
        }));
    }
    return [];
}
