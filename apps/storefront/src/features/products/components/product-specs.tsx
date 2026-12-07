import {useTranslations} from 'next-intl';

export interface ProductSpecsData {
    widthCm?: number | null;
    depthCm?: number | null;
    heightCm?: number | null;
    loadCapacityKg?: number | null;
    availability?: string | null;
    leadTimeDays?: number | null;
    requiresAssembly?: boolean | null;
    shippingClass?: string | null;
}

// W2: the data the customer sees before adding the product to the cart.
// The server refuses to enable a product without it (W3), so a missing value only hides its row.
export function ProductSpecs({specs}: {specs: ProductSpecsData | null | undefined}) {
    const t = useTranslations('Product');
    if (!specs) return null;

    const rows: Array<[string, string]> = [];
    if (specs.widthCm && specs.depthCm && specs.heightCm) {
        rows.push([
            t('specs.dimensions'),
            t('specs.dimensionsValue', {width: specs.widthCm, depth: specs.depthCm, height: specs.heightCm}),
        ]);
    }
    if (specs.loadCapacityKg) {
        rows.push([t('specs.loadCapacity'), t('specs.loadCapacityValue', {kg: specs.loadCapacityKg})]);
    }
    if (specs.availability === 'in-stock') {
        rows.push([t('specs.availability'), t('specs.inStock')]);
    } else if (specs.availability === 'made-to-order' && specs.leadTimeDays) {
        rows.push([t('specs.availability'), t('specs.madeToOrder', {days: specs.leadTimeDays})]);
    }
    if (specs.requiresAssembly != null) {
        rows.push([t('specs.assembly'), specs.requiresAssembly ? t('specs.requiresAssembly') : t('specs.assembled')]);
    }
    if (specs.shippingClass === 'parcel' || specs.shippingClass === 'pallet') {
        rows.push([t('specs.shipping'), t(`specs.${specs.shippingClass}`)]);
    }
    if (!rows.length) return null;

    return (
        <section aria-labelledby="product-specs-title" className="space-y-3">
            <h2 id="product-specs-title" className="text-base font-semibold">{t('specs.title')}</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
                {rows.map(([label, value]) => (
                    <div key={label} className="contents">
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="font-medium">{value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
