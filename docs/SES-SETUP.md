# Amazon SES setup (us-east-2)

LendLoop sends request notifications and overdue reminders through Amazon SES in
`us-east-2`. The domain identity is `juanperaza.dev`; the demo alert address is
`juan.perazap03@gmail.com`.

## 1. Verify the sending domain

In the SES console → **Get set up** → **Add your sending domain**:

- **Sending domain:** `juanperaza.dev`
- **MAIL FROM domain:** `mail.juanperaza.dev` (subdomain of the identity)
- **Behavior on MX failure:** **Use default MAIL FROM domain**
- **Pricing plan:** **Essentials**
- Skip the optional deliverability, dedicated IP, and tenant steps.

Publish the three DKIM CNAMEs from **Verified identities → juanperaza.dev → DKIM**
in Cloudflare with **Proxy status: DNS only**. Add the MAIL FROM records:

| Type | Name | Value | Priority |
|---|---|---|---|
| MX | `mail.juanperaza.dev` | `feedback-smtp.us-east-2.amazonses.com` | 10 |
| TXT | `mail.juanperaza.dev` | `v=spf1 include:amazonses.com ~all` | — |
| TXT | `_dmarc.juanperaza.dev` | `v=DMARC1; p=none; rua=mailto:juan.perazap03@gmail.com` | — |

Do not change the root domain MX/SPF records: they belong to the registrar's email
forwarding. SES uses DKIM and the `mail.` MAIL FROM subdomain instead.

Wait until SES shows **Verified** and both **DKIM** and **MAIL FROM** are
**Success**. Detection can take up to 72 hours, but usually takes minutes.

## 2. Verify the test recipient

The account is now out of the SES sandbox, so it can send to unverified
addresses. If you recreate the account or move to a new one that is still in the
sandbox, verify `juan.perazap03@gmail.com` (or the address you will use for the
demo) from **Verified identities → Create identity → Email address** first.

## 3. Request production access

SES → **Get set up** → **Request production access**:

- **Mail type:** Transactional
- **Website:** `https://lendloop.juanperaza.dev`
- **Use case:** request, approval, and return notifications plus overdue reminders
  for registered users of a neighborhood tool-lending app; no marketing; low
  volume; bounce and complaint handling through the SES suppression list.

**Status: approved** (AWS case `179676559800034`, review `GRANTED`). Production
sending is enabled with a quota of 50,000 messages per 24 hours at 14 messages per
second. Unverified recipients now receive mail; no per-recipient identity is
required.

## 4. Create SMTP credentials

SES → **SMTP Settings** → **Create SMTP credentials**. The classic path is
**IAM SMTP credentials**; the console creates an IAM user and returns the SMTP
username and password. `Mail Manager SMTP` is the newer alternative if your
account uses it.

- Endpoint: `email-smtp.us-east-2.amazonaws.com`
- Port: `587` (STARTTLS) or `465` (SSL). Lightsail blocks outbound port 25.
- SMTP username is not an AWS access key. Do not put access keys in the n8n
  credential.

The manual IAM path used in this repo is equivalent:

1. Create an IAM user with only `ses:SendEmail` and `ses:SendRawEmail`.
2. Create an access key.
3. Convert the secret access key to an SES SMTP password with the version `0x04`
   SigV4 algorithm from the AWS docs (`date 11111111`, service `ses`, terminal
   `aws4_request`, message `SendRawEmail`).
4. Use the access key ID as the SMTP username and the derived value as the SMTP
   password.

Store the values outside the repository with `600` permissions:

```text
/home/juan/.config/lendloop/smtp.env
SMTP_HOST=email-smtp.us-east-2.amazonaws.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<SMTP username>
SMTP_PASSWORD=<SMTP password>
SMTP_FROM=LendLoop <notifications@juanperaza.dev>
ALERT_EMAIL=juan.perazap03@gmail.com
```

## 5. n8n

Update the existing `LendLoop SMTP` credential (id `lendloopsmtp0001`) in n8n with
the host, port, user, and password above. The workflows reference this credential
by id, so no workflow edit is needed.

The From and alert addresses are embedded in the workflows by
`npm run workflows:generate` (override with `LENDLOOP_FROM_EMAIL` and
`LENDLOOP_ALERT_EMAIL` when generating for another environment). `LENDLOOP_TIMEZONE`
stays in the n8n host environment.

## 6. Verify

Send an authenticated test webhook with the value of the n8n `LendLoop inbound
secret` Header Auth credential (the same value as Convex `CONVEX_TO_N8N_SECRET`):

```bash
LENDLOOP_SECRET=... WEBHOOK_URL=https://n8n.juanperaza.dev/webhook/lendloop/request-event \
  TEST_RECIPIENT=juan.perazap03@gmail.com node scripts/sign-webhook.mjs
```

A `200` response and a real email mean the SES SMTP credential, the n8n workflow,
and the claim/result path all work. Check the admin **Automation** panel for the
corresponding event.
