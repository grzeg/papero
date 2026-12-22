import assert from 'node:assert/strict';
import test from 'node:test';
import { cancelLeavesRefund, cancelProblem, isFullyReturned, lineRefundProblem } from './order-refunds.ts';

const cabinet = { orderState: 'Delivered', lineQuantity: 1, lineTotal: 40000, refundedQuantity: 0, refundedAmount: 0 };

test('W13a: a sent order cannot be cancelled', () => {
    for (const state of ['Shipped', 'PartiallyShipped', 'PartiallyDelivered', 'Delivered', 'Refunded']) {
        assert.ok(cancelProblem(state), state);
    }
});

test('W13a: a paid order can be cancelled before it is sent or handed over', () => {
    assert.equal(cancelProblem('PaymentSettled'), undefined);
    assert.equal(cancelProblem('ReadyForPickup'), undefined);
});

test('W13b: cancelling a paid order leaves a refund, cancelling an unpaid one does not', () => {
    assert.equal(cancelLeavesRefund('PaymentSettled'), true);
    assert.equal(cancelLeavesRefund('ReadyForPickup'), true);
    assert.equal(cancelLeavesRefund('ArrangingPayment'), false);
});

test('W16a: the cabinet is returned for 400 PLN, the order stays as it is', () => {
    assert.equal(lineRefundProblem({ ...cabinet, quantity: 1, amount: 40000 }), undefined);
});

test('W16a: a return needs sent goods', () => {
    assert.ok(lineRefundProblem({ ...cabinet, orderState: 'PaymentSettled', quantity: 1, amount: 40000 }));
    assert.ok(lineRefundProblem({ ...cabinet, orderState: 'Cancelled', quantity: 1, amount: 40000 }));
});

test('W16a: quantity and amount must be whole and positive', () => {
    assert.ok(lineRefundProblem({ ...cabinet, quantity: 0, amount: 100 }));
    assert.ok(lineRefundProblem({ ...cabinet, quantity: 1.5, amount: 100 }));
    assert.ok(lineRefundProblem({ ...cabinet, quantity: 1, amount: 0 }));
    assert.ok(lineRefundProblem({ ...cabinet, quantity: 1, amount: 10.5 }));
});

test('W16a: earlier returns of the line count', () => {
    const table = { ...cabinet, lineQuantity: 4, lineTotal: 600000, refundedQuantity: 3, refundedAmount: 450000 };
    assert.equal(lineRefundProblem({ ...table, quantity: 1, amount: 150000 }), undefined);
    assert.match(lineRefundProblem({ ...table, quantity: 2, amount: 100 }) ?? '', /1 szt\./);
    assert.match(lineRefundProblem({ ...table, quantity: 1, amount: 150001 }) ?? '', /wartość pozycji/);
});

test('W16a: refunded only when all units came back', () => {
    assert.equal(isFullyReturned([{ quantity: 1, refundedQuantity: 1 }, { quantity: 2, refundedQuantity: 1 }]), false);
    assert.equal(isFullyReturned([{ quantity: 1, refundedQuantity: 1 }, { quantity: 2, refundedQuantity: 2 }]), true);
    assert.equal(isFullyReturned([]), false);
    // lines emptied by a cancellation, nothing came back
    assert.equal(isFullyReturned([{ quantity: 0, refundedQuantity: 0 }]), false);
});
