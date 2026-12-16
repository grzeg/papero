import assert from 'node:assert/strict';
import test from 'node:test';
import { paymentAmountProblem, refundIsDue } from './order-payment.ts';

test('W23: only the exact amount pays the order', () => {
    assert.equal(paymentAmountProblem(10000, [10000]), undefined);
    assert.equal(paymentAmountProblem(10000, [4000, 6000]), undefined);
    assert.ok(paymentAmountProblem(10000, [9999]));
    assert.ok(paymentAmountProblem(10000, [10001]));
    assert.ok(paymentAmountProblem(10000, []));
});

test('W12: a payment after cancellation is a refund due', () => {
    assert.equal(refundIsDue({ recordedOnOrder: false, orderState: 'Cancelled' }), true);
});

test('W12: a payment of a wrong amount is a refund due', () => {
    assert.equal(refundIsDue({ recordedOnOrder: true, orderState: 'ArrangingPayment' }), true);
});

test('W12: a payment that paid the order is not a refund', () => {
    assert.equal(refundIsDue({ recordedOnOrder: true, orderState: 'PaymentSettled' }), false);
    // paid, then cancelled by the owner: a repeated webhook must not raise it again
    assert.equal(refundIsDue({ recordedOnOrder: true, orderState: 'Cancelled' }), false);
});
