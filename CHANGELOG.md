# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-02

### Added

- Login with owner and seller roles, password recovery by e-mail, hash-chained audit log.
- Clients, item catalog with price tables, templates.
- Proposal versions with diff, status flow (draft, sent, viewed, accepted, declined, expired), search, filters, pagination, CSV export.
- Tracked public link with time per section, optionals that recalculate the total, auditable acceptance (document hash, date, IP hash).
- Automatic follow-up job with a logging e-mail driver (Resend optional), funnel and conversion dashboard.
- Optional AI draft through OpenRouter with a daily cap.
- Light and dark themes, empty, error and loading states, keyboard shortcuts.
- SQLite storage, `npm run backup`, `/health` with database check.
- Playwright journeys, axe in both themes, visual regression at 1440 and 390, Lighthouse script.

### Changed

- `POST /api/pdf` is rate limited (20 per minute per IP).
- Docker image keeps its data in the `/data` volume.

## [0.1.0] - 2026-12-02

### Added

- Proposal form (issuer, client, items, timeline, down payment, terms) validated with zod, in Portuguese and English.
- A4 preview that shares its page geometry with the PDF.
- PDF export (`POST /api/pdf`) with a charcoal typographic cover and 12-column paper pages, Syne and Manrope embedded, copper rules, repeated table header and page numbers.
- Reusable PDF base in `lib/pdf/`.
- `GET /health`, standalone Docker image and ingress example in `deploy/`.
- Automated tests (unit, PDF content and page count, API, contrast), CI and release-please configuration.
- `npm run capturas` for screenshots and the demo GIF.

[Unreleased]: https://github.com/edsoncantuaria/proposta-pdf/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/edsoncantuaria/proposta-pdf/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/edsoncantuaria/proposta-pdf/releases/tag/v0.1.0
