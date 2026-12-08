import type { Metadata } from "next";
import { LegalShell } from "@/components/legal-shell";

export const metadata: Metadata = {
  title: "Privacy Policy — LendLoop",
  description:
    "How LendLoop collects, uses, and protects personal data for its neighborhood tool-lending board.",
};

const UPDATED = "December 8, 2026";

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated={UPDATED}>
      <section className="space-y-2">
        <h2>1. Who we are</h2>
        <p>
          LendLoop is a neighborhood tool-lending board available at{" "}
          <a href="https://lendloop.juanperaza.dev">https://lendloop.juanperaza.dev</a>. It was
          built as a full-stack take-home project for Fluence International and is operated by Juan
          Peraza. This policy explains what personal data we collect, why we collect it, and the
          choices you have. If you have questions, contact us at{" "}
          <a href="mailto:juan.perazap03@gmail.com">juan.perazap03@gmail.com</a>.
        </p>
      </section>

      <section className="space-y-2">
        <h2>2. Information we collect</h2>
        <ul>
          <li>
            <strong className="font-medium text-stone-800">Account information from Clerk:</strong>{" "}
            your name, email address, profile image, and the sign-in method you use (Google or
            email).
          </li>
          <li>
            <strong className="font-medium text-stone-800">Content you provide:</strong> tool
            listings (name, category, condition, description), loan requests (dates and status), and
            related activity.
          </li>
          <li>
            <strong className="font-medium text-stone-800">Technical information:</strong> session
            cookies, audit logs, automation events, and standard server logs such as IP address,
            user agent, and timestamps.
          </li>
          <li>
            <strong className="font-medium text-stone-800">Notification information:</strong> the
            email address we use to send transactional messages about your loans.
          </li>
          <li>LendLoop has no fees and does not collect payment or financial information.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2>3. How we use your information</h2>
        <ul>
          <li>
            Provide and operate the board, authenticate you, and enforce ownership and role rules.
          </li>
          <li>
            Send transactional email: request created, approved, declined, returned, and overdue
            reminders.
          </li>
          <li>Prevent abuse, secure the service, debug failures, and maintain audit logs.</li>
          <li>We do not use your data for advertising, and we do not sell it.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2>4. Legal bases</h2>
        <p>
          Where required, we process data to perform our contract with you (providing the service),
          for our legitimate interests (security, fraud prevention, and reliability), and with your
          consent where the law requires it.
        </p>
      </section>

      <section className="space-y-2">
        <h2>5. Cookies and sessions</h2>
        <p>
          Clerk uses session cookies to keep you signed in. We do not use advertising cookies or
          third-party analytics trackers.
        </p>
      </section>

      <section className="space-y-2">
        <h2>6. Sharing and service providers</h2>
        <p>
          To run LendLoop we use providers that process data on our behalf: Clerk (authentication),
          Convex (database and server functions), Amazon SES in us-east-2 (email delivery), a
          self-hosted n8n instance (automation), and our cloud host. They process data only to
          provide these services. We may disclose data if required by law or to protect rights and
          safety.
        </p>
      </section>

      <section className="space-y-2">
        <h2>7. International transfers</h2>
        <p>
          These providers may process data in the United States and other countries. We rely on the
          providers&apos; safeguards for such transfers.
        </p>
      </section>

      <section className="space-y-2">
        <h2>8. Retention</h2>
        <p>
          We keep account data and your content while your account is active. Audit logs, automation
          events, and server logs are kept for a limited period for security and debugging, then
          deleted or anonymized. You can ask us to delete your data.
        </p>
      </section>

      <section className="space-y-2">
        <h2>9. Your choices and rights</h2>
        <p>
          You can access, correct, export, or delete your data, and delete your listings in the app.
          To make a request, email{" "}
          <a href="mailto:juan.perazap03@gmail.com">juan.perazap03@gmail.com</a>. We may keep some
          records where the law requires it or to resolve disputes.
        </p>
      </section>

      <section className="space-y-2">
        <h2>10. Security</h2>
        <p>
          Authorization is enforced in the backend, automation webhooks are HMAC-signed, and secrets
          are stored outside the repository. No system is completely secure, so use the service with
          that in mind.
        </p>
      </section>

      <section className="space-y-2">
        <h2>11. Children</h2>
        <p>
          LendLoop is not intended for children under 13 (or the minimum age in your country). Do
          not use the service if you are under that age.
        </p>
      </section>

      <section className="space-y-2">
        <h2>12. Changes</h2>
        <p>
          We may update this policy. When we do, we will change the &ldquo;Last updated&rdquo; date
          above.
        </p>
      </section>

      <section className="space-y-2">
        <h2>13. Contact</h2>
        <p>
          Email <a href="mailto:juan.perazap03@gmail.com">juan.perazap03@gmail.com</a>.
        </p>
      </section>
    </LegalShell>
  );
}
