# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

## [0.2.0](https://github.com/edsoncantuaria/proposta-pdf/compare/proposta-pdf-v0.1.0...proposta-pdf-v0.2.0) (2026-12-03)


### Features

* **api:** documento em PDF com capa e rotas /api/pdf e /health ([a1457e7](https://github.com/edsoncantuaria/proposta-pdf/commit/a1457e76506aa6a4cc670ad6b02e388063b5cfec))
* **api:** rotas autenticadas e públicas, /health com banco, CSRF por origem, cabeçalhos de segurança e limite no gerador ([938c7f9](https://github.com/edsoncantuaria/proposta-pdf/commit/938c7f93577813b9018103639e29cead6c0fb3a6))
* **auth:** login com scrypt, sessão em cookie httpOnly, papéis, recuperação de acesso, auditoria encadeada e driver de e-mail ([f6f8626](https://github.com/edsoncantuaria/proposta-pdf/commit/f6f86269c56006c0d4cad6de5c2f22d580a34de8))
* **crm:** clientes, catálogo com tabelas de preço e modelos de proposta ([5038a30](https://github.com/edsoncantuaria/proposta-pdf/commit/5038a3052578e4a6c81053d0ef0bfc8a879db872))
* **db:** SQLite com node:sqlite, migrações versionadas, transações e backup por VACUUM INTO ([6d022c2](https://github.com/edsoncantuaria/proposta-pdf/commit/6d022c2f8a095e19eb9441b1d1f1618067cd0d22))
* **pdf:** base reaproveitável de PDF A4 com fontes Syne e Manrope e paginação por blocos ([7f2eb0e](https://github.com/edsoncantuaria/proposta-pdf/commit/7f2eb0ee25be7cbe10a0828eba4012fc0eaaa788))
* **proposal:** modelo validado com zod, totais em centavos, textos PT/EN e plano de páginas ([dd95ea6](https://github.com/edsoncantuaria/proposta-pdf/commit/dd95ea68e6b03c052b8e65194a6c5c55823b11cf))
* **proposals:** versionamento, diff entre versões, máquina de status, busca e filtros ([b3f6d42](https://github.com/edsoncantuaria/proposta-pdf/commit/b3f6d4253efb0a71b2fb5e743bf0f61e8c704b9b))
* **tracking:** link público rastreado, aceite auditável, follow-up agendado, funil, CSV, IA opcional e demo realista ([359b6c6](https://github.com/edsoncantuaria/proposta-pdf/commit/359b6c674dd87217f19b3920af942bae2a963a3f))
* **ui:** componentes de interface, estados de carregamento e confirmação com desfazer ([de0f719](https://github.com/edsoncantuaria/proposta-pdf/commit/de0f719f634350a6153412d0185aeb1def12f4c5))
* **ui:** editor de proposta e página pública com rastreio, opcionais e aceite ([d2b9471](https://github.com/edsoncantuaria/proposta-pdf/commit/d2b9471a48ce02f25ff3c3c16d60fa0c5517e5a0))
* **ui:** telas de painel, propostas, clientes, catálogo, modelos, equipe, auditoria e configurações ([0981fa6](https://github.com/edsoncantuaria/proposta-pdf/commit/0981fa6adf5f7e3775669e92767e21735f65e8cf))
* **ui:** tokens de design em tema claro e escuro com contraste AA medido ([3136328](https://github.com/edsoncantuaria/proposta-pdf/commit/31363289946d265be296308974312805c7bc0748))
* **web:** formulário, pré-visualização A4 e lista local de propostas ([71f64f2](https://github.com/edsoncantuaria/proposta-pdf/commit/71f64f2760df8235d848feec65978a307727d1cf))


### Bug Fixes

* **server:** limite de login só para falhas, refatorações de lint e correções de zod sem eval ([92608f9](https://github.com/edsoncantuaria/proposta-pdf/commit/92608f9c81d6a6b8682f98795fb209b29cf52d90))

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
