import {Clock} from 'lucide-react';
import {useTranslations} from 'next-intl';
import {orderLeadTimeDays, type LeadTimeData} from '@/features/products/lead-time';

/** W10: one line saying how long the whole order takes before it ships. */
export function LeadTimeNote({products}: {products: Array<LeadTimeData | null | undefined>}) {
    const t = useTranslations('Product');
    const days = orderLeadTimeDays(products);
    return (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4 mt-0.5 flex-shrink-0"/>
            <span>{days > 0 ? t('leadTime.days', {days}) : t('leadTime.none')}</span>
        </p>
    );
}
