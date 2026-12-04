'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel, FieldError, FieldGroup } from '@/components/ui/field';
import { useForm, Controller } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { useRouter } from '@/platform/i18n/navigation';
import { useCheckout } from '../checkout-provider';
import { setShippingAddress } from '../actions';
import { CountrySelect } from '@/components/ui/country-select';
import {useTranslations} from 'next-intl';

interface ShippingAddressStepProps {
  onComplete: () => void;
}

interface AddressFormData {
  fullName: string;
  streetLine1: string;
  streetLine2?: string;
  city: string;
  province: string;
  postalCode: string;
  countryCode: string;
  phoneNumber: string;
  company?: string;
}

export default function ShippingAddressStep({ onComplete }: ShippingAddressStepProps) {
  const t = useTranslations('Checkout');
  const router = useRouter();
  const { countries, order } = useCheckout();
  const [loading, setLoading] = useState(false);
  const [useSameForBilling, setUseSameForBilling] = useState(true);

  const defaultCountryCode = countries.find(c => c.code === 'PL')?.code || countries[0]?.code || 'PL';

  const getDefaultFormValues = (): Partial<AddressFormData> => {
    const customerFullName = order.customer
      ? `${order.customer.firstName} ${order.customer.lastName}`.trim()
      : '';

    if (order.shippingAddress?.streetLine1) {
      return {
        fullName: order.shippingAddress.fullName || customerFullName,
        streetLine1: order.shippingAddress.streetLine1 || '',
        streetLine2: order.shippingAddress.streetLine2 || '',
        city: order.shippingAddress.city || '',
        province: order.shippingAddress.province || '',
        postalCode: order.shippingAddress.postalCode || '',
        countryCode: countries.find(c => c.name === order.shippingAddress?.country)?.code || defaultCountryCode,
        phoneNumber: order.shippingAddress.phoneNumber || order.customer?.phoneNumber || '',
        company: order.shippingAddress.company || '',
      };
    }
    return {
      fullName: customerFullName,
      countryCode: defaultCountryCode,
      phoneNumber: order.customer?.phoneNumber || '',
    };
  };

  const { register, handleSubmit, formState: { errors }, control } = useForm<AddressFormData>({
    defaultValues: getDefaultFormValues()
  });

  const onSubmit = async (data: AddressFormData) => {
    setLoading(true);
    try {
      await setShippingAddress(data, useSameForBilling);
      router.refresh();
      onComplete();
    } catch (error) {
      console.error('Error setting address:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <Field className="col-span-2">
              <FieldLabel htmlFor="fullName">{t('fullName')}</FieldLabel>
              <Input
                id="fullName"
                {...register('fullName', { required: t('fullNameRequired') })}
              />
              <FieldError>{errors.fullName?.message}</FieldError>
            </Field>

            <Field className="col-span-2">
              <FieldLabel htmlFor="company">{t('company')}</FieldLabel>
              <Input id="company" {...register('company')} />
            </Field>

            <Field className="col-span-2">
              <FieldLabel htmlFor="streetLine1">{t('streetAddress')}</FieldLabel>
              <Input
                id="streetLine1"
                {...register('streetLine1', { required: t('streetRequired') })}
              />
              <FieldError>{errors.streetLine1?.message}</FieldError>
            </Field>

            <Field className="col-span-2">
              <FieldLabel htmlFor="streetLine2">{t('apartment')}</FieldLabel>
              <Input id="streetLine2" {...register('streetLine2')} />
            </Field>

            <Field>
              <FieldLabel htmlFor="city">{t('city')}</FieldLabel>
              <Input
                id="city"
                {...register('city', { required: t('cityRequired') })}
              />
              <FieldError>{errors.city?.message}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="province">{t('stateProvince')}</FieldLabel>
              <Input
                id="province"
                {...register('province')}
              />
              <FieldError>{errors.province?.message}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="postalCode">{t('postalCode')}</FieldLabel>
              <Input
                id="postalCode"
                {...register('postalCode', { required: t('postalCodeRequired') })}
              />
              <FieldError>{errors.postalCode?.message}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="countryCode">{t('country')}</FieldLabel>
              <Controller
                name="countryCode"
                control={control}
                rules={{ required: t('countryRequired') }}
                render={({ field }) => (
                  <CountrySelect
                    countries={countries}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={loading}
                  />
                )}
              />
              <FieldError>{errors.countryCode?.message}</FieldError>
            </Field>

            <Field className="col-span-2">
              <FieldLabel htmlFor="phoneNumber">{t('phoneNumber')}</FieldLabel>
              <Input
                id="phoneNumber"
                type="tel"
                {...register('phoneNumber', { required: t('phoneRequired') })}
              />
              <FieldError>{errors.phoneNumber?.message}</FieldError>
            </Field>
          </div>

          <div className="flex items-center space-x-2 mt-4">
            <Checkbox
              id="same-billing"
              checked={useSameForBilling}
              onCheckedChange={(checked) => setUseSameForBilling(checked === true)}
            />
            <label
              htmlFor="same-billing"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              {t('useSameForBilling')}
            </label>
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
