import { CONSOLE_REASONS } from './reason-catalog.ts';

/**
 * Our wording for the reason codes a demo visitor is likely to hit
 * (codes: docs.proofage.net/core-technology/decision-reasons). The JSON keeps the code as sent.
 */
const LABELS: Readonly<Record<string, string>> = {
  'aml.blocklist.face_match': 'Face blocklist match',
  'aml.blocklist.device_match': 'Device blocklist match',
  'verification.age_threshold.failed': 'Under the age threshold',
  'verification.attempts.exhausted': 'Attempts exhausted',
  'document.face.mismatch': 'The selfie does not match the document photo',
  'document.expired': 'The document has expired',
  'document.front.blur.high': 'Document front too blurry',
  'document.back.blur.high': 'Document back too blurry',
  'document.front.glare.high': 'Glare on the document front',
  'document.back.glare.high': 'Glare on the document back',
  'selfie.liveness.failed': 'Liveness check failed',
  'selfie.quality.spoof_suspected': 'Selfie liveness check failed',
  'selfie.face.not_clear': 'Face not clear on the selfie',
  'selfie.quality.lighting_poor': 'Poor lighting on the selfie',
};

/** Our label, else the console's description of the code (a sentence), else null. */
export function reasonLabel(code: string | null): string | null {
  if (!code) {
    return null;
  }
  if (Object.hasOwn(LABELS, code)) {
    return LABELS[code];
  }
  return Object.hasOwn(CONSOLE_REASONS, code) ? (CONSOLE_REASONS[code][1] ?? CONSOLE_REASONS[code][0]) : null;
}

export type ConsoleReason = { code: string; title: string; description: string | null };

/** The reason as the console shows it: an unknown code is its own title, as there. */
export function consoleReason(code: string): ConsoleReason {
  if (Object.hasOwn(CONSOLE_REASONS, code)) {
    const [title, description] = CONSOLE_REASONS[code];
    return { code, title, description: description ?? null };
  }
  return { code, title: code, description: 'Unknown verification reason' };
}
