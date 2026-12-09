import assert from 'node:assert/strict';
import test from 'node:test';
import { isWebLink } from './order-emails.ts';

test('W15: a tracking link must be a web link', () => {
    assert.equal(isWebLink('https://dpd.pl/track/123'), true);
    assert.equal(isWebLink('javascript:alert(1)'), false);
    assert.equal(isWebLink('dpd.pl/track'), false);
});
