import assert from 'node:assert/strict';
import test from 'node:test';
import { checkoutProblem, isValidNip, normalizeNip, shippingRate, type CheckoutState } from './order-rules.ts';

const rates = { parcel: 3000, pallet: 20000 };

test('W7: the order pays once, for the most expensive class', () => {
    // cabinet 400 PLN (parcel 30 PLN) + table 1500 PLN (pallet 200 PLN) = 2100 PLN
    const shipping = shippingRate(['parcel', 'pallet'], rates);
    assert.equal(shipping, 20000);
    assert.equal(40000 + 150000 + shipping, 210000);
    assert.equal(shippingRate(['parcel', 'parcel', 'parcel'], rates), 3000);
});

test('the most expensive class wins even when a parcel costs more than a pallet', () => {
    assert.equal(shippingRate(['parcel', 'pallet'], { parcel: 500, pallet: 400 }), 500);
});

test('a line without a known class pays the highest rate', () => {
    assert.equal(shippingRate(['parcel', null], rates), 20000);
    assert.equal(shippingRate([], rates), 0);
});

test('W11: NIP format and check digit', () => {
    assert.equal(isValidNip('5260250274'), true);
    assert.equal(isValidNip('526-025-02-74'), true);
    assert.equal(isValidNip('PL 526 025 02 74'), true);
    assert.equal(isValidNip('5260250275'), false, 'wrong check digit');
    assert.equal(isValidNip('526025027'), false, 'too short');
    assert.equal(isValidNip('52602502a4'), false, 'not digits');
    assert.equal(normalizeNip('PL526-025-02-74'), '5260250274');
});

const ready: CheckoutState = {
    quantity: 2,
    orderLimit: 10,
    deliveryLimit: 3,
    isPickup: false,
    hasAddress: true,
    hasPhone: true,
    wantsInvoice: false,
};

test('a complete order goes to payment', () => {
    assert.equal(checkoutProblem(ready), undefined);
});

test('W9: 5 tables with a delivery limit of 3 do not go to payment with delivery', () => {
    const problem = checkoutProblem({ ...ready, quantity: 5 });
    assert.match(problem ?? '', /napisz do nas albo wybierz odbiór osobisty/i);
});

test('W9: the same 5 tables go to payment with pickup', () => {
    assert.equal(checkoutProblem({ ...ready, quantity: 5, isPickup: true }), undefined);
});

test('W9: above the order limit nothing goes to payment', () => {
    assert.ok(checkoutProblem({ ...ready, quantity: 11, isPickup: true }));
    assert.ok(checkoutProblem({ ...ready, quantity: 11 }));
});

test('W8: pickup needs a phone but no address', () => {
    assert.equal(checkoutProblem({ ...ready, isPickup: true, hasAddress: false }), undefined);
    assert.ok(checkoutProblem({ ...ready, isPickup: true, hasPhone: false }));
    assert.ok(checkoutProblem({ ...ready, hasAddress: false }));
});

test('W11: an invoice needs a valid NIP and a company name', () => {
    const invoice = { ...ready, wantsInvoice: true, invoiceCompanyName: 'Papero sp. z o.o.' };
    assert.equal(checkoutProblem({ ...invoice, invoiceNip: '5260250274' }), undefined);
    assert.equal(checkoutProblem({ ...invoice, invoiceNip: '5260250275' }), 'Popraw NIP do faktury.');
    assert.equal(checkoutProblem({ ...invoice, invoiceNip: null }), 'Popraw NIP do faktury.');
    assert.equal(
        checkoutProblem({ ...invoice, invoiceNip: '5260250274', invoiceCompanyName: ' ' }),
        'Podaj nazwę firmy do faktury.',
    );
});
