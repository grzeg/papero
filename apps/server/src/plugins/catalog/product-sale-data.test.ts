import assert from 'node:assert/strict';
import test from 'node:test';
import { incompleteProductMessage, missingSaleFields } from './product-sale-data.ts';

const complete = {
    widthCm: 120,
    depthCm: 60,
    heightCm: 75,
    loadCapacityKg: 40,
    availability: 'in-stock',
    leadTimeDays: null,
    shippingClass: 'pallet',
};

test('a complete in-stock product can be sold', () => {
    assert.deepEqual(missingSaleFields(complete), []);
});

test('W3: missing dimension or load capacity blocks the sale', () => {
    assert.deepEqual(missingSaleFields({ ...complete, depthCm: null }), ['depthCm']);
    assert.deepEqual(missingSaleFields({ ...complete, loadCapacityKg: undefined }), ['loadCapacityKg']);
    assert.deepEqual(missingSaleFields({ ...complete, heightCm: 0 }), ['heightCm']);
});

test('a product with no data at all is missing everything except lead time', () => {
    assert.deepEqual(missingSaleFields(null), [
        'widthCm',
        'depthCm',
        'heightCm',
        'loadCapacityKg',
        'availability',
        'shippingClass',
    ]);
});

test('W5: a made-to-order product needs a lead time', () => {
    const madeToOrder = { ...complete, availability: 'made-to-order' };
    assert.deepEqual(missingSaleFields(madeToOrder), ['leadTimeDays']);
    assert.deepEqual(missingSaleFields({ ...madeToOrder, leadTimeDays: 14 }), []);
});

test('unknown availability or shipping class values are rejected', () => {
    assert.deepEqual(missingSaleFields({ ...complete, availability: 'soon', shippingClass: 'truck' }), [
        'availability',
        'shippingClass',
    ]);
});

test('the owner sees which fields are missing', () => {
    assert.equal(
        incompleteProductMessage(['widthCm', 'loadCapacityKg']),
        'Produkt nie może być w sprzedaży bez tych danych: szerokość, nośność.',
    );
});
