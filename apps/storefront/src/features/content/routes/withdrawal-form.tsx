'use client';

import {useActionState} from 'react';
import {useTranslations} from 'next-intl';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {submitWithdrawal, type WithdrawalState} from './withdrawal-actions';

export function WithdrawalForm() {
    const t = useTranslations('Withdrawal');
    const [state, action, pending] = useActionState<WithdrawalState, FormData>(submitWithdrawal, {status: 'idle'});

    if (state.status === 'sent') {
        return <p role="status" className="rounded-md border border-border p-4">{t('sent')}</p>;
    }

    return (
        <form action={action} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="orderCode">{t('orderCode')}</Label>
                <Input id="orderCode" name="orderCode" required maxLength={50} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="fullName">{t('fullName')}</Label>
                <Input id="fullName" name="fullName" required maxLength={200} autoComplete="name" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="email">{t('email')}</Label>
                <Input id="email" name="email" type="email" required maxLength={200} autoComplete="email" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="note">{t('note')}</Label>
                <textarea
                    id="note"
                    name="note"
                    rows={4}
                    maxLength={2000}
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                />
            </div>
            <div aria-hidden className="hidden">
                <input name="website" tabIndex={-1} autoComplete="off" />
            </div>
            {state.status === 'error' && <p role="alert" className="text-sm text-destructive">{state.message}</p>}
            <Button type="submit" disabled={pending}>{pending ? t('sending') : t('submit')}</Button>
        </form>
    );
}
