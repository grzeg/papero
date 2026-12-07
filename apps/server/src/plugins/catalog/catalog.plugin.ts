import { Injectable } from '@nestjs/common';
import {
    EntityHydrator,
    Injector,
    LanguageCode,
    Order,
    OrderInterceptor,
    PluginCommonModule,
    Product,
    ProductVariant,
    RequestContext,
    TransactionalConnection,
    UserInputError,
    VendurePlugin,
    WillAddItemToOrderInput,
    WillAdjustOrderLineInput,
} from '@vendure/core';
import { EntitySubscriberInterface, EventSubscriber, InsertEvent, UpdateEvent } from 'typeorm';
import { incompleteProductMessage, missingSaleFields } from './product-sale-data';

declare module '@vendure/core/dist/entity/custom-entity-fields' {
    interface CustomProductFields {
        widthCm: number | null;
        depthCm: number | null;
        heightCm: number | null;
        loadCapacityKg: number | null;
        availability: string | null;
        leadTimeDays: number | null;
        requiresAssembly: boolean;
        shippingClass: string | null;
    }
}

const pl = (value: string) => [{ languageCode: LanguageCode.pl, value }];

/**
 * W3: a product without its card data cannot be enabled. The check runs on every
 * save of a Product, so it covers the Dashboard, the Admin API and imports alike.
 */
@Injectable()
@EventSubscriber()
export class ProductSaleDataSubscriber implements EntitySubscriberInterface<Product> {
    constructor(connection: TransactionalConnection) {
        connection.rawConnection.subscribers.push(this);
    }

    listenTo() {
        return Product;
    }

    beforeInsert(event: InsertEvent<Product>) {
        this.assertSellable(event.entity);
    }

    beforeUpdate(event: UpdateEvent<Product>) {
        // A partial update carries only the changed columns, so fill in the rest.
        const saved = event.databaseEntity as Product | undefined;
        const changed = event.entity as Partial<Product> | undefined;
        if (!changed) return;
        this.assertSellable({
            ...saved,
            ...changed,
            customFields: { ...saved?.customFields, ...changed.customFields },
        } as Product);
    }

    private assertSellable(product: Partial<Product>) {
        if (!product.enabled || product.deletedAt) return;
        const missing = missingSaleFields(product.customFields);
        if (missing.length) throw new UserInputError(incompleteProductMessage(missing));
    }
}

/**
 * W3, second line of defence: a product that is enabled but incomplete (for example
 * data from before this check) cannot be bought.
 */
export class IncompleteProductOrderInterceptor implements OrderInterceptor {
    private entityHydrator: EntityHydrator;

    init(injector: Injector) {
        this.entityHydrator = injector.get(EntityHydrator);
    }

    willAddItemToOrder(ctx: RequestContext, order: Order, input: WillAddItemToOrderInput) {
        return this.check(ctx, input.productVariant);
    }

    willAdjustOrderLine(ctx: RequestContext, order: Order, input: WillAdjustOrderLineInput) {
        if (input.quantity <= input.orderLine.quantity) return;
        return this.check(ctx, input.orderLine.productVariant);
    }

    private async check(ctx: RequestContext, variant: ProductVariant): Promise<string | void> {
        await this.entityHydrator.hydrate(ctx, variant, { relations: ['product'] });
        if (missingSaleFields(variant.product?.customFields).length) {
            return 'Tego produktu nie można teraz kupić.';
        }
    }
}

@VendurePlugin({
    imports: [PluginCommonModule],
    providers: [ProductSaleDataSubscriber],
    configuration: config => {
        config.customFields.Product.push(
            { name: 'widthCm', type: 'int', min: 1, nullable: true, label: pl('Szerokość (cm)') },
            { name: 'depthCm', type: 'int', min: 1, nullable: true, label: pl('Głębokość (cm)') },
            { name: 'heightCm', type: 'int', min: 1, nullable: true, label: pl('Wysokość (cm)') },
            {
                name: 'loadCapacityKg',
                type: 'int',
                min: 1,
                nullable: true,
                label: pl('Nośność całego mebla (kg)'),
                description: pl('Z danych producenta lub testu. Nośność komponentów to nie nośność mebla.'),
            },
            {
                name: 'availability',
                type: 'string',
                nullable: true,
                label: pl('Dostępność'),
                options: [
                    { value: 'in-stock', label: pl('Od ręki') },
                    { value: 'made-to-order', label: pl('Na zamówienie') },
                ],
            },
            {
                name: 'leadTimeDays',
                type: 'int',
                min: 1,
                nullable: true,
                label: pl('Czas wykonania (dni)'),
                description: pl('Wymagany dla produktów na zamówienie.'),
            },
            {
                name: 'requiresAssembly',
                type: 'boolean',
                defaultValue: false,
                nullable: false,
                label: pl('Do złożenia przez klienta'),
            },
            {
                name: 'shippingClass',
                type: 'string',
                nullable: true,
                label: pl('Klasa dostawy'),
                options: [
                    { value: 'parcel', label: pl('Paczka') },
                    { value: 'pallet', label: pl('Paleta') },
                ],
            },
        );
        config.orderOptions.orderInterceptors.push(new IncompleteProductOrderInterceptor());
        return config;
    },
    compatibility: '^3.0.0',
})
export class CatalogPlugin {}
