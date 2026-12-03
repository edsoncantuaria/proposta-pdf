# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Attach a PDF signed outside Brio (gov.br or ICP-Brasil certificate, PAdES). Brio checks the file is this version (the document code printed on it), that it was not changed after signing and that the signature matches the embedded certificate, then shows signer, issuer and date. Certificate chain and revocation are NOT checked: a link to the official ITI validator is next to it.
- Currency per proposal (BRL or USD). English proposals default to USD, Portuguese to BRL; the choice is free and values are never converted. PDF, client link, lists, follow-up message and exports use it. Today and Results never add BRL to USD: one total per currency, and a currency switch in Results.
- Optional authenticator (TOTP, RFC 6238): once on, sending and extending a proposal also require a 6-digit code (or a single-use recovery code). Secret encrypted at rest, codes not reusable, disabling needs password and code. Recorded in the signature method.
- The editor lists exactly what is missing before sending (client, client email, issuer data, title, item names, quantity 0, phase and clause titles), focuses the field on click and flags items priced at 0 as a warning.
- "Create with AI": describe the proposal in a prompt and get an editable draft. OpenRouter, free model first, cheap DeepSeek as fallback; optional (`BRIO_AI_KEY`). Output is validated and never executed; prices the user did not state stay blank.
- Store logo (PNG/JPG, checked by bytes) on the PDF cover, client link and menu; frozen in the sent version.
- Templates can be created (blank or from the sample) and edited.
- Report: won, open and lost value, win rate, funnel, by month, by client, top items, decline reasons, CSV export.

### Changed

- Drafts always save, even with an empty item name or quantity 0; the strict check now happens when sending (`fields_missing`).
- Sending and extending are rate limited; the sign panel no longer misaligns fields and buttons.
- Proposals, clients, catalog and templates are paginated and searched in SQL (20 per page).
- Full-width layout, compact form fields, collapsible editor and account sections, catalog and clients as tables.

## [0.2.0] - 2026-12-03

### Added

- Complete professional proposal: context, objectives, approach, scope, deliverables, out of scope, assumptions, timeline phases, grouped items, optional items (outside the total), payment methods, clauses with presets (revisions, IP, confidentiality, cancellation, deadlines, LGPD), next steps and an "About" block from the issuer profile.
- Issuer profile (legal name, CPF/CNPJ, phone, website, address, about, payment details) and client tax ID.
- Electronic signature (Law 14.063/2020): issuer signs on sending with the account password; client signs with name, CPF/CNPJ and a 6-digit code sent by email, with explicit consent. Records IP, user agent, server time, document SHA-256 and an Ed25519 seal.
- Public verification page (`/verificar`) that recomputes the hash and checks the seal; signature record and verification code in the PDF.
- SMTP delivery (`BRIO_SMTP_URL`, `BRIO_MAIL_FROM`); `BRIO_MAIL_LOG=1` to allow log-only mail in demos.
- Signature evidence travels in the JSON export.

### Changed

- Sending and extending validity now require the account password. The "simple acceptance" of 0.1.0 is replaced by the signature flow.
- Not ICP-Brasil and no trusted timestamp; clause templates need legal review.

## [0.1.0] - 2026-12-03

### Added

- Accounts (scrypt, session cookie), clients, item catalog, proposal and terms templates.
- Proposals with versions, history and statuses (draft, sent, viewed, accepted, declined, expired).
- Calculation in integer cents: discount, tax (added or included), entry, installments, validity.
- Editor with autosave and a live preview that is the real A4 PDF, in Portuguese and English, two palettes.
- Public client link (no login): view, comment, accept, decline, expiry, revocation, view logging.
- "Today" screen with what needs attention and a suggested follow-up message; results with sample size.
- JSON export and import, CSV import and export, database backup, account deletion.
- PWA, light and dark themes, landing page, Brio logo and icons.
- Tests: unit, integration, Playwright journeys, axe, visual regression at 1440 and 390.
[Unreleased]: https://github.com/edsoncantuaria/proposta-pdf/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/edsoncantuaria/proposta-pdf/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/edsoncantuaria/proposta-pdf/releases/tag/v0.1.0
