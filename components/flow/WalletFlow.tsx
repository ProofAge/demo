'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DemoProvider, useDemo } from '@/components/demo/DemoProvider';
import { PhonePreview, type PhoneScreen } from '@/components/flow/FlowPreview';
import { OptionsCard } from '@/components/flow/OptionsCard';
import { StartArea } from '@/components/flow/StartArea';
import { ResultArea } from '@/components/result/ResultArea';
import { textLink } from '@/components/ui';
import { CHECK_NAMES, DEFAULT_OPTIONS, WALLET_NAME, walletOptionsQuery, type WalletOptions } from '@/lib/demo-options';
import { EUDI_PATH, HOME_PATH, walletSlugFor, type Look, type WorkspaceSlug } from '@/lib/demo-pages';

const ALTS = [
  'On a computer: a QR code to scan with the wallet app',
  'On a phone: verify with the EU Digital Identity Wallet',
  'No wallet: the selfie age check starts instead',
] as const;

/** Real widget screens per look; null until they are taken (the ProofAge ones stand in, and the caption says so). */
const SCREENS: Record<Look, readonly PhoneScreen[] | null> = {
  proofage: ALTS.map((alt, index) => ({ src: `/flow/wallet-proofage-${index + 1}.webp`, alt })),
  lumo: null,
};

function WalletPreview({ look }: { look: Look }) {
  const screens = SCREENS[look];
  const lumoNote = look === 'lumo' ? (screens ? ' · shown as Lumo, a brand we made up' : ' · shown with the ProofAge look') : '';
  return <PhonePreview screens={screens ?? SCREENS.proofage!} caption={`A QR code on a computer, the wallet on a phone, a selfie with no wallet*${lumoNote}`} />;
}

/** In place of the home page's Check row: the one check this page has, and what it returns. */
function WalletHead() {
  return (
    <div className="space-y-1.5 text-sm">
      <p className="font-medium text-ink">{WALLET_NAME}</p>
      <p className="text-muted">You get: over 18 or not. No name, no date of birth, no document.</p>
      <p className="text-muted">
        No wallet? {CHECK_NAMES.selfie} takes over. The other checks are on the{' '}
        <Link href={HOME_PATH} className={textLink}>
          main demo
        </Link>
        .
      </p>
    </div>
  );
}

/** The EUDI page's interactive part, laid out as the home page's: preview, options, start and result. */
export function WalletFlow({ initial, apiKeys }: { initial: WalletOptions; apiKeys: Partial<Record<WorkspaceSlug, string>> }) {
  return (
    <DemoProvider page={EUDI_PATH} apiKeys={apiKeys} method="wallet">
      <Flow initial={initial} lumo={Boolean(apiKeys['eudi-wallet-lumo'])} />
    </DemoProvider>
  );
}

function Flow({ initial, lumo }: { initial: WalletOptions; lumo: boolean }) {
  // Without the Lumo wallet workspace there is no Look switch, and a ?look=lumo link opens the ProofAge look.
  const [options, setOptions] = useState<WalletOptions>(lumo ? initial : { ...initial, look: 'proofage' });
  const { panel } = useDemo();

  const change = (next: WalletOptions) => {
    setOptions(next);
    window.history.replaceState(null, '', `${EUDI_PATH}${walletOptionsQuery(next)}`);
  };

  return (
    <>
      <div className="mt-8 lg:mt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-start lg:gap-12">
        <WalletPreview look={options.look} />
        <div className="mx-auto mt-8 max-w-xl lg:mt-0">
          <OptionsCard
            options={{ check: DEFAULT_OPTIONS.check, ...options }}
            onChange={({ look, opens }) => change({ look, opens })}
            disabled={panel.optionsDisabled}
            head={<WalletHead />}
            showLook={lumo}
          />
          <StartArea
            slug={walletSlugFor(options.look)}
            opens={options.opens}
            check="selfie"
            idleLabel="Verify with my wallet"
            sampleLabel="No wallet at hand? See a sample result"
            sampleMethod="wallet"
          />
        </div>
      </div>
      <ResultArea />
    </>
  );
}
