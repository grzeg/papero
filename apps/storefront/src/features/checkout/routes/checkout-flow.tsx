'use client';

import { useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import ContactStep from './steps/contact-step';
import ShippingAddressStep from './steps/shipping-address-step';
import DeliveryStep from './steps/delivery-step';
import PaymentStep from './steps/payment-step';
import ReviewStep from './steps/review-step';
import OrderSummary from './order-summary';
import { useCheckout, PICKUP_METHOD_CODE } from './checkout-provider';
import {useTranslations} from 'next-intl';

type CheckoutStep = 'contact' | 'delivery' | 'shipping' | 'payment' | 'review';

// The delivery method comes before the address, because pickup needs no address (W8).
const ALL_STEPS: CheckoutStep[] = ['contact', 'delivery', 'shipping', 'payment', 'review'];

function stepsFor(isPickup: boolean): CheckoutStep[] {
  return isPickup ? ALL_STEPS.filter((step) => step !== 'shipping') : ALL_STEPS;
}

export default function CheckoutFlow() {
  const t = useTranslations('Checkout');
  const { order } = useCheckout();

  const [isPickup, setIsPickup] = useState(
    () => order.shippingLines[0]?.shippingMethod.code === PICKUP_METHOD_CODE,
  );
  const stepOrder = stepsFor(isPickup);

  const getInitialState = () => {
    const done: Record<CheckoutStep, boolean> = {
      contact: Boolean(order.customer?.emailAddress && order.customer.phoneNumber),
      delivery: order.shippingLines.length > 0,
      shipping: Boolean(order.shippingAddress?.streetLine1 && order.shippingAddress.country),
      payment: false,
      review: false,
    };
    const completed = new Set<CheckoutStep>();
    for (const step of stepOrder) {
      if (!done[step]) return { completed, current: step };
      completed.add(step);
    }
    return { completed, current: stepOrder[stepOrder.length - 1] };
  };

  const initialState = getInitialState();
  const [currentStep, setCurrentStep] = useState<CheckoutStep>(initialState.current);
  const [completedSteps, setCompletedSteps] = useState<Set<CheckoutStep>>(initialState.completed);

  const handleStepComplete = (step: CheckoutStep, steps: CheckoutStep[] = stepOrder) => {
    setCompletedSteps(prev => new Set([...prev, step]));

    const currentIndex = steps.indexOf(step);
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1]);
    }
  };

  const handleDeliveryComplete = (methodCode: string) => {
    const pickup = methodCode === PICKUP_METHOD_CODE;
    setIsPickup(pickup);
    handleStepComplete('delivery', stepsFor(pickup));
  };

  const canAccessStep = (step: CheckoutStep): boolean => {
    const stepIndex = stepOrder.indexOf(step);

    if (stepIndex === 0) return true;

    const previousStep = stepOrder[stepIndex - 1];
    return completedSteps.has(previousStep);
  };

  const getStepNumber = (step: CheckoutStep): number => {
    return stepOrder.indexOf(step) + 1;
  };

  const stepLabels: Record<CheckoutStep, string> = {
    contact: t('steps.contact'),
    shipping: t('steps.address'),
    delivery: t('steps.delivery'),
    payment: t('steps.payment'),
    review: t('steps.review'),
  };

  const stepTitles: Record<CheckoutStep, string> = {
    contact: t('contactInformation'),
    shipping: t('shippingAddress'),
    delivery: t('deliveryMethod'),
    payment: t('paymentMethod'),
    review: t('reviewAndPlaceOrder'),
  };

  const stepContent: Record<CheckoutStep, ReactNode> = {
    contact: <ContactStep onComplete={() => handleStepComplete('contact')} />,
    delivery: <DeliveryStep onComplete={handleDeliveryComplete} />,
    shipping: <ShippingAddressStep onComplete={() => handleStepComplete('shipping')} />,
    payment: <PaymentStep onComplete={() => handleStepComplete('payment')} />,
    review: <ReviewStep onEditStep={setCurrentStep} />,
  };

  return (
    <div className="grid lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2">
        {/* Step Progress Indicator */}
        <div className="mb-8 hidden sm:block">
          <div className="flex items-center justify-between">
            {stepOrder.map((step, index) => (
              <div key={step} className="flex items-center flex-1 last:flex-0">
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={`flex items-center justify-center w-9 h-9 rounded-full text-sm font-semibold transition-all duration-300 ${
                      completedSteps.has(step)
                        ? 'bg-primary text-primary-foreground'
                        : currentStep === step
                        ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {completedSteps.has(step) ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      getStepNumber(step)
                    )}
                  </div>
                  <span className={`text-xs font-medium whitespace-nowrap ${
                    completedSteps.has(step) || currentStep === step
                      ? 'text-primary'
                      : 'text-muted-foreground'
                  }`}>
                    {stepLabels[step]}
                  </span>
                </div>
                {index < stepOrder.length - 1 && (
                  <div className="flex-1 mx-2 mb-5">
                    <div className={`h-0.5 w-full transition-colors duration-300 ${
                      completedSteps.has(step) ? 'bg-primary' : 'bg-muted'
                    }`} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <Accordion
          value={[currentStep]}
          onValueChange={(value) => {
            const step = value[0] as CheckoutStep | undefined;
            if (step && canAccessStep(step)) {
              setCurrentStep(step);
            }
          }}
          className="space-y-4"
        >
          {stepOrder.map((step) => (
            <AccordionItem
              key={step}
              value={step}
              className="border rounded-lg px-6"
              disabled={!canAccessStep(step)}
            >
              <AccordionTrigger className="hover:no-underline" disabled={!canAccessStep(step)}>
                <div className="flex items-center gap-3">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold ${
                    completedSteps.has(step)
                      ? 'bg-green-500 text-white'
                      : currentStep === step
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {completedSteps.has(step) ? '✓' : getStepNumber(step)}
                  </div>
                  <span className="text-lg font-semibold">{stepTitles[step]}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-4">
                {stepContent[step]}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <div className="lg:col-span-1">
        <OrderSummary />
      </div>
    </div>
  );
}
