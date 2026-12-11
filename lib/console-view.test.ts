import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildConsoleView, mediaSlots, shortenUrl, type ConsoleInput } from './console-view.ts';

const NOW = new Date('2026-11-05T12:00:00Z');
const DOC = {
  type: 'id',
  issuing_country: 'FR',
  fields: { first_name: 'ALEX', last_name: 'SAMPLE', date_of_birth: '1990-04-12', document_number: '•••• 0000' },
};
const SIGNALS = { ip_address: '1.2.3.4', ip_country_code: 'FR', ip_timezone: 'Europe/Paris', device_timezone: 'Europe/Berlin' };

function input(extra: Partial<ConsoleInput> = {}): ConsoleInput {
  return {
    check: 'age-id',
    sample: false,
    now: NOW,
    verification: {
      id: 'v1', status: 'approved', workspaceName: 'Demo', url: 'https://proofageapp.test/v/0123456789abcdef0123',
      createdAt: '2026-11-05T11:59:00Z', updatedAt: '2026-11-05T11:59:50Z', externalId: '•••• AAAA', metadata: { demo: 'age-id' }, attemptId: 'a1',
    },
    payload: { status: 'approved', document: DOC, fingerprint_signals: SIGNALS },
    reason: null,
    estimation: null,
    media: [],
    machineReadable: null,
    webhook: { receivedAt: '2026-11-05T11:59:51Z', deliveryId: 'd1', status: 'approved', signed: true },
    delivery: 'signed',
    ...extra,
  };
}

test('mediaSlots keeps the person-facing files and hides purged urls', () => {
  const slots = mediaSlots([
    { id: 'm/1', type: 'selfie', url: 'https://x' },
    { id: 'm2', type: 'document_front', url: null },
    { id: 'm3', type: 'video', url: 'https://x' },
    { id: 'm4', type: 'liveness_audit', url: 'https://x' },
    { id: 'm5', type: 'document_back', url: 'https://x' },
  ]);
  assert.deepEqual(slots, [
    { label: 'Selfie', src: '/api/demo-media?id=m%2F1' },
    { label: 'Document front', src: null },
    { label: 'Document back', src: '/api/demo-media?id=m5' },
  ]);
});

test('technical information lists only what arrived', () => {
  assert.deepEqual(buildConsoleView(input()).technical, [
    { label: 'IP address', value: '1.2.3.4 (FR)' },
    { label: 'IP timezone', value: 'Europe/Paris' },
    { label: 'Device timezone', value: 'Europe/Berlin' },
  ]);
  const partial = buildConsoleView(input({ payload: { fingerprint_signals: { ip_address: '1.2.3.4', device: 'iPhone', browser: 'Safari', os: 'iOS' } } }));
  assert.deepEqual(partial.technical?.map((r) => r.label), ['IP address', 'Device', 'Browser', 'OS']);
  assert.equal(partial.technical?.[0].value, '1.2.3.4');
});

test('no signals, or non-string signal values, give no rows and no crash', () => {
  assert.deepEqual(buildConsoleView(input({ payload: { status: 'approved' } })).technical, []);
  assert.deepEqual(buildConsoleView(input({ payload: null })).technical, []);
  assert.deepEqual(buildConsoleView(input({ payload: { fingerprint_signals: { ip_address: 5, device_timezone: {}, os: null } } })).technical, []);
  assert.deepEqual(buildConsoleView(input({ payload: { fingerprint_signals: 'omitted' } })).technical, []);
});

test('technical information says why it is empty', () => {
  const empty = { payload: { status: 'approved' } };
  assert.equal(buildConsoleView(input({ ...empty, delivery: 'pending' })).technicalEmpty, 'Waiting for the webhook');
  assert.equal(buildConsoleView(input({ ...empty, delivery: 'signed' })).technicalEmpty, 'Nothing arrived with this check');
  assert.equal(buildConsoleView(input({ ...empty, delivery: 'unconfigured' })).technicalEmpty, 'Not available: webhook storage is not configured');
  assert.equal(buildConsoleView(input({ delivery: 'pending' })).technicalEmpty, null, 'rows present: no note');
});

test('document data for ID checks, and for a selfie that fell back to an ID, not otherwise', () => {
  assert.equal(buildConsoleView(input()).document?.find((r) => r.label === 'First name')?.value, 'ALEX');
  assert.equal(buildConsoleView(input({ check: 'kyc' })).document?.length, 13);
  assert.ok(buildConsoleView(input({ check: 'selfie' })).document);
  assert.equal(buildConsoleView(input({ check: 'selfie', payload: { status: 'approved' } })).document, null);
  assert.equal(buildConsoleView(input({ payload: null })).document, null);
});

test('a selfie check with an empty document has no document card', () => {
  const empty = { document: { type: null, issuing_country: null, fields: { first_name: null, last_name: null, date_of_birth: null, document_number: null } } };
  assert.equal(buildConsoleView(input({ check: 'selfie', payload: empty })).document, null);
});

