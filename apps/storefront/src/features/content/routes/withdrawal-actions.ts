'use server';

import config from '@payload-config';
import {getTranslations} from 'next-intl/server';
import {getPayload} from 'payload';

export type WithdrawalState = {status: 'idle' | 'sent' | 'error'; message?: string};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(data: FormData, name: string, max: number): string {
    const value = data.get(name);
    return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Works without an account and for any order state (W16). The owner checks the deadline.
export async function submitWithdrawal(_previous: WithdrawalState, data: FormData): Promise<WithdrawalState> {
    const t = await getTranslations('Withdrawal');

    // Honeypot: real visitors never see this field.
    if (field(data, 'website', 200)) return {status: 'sent'};

    const orderCode = field(data, 'orderCode', 50);
    const fullName = field(data, 'fullName', 200);
    const email = field(data, 'email', 200);
    const note = field(data, 'note', 2000);
    if (!orderCode || !fullName || !EMAIL_PATTERN.test(email)) {
        return {status: 'error', message: t('invalid')};
    }

    try {
        const payload = await getPayload({config});
        await payload.create({collection: 'withdrawals', data: {orderCode, fullName, email, note, status: 'new'}});
    } catch (error) {
        console.error('Saving withdrawal failed', error);
        return {status: 'error', message: t('failed')};
    }
    return {status: 'sent'};
}
