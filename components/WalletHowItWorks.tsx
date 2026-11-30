import { sectionTitle, textLink } from '@/components/ui';
import { CHECK_NAMES } from '@/lib/demo-options';

const BETA_URL = 'https://proofage.net/eudi-wallet-age-verification';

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
