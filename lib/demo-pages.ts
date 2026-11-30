export const CHECKS = ['selfie', 'age-id', 'kyc'] as const;
export type Check = (typeof CHECKS)[number];

export const LOOKS = ['proofage', 'lumo'] as const;
export type Look = (typeof LOOKS)[number];

export const OPENS = ['popup', 'tab'] as const;

/** How a check was decided, when not by the check's own photos: the EUDI page's digital ID wallet. */
export type Method = 'wallet';
export type Opens = (typeof OPENS)[number];

export const WORKSPACE_SLUGS = ['selfie', 'selfie-lumo', 'age-id', 'age-id-lumo', 'kyc', 'kyc-lumo', 'eudi-wallet', 'eudi-wallet-lumo'] as const;
export type WorkspaceSlug = (typeof WORKSPACE_SLUGS)[number];

export const HOME_PATH = '/';
export const EUDI_PATH = '/eudi-wallet-age-verification';
export type DemoPage = typeof HOME_PATH | typeof EUDI_PATH;

/** Which workspaces each page may start. A session for any other pair is refused. */
export const PAGE_WORKSPACES: Readonly<Record<DemoPage, readonly WorkspaceSlug[]>> = {
  [HOME_PATH]: ['selfie', 'selfie-lumo', 'age-id', 'age-id-lumo', 'kyc', 'kyc-lumo'],
  [EUDI_PATH]: ['eudi-wallet', 'eudi-wallet-lumo'],
};

/**
 * Workspaces a deployment may leave out of PROOFAGE_DEMO_WORKSPACES: the page then offers only what
 * it has keys for (without the Lumo wallet workspace, the EUDI page has no Look switch).
 */
export const OPTIONAL_WORKSPACES: readonly WorkspaceSlug[] = ['eudi-wallet-lumo'];

export const DEMO_PAGES = Object.keys(PAGE_WORKSPACES) as DemoPage[];

export function isWorkspaceSlug(value: unknown): value is WorkspaceSlug {
  return typeof value === 'string' && (WORKSPACE_SLUGS as readonly string[]).includes(value);
}

export function isDemoPage(value: unknown): value is DemoPage {
  return typeof value === 'string' && Object.hasOwn(PAGE_WORKSPACES, value);
}

export function pageAllowsWorkspace(page: DemoPage, slug: WorkspaceSlug): boolean {
  return PAGE_WORKSPACES[page].includes(slug);
}

export function slugFor(check: Check, look: Look): WorkspaceSlug {
  return look === 'lumo' ? (`${check}-lumo` as WorkspaceSlug) : check;
}

/** The EUDI page's workspaces: a wallet first, a selfie check without one. */
export function isWalletSlug(slug: WorkspaceSlug): boolean {
  return slug === 'eudi-wallet' || slug === 'eudi-wallet-lumo';
}

export function walletSlugFor(look: Look): WorkspaceSlug {
  return look === 'lumo' ? 'eudi-wallet-lumo' : 'eudi-wallet';
}

export function checkOf(slug: WorkspaceSlug): Check {
  return isWalletSlug(slug) ? 'selfie' : (slug.replace(/-lumo$/, '') as Check);
}

export function lookOf(slug: WorkspaceSlug): Look {
  return slug.endsWith('-lumo') ? 'lumo' : 'proofage';
}
