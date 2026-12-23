export const TERMS_VERSION = '2026-12-beta';
export const EFFECTIVE_DATE = 'December 23, 2026';
export const TERMS_STORAGE_KEY = 'vara_terms_acceptance_v1';

/** Maximum lifetime before an accepted version must be re-confirmed (180 days). */
const MAX_ACCEPTANCE_AGE_MS = 180 * 24 * 60 * 60 * 1000;

export interface TermsSection {
  number: number;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface TermsAcceptanceRecord {
  accepted: true;
  version: string;
  acceptedAt: string;
}

export const VARA_TERMS_SECTIONS: TermsSection[] = [
  {
    number: 1,
    title: 'Role of Vara & Beta Status',
    paragraphs: [
      'Vara is a multi-vendor digital marketplace that connects buyers with verified stores, independent sellers, and service providers. Unless expressly stated on a specific listing, Vara acts solely as an intermediary platform facilitating discovery, order coordination, and escrow-supported transactions—not as the manufacturer, owner, or direct seller of listed goods or services.',
      'Vara is currently operating in a phased beta release. Features, workflows, escrow protections, and rollout corridors may be updated, paused, or refined as the platform matures. Regions marked as uncolored or inactive on VaraView remain closed until officially opened by Vara; listings or orders claiming Vara coverage in unlaunched regions are not authorized.',
    ],
  },
  {
    number: 2,
    title: 'Eligibility, Accounts & Accurate Information',
    paragraphs: [
      'To create an account, place orders, list goods, or offer services on Vara, you must be legally capable of entering into binding contracts under the laws of the Federal Republic of Nigeria and provide complete, truthful, and up-to-date identity, contact, and business information.',
    ],
    bullets: [
      'You must not impersonate any person or business, submit falsified documents, or create duplicate accounts to bypass bans or restrictions.',
      'Account credentials are personal and must not be shared, sold, or transferred. You are responsible for all activity occurring under your account.',
      'Store or seller verification (including government ID review, business documentation, fee receipts, storefront checks, or administrative approval) indicates only the checks performed at the time of review and does not constitute an absolute guarantee of future performance, product condition, or solvency.',
    ],
  },
  {
    number: 3,
    title: 'Listings, Stolen Goods & Prohibited Conduct',
    paragraphs: [
      'Every seller, store, and service provider must ensure their listings are lawful, accurately described, fairly priced in Nigerian Naira (₦), genuinely in stock or available for booking, and accompanied by honest photographs or service details.',
    ],
    bullets: [
      'Gadget & electronics requirement: All phone, laptop, tablet, and serialized gadget listings must clearly disclose accurate unique identifiers (such as IMEI or serial numbers) matching the exact unit handed over or shipped to the buyer.',
      'Stolen, counterfeit, pirated, unsafe, illegal, or materially misrepresented goods are strictly prohibited and may be reported to law enforcement.',
      'Users must not engage in automated scraping, spam, fake orders, rating or review manipulation, price deception, harassment, or abuse of buyers, sellers, or Vara staff.',
    ],
  },
  {
    number: 4,
    title: 'Anti-Off-Platform Rule',
    paragraphs: [
      'All orders, purchase confirmations, negotiations culminating in checkout, and payments for transactions discovered through Vara must be initiated and completed strictly inside the Vara platform.',
      'Soliciting, encouraging, or completing direct bank transfers, cash deals, or off-platform side agreements to bypass Vara checkout or fees immediately voids Vara buyer protection, escrow coverage, and dispute eligibility, and may result in immediate suspension or permanent account termination.',
    ],
  },
  {
    number: 5,
    title: 'Payments, Escrow, PIN/QR Release & Inspection Window',
    paragraphs: [
      'For eligible transactions processed through Vara, buyer payments are held in escrow until handoff or delivery verification is completed according to the rules below.',
    ],
    bullets: [
      'In-person handoff & local delivery: Buyers must physically inspect the item (including checking IMEI/serial numbers, condition, and included accessories on gadgets) before sharing or confirming their release PIN or QR code. Once confirmed, escrow release is generally final absent proven fraud or material concealed defect.',
      'Long-distance shipments: Eligible inter-city or courier shipments require seller pre-shipment proof (packaging photos/video and identifier verification where applicable) and trigger a 48-hour inspection timer upon recorded delivery. If the buyer does not open a valid dispute or report an issue before the 48-hour timer expires, funds may automatically release to the seller.',
      'Service bookings: Escrow release requires honest completion confirmation from the buyer or valid proof of service delivery. Both parties must report cancellations, delays, and no-shows truthfully and promptly.',
    ],
  },
  {
    number: 6,
    title: 'Disputes, Evidence & Admin Decisions',
    paragraphs: [
      'If an order is flagged for a mismatch, non-delivery, damaged goods, invalid identifiers, or suspected misconduct before escrow release, Vara may temporarily pause payout while administrators review the case.',
      'Both buyers and sellers agree to cooperate promptly and submit truthful supporting evidence—which may include order timestamps, device IMEI/serial numbers, store IDs, in-app chat logs, courier records, and clear photos or unboxing videos. Vara will make good-faith administrative determinations regarding escrow release, partial refunds, or full refunds based on available evidence. Nothing in these Terms limits mandatory statutory consumer rights under applicable Nigerian law.',
    ],
  },
  {
    number: 7,
    title: 'Limitation of Liability & Indemnity',
    paragraphs: [
      'To the fullest extent permitted under Nigerian law, Vara and its beta features are provided on an "as is" and "as available" basis without warranties of uninterrupted operation, merchantability, or fitness for a particular purpose.',
      'Vara shall not be liable for indirect, incidental, special, or consequential losses, loss of profits or data, acts or omissions of third-party couriers or payment processors outside Vara’s reasonable control, or any losses arising from off-platform deals. You agree to indemnify and hold Vara harmless from any claims, damages, fines, or expenses (including reasonable legal fees) arising out of your unlawful listings, stolen or counterfeit goods, intellectual property infringement, fraud, or breach of these Terms.',
    ],
  },
  {
    number: 8,
    title: 'Privacy, Data & Suspension',
    paragraphs: [
      'To operate the marketplace safely, verify identities, prevent fraud, resolve disputes, and comply with legal obligations, Vara collects and retains account, profile, verification, device, messaging, and transaction records in accordance with applicable data protection laws in Nigeria.',
      'Vara may immediately restrict, freeze payouts on, suspend, or permanently terminate any account or store without prior notice if we reasonably suspect fraud, chargeback abuse, stolen-goods activity, impersonation, off-platform solicitation, or any material violation of these Terms.',
    ],
  },
  {
    number: 9,
    title: 'Updates & Governing Law',
    paragraphs: [
      'Vara may update these Terms & Conditions to reflect new features, phased expansion, legal requirements, or operational improvements. Material updates will increment the Terms version and require your explicit re-acceptance before you continue accessing core marketplace features.',
      'These Terms are governed by and construed in accordance with the laws of the Federal Republic of Nigeria. Any dispute arising out of or relating to these Terms or your use of Vara shall be submitted to the exclusive jurisdiction of the competent courts in Lagos State, Nigeria, unless mandatory applicable law specifies otherwise.',
    ],
  },
];

export function formatTermsAsPlainText(): string {
  const header = [
    'VARA MARKETPLACE — TERMS & CONDITIONS',
    `Version: ${TERMS_VERSION}`,
    `Effective Date: ${EFFECTIVE_DATE}`,
    '='.repeat(52),
    '',
  ];

  const body = VARA_TERMS_SECTIONS.flatMap((section) => {
    const lines = [`${section.number}. ${section.title}`, ''];
    section.paragraphs.forEach((p) => {
      lines.push(p, '');
    });
    if (section.bullets && section.bullets.length > 0) {
      section.bullets.forEach((b) => {
        lines.push(`  - ${b}`);
      });
      lines.push('');
    }
    return lines;
  });

  return [...header, ...body].join('\n');
}

export function readTermsAcceptance(): TermsAcceptanceRecord | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;

