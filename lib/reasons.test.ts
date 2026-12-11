import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONSOLE_REASONS } from './reason-catalog.ts';
import { consoleReason, reasonLabel } from './reasons.ts';

test('blocklist and age codes have our labels', () => {
  assert.equal(reasonLabel('aml.blocklist.face_match'), 'Face blocklist match');
  assert.equal(reasonLabel('aml.blocklist.device_match'), 'Device blocklist match');
  assert.equal(reasonLabel('verification.age_threshold.failed'), 'Under the age threshold');
  assert.equal(reasonLabel('document.face.mismatch'), 'The selfie does not match the document photo');
});

test('other known codes take the console description', () => {
  assert.equal(reasonLabel('document.front.spoof.print_suspected'), 'The document front appears to be a printed copy');
});

test('unknown and empty codes pass through unlabelled', () => {
  assert.equal(reasonLabel('document.something.new'), null);
  assert.equal(reasonLabel('toString'), null);
  assert.equal(reasonLabel(null), null);
});

test('the console reason has the console title and description', () => {
  assert.deepEqual(consoleReason('document.front.spoof.print_suspected'), {
    code: 'document.front.spoof.print_suspected',
    title: 'Printed Document Suspected (Front)',
    description: 'The document front appears to be a printed copy',
  });
  assert.deepEqual(consoleReason('document.something.new'), {
    code: 'document.something.new',
    title: 'document.something.new',
    description: 'Unknown verification reason',
  });
  assert.equal(consoleReason('toString').title, 'toString');
});

test('the catalog covers every code the demo words itself, and the decision-reasons the sample uses', () => {
  for (const code of ['aml.blocklist.face_match', 'document.face.mismatch', 'verification.age_threshold.failed', 'document.front.glare.high']) {
    assert.ok(Object.hasOwn(CONSOLE_REASONS, code), code);
  }
  assert.ok(Object.keys(CONSOLE_REASONS).length >= 78);
});
