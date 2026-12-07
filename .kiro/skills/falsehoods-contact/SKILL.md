---
name: falsehoods-contact
description: Real-world rules for email addresses and phone numbers (validation, normalization, uniqueness, verification, deliverability, Colombian numbering). Use whenever building registration, login, notifications, OTP, contact forms, or any field that stores an email address or phone number.
---
# Email and phone numbers

Distilled from falsehoods-about-email and phone literature. Source list: https://github.com/kdeldycke/awesome-falsehood.

## MAIL-001 [high] Do not validate email with a giant regex
**Rule:** Check only the basic shape (one "@", non-empty local part and domain with a dot or valid host), then verify ownership by sending a confirmation message.
**Verify:** Tests accept "user+tag@example.co" and "o'brien@example.com"; confirmation flow exists.

## MAIL-002 [medium] Normalize carefully for comparison
**Rule:** Store the address as entered (trimmed). Compare case-insensitively for lookup. Do not strip plus-tags or dots to decide identity (that is provider-specific).
**Verify:** "A@Example.com" matches "a@example.com"; "a+x@example.com" stays distinct.

## MAIL-003 [medium] Length and internationalization
**Rule:** Allow up to 254 characters and, when feasible, internationalized domains and local parts. Convert IDN domains with punycode for DNS and sending.
**Verify:** A 254-character address is accepted; a Unicode domain round-trips.

## MAIL-004 [high] Email is not a stable identity
**Rule:** Use an internal user id as the key. Emails change, are shared, and are reassigned. Allow changing email with re-verification.
**Verify:** Foreign keys reference user id, not email.

## MAIL-005 [medium] Uniqueness is a product decision
**Rule:** Decide explicitly whether emails are unique per account, per tenant, or not at all; people can have several addresses and families can share one.
**Verify:** The decision is recorded in the spec and enforced consistently.

## MAIL-006 [medium] Deliverability is part of the feature
**Rule:** Configure SPF, DKIM, and DMARC for the sending domain, handle bounces and complaints, and rate-limit sends.
**Verify:** Sending domain passes DNS checks; bounces update the user's status.

## PHONE-001 [high] Store E.164 with a real parser
**Rule:** Parse with libphonenumber (or a port) and store E.164 (for example +573001234567) plus the country when known. Do not write your own regex. Colombian mobile numbers are 10 digits starting with 3; verify the current numbering plan before enforcing formats.
**Verify:** Tests normalize "300 123 4567" with country CO and "+57 300 123 4567" to the same E.164 value.

## PHONE-002 [medium] Phone numbers are strings
**Rule:** Never store as integers; preserve the plus sign and leading zeros in raw input, and format for display by locale.
**Verify:** A leading-zero number round-trips through storage.

## PHONE-003 [medium] A number is not a person
**Rule:** Numbers are recycled, shared, and not always SMS-capable. Verify with a one-time code, rate-limit attempts, and plan for loss of access.
**Verify:** OTP flow has attempt limits and expiry; account recovery exists.

## Sources
- https://github.com/kdeldycke/awesome-falsehood
