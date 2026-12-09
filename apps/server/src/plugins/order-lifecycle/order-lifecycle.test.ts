import assert from 'node:assert/strict';
import test from 'node:test';
import { fulfilmentProblem, isUnpaidTooLong, stockProblem, UNPAID_ORDER_HOURS } from './order-lifecycle.ts';

const hoursBefore = (now: Date, hours: number) => new Date(now.getTime() - hours * 60 * 60 * 1000);
const now = new Date('2026-12-10T12:00:00Z');

test('W13: unpaid order is cancelled only after 48 hours', () => {
    assert.equal(UNPAID_ORDER_HOURS, 48);
    assert.equal(isUnpaidTooLong(hoursBefore(now, 47.9), now), false);
    assert.equal(isUnpaidTooLong(hoursBefore(now, 48), now), true);
    assert.equal(isUnpaidTooLong(null, now), false);
});

test('W4: the last unit goes to one order only', () => {
    const line = { variantId: '1', name: 'Komoda', quantity: 1 };
    assert.equal(stockProblem([{ ...line, saleable: 1 }]), undefined);
    // the second buyer finds the unit already allocated
    assert.match(stockProblem([{ ...line, saleable: 0 }]) ?? '', /Komoda/);
});

test('W4: lines of one variant count together', () => {
    const base = { variantId: '1', name: 'Krzesło', quantity: 2, saleable: 3 };
    assert.ok(stockProblem([base, base]));
    assert.equal(stockProblem([base, { ...base, variantId: '2', name: 'Stół' }]), undefined);
});

test('W4: an untracked variant never runs out', () => {
    const line = { variantId: '1', name: 'Szafa', quantity: 5, saleable: Number.MAX_SAFE_INTEGER };
    assert.equal(stockProblem([line]), undefined);
});

test('W13: no shipping and no pickup without payment', () => {
    for (const toState of ['Shipped', 'PartiallyShipped', 'ReadyForPickup']) {
        assert.ok(fulfilmentProblem({ toState, isPickup: toState === 'ReadyForPickup', isPaid: false }));
    }
});

test('W13: delivery ships, pickup becomes ready', () => {
    assert.equal(fulfilmentProblem({ toState: 'Shipped', isPickup: false, isPaid: true }), undefined);
    assert.equal(fulfilmentProblem({ toState: 'ReadyForPickup', isPickup: true, isPaid: true }), undefined);
    assert.ok(fulfilmentProblem({ toState: 'Shipped', isPickup: true, isPaid: true }));
    assert.ok(fulfilmentProblem({ toState: 'ReadyForPickup', isPickup: false, isPaid: true }));
});

test('other states are not checked here', () => {
    assert.equal(fulfilmentProblem({ toState: 'Cancelled', isPickup: false, isPaid: false }), undefined);
});
