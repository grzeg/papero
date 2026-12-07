'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Field, FieldLabel, FieldError, FieldGroup } from '@/components/ui/field';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useForm, Controller } from 'react-hook-form';
import { Loader2, AlertCircle } from 'lucide-react';
import { Link, useRouter } from '@/platform/i18n/navigation';
import { setCustomerForOrder, SetCustomerForOrderResult, setOrderDetails } from '../actions';
import { useCheckout } from '../checkout-provider';
import {useTranslations} from 'next-intl';

interface ContactStepProps {
  onComplete: () => void;
}

interface ContactFormData {
  emailAddress: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  wantsInvoice: boolean;
  invoiceNip: string;
  invoiceCompanyName: string;
  referralSource: string;
}

const REFERRAL_SOURCES = ['google', 'ad', 'referral', 'other'] as const;

export default function ContactStep({ onComplete }: ContactStepProps) {
  const t = useTranslations('Checkout');
  const router = useRouter();
  const { order } = useCheckout();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SetCustomerForOrderResult | null>(null);
  const [nipError, setNipError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ContactFormData>({
    defaultValues: {
      emailAddress: order.customer?.emailAddress ?? '',
      firstName: order.customer?.firstName ?? '',
      lastName: order.customer?.lastName ?? '',
      phoneNumber: order.customer?.phoneNumber ?? '',
      wantsInvoice: order.customFields?.wantsInvoice ?? false,
      invoiceNip: order.customFields?.invoiceNip ?? '',
      invoiceCompanyName: order.customFields?.invoiceCompanyName ?? '',
      referralSource: order.customFields?.referralSource ?? '',
    },
  });
  const wantsInvoice = watch('wantsInvoice');

  function getErrorMessage(error: SetCustomerForOrderResult) {
    if (error.success) return null;

    switch (error.errorCode) {
      case 'EMAIL_CONFLICT':
        return t('emailConflict');
      case 'GUEST_CHECKOUT_DISABLED':
        return t('guestCheckoutDisabled');
      case 'NO_ACTIVE_ORDER':
        return (
          <>
            {t('cartEmpty')}{' '}
            <Link href="/" className="underline hover:no-underline">
              {t('cartEmptyShop')}
            </Link>
          </>
        );
      default:
        return error.message;
    }
  }

  const onSubmit = async (data: ContactFormData) => {
    setLoading(true);
    setError(null);
    setNipError(null);

    try {
      const { emailAddress, firstName, lastName, phoneNumber } = data;
      const result = await setCustomerForOrder({ emailAddress, firstName, lastName, phoneNumber });
      if (!result.success) {
        setError(result);
        return;
      }

      const details = await setOrderDetails(data);
      if (!details.success) {
        if (data.wantsInvoice) setNipError(t('invalidNip'));
        else setError({ success: false, errorCode: 'UNKNOWN', message: details.message });
        return;
      }

      router.refresh();
      onComplete();
    } catch (err) {
      console.error('Error setting customer:', err);
      setError({ success: false, errorCode: 'UNKNOWN', message: t('unexpectedError') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && !error.success && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{getErrorMessage(error)}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <Field className="col-span-2">
              <FieldLabel htmlFor="emailAddress">{t('emailAddress')}</FieldLabel>
              <Input
                id="emailAddress"
                type="email"
                {...register('emailAddress', {
                  required: t('emailRequired'),
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: t('invalidEmail'),
                  },
                })}
              />
              <FieldError>{errors.emailAddress?.message}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="firstName">{t('firstName')}</FieldLabel>
              <Input
                id="firstName"
                {...register('firstName', { required: t('firstNameRequired') })}
              />
              <FieldError>{errors.firstName?.message}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="lastName">{t('lastName')}</FieldLabel>
              <Input
                id="lastName"
                {...register('lastName', { required: t('lastNameRequired') })}
              />
              <FieldError>{errors.lastName?.message}</FieldError>
            </Field>

            <Field className="col-span-2">
              <FieldLabel htmlFor="phoneNumber">{t('phoneNumber')}</FieldLabel>
              <Input
                id="phoneNumber"
                type="tel"
                autoComplete="tel"
                {...register('phoneNumber', { required: t('phoneRequired') })}
              />
              <FieldError>{errors.phoneNumber?.message}</FieldError>
            </Field>

            <div className="col-span-2 flex items-center gap-2">
              <Controller
                name="wantsInvoice"
                control={control}
                render={({ field }) => (
                  <Checkbox
                    id="wantsInvoice"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                  />
                )}
              />
              <label htmlFor="wantsInvoice" className="text-sm font-medium leading-none">
                {t('wantsInvoice')}
              </label>
            </div>

            {wantsInvoice && (
              <>
                <Field>
                  <FieldLabel htmlFor="invoiceNip">{t('invoiceNip')}</FieldLabel>
                  <Input
                    id="invoiceNip"
                    inputMode="numeric"
                    aria-invalid={Boolean(errors.invoiceNip || nipError)}
                    {...register('invoiceNip', {
                      required: t('invoiceNipRequired'),
                      onChange: () => setNipError(null),
                    })}
                  />
                  <FieldError>{errors.invoiceNip?.message ?? nipError}</FieldError>
                </Field>
                <Field>
                  <FieldLabel htmlFor="invoiceCompanyName">{t('invoiceCompanyName')}</FieldLabel>
                  <Input
                    id="invoiceCompanyName"
                    autoComplete="organization"
                    {...register('invoiceCompanyName', { required: t('invoiceCompanyNameRequired') })}
                  />
                  <FieldError>{errors.invoiceCompanyName?.message}</FieldError>
                </Field>
              </>
            )}

            <Field className="col-span-2">
              <FieldLabel htmlFor="referralSource">{t('referralSource')}</FieldLabel>
              <NativeSelect id="referralSource" {...register('referralSource')}>
                <NativeSelectOption value="">{t('referralNone')}</NativeSelectOption>
                {REFERRAL_SOURCES.map((source) => (
                  <NativeSelectOption key={source} value={source}>
                    {t(`referral.${source}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          </div>

          <Button type="submit" disabled={loading} className="w-full mt-4">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t('continue')}
          </Button>
        </FieldGroup>
      </form>
    </div>
  );
}
