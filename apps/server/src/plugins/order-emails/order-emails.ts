// Link rules for customer mails (W15). Kept free of Vendure imports so they
// can be tested alone.

/** The owner types the tracking link by hand. Only web links go into a mail. */
export function isWebLink(value: string): boolean {
    try {
        const { protocol } = new URL(value);
        return protocol === 'https:' || protocol === 'http:';
    } catch {
        return false;
    }
}
