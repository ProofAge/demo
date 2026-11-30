import Link from 'next/link';
import { PhonePreview } from '@/components/flow/FlowPreview';
import { sectionTitle, surfaceCard, textLink } from '@/components/ui';
import { CHECK_NAMES, WALLET_NAME } from '@/lib/demo-options';
import { HOME_PATH } from '@/lib/demo-pages';

const BETA_URL = 'https://proofage.net/eudi-wallet-age-verification';

/** Real widget screens, left to right as the caption reads them. */
const SCREENS = [
  { src: '/flow/wallet-proofage-1.webp', alt: 'On a computer: a QR code to scan with the wallet app' },
  { src: '/flow/wallet-proofage-2.webp', alt: 'On a phone: verify with the EU Digital Identity Wallet' },
  { src: '/flow/wallet-proofage-3.webp', alt: 'No wallet: the selfie age check starts instead' },
] as const;

export function WalletPreview() {
  return <PhonePreview screens={SCREENS} caption="A QR code on a computer, the wallet on a phone, a selfie with no wallet*" />;
}

/** What the home page's options card says about the chosen check, for the one check this page has. */
export function WalletCard() {
  return (
    <section aria-label="The check" className={`${surfaceCard} space-y-1.5 p-4 text-sm md:p-5`}>
      <p className="font-medium text-ink">{WALLET_NAME}</p>
      <p className="text-muted">You get: over 18 or not. No name, no date of birth, no document.</p>
      <p className="text-muted">
        No wallet? {CHECK_NAMES.selfie} takes over. The other checks are on the{' '}
        <Link href={HOME_PATH} className={textLink}>
          main demo
        </Link>
        .
      </p>
    </section>
  );
}

const ABOUT = [
  {
    title: 'How it works',
    text: 'On a phone, the person opens their wallet app or answers the browser’s own prompt (W3C Digital Credentials API). On a computer, they scan a QR code with their phone. The wallet asks before it shares anything, and your system gets the result in a signed webhook.',
  },
  {
    title: 'Which wallets work here',
    text: 'The demo accepts age attestations from the EU age verification app and from EUDI-compatible wallets that present over OpenID4VP or the W3C Digital Credentials API. National wallets switch on as they open to relying parties, so availability depends on your country and device.',
  },
  {
    title: 'What your system sees',
    text: `With a wallet, ProofAge requests one claim: that the person is over 18. Name, date of birth and document number are not shared with ProofAge or with your site. Without a wallet, ${CHECK_NAMES.selfie} decides, and ${CHECK_NAMES['age-id']} when the selfie cannot confirm the age. The webhook has the same format either way.`,
  },
];

export function WalletHowItWorks() {
  return (
    <section aria-labelledby="about-wallet" className="mt-16">
      <h2 id="about-wallet" className={sectionTitle}>
        About EUDI Wallet age verification
      </h2>
      <div className="mt-4 grid gap-6 md:grid-cols-3">
        {ABOUT.map((item) => (
          <div key={item.title}>
            <h3 className="font-semibold text-ink">{item.title}</h3>
            <p className="mt-2 text-sm text-body">{item.text}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-body">
        To accept wallet age checks on your site, <a href={`${BETA_URL}#apply`} className={textLink}>join the private beta</a>. More on{' '}
        <a href={BETA_URL} className={textLink}>
          EUDI Wallet and mobile ID age verification with ProofAge
        </a>
        .
      </p>
    </section>
  );
}
