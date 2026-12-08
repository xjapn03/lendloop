import type { Metadata } from "next";
import { LegalShell } from "@/components/legal-shell";

export const metadata: Metadata = {
  title: "Terms of Service — LendLoop",
  description: "The terms that govern use of the LendLoop neighborhood tool-lending board.",
};

const UPDATED = "December 8, 2026";

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" updated={UPDATED}>
      <section className="space-y-2">
        <h2>1. Acceptance</h2>
        <p>
          By accessing or using LendLoop, you agree to these Terms. If you do not agree, do not use
          the service.
        </p>
      </section>

      <section className="space-y-2">
        <h2>2. The service</h2>
        <p>
          LendLoop is a free neighborhood board for listing and requesting tools. It is a demo
          project, has no fees, and may be changed, suspended, or discontinued at any time.
        </p>
      </section>

      <section className="space-y-2">
        <h2>3. Accounts</h2>
        <p>
          You sign in through Clerk using Google or email. You agree to provide accurate information
          and to keep your account secure. You are responsible for activity under your account; tell
          us promptly about unauthorized use.
        </p>
      </section>

      <section className="space-y-2">
        <h2>4. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>violate any law or regulation;</li>
          <li>harass, threaten, or discriminate against other people;</li>
          <li>post false, misleading, or fraudulent listings or requests;</li>
          <li>infringe intellectual property or privacy rights;</li>
          <li>scrape or automate access to the service without permission;</li>
          <li>attempt to bypass authentication, authorization, or rate limits;</li>
          <li>send spam or misuse another person&apos;s tool or property.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2>5. Listings and loans</h2>
        <p>
          LendLoop is a board, not a party to any loan. Owners and borrowers arrange loans between
          themselves. LendLoop does not charge fees, hold deposits, or guarantee a tool&apos;s
          condition, availability, or return. Owners set availability; borrowers return tools on
          time and in the condition they received them. Disputes are between users.
        </p>
      </section>

      <section className="space-y-2">
        <h2>6. Safety</h2>
        <p>
          Inspect tools before use, follow the owner&apos;s instructions and any manufacturer
          guidance, and use tools at your own risk.
        </p>
      </section>

      <section className="space-y-2">
        <h2>7. Your content</h2>
        <p>
          You keep ownership of the content you post. You grant us a limited, non-exclusive license
          to host, display, and process it to operate the service. You represent that you have the
          rights to post it.
        </p>
      </section>

      <section className="space-y-2">
        <h2>8. Termination</h2>
        <p>
          We may suspend or end access if you violate these Terms, pose a risk, or if we discontinue
          the service.
        </p>
      </section>

      <section className="space-y-2">
        <h2>9. Disclaimers</h2>
        <p>
          The service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without
          warranties of any kind, to the maximum extent permitted by law.
        </p>
      </section>

      <section className="space-y-2">
        <h2>10. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, LendLoop and its operator are not liable for
          indirect, incidental, special, or consequential damages, or for lost data, profits, or
          goodwill. Because the service is free, our total liability is limited to the maximum
          extent permitted by law.
        </p>
      </section>

      <section className="space-y-2">
        <h2>11. Indemnity</h2>
        <p>
          You agree to indemnify and hold harmless LendLoop and its operator from claims arising
          from your use of the service, your content, or your violation of these Terms or another
          person&apos;s rights.
        </p>
      </section>

      <section className="space-y-2">
        <h2>12. Governing law</h2>
        <p>
          These Terms are governed by the laws of the Republic of Colombia, without regard to
          conflict-of-law rules.
        </p>
      </section>

      <section className="space-y-2">
        <h2>13. Changes</h2>
        <p>
          We may update these Terms. Continued use after an update means you accept the new Terms.
        </p>
      </section>

      <section className="space-y-2">
        <h2>14. Contact</h2>
        <p>
          Email <a href="mailto:juan.perazap03@gmail.com">juan.perazap03@gmail.com</a>.
        </p>
      </section>
    </LegalShell>
  );
}