  try {
    const raw = window.localStorage.getItem(TERMS_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<TermsAcceptanceRecord>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.accepted !== true ||
      parsed.version !== TERMS_VERSION ||
      typeof parsed.acceptedAt !== 'string'
    ) {
      return null;
    }

    const acceptedMs = Date.parse(parsed.acceptedAt);
    if (!Number.isFinite(acceptedMs)) return null;

    const now = Date.now();
    // Treat expired or impossibly far-future timestamps as not accepted
    if (acceptedMs > now + 5 * 60 * 1000 || now - acceptedMs > MAX_ACCEPTANCE_AGE_MS) {
      return null;
    }

    return {
      accepted: true,
      version: TERMS_VERSION,
      acceptedAt: parsed.acceptedAt,
    };
  } catch {
    return null;
  }
}

export function saveTermsAcceptance(): TermsAcceptanceRecord | null {
  const record: TermsAcceptanceRecord = {
    accepted: true,
    version: TERMS_VERSION,
    acceptedAt: new Date().toISOString(),
  };

  if (typeof window === 'undefined' || !window.localStorage) return record;

  try {
    window.localStorage.setItem(TERMS_STORAGE_KEY, JSON.stringify(record));
    return record;
  } catch {
    return record;
  }
}

export function clearTermsAcceptance(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(TERMS_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}
