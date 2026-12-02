# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

### Added

- Proposal form (issuer, client, items, timeline, down payment, terms) validated with zod, in Portuguese and English.
- A4 preview that shares its page geometry with the PDF.
- PDF export (`POST /api/pdf`) with a charcoal typographic cover and 12-column paper pages, Syne and Manrope embedded, copper rules, repeated table header and page numbers.
- Reusable PDF base in `lib/pdf/`.
- `GET /health`, standalone Docker image and ingress example in `deploy/`.
- Automated tests (unit, PDF content and page count, API, contrast), CI and release-please configuration.
- `npm run capturas` for screenshots and the demo GIF.

[Unreleased]: https://github.com/edsoncantuaria/proposta-pdf/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/edsoncantuaria/proposta-pdf/releases/tag/v0.1.0
