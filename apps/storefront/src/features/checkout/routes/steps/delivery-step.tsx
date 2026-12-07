'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Loader2, Store, Truck } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Price } from '@/features/pricing/price';
import { useRouter } from '@/platform/i18n/navigation';
import { useCheckout, COURIER_METHOD_CODE, PICKUP_METHOD_CODE } from '../checkout-provider';
import { setShippingMethod as setShippingMethodAction } from '../actions';
import {useTranslations} from 'next-intl';

interface DeliveryStepProps {
  /** Called with the chosen method's code, so the flow can skip the address for pickup. */
  onComplete: (methodCode: string) => void;
}

export default function DeliveryStep({ onComplete }: DeliveryStepProps) {
  const t = useTranslations('Checkout');
  const router = useRouter();
  const { shippingMethods, order } = useCheckout();
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(() => {
    if (order.shippingLines && order.shippingLines.length > 0) {
      return order.shippingLines[0].shippingMethod.id;
    }
    return shippingMethods.length === 1 ? shippingMethods[0].id : null;
  });
  const [submitting, setSubmitting] = useState(false);

  const handleContinue = async () => {
    if (!selectedMethodId) return;

    setSubmitting(true);
    try {
      await setShippingMethodAction(selectedMethodId);
      router.refresh();
      onComplete(shippingMethods.find((m) => m.id === selectedMethodId)?.code ?? '');
    } catch (error) {
      console.error('Error setting shipping method:', error);
    } finally {
      setSubmitting(false);
    }
  };

  if (shippingMethods.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">{t('noShippingMethods')}</p>
      </div>
    );
  }

  // W9: above the delivery limit the courier is not eligible, only pickup is.
  const courierUnavailable = !shippingMethods.some((m) => m.code === COURIER_METHOD_CODE);

  return (
    <div className="space-y-6">
      <h3 className="font-semibold">{t('selectShippingMethod')}</h3>

      {courierUnavailable && (
        <Alert>
          <AlertDescription>{t('deliveryLimitExceeded')}</AlertDescription>
        </Alert>
      )}

      <RadioGroup value={selectedMethodId || ''} onValueChange={setSelectedMethodId}>
        {shippingMethods.map((method) => (
          <Label key={method.id} htmlFor={method.id} className="cursor-pointer">
            <Card className="p-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <RadioGroupItem value={method.id} id={method.id} />
                  {method.code === PICKUP_METHOD_CODE
                    ? <Store className="h-5 w-5 text-muted-foreground" />
                    : <Truck className="h-5 w-5 text-muted-foreground" />}
                  <div>
                    <p className="font-medium">{method.name}</p>
                    {method.description && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {method.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-semibold">
                    {method.priceWithTax === 0
                      ? t('free')
                      : <Price value={method.priceWithTax} currencyCode={order.currencyCode} />}
                  </p>
                </div>
              </div>
            </Card>
          </Label>
        ))}
      </RadioGroup>

      <Button
        onClick={handleContinue}
        disabled={!selectedMethodId || submitting}
        className="w-full"
      >
        {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {t('continue')}
      </Button>
    </div>
  );
}
