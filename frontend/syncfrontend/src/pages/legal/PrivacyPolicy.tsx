import { Link } from 'react-router-dom';
import { Shield, ChevronRight } from 'lucide-react';
import logo from '../../assets/logo.png';

const LAST_UPDATED = 'April 14, 2026';
const CONTACT_EMAIL = 'privacy@sync-platform.com';
const APP_NAME = 'Sync';
const COMPANY_NAME = 'Sync';

interface SectionProps {
  id: string;
  title: string;
  children: React.ReactNode;
}

function Section({ id, title, children }: SectionProps) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="font-serif text-xl font-medium tracking-tight text-stone-900 md:text-2xl">
        {title}
      </h2>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-stone-600">{children}</div>
    </section>
  );
}

const toc = [
  { id: 'overview', label: 'Overview' },
  { id: 'information-we-collect', label: 'Information We Collect' },
  { id: 'meta-instagram-data', label: 'Meta & Instagram Data' },
  { id: 'how-we-use-data', label: 'How We Use Your Data' },
  { id: 'data-sharing', label: 'Data Sharing & Disclosure' },
  { id: 'data-retention', label: 'Data Retention' },
  { id: 'security', label: 'Security' },
  { id: 'your-rights', label: 'Your Rights' },
  { id: 'cookies', label: 'Cookies & Tracking' },
  { id: 'children', label: "Children's Privacy" },
  { id: 'changes', label: 'Changes to This Policy' },
  { id: 'contact', label: 'Contact Us' },
];

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#fafaf9] text-[#0c0a09] antialiased">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-stone-200/80 bg-[#fafaf9]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={logo} alt={APP_NAME} className="h-9 w-auto" />
            <span className="hidden text-sm font-semibold tracking-tight text-stone-800 sm:inline">
              {APP_NAME}
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-600 shadow-sm transition hover:border-stone-300 hover:text-stone-900"
          >
            Back to home
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
          </Link>
        </div>
      </header>

      {/* Hero banner */}
      <div className="border-b border-stone-200/60 bg-gradient-to-b from-stone-100/60 to-transparent">
        <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-100 bg-brand-50 text-brand-600">
              <Shield className="h-5 w-5" strokeWidth={2} />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">
              Legal
            </p>
          </div>
          <h1 className="mt-4 font-serif text-3xl font-medium tracking-tight text-stone-900 md:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 max-w-xl text-base text-stone-500">
            Last updated: <span className="font-medium text-stone-700">{LAST_UPDATED}</span>
          </p>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone-600">
            {COMPANY_NAME} is committed to protecting your personal information and being transparent
            about how we collect, use, and share data. This policy explains our practices in plain
            language.
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16 lg:grid lg:grid-cols-[220px_1fr] lg:gap-16">
        {/* Sidebar ToC */}
        <aside className="hidden lg:block">
          <div className="sticky top-28 space-y-1">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-stone-400">
              Contents
            </p>
            {toc.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="block rounded-lg px-3 py-1.5 text-sm text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
              >
                {item.label}
              </a>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <article className="space-y-12">
          {/* 1 — Overview */}
          <Section id="overview" title="1. Overview">
            <p>
              {APP_NAME} ("<strong>Sync</strong>", "<strong>we</strong>", "<strong>us</strong>", or
              "<strong>our</strong>") operates an influencer–brand matching platform that connects
              Instagram content creators with businesses seeking authentic partnerships. This Privacy
              Policy applies to all users of our website and services (collectively, the
              "<strong>Service</strong>").
            </p>
            <p>
              By creating an account or using the Service, you agree to the collection and use of
              information as described in this policy. If you do not agree, please do not use the
              Service.
            </p>
            <p>
              We comply with applicable data protection laws including the General Data Protection
              Regulation (<strong>GDPR</strong>), the California Consumer Privacy Act (
              <strong>CCPA</strong>), and Meta's Platform Terms and Developer Policies.
            </p>
          </Section>

          {/* 2 — Information We Collect */}
          <Section id="information-we-collect" title="2. Information We Collect">
            <p>We collect the following categories of personal information:</p>

            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-100 bg-stone-50">
                    <th className="px-4 py-3 text-left font-semibold text-stone-700">Category</th>
                    <th className="px-4 py-3 text-left font-semibold text-stone-700">Examples</th>
                    <th className="px-4 py-3 text-left font-semibold text-stone-700">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Account data</td>
                    <td className="px-4 py-3 text-stone-600">
                      Email address, display name, password (hashed), account type
                    </td>
                    <td className="px-4 py-3 text-stone-500">Provided by you on registration</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Profile data</td>
                    <td className="px-4 py-3 text-stone-600">
                      Business name, niche/industry, budget range, location, bio
                    </td>
                    <td className="px-4 py-3 text-stone-500">Provided by you on profile setup</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Instagram / Meta data</td>
                    <td className="px-4 py-3 text-stone-600">
                      Instagram username, follower/following counts, media count, engagement
                      metrics, audience demographics, content insights
                    </td>
                    <td className="px-4 py-3 text-stone-500">
                      Instagram Graph API (with your explicit consent)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Usage data</td>
                    <td className="px-4 py-3 text-stone-600">
                      Pages visited, search queries, collaboration requests sent/received, feature
                      interactions
                    </td>
                    <td className="px-4 py-3 text-stone-500">
                      Automatically collected via our servers
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Technical data</td>
                    <td className="px-4 py-3 text-stone-600">
                      IP address, browser type, device type, operating system, referrer URL
                    </td>
                    <td className="px-4 py-3 text-stone-500">
                      Automatically collected via server logs
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Communications</td>
                    <td className="px-4 py-3 text-stone-600">
                      In-app collaboration messages, support correspondence
                    </td>
                    <td className="px-4 py-3 text-stone-500">Provided by you through the app</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p>
              We do <strong>not</strong> collect sensitive personal data such as racial or ethnic
              origin, political opinions, religious beliefs, health data, or financial account
              numbers.
            </p>
          </Section>

          {/* 3 — Meta & Instagram Data */}
          <Section id="meta-instagram-data" title="3. Meta & Instagram Data">
            <p>
              {APP_NAME} integrates with the{' '}
              <strong>Meta for Developers platform and the Instagram Graph API</strong>. When you
              connect your Instagram account to {APP_NAME} as an influencer/creator, we request
              only the permissions necessary to provide the Service:
            </p>

            <ul className="ml-5 list-disc space-y-2">
              <li>
                <strong>instagram_basic</strong> — Read your Instagram profile information
                (username, name, profile picture, biography) and media count.
              </li>
              <li>
                <strong>instagram_manage_insights</strong> — Access engagement metrics (likes,
                comments, reach, impressions) and audience insights (age ranges, gender, top
                locations) to power match scoring.
              </li>
              <li>
                <strong>pages_show_list</strong> / <strong>pages_read_engagement</strong> — Access
                the Facebook Page linked to your Instagram professional account, required by the
                Graph API for insights access.
              </li>
            </ul>

            <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
              <p className="font-semibold text-amber-800">Instagram data — key commitments</p>
              <ul className="mt-2 ml-4 list-disc space-y-1.5 text-amber-700">
                <li>
                  Instagram data is used <em>solely</em> for matching influencers with relevant
                  brand campaigns within {APP_NAME}.
                </li>
                <li>
                  We never sell, license, or trade Instagram user data to any third party for
                  advertising or marketing purposes.
                </li>
                <li>
                  We do not use Instagram data to build user profiles for purposes unrelated to the
                  Service.
                </li>
                <li>
                  Access tokens are stored encrypted and are refreshed only as needed to keep
                  profile data current.
                </li>
                <li>
                  You can revoke {APP_NAME}'s access at any time through your Instagram / Facebook
                  app settings, at which point we will delete your cached Instagram data within
                  30 days.
                </li>
              </ul>
            </div>

            <p>
              Our use of Meta's platform APIs is governed by{' '}
              <a
                href="https://developers.facebook.com/terms/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-600 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600"
              >
                Meta's Platform Terms
              </a>{' '}
              and{' '}
              <a
                href="https://developers.facebook.com/devpolicy/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-600 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600"
              >
                Meta's Developer Policies
              </a>
              . In the event of any conflict between those terms and this Privacy Policy regarding
              Meta platform data, Meta's terms take precedence.
            </p>

            <p>
              {APP_NAME} is <strong>not affiliated with, endorsed by, or sponsored by Meta
              Platforms, Inc.</strong> Instagram® is a trademark of Meta Platforms, Inc.
            </p>
          </Section>

          {/* 4 — How We Use Data */}
          <Section id="how-we-use-data" title="4. How We Use Your Data">
            <p>We use personal information for the following purposes:</p>
            <ul className="ml-5 list-disc space-y-2">
              <li>
                <strong>Provide the Service</strong> — Create and maintain your account, connect
                Instagram data, generate match scores, and facilitate collaboration requests.
              </li>
              <li>
                <strong>AI-assisted matching</strong> — Feed anonymised performance signals to our
                ML models to rank influencers against business briefs. Raw identities are not
                exposed to businesses until a collaboration is accepted.
              </li>
              <li>
                <strong>Communication</strong> — Send account-related notifications, security
                alerts, and, with your opt-in consent, product updates.
              </li>
              <li>
                <strong>Safety & fraud prevention</strong> — Detect and prevent abuse, spam, and
                unauthorised access.
              </li>
              <li>
                <strong>Analytics & improvement</strong> — Understand aggregate usage patterns to
                improve matching accuracy and UX. This analysis uses aggregated or de-identified
                data wherever possible.
              </li>
              <li>
                <strong>Legal compliance</strong> — Meet obligations under applicable laws, respond
                to lawful requests, and enforce our Terms of Service.
              </li>
            </ul>

            <p>
              <strong>Legal bases (GDPR):</strong> Processing is carried out on the basis of (a)
              performance of a contract (account operation), (b) legitimate interests (security,
              fraud prevention, analytics), and (c) your explicit consent (Instagram OAuth,
              marketing communications). You may withdraw consent at any time without affecting the
              lawfulness of prior processing.
            </p>
          </Section>

          {/* 5 — Data Sharing */}
          <Section id="data-sharing" title="5. Data Sharing & Disclosure">
            <p>
              We do <strong>not</strong> sell personal information. We share data only in the
              circumstances below:
            </p>

            <div className="space-y-4">
              <div className="rounded-xl border border-stone-200 bg-white p-5">
                <p className="font-semibold text-stone-800">Service providers</p>
                <p className="mt-1 text-stone-600">
                  Vendors who process data on our behalf (e.g., cloud hosting, database services,
                  email delivery) under strict contractual data-processing agreements. They may
                  only process data for the purposes we specify.
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-5">
                <p className="font-semibold text-stone-800">Within the platform</p>
                <p className="mt-1 text-stone-600">
                  Businesses see anonymised performance metrics (engagement rate, niche, audience
                  demographics, estimated price range) before a collaboration is accepted.
                  Personal identifiers (Instagram handle, name) are only shared after both parties
                  agree to a collaboration.
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-5">
                <p className="font-semibold text-stone-800">Legal requirements</p>
                <p className="mt-1 text-stone-600">
                  We may disclose information if required by law, court order, or governmental
                  authority, or if we believe disclosure is necessary to protect our rights, your
                  safety, or the safety of others.
                </p>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-5">
                <p className="font-semibold text-stone-800">Business transfers</p>
                <p className="mt-1 text-stone-600">
                  If {COMPANY_NAME} is involved in a merger, acquisition, or asset sale, your
                  personal data may be transferred. We will provide notice before your data is
                  transferred and becomes subject to a different privacy policy.
                </p>
              </div>
            </div>

            <p>
              We do <strong>not</strong> transfer personal data to countries outside your region
              without ensuring adequate protections (e.g., Standard Contractual Clauses for EU
              data transfers).
            </p>
          </Section>

          {/* 6 — Data Retention */}
          <Section id="data-retention" title="6. Data Retention">
            <p>
              We retain personal information for as long as necessary to provide the Service and
              comply with legal obligations:
            </p>
            <ul className="ml-5 list-disc space-y-2">
              <li>
                <strong>Account data</strong> — Retained until you delete your account, plus up to
                90 days in backups.
              </li>
              <li>
                <strong>Instagram / Meta data</strong> — Retained while your account is active and
                your OAuth authorization remains valid. Revoked within 30 days of access token
                revocation or account deletion.
              </li>
              <li>
                <strong>Usage and log data</strong> — Retained for up to 12 months, then
                anonymised or deleted.
              </li>
              <li>
                <strong>Collaboration records</strong> — Retained for 3 years to satisfy business
                record-keeping requirements, then deleted.
              </li>
            </ul>
            <p>
              When you delete your account, we will delete or anonymise your personal data within
              30 days, except where retention is required by law.
            </p>
          </Section>

          {/* 7 — Security */}
          <Section id="security" title="7. Security">
            <p>
              We implement industry-standard technical and organisational measures to protect your
              data:
            </p>
            <ul className="ml-5 list-disc space-y-2">
              <li>All data in transit is encrypted using TLS 1.2 or higher.</li>
              <li>Passwords are hashed using a strong adaptive algorithm (bcrypt/Argon2).</li>
              <li>Instagram OAuth access tokens are stored encrypted at rest.</li>
              <li>Access to production systems is restricted by role and multi-factor authentication.</li>
              <li>We conduct periodic security reviews and dependency audits.</li>
            </ul>
            <p>
              No method of transmission over the Internet or electronic storage is 100% secure.
              While we strive to protect your personal information, we cannot guarantee absolute
              security. In the event of a data breach that poses a high risk to your rights, we
              will notify affected users as required by applicable law.
            </p>
          </Section>

          {/* 8 — Your Rights */}
          <Section id="your-rights" title="8. Your Rights">
            <p>
              Depending on your location, you may have the following rights regarding your personal
              data:
            </p>

            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-100 bg-stone-50">
                    <th className="px-4 py-3 text-left font-semibold text-stone-700">Right</th>
                    <th className="px-4 py-3 text-left font-semibold text-stone-700">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Access</td>
                    <td className="px-4 py-3 text-stone-600">
                      Request a copy of the personal data we hold about you.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Rectification</td>
                    <td className="px-4 py-3 text-stone-600">
                      Correct inaccurate or incomplete personal data.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Erasure</td>
                    <td className="px-4 py-3 text-stone-600">
                      Request deletion of your personal data ("right to be forgotten").
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Restriction</td>
                    <td className="px-4 py-3 text-stone-600">
                      Ask us to stop processing your data in certain circumstances.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Portability</td>
                    <td className="px-4 py-3 text-stone-600">
                      Receive your data in a structured, machine-readable format.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Objection</td>
                    <td className="px-4 py-3 text-stone-600">
                      Object to processing based on legitimate interests, including profiling.
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-stone-800">Withdraw consent</td>
                    <td className="px-4 py-3 text-stone-600">
                      Revoke consent at any time (e.g., disconnect Instagram via OAuth settings)
                      without affecting the lawfulness of prior processing.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p>
              To exercise any of these rights, contact us at{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-brand-600 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600"
              >
                {CONTACT_EMAIL}
              </a>
              . We will respond within 30 days. You also have the right to lodge a complaint with
              your local data protection authority.
            </p>

            <p>
              <strong>California residents (CCPA):</strong> You have the right to know what
              personal information we collect, request deletion, and opt out of the sale of personal
              information. We do not sell personal information. To submit a verifiable consumer
              request, email us at {CONTACT_EMAIL}.
            </p>
          </Section>

          {/* 9 — Cookies */}
          <Section id="cookies" title="9. Cookies & Tracking Technologies">
            <p>
              We use cookies and similar tracking technologies to operate and improve the Service:
            </p>
            <ul className="ml-5 list-disc space-y-2">
              <li>
                <strong>Essential cookies</strong> — Required for authentication (JWT tokens stored
                in httpOnly cookies or localStorage), session management, and core functionality.
                These cannot be disabled without breaking the Service.
              </li>
              <li>
                <strong>Preference cookies</strong> — Store your UI settings (e.g., sidebar state).
              </li>
              <li>
                <strong>Analytics cookies</strong> — Aggregated, anonymised usage data to help us
                understand how features are used. No cross-site tracking.
              </li>
            </ul>
            <p>
              You can control cookies through your browser settings. Blocking essential cookies
              will prevent login and full use of the Service. We do not use third-party advertising
              cookies or tracking pixels.
            </p>
          </Section>

          {/* 10 — Children */}
          <Section id="children" title="10. Children's Privacy">
            <p>
              {APP_NAME} is intended for users who are at least <strong>18 years old</strong> (or
              the age of majority in their jurisdiction). We do not knowingly collect personal
              information from individuals under 13. If you believe a child under 13 has provided
              us with personal information, please contact us immediately at{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-brand-600 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600"
              >
                {CONTACT_EMAIL}
              </a>{' '}
              and we will delete that data promptly.
            </p>
          </Section>

          {/* 11 — Changes */}
          <Section id="changes" title="11. Changes to This Policy">
            <p>
              We may update this Privacy Policy from time to time. When we make material changes,
              we will update the "Last updated" date at the top of this page and, where
              appropriate, notify you by email or in-app notification at least 14 days before the
              change takes effect.
            </p>
            <p>
              Your continued use of the Service after the effective date constitutes your acceptance
              of the updated policy. If you do not agree to the changes, you should discontinue use
              and may request deletion of your account.
            </p>
          </Section>

          {/* 12 — Contact */}
          <Section id="contact" title="12. Contact Us">
            <p>
              If you have questions, concerns, or requests relating to this Privacy Policy or your
              personal data, please contact our privacy team:
            </p>
            <div className="rounded-xl border border-stone-200 bg-white p-6">
              <p className="font-semibold text-stone-800">{COMPANY_NAME} — Privacy Team</p>
              <p className="mt-2 text-stone-600">
                Email:{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-brand-600 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600"
                >
                  {CONTACT_EMAIL}
                </a>
              </p>
              <p className="mt-1 text-stone-500 text-xs">
                We aim to respond to all privacy-related requests within 30 days.
              </p>
            </div>

            <p>
              For issues specifically related to Meta's handling of your data, you may also contact
              Meta Platforms, Inc. directly or visit the{' '}
              <a
                href="https://www.facebook.com/help/instagram/155833707900388"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-600 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600"
              >
                Instagram Help Centre
              </a>
              .
            </p>
          </Section>

          {/* Divider */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/80 px-6 py-5 text-xs text-stone-500">
            <p>
              This Privacy Policy was last updated on <strong>{LAST_UPDATED}</strong>. If you have
              a disability that prevents you from reading this document, please contact us at{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand-600 underline underline-offset-2">
                {CONTACT_EMAIL}
              </a>{' '}
              and we will provide it in an accessible format.
            </p>
          </div>
        </article>
      </div>

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-10 md:flex-row md:px-8">
          <div className="flex items-center gap-2">
            <img src={logo} alt={APP_NAME} className="h-7 w-auto opacity-90" />
            <span className="text-sm font-medium text-stone-700">{APP_NAME}</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-stone-400">
            <Link to="/" className="transition hover:text-stone-700">
              Home
            </Link>
            <Link to="/privacy-policy" className="font-medium text-stone-700">
              Privacy Policy
            </Link>
          </div>
          <p className="text-center text-xs text-stone-400 md:text-right">
            © {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
