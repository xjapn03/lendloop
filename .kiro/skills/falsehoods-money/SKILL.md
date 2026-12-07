---
name: falsehoods-money
description: Real-world rules for money, currencies, rounding, taxes, exchange rates, payments, and ledgers. Use whenever code stores, calculates, formats, converts, or charges money, including prices, invoices, wallets, subscriptions, refunds, and payment webhooks.
---
# Money and payments

Distilled from falsehoods-about-currency and payments literature. Source list: https://github.com/kdeldycke/awesome-falsehood.

## MONEY-001 [critical] No binary floating point for money
**Rule:** Represent amounts as integers in minor units or as exact decimals (BigDecimal, decimal, a decimal library). Never use float or double.
**Verify:** A test sums 0.1 + 0.2 style amounts exactly; static check forbids float types in money fields.

## MONEY-002 [high] Currencies have different minor units
**Rule:** Read the exponent from ISO 4217 data: JPY has 0 decimals, USD and COP use 2 in ISO data, KWD has 3. Do not assume two decimals everywhere.
**Verify:** Tests format and parse JPY, USD, COP, and KWD correctly.

## MONEY-003 [high] Amount and currency travel together
**Rule:** Every stored or transmitted amount includes its currency code. Never add or compare amounts in different currencies without explicit conversion.
**Verify:** Money type includes currency; adding mismatched currencies raises an error.

## MONEY-004 [high] Rounding is a business rule
**Rule:** Choose the rounding mode (half-even or half-up) and the rounding points in the spec. Allocate remainders so parts sum to the whole (split 100.00 into three parts without losing cents).
**Verify:** A test splits 100.00 into 3 and sums to exactly 100.00.

## MONEY-005 [medium] Exchange rates are data with a timestamp
**Rule:** Store the rate, source, and timestamp used for each conversion. Never recompute historical amounts with today's rate.
**Verify:** Converted records reference the rate used.

## MONEY-006 [high] Payments must be idempotent
**Rule:** Use idempotency keys for charges and refunds; handle duplicate, delayed, and out-of-order webhooks; model payment state as an explicit state machine.
**Verify:** Tests replay a webhook twice and process it once.

## MONEY-007 [medium] Prices, taxes, and display
**Rule:** Store net, tax, and gross when taxes apply; state whether listed prices include tax. Format with locale-aware APIs (es-CO uses "." for thousands and "," for decimals; en-US the opposite) and never parse formatted strings back into numbers.
**Verify:** Formatting tests cover es-CO and en-US; stored values are numeric minor units.

## MONEY-008 [medium] Negative and partial flows exist
**Rule:** Support refunds, partial captures, chargebacks, credits, and negative adjustments. Do not assume amounts are positive or that refunds equal charges.
**Verify:** Tests cover partial refund and over-refund rejection.

## MONEY-009 [high] Balances come from an append-only ledger
**Rule:** Record financial changes as immutable ledger entries (double-entry when appropriate) and derive balances; do not overwrite a balance column without entries.
**Verify:** Balance can be recomputed from entries and matches the stored value.

## Sources
- https://github.com/kdeldycke/awesome-falsehood
