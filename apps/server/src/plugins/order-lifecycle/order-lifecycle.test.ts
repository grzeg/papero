import assert from 'node:assert/strict';
import test from 'node:test';
import { fulfilmentProblem, isHoldExpired } from './order-lifecycle.ts';

const at = (iso: string) => new Date(iso);

test('W13: hold expires after exactly 48 hours', () => {
    const held = at('2026-12-01T10:00:00Z');
    assert.equal(isHoldExpired(held, at('2026-12-03T09:59:59Z')), false);
    assert.equal(isHoldExpired(held, at('2026-12-03T10:00:00Z')), true);
});

test('an order without a hold never expires', () => {
    assert.equal(isHoldExpired(null, at('2030-01-01T00:00:00Z')), false);
    assert.equal(isHoldExpired(undefined, at('2030-01-01T00:00:00Z')), false);
});

test('W13: ready for pickup only for pickup, shipping only for delivery', () => {
    assert.ok(fulfilmentProblem('ReadyForPickup', { isPickup: false, fromState: 'PaymentSettled' }));
    assert.equal(fulfilmentProblem('ReadyForPickup', { isPickup: true, fromState: 'PaymentSettled' }), undefined);
    assert.ok(fulfilmentProblem('Shipped', { isPickup: true, fromState: 'PaymentSettled' }));
    assert.equal(fulfilmentProblem('Shipped', { isPickup: false, fromState: 'PaymentSettled' }), undefined);
});

test('W13: done only after shipping or handover', () => {
    assert.equal(
        fulfilmentProblem('Delivered', { isPickup: false, fromState: 'Shipped', deliveredAt: at('2026-12-05T10:00:00Z') }),
        undefined,
    );
    assert.equal(fulfilmentProblem('Delivered', { isPickup: true, fromState: 'ReadyForPickup' }), undefined);
    assert.ok(fulfilmentProblem('Delivered', { isPickup: false, fromState: 'PaymentSettled' }));
});

test('W13: delivery is closed with a delivery date, pickup without one', () => {
    assert.match(fulfilmentProblem('Delivered', { isPickup: false, fromState: 'Shipped' }) ?? '', /datę doręczenia/);
    assert.match(fulfilmentProblem('Delivered', { isPickup: false, fromState: 'Shipped', deliveredAt: null }) ?? '', /datę/);
    assert.equal(fulfilmentProblem('Delivered', { isPickup: true, fromState: 'ReadyForPickup' }), undefined);
});