test('age estimation only for the selfie check', () => {
  const estimation = { minimum: 18, passed: true, gender: 'Female' };
  assert.deepEqual(buildConsoleView(input({ check: 'selfie', estimation })).estimation, { threshold: '18+', passed: true, gender: 'Female' });
  assert.equal(buildConsoleView(input({ check: 'selfie', estimation: null })).estimation, null);
  assert.equal(buildConsoleView(input({ check: 'age-id', estimation })).estimation, null);
});

test('a wallet decision: no age estimation (it has no verdict), the method on the attempt', () => {
  // What the API returns for a wallet decision: a threshold without a verdict.
  const noVerdict = { minimum: 18, passed: null, gender: null };
  const wallet = buildConsoleView(input({ check: 'selfie', method: 'wallet', estimation: noVerdict, payload: { status: 'approved', method: 'wallet' } }));
  assert.equal(wallet.estimation, null);
  assert.equal(wallet.attempt.method, 'Digital ID wallet');
  // No Technical information card at all, even if a payload still carried signals.
  const signalled = buildConsoleView(input({ check: 'selfie', method: 'wallet', payload: { status: 'approved', method: 'wallet', fingerprint_signals: SIGNALS } }));
  assert.equal(signalled.technical, null);
  assert.equal(signalled.technicalEmpty, null);
  assert.equal(buildConsoleView(input({ check: 'selfie', estimation: noVerdict })).estimation, null);
  assert.equal(buildConsoleView(input({ check: 'selfie', estimation: { minimum: 18, passed: true, gender: null } })).attempt.method, null);
});

test('the MRZ card is for samples with a document only', () => {
  const machineReadable = { mrz: ['L1', 'L2'], signedCode: null };
  assert.equal(buildConsoleView(input({ sample: false, machineReadable })).machineReadable, null, 'live checks never show machine-readable data');
  assert.deepEqual(buildConsoleView(input({ sample: true, machineReadable })).machineReadable, machineReadable);
  assert.equal(buildConsoleView(input({ sample: true, machineReadable, check: 'selfie', payload: { status: 'approved' } })).machineReadable, null);
});

test('status badges', () => {
  const tone = (status: string) => buildConsoleView(input({ verification: { ...input().verification, status } })).overview.status;
  assert.deepEqual(tone('approved'), { label: 'Approved', tone: 'ok' });
  assert.deepEqual(tone('declined'), { label: 'Declined', tone: 'danger' });
  assert.deepEqual(tone('resubmission_requested'), { label: 'Resubmission requested', tone: 'warn' });
  assert.deepEqual(tone('review'), { label: 'Review', tone: 'warn' });
  assert.deepEqual(tone('started'), { label: 'Started', tone: 'neutral' });
});

test('overview and attempt', () => {
  const v = buildConsoleView(input({ reason: 'document.front.blur.high', verification: { ...input().verification, status: 'resubmission_requested' } }));
  const approved = buildConsoleView(input({ reason: 'document.front.blur.high' }));
  assert.equal(approved.attempt.failureReason, null, 'approved has no failure');
  assert.equal(approved.overview.reason, null);
  assert.deepEqual(approved.overview.issues, []);
  assert.equal(v.id, 'v1');
  assert.equal(v.overview.workspace, 'Demo');
  assert.equal(v.overview.created, '1 minute ago');
  assert.equal(v.overview.updated, '10 seconds ago');
  assert.equal(v.attempt.attemptId, 'a1');
  assert.deepEqual(v.attempt.failureReason, { code: 'document.front.blur.high', title: 'Front Image Blurred', description: 'The document front image is too blurry' });
  assert.deepEqual(v.overview.reason, v.attempt.failureReason, 'the overview names the same reason');
  assert.deepEqual(v.overview.issues.map((i) => i.code), ['document.front.blur.high'], 'a live check knows only its main reason');
  assert.equal(buildConsoleView(input({ verification: { ...input().verification, workspaceName: null } })).overview.workspace, '-');
});

test('shortenUrl', () => {
  const short = shortenUrl('https://proofageapp.test/v/0123456789abcdef0123');
  assert.ok(short.startsWith('proofageapp.test'));
  assert.ok(short.length < 'https://proofageapp.test/v/0123456789abcdef0123'.length);
  assert.equal(shortenUrl('not a url'), 'not a url');
});

test('the attempt shows its own status, as the console does', () => {
  const attempt = (status: string) => buildConsoleView(input({ verification: { ...input().verification, status } })).attempt.status;
  assert.deepEqual(attempt('approved'), { label: 'Completed', tone: 'neutral' });
  assert.deepEqual(attempt('declined'), { label: 'Completed', tone: 'neutral' });
  assert.deepEqual(attempt('resubmission_requested'), { label: 'Failed', tone: 'danger' });
});
