import assert from 'node:assert/strict';
import test from 'node:test';
import {orderLeadTimeDays} from '../../src/features/products/lead-time.ts';

test('W10: an in-stock cabinet and a table made in 14 days take 14 days together', () => {
    assert.equal(
        orderLeadTimeDays([
            {availability: 'in-stock', leadTimeDays: null},
            {availability: 'made-to-order', leadTimeDays: 14},
        ]),
        14,
    );
});

test('the slowest made-to-order product sets the time', () => {
    assert.equal(
        orderLeadTimeDays([
            {availability: 'made-to-order', leadTimeDays: 7},
            {availability: 'made-to-order', leadTimeDays: 21},
        ]),
        21,
    );
});

test('an all in-stock cart has no wait, and a lead time on an in-stock product is ignored', () => {
    assert.equal(orderLeadTimeDays([{availability: 'in-stock', leadTimeDays: 30}, null]), 0);
    assert.equal(orderLeadTimeDays([]), 0);
});
