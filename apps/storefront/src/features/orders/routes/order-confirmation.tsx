import {Button} from '@/components/ui/button';
import {Card, CardContent, CardHeader, CardTitle} from '@/components/ui/card';
import {Check, ShoppingBag} from 'lucide-react';
import { Link } from '@/platform/i18n/navigation';
import Image from 'next/image';
import {Separator} from '@/components/ui/separator';
import {Price} from '@/features/pricing/price';
import {notFound} from 'next/navigation';
import {getRouteLocale} from '@/platform/i18n/server';
import {getTranslations} from 'next-intl/server';
import {query} from '@/platform/vendure/api';
import {graphql} from '@/platform/vendure/graphql';
import {PaymentPending} from './payment-pending';
import {PayOrder} from './pay-order';

const GetOrderByCodeQuery = graphql(`
    query GetOrderByCode($code: String!) {
        orderByCode(code: $code) {
            id
            code
            state
            totalWithTax
            currencyCode
            lines {
                id
                productVariant {
                    id
                    name
                    product {
                        id
                        name
                        slug
                        featuredAsset {
                            id
                            preview
                        }
                    }
                }
                quantity
                linePriceWithTax
            }
            shippingLines {
                shippingMethod {
                    name
                }
            }
            shippingAddress {
                fullName
                streetLine1
                streetLine2
                city
                province
                postalCode
                country
            }
        }
    }
`);

interface OrderConfirmationProps {
    paramsPromise: Promise<{ locale: string; code: string }>;
    searchParamsPromise: Promise<{ payment_intent?: string | string[] }>;
}

export async function OrderConfirmation({paramsPromise, searchParamsPromise}: OrderConfirmationProps) {
    const {code} = await paramsPromise;
    const {payment_intent: returnedFromPayment} = await searchParamsPromise;
    const locale = await getRouteLocale();
    const t = await getTranslations({locale, namespace: 'OrderConfirmation'});

    const {data} = await query(GetOrderByCodeQuery, {code}, {useAuthToken: true});
    const order = data.orderByCode;

    if (!order) {
        notFound();
    }

    // Returning from payment alone pays nothing (W12): wait for the webhook.
    if (order.state === 'ArrangingPayment' && returnedFromPayment) {
        return <PaymentPending code={code}/>;
    }

    // Payment window closed, or the link from the mail (W12).
    if (order.state === 'ArrangingPayment') {
        const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY;
        return (
            <div className="container mx-auto px-4 py-16 max-w-xl space-y-6">
                <div className="space-y-2 text-center">
                    <h1 className="text-3xl font-bold">{t('payTitle')}</h1>
                    <p className="text-muted-foreground">{t('payText', {code})}</p>
                    <p className="text-lg font-semibold">
                        <Price value={order.totalWithTax} currencyCode={order.currencyCode}/>
                    </p>
                </div>
                {publishableKey
                    ? <PayOrder code={code} publishableKey={publishableKey}/>
                    : <p role="alert" className="text-sm text-destructive">{t('payUnavailable')}</p>}
            </div>
        );
    }

    // The payment link stops working after cancellation (W12).
    if (order.state === 'Cancelled') {
        return (
            <div className="container mx-auto px-4 py-16 max-w-xl text-center space-y-6">
                <h1 className="text-3xl font-bold">{t('cancelledTitle')}</h1>
                <p className="text-muted-foreground">{t('cancelledText', {code})}</p>
                <Button nativeButton={false} render={<Link href="/"/>}>{t('continueShopping')}</Button>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-16">
            <div className="max-w-3xl mx-auto">
                <div className="text-center mb-10">
                    <div className="flex justify-center mb-6">
                        <div className="rounded-full bg-primary p-5 shadow-lg shadow-primary/25">
                            <Check className="h-10 w-10 text-primary-foreground" strokeWidth={3} />
                        </div>
                    </div>
                    <h1 className="text-3xl font-bold mb-2">{t('orderConfirmed')}</h1>
                    <p className="text-muted-foreground">
                        {t('thankYou')}{' '}
                        <span className="font-semibold text-foreground">{order.code}</span>
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                        {t('emailConfirmation')}
                    </p>
                </div>

                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle>{t('orderSummary')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {order.lines.map((line) => (
                            <div key={line.id} className="flex gap-4 items-center">
                                {line.productVariant.product.featuredAsset && (
                                    <div className="flex-shrink-0">
                                        <Image
                                            src={line.productVariant.product.featuredAsset.preview}
                                            alt={line.productVariant.name}
                                            width={80}
                                            height={80}
                                            className="rounded-lg object-cover h-20 w-20 object-center"
                                        />
                                    </div>
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium">{line.productVariant.product.name}</p>
                                    {line.productVariant.name !== line.productVariant.product.name && (
                                        <p className="text-sm text-muted-foreground">
                                            {line.productVariant.name}
                                        </p>
                                    )}
                                    <p className="text-xs text-muted-foreground mt-0.5">{t('qty', {quantity: line.quantity})}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-semibold">
                                        <Price value={line.linePriceWithTax} currencyCode={order.currencyCode}/>
                                    </p>
                                </div>
                            </div>
                        ))}

                        <Separator/>

                        <div className="flex justify-between items-baseline font-bold text-lg">
                            <span>{t('total')}</span>
                            <span className="text-xl">
                                <Price value={order.totalWithTax} currencyCode={order.currencyCode}/>
                            </span>
                        </div>
                    </CardContent>
                </Card>

                {order.shippingLines[0] && (
                    <Card className="mb-8">
                        <CardHeader>
                            <CardTitle>{t('deliveryMethod')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-medium">{order.shippingLines[0].shippingMethod.name}</p>
                        </CardContent>
                    </Card>
                )}

                {/* Pickup orders have no address (W8). */}
                {order.shippingAddress?.streetLine1 && (
                    <Card className="mb-8">
                        <CardHeader>
                            <CardTitle>{t('shippingAddress')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="font-medium">{order.shippingAddress.fullName}</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {order.shippingAddress.streetLine1}
                                {order.shippingAddress.streetLine2 && `, ${order.shippingAddress.streetLine2}`}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {order.shippingAddress.city}, {order.shippingAddress.province}{' '}
                                {order.shippingAddress.postalCode}
                            </p>
                            <p className="text-sm text-muted-foreground">{order.shippingAddress.country}</p>
                        </CardContent>
                    </Card>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                    <Button nativeButton={false} render={<Link href="/" />} className="flex-1" size="lg">
                        <ShoppingBag className="mr-2 h-4 w-4" />
                        {t('continueShopping')}
                    </Button>
                </div>
            </div>
        </div>
    );
}
