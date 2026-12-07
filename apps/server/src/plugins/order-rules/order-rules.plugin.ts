import {
    Injector,
    LanguageCode,
    Order,
    OrderInterceptor,
    OrderProcess,
    PluginCommonModule,
    ProductVariant,
    RequestContext,
    ShippingCalculator,
    ShippingEligibilityChecker,
    ShippingMethod,
    TransactionalConnection,
    VendurePlugin,
    WillAddItemToOrderInput,
    WillAdjustOrderLineInput,
} from '@vendure/core';
import { In } from 'typeorm';
import {
    checkoutProblem,
    isValidNip,
    PICKUP_METHOD_CODE,
    quantityProblem,
    shippingRate,
} from './order-rules';

declare module '@vendure/core/dist/entity/custom-entity-fields' {
    interface CustomChannelFields {
        deliveryQuantityLimit: number;
        orderQuantityLimit: number;
    }
    interface CustomOrderFields {
        wantsInvoice: boolean;
        invoiceNip: string | null;
        invoiceCompanyName: string | null;
        referralSource: string | null;
    }
}

const pl = (value: string) => [{ languageCode: LanguageCode.pl, value }];

let connection: TransactionalConnection;

async function shippingClassesOf(ctx: RequestContext, order: Order): Promise<Array<string | null>> {
    const variantIds = order.lines.map(line => line.productVariantId);
    if (!variantIds.length) return [];
    const variants = await connection.getRepository(ctx, ProductVariant).find({
        where: { id: In(variantIds) },
        relations: { product: true },
    });
    const classById = new Map(variants.map(v => [String(v.id), v.product?.customFields?.shippingClass ?? null]));
    return order.lines.map(line => classById.get(String(line.productVariantId)) ?? null);
}

/** W7: one charge per order, for the most expensive shipping class in the cart. */
export const shippingClassCalculator = new ShippingCalculator({
    code: 'shipping-class-calculator',
    description: pl('Najdroższa klasa w koszyku (paczka lub paleta)'),
    args: {
        parcelRate: { type: 'int', ui: { component: 'currency-form-input' }, label: pl('Stawka za paczkę (brutto)') },
        palletRate: { type: 'int', ui: { component: 'currency-form-input' }, label: pl('Stawka za paletę (brutto)') },
        taxRate: { type: 'int', defaultValue: 23, ui: { component: 'number-form-input', suffix: '%' }, label: pl('Stawka VAT') },
    },
    init(injector: Injector) {
        connection = injector.get(TransactionalConnection);
    },
    calculate: async (ctx, order, args) => {
        const classes = await shippingClassesOf(ctx, order);
        return {
            price: shippingRate(classes, { parcel: args.parcelRate, pallet: args.palletRate }),
            priceIncludesTax: true,
            taxRate: args.taxRate,
        };
    },
});

/** W9: delivery is offered only up to the lower limit. */
export const deliveryLimitChecker = new ShippingEligibilityChecker({
    code: 'delivery-quantity-limit',
    description: pl('Liczba sztuk nie większa niż limit dostawy kanału'),
    args: {},
    check: (ctx, order) => order.totalQuantity <= ctx.channel.customFields.deliveryQuantityLimit,
});

/** W9: the cart never holds more than the higher limit. */
export class OrderQuantityLimitInterceptor implements OrderInterceptor {
    willAddItemToOrder(ctx: RequestContext, order: Order, input: WillAddItemToOrderInput) {
        return quantityProblem(order.totalQuantity + input.quantity, ctx.channel.customFields.orderQuantityLimit);
    }

    willAdjustOrderLine(ctx: RequestContext, order: Order, input: WillAdjustOrderLineInput) {
        if (input.quantity <= input.orderLine.quantity) return;
        const quantity = order.totalQuantity - input.orderLine.quantity + input.quantity;
        return quantityProblem(quantity, ctx.channel.customFields.orderQuantityLimit);
    }
}

/** W8, W9, W11: what must be true before the order goes to payment. */
export const checkoutRulesProcess: OrderProcess<never> = {
    init(injector: Injector) {
        connection = injector.get(TransactionalConnection);
    },
    async onTransitionStart(fromState, toState, { ctx, order }) {
        if (toState !== 'ArrangingPayment') return;
        const methodId = order.shippingLines?.[0]?.shippingMethodId;
        const method = methodId
            ? await connection.getRepository(ctx, ShippingMethod).findOne({ where: { id: methodId } })
            : null;
        const address = order.shippingAddress;
        return checkoutProblem({
            quantity: order.totalQuantity,
            orderLimit: ctx.channel.customFields.orderQuantityLimit,
            deliveryLimit: ctx.channel.customFields.deliveryQuantityLimit,
            isPickup: method?.code === PICKUP_METHOD_CODE,
            hasAddress: Boolean(address?.streetLine1 && address.city && address.postalCode && address.countryCode),
            hasPhone: Boolean(order.customer?.phoneNumber?.trim()),
            wantsInvoice: order.customFields.wantsInvoice,
            invoiceNip: order.customFields.invoiceNip,
            invoiceCompanyName: order.customFields.invoiceCompanyName,
        });
    },
};

@VendurePlugin({
    imports: [PluginCommonModule],
    configuration: config => {
        config.customFields.Channel.push(
            {
                name: 'deliveryQuantityLimit',
                type: 'int',
                min: 1,
                defaultValue: 3,
                nullable: false,
                public: true,
                label: pl('Limit sztuk z dostawą'),
                description: pl('Powyżej tej liczby klient może wybrać tylko odbiór osobisty.'),
            },
            {
                name: 'orderQuantityLimit',
                type: 'int',
                min: 1,
                defaultValue: 10,
                nullable: false,
                public: true,
                label: pl('Limit sztuk w zamówieniu'),
                description: pl('Dotyczy każdego zamówienia, także z odbiorem osobistym.'),
            },
        );
        config.customFields.Order.push(
            { name: 'wantsInvoice', type: 'boolean', defaultValue: false, nullable: false, label: pl('Chce fakturę') },
            {
                name: 'invoiceNip',
                type: 'string',
                nullable: true,
                label: pl('NIP do faktury'),
                validate: (value: string | null) => {
                    if (value && !isValidNip(value)) return 'Nieprawidłowy NIP.';
                },
            },
            { name: 'invoiceCompanyName', type: 'string', nullable: true, label: pl('Nazwa firmy do faktury') },
            {
                name: 'referralSource',
                type: 'string',
                nullable: true,
                label: pl('Skąd o nas wie'),
                options: [
                    { value: 'google', label: pl('Google') },
                    { value: 'ad', label: pl('Reklama') },
                    { value: 'referral', label: pl('Polecenie') },
                    { value: 'other', label: pl('Inne') },
                ],
            },
        );
        config.shippingOptions.shippingCalculators.push(shippingClassCalculator);
        config.shippingOptions.shippingEligibilityCheckers.push(deliveryLimitChecker);
        config.orderOptions.orderInterceptors.push(new OrderQuantityLimitInterceptor());
        config.orderOptions.process.push(checkoutRulesProcess);
        return config;
    },
    compatibility: '^3.0.0',
})
export class OrderRulesPlugin {}
