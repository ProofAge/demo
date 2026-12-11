import type { WebhookPayload } from '@proofage/node';
import type { MachineReadable } from './console-view.ts';
import type { Check, Method } from './demo-pages.ts';
import { buildReceipt, type Receipt } from './receipt.ts';

export type SampleOutcome = 'approved' | 'declined';

const SAMPLE_VISITOR = 'sample-visitor-0000000';
const DECIDED_AT = '2026-10-13T09:41:13Z';
const SAMPLE_SECONDS: Record<Check, number> = { kyc: 2.4, 'age-id': 2.2, selfie: 1.3 };
const DECLINE_REASONS: Record<Check, string> = {
  kyc: 'document.face.mismatch',
  'age-id': 'document.face.mismatch',
  selfie: 'verification.age_threshold.failed',
};

/**
 * What the console lists for a declined sample, the reason first. The API and the webhook send only
 * the reason, so a live check never has this list.
 */
export const SAMPLE_ISSUES: Record<Check, readonly string[]> = {
  kyc: ['document.face.mismatch', 'document.front.glare.high'],
  'age-id': ['document.face.mismatch', 'document.front.glare.high'],
  selfie: ['verification.age_threshold.failed'],
};

const KYC_DOCUMENT: NonNullable<WebhookPayload['document']> = {
  type: 'id',
  issuing_country: 'FR',
  issuing_subdivision: null,
  fields: {
    first_name: 'ALEX',
    middle_name: 'JORDAN',
    last_name: 'SAMPLE',
    date_of_birth: '1990-04-12',
    gender: 'X',
    nationality: 'FR',
    place_of_birth: 'SAMPLEVILLE',
    address: '1 RUE DE L’EXEMPLE\n75000 SAMPLEVILLE',
    document_number: 'SAMPLE0000',
    issue_date: '2021-06-01',
    expiry_date: '2031-05-31',
  },
};

const AGE_ID_DOCUMENT: NonNullable<WebhookPayload['document']> = {
  type: 'id',
  issuing_country: 'FR',
  fields: { first_name: 'ALEX', last_name: 'SAMPLE', date_of_birth: '1990-04-12', document_number: 'SAMPLE0000' },
};

const DOCUMENTS: Record<Check, WebhookPayload['document'] | undefined> = {
  kyc: KYC_DOCUMENT,
  'age-id': AGE_ID_DOCUMENT,
  selfie: undefined,
};

function sample(check: Check, outcome: SampleOutcome): WebhookPayload {
  const document = DOCUMENTS[check];
  return {
    verification_id: '00000000-0000-4000-8000-000000000000',
    status: outcome,
    external_id: SAMPLE_VISITOR,
    external_metadata: { demo: check, sample: true },
    reason: outcome === 'declined' ? DECLINE_REASONS[check] : null,
    timestamp: DECIDED_AT,
    fingerprint_signals: { ip_address: '203.0.113.7', ip_country_code: 'FR', ip_timezone: 'Europe/Paris', device_timezone: 'Europe/Paris' },
    ...(document ? { document } : {}),
  };
}

/** Shape-checked against the SDK: a type change there breaks the build, not the page. */
export const SAMPLE_PAYLOADS: Record<Check, Record<SampleOutcome, WebhookPayload>> = {
  selfie: { approved: sample('selfie', 'approved'), declined: sample('selfie', 'declined') },
  'age-id': { approved: sample('age-id', 'approved'), declined: sample('age-id', 'declined') },
  kyc: { approved: sample('kyc', 'approved'), declined: sample('kyc', 'declined') },
};

const SELFIE_MEDIA = { label: 'Selfie', src: '/sample/selfie.svg' };
const ID_MEDIA = [
  { label: 'Document front', src: '/sample/document-front.svg' },
  { label: 'Document back', src: '/sample/document-back.svg' },
  SELFIE_MEDIA,
];

/** What the console replica shows around a sample payload. Illustrations, never photos of people. */
export const SAMPLE_CONSOLE = {
  verificationId: '00000000-0000-4000-8000-000000000000',
  attemptId: '00000000-0000-4000-8000-0000000000a1',
  workspaceName: 'Demo workspace',
  url: 'https://app.proofage.net/v/sample0000',
  externalId: '•••• 0000',
  estimation: { minimum: 18, passed: true, gender: null as string | null },
  /** The sample card's machine-readable zone and its signed code (2D-Doc), as the console shows them. */
  machineReadable: {
    mrz: ['I<FRASAMPLE<<ALEX<JORDAN<<<<<<<<<<<<<<<<<<<<', 'SAMPLE00000FRA9004125X3105314<<<<<<<<<<<<<<6'],
    signedCode: {
      fields: [
        { label: 'Given names', value: 'ALEX JORDAN' },
        { label: 'Last name', value: 'SAMPLE' },
        { label: 'Gender', value: 'X' },
        { label: 'Document number', value: 'SAMPLE0000' },
        { label: 'Issue date', value: '2021-06-01' },
      ],
    },
  } satisfies MachineReadable as MachineReadable,
  media: { selfie: [SELFIE_MEDIA], 'age-id': ID_MEDIA, kyc: ID_MEDIA } as Record<Check, { label: string; src: string }[]>,
};

/**
 * A wallet decision: the selfie payload (no document, the same reason when under 18) plus the
 * `method` key ProofAge adds only to wallet decisions, and without `fingerprint_signals`: ProofAge
 * keeps no IP, time zone or user agent for a wallet check. The SDK type does not have `method` yet.
 */
function walletPayload(outcome: SampleOutcome): WebhookPayload {
  const payload = { ...SAMPLE_PAYLOADS.selfie[outcome], external_metadata: { demo: 'eudi-wallet', sample: true }, method: 'wallet' };
  delete payload.fingerprint_signals;
  return payload as WebhookPayload;
}

/** `decidedAt` dates the sample (the page passes "two minutes ago", as the console replica says). */
export function sampleReceipt(check: Check, outcome: SampleOutcome, decidedAt: string = DECIDED_AT, method: Method | null = null): Receipt {
  const base = method === 'wallet' ? walletPayload(outcome) : SAMPLE_PAYLOADS[check][outcome];
  const payload = { ...base, timestamp: decidedAt };
  return buildReceipt({
    check,
    record: { payload, receivedAt: decidedAt, deliveryId: null, history: [{ status: payload.status, timestamp: payload.timestamp }] },
    submittedSeenAt: null,
    visitorId: SAMPLE_VISITOR,
    maskAll: false,
    source: 'sample',
    // A wallet decides in the same moment it submits, so a live wallet check has no decision time either.
    timing: method === 'wallet' ? null : { seconds: SAMPLE_SECONDS[check], approximate: false },
  });
}
