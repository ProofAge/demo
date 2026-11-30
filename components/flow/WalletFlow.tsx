'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DemoProvider, useDemo } from '@/components/demo/DemoProvider';
import { PhonePreview, type PhoneScreen } from '@/components/flow/FlowPreview';
import { OptionsCard } from '@/components/flow/OptionsCard';
import { StartArea } from '@/components/flow/StartArea';
import { ResultArea } from '@/components/result/ResultArea';
import { textLink } from '@/components/ui';
import { CHECK_NAMES, DEFAULT_OPTIONS, optionsQuery, WALLET_NAME, walletOptionsQuery, type WalletOptions } from '@/lib/demo-options';
import { EUDI_PATH, HOME_PATH, walletSlugFor, type Look, type WorkspaceSlug } from '@/lib/demo-pages';

const ALTS = [
  'On a computer: a QR code to scan with the wallet app',
  'On a phone: verify with the EU Digital Identity Wallet',
  'No wallet: the selfie age check starts instead',
] as const;

/** Real widget screens per look, as on the home page. */
const SCREENS: Record<Look, readonly PhoneScreen[]> = {
  proofage: ALTS.map((alt, index) => ({ src: `/flow/wallet-proofage-${index + 1}.webp`, alt: `${alt}, with the ProofAge look` })),
  lumo: ALTS.map((alt, index) => ({ src: `/flow/wallet-lumo-${index + 1}.webp`, alt: `${alt}, with the Lumo look` })),
};

function WalletPreview({ look }: { look: Look }) {
  // Switching Look should swap all three phones at once: fetch the other look's screens once the page is idle.
  useEffect(() => {
    const load = () => {
      for (const screen of [...SCREENS.proofage, ...SCREENS.lumo]) new window.Image().src = screen.src;
    };
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 1500));
    idle(load);
  }, []);
  const lumoNote = look === 'lumo' ? ' · shown as Lumo, a brand we made up' : '';
  return <PhonePreview screens={SCREENS[look]} caption={`A QR code on a computer, the wallet on a phone, a selfie with no wallet*${lumoNote}`} />;
}

/**
 * In place of the home page's Check row: the one check this page has, and what it returns. The link
 * opens the main demo on the selfie check (what takes over without a wallet), opened and looking as here.
 */
function WalletHead({ options }: { options: WalletOptions }) {
  return (
    <div className="space-y-1.5 text-sm">
      <p className="font-medium text-ink">{WALLET_NAME}</p>
      <p className="text-muted">You get: over 18 or not. No name, no date of birth, no document.</p>
      <p className="text-muted">
        No wallet? {CHECK_NAMES.selfie} takes over. The other checks are on the{' '}
        <Link href={`${HOME_PATH}${optionsQuery({ ...options, check: 'selfie' })}`} className={textLink}>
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
            head={<WalletHead options={options} />}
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
