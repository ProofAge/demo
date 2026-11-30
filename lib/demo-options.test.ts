import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHECKS, LOOKS, OPENS } from './demo-pages.ts';
import { CHECK_LABELS, CHECK_NAMES, checkHint, DEFAULT_OPTIONS, LOOK_LINE, optionsQuery, parseOptions, parseWalletOptions, walletOptionsQuery } from './demo-options.ts';

test('defaults', () => {
  assert.deepEqual(DEFAULT_OPTIONS, { check: 'kyc', look: 'proofage', opens: 'popup' });
  assert.deepEqual(parseOptions({}), DEFAULT_OPTIONS);
});

test('valid values are taken', () => {
  assert.deepEqual(parseOptions({ check: 'kyc', look: 'lumo', open: 'tab' }), { check: 'kyc', look: 'lumo', opens: 'tab' });
  assert.deepEqual(parseOptions(new URLSearchParams('check=age-id')), { ...DEFAULT_OPTIONS, check: 'age-id' });
});

test('invalid values are ignored', () => {
  assert.deepEqual(parseOptions({ check: 'nope', look: ['lumo'], open: 'x' }), DEFAULT_OPTIONS);
  assert.deepEqual(parseOptions({ check: 'toString' }), DEFAULT_OPTIONS);
});

test('optionsQuery writes only non-defaults', () => {
  assert.equal(optionsQuery(DEFAULT_OPTIONS), '');
  assert.equal(optionsQuery({ check: 'selfie', look: 'proofage', opens: 'tab' }), '?check=selfie&open=tab');
});

test('the EUDI page reads and writes only look and open', () => {
  assert.deepEqual(parseWalletOptions({ check: 'kyc', look: 'lumo', open: 'tab' }), { look: 'lumo', opens: 'tab' });
  assert.deepEqual(parseWalletOptions({}), { look: 'proofage', opens: 'popup' });
  assert.equal(walletOptionsQuery({ look: 'proofage', opens: 'popup' }), '');
  assert.equal(walletOptionsQuery({ look: 'lumo', opens: 'tab' }), '?look=lumo&open=tab');
});

test('round trip for all 18 combinations', () => {
  for (const check of CHECKS) for (const look of LOOKS) for (const opens of OPENS) {
    const o = { check, look, opens };
    assert.deepEqual(parseOptions(new URLSearchParams(optionsQuery(o))), o);
  }
});

test('copy', () => {
  assert.match(LOOK_LINE, /Lumo is a made-up brand/);
  assert.ok(!LOOK_LINE.includes('Powered by'));
  assert.deepEqual(CHECK_NAMES, {
    selfie: 'Facial age estimation',
    'age-id': 'Age verification by ID',
    kyc: 'Identity verification (KYC)',
  });
});

test('the switcher keeps short labels, and the exact product name sits right under it', () => {
  assert.deepEqual(CHECK_LABELS, { selfie: 'Selfie age', 'age-id': 'Age by ID', kyc: 'Identity (KYC)' });
  assert.equal(checkHint('kyc'), 'Identity verification (KYC). You get: every field on the document.');
  assert.equal(checkHint('age-id'), 'Age verification by ID. You get: over 18, name, date of birth, document number.');
  assert.equal(checkHint('selfie'), 'Facial age estimation. You get: over 18 or not.');
});
