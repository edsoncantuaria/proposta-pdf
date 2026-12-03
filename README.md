<a id="readme-top"></a>

<div align="center">

<h1 align="center">Proposta que fecha</h1>

<p align="center">
  <b>Proposals that close: build, send a tracked link, let the client pick optionals and accept, follow up on time.</b><br />
  For freelancers, studios and small teams that today send a PDF and wait in the dark.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/next.js-16-black.svg" alt="Next.js 16">
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022-339933.svg" alt="Node 22 or newer">
  <img src="https://img.shields.io/badge/version-0.2.0-b8742f.svg" alt="Version 0.2.0">
</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> · <a href="#what-it-is">What it is</a> · <a href="#how-to-test">Tests</a> · <a href="#measured-quality">Quality</a> · <a href="https://proposta-pdf.edsondev.com.br">Demo</a> · <a href="LICENSE">License</a>
</p>

<p align="center">
  <b>English</b> · <a href="README.pt-BR.md">Português</a>
</p>

</div>

> [!IMPORTANT]
> The acceptance is a **simple electronic acceptance** (name, date, SHA-256 of the document, truncated IP hash), **not** an ICP-Brasil signature. Demo data is fictional and can be restored by the owner.

<div align="center">
  <img src="./docs/assets/produto.gif" alt="Dashboard with funnel and attention list, version diff of a proposal, the public link with optionals and acceptance, and the dark theme" width="760">
</div>

Demo: <https://proposta-pdf.edsondev.com.br> · by [edsondev.com.br](https://edsondev.com.br)

## What it is

A real app (Next.js 16 App Router, SQLite, no external service) that takes a proposal from draft to signed:

- Login with two roles: **owner** (sees everything, manages team, catalog, templates, audit) and **seller** (only their own clients and proposals; others return 404).
- Clients, item catalog with price tables, templates (also created from an existing proposal).
- Proposal with **versions** and a **diff** between them; a sent version is locked, editing opens version N+1.
- **Tracked public link**: opens, time per section, nothing personal beyond a truncated IP and a daily hash. "Do Not Track" and Global Privacy Control are respected.
- The client **chooses optionals and the total recalculates**, then accepts with an **auditable trail**. The accepted PDF only lists what was chosen and carries the stamp.
- Status flow: draft, sent, viewed, accepted, declined, expired. **Automatic follow-up** by a job inside the app (e-mail driver that logs in dev), once per rule per version.
- Dashboard with **funnel and conversion rate**, time per section, per seller, and a "needs action today" list.
- Search, filters, pagination, **CSV export** (formula injection safe), hash-chained **audit log**.
- Faithful **PDF** (same `lib/pdf` as v0.1.0), optional **AI draft** (OpenRouter, fake in tests, daily spending cap), light and dark themes, empty, error and loading states.

The standalone PDF generator from 0.1.0 is still at `/pt` and `/en`.

## What it is not

- Not a legally binding e-signature, not billing, not a payment gateway.
- Not multi-tenant: one SQLite file for one team (a few hundred proposals a month is comfortable; see [docs/arquitetura.md](docs/arquitetura.md)).
- E-mail goes to a log (outbox screen) unless you configure Resend; no inbound mail, no calendar.
- AI is optional and only drafts text; nothing is sent to a model unless `OPENROUTER_API_KEY` is set.

## Quickstart

Requires Node 22 or newer.

```sh
git clone https://github.com/edsoncantuaria/proposta-pdf
cd proposta-pdf
npm ci
SEED_DEMO=1 npm run dev
```

Expected: `Local: http://localhost:3000`, redirecting to `/login`. Use the demo buttons "Entrar como dono" and "Entrar como vendedor" (password `proposta-demo-2026`, override with `DEMO_PASSWORD`). The demo has eight proposals in every status, so the funnel is not empty.

## Features

| Feature | How to see it |
| --- | --- |
| Roles enforced on the server | log in as seller, open a proposal id of the owner: 404 |
| Versions and diff | proposal 2 has two versions; "Versions" then compare |
| Tracked link | open `/p/<token>` in a private window; the sender sees opens and seconds per section |
| Optionals recalculate | check "Sessão de fotos" on the public page: total changes before accepting |
| Auditable acceptance | accepted proposal shows document hash, date, IP hash; `GET /api/proposals/<id>` re-verifies it |
| Follow-up | `Emails` screen lists what the job queued; rules: not opened 3d, no answer 5d after view, expiring in 2d |
| CSV | "Exportar CSV" on the proposals list, respects filters |
| `GET /health` | `{"status":"ok",...,"version":"0.2.0","db":true,"lastJobAt":...}`; 503 if the database fails |

## Measured quality

Production build, mobile emulation (Lighthouse default), see `docs/lighthouse/resultado.json`:

| Page | Perf | A11y | Best practices | LCP | CLS | JS |
| --- | --- | --- | --- | --- | --- | --- |
| login | 100 | 100 | 100 | 0.91 s | 0.001 | 198 KB |
| dashboard | 100 | 100 | 100 | 0.91 s | 0.024 | 150 KB |
| proposals | 100 | 100 | 100 | 0.91 s | 0.004 | 150 KB |
| proposal | 100 | 100 | 100 | 0.91 s | 0.009 | 152 KB |
| editor | 100 | 98 | 100 | 0.91 s | 0.006 | 189 KB |
| public link | 100 | 100 | 100 | 0.91 s | 0.033 | 186 KB |

axe (serious and critical) is zero on 22 screens in both themes. Container peak: 179 MB of 192 MB under the compose limits.

## Screenshots

![Dashboard: KPIs, funnel, attention list, time per section and by seller](docs/screenshots/painel.png)

![Dashboard in the dark theme](docs/screenshots/painel-escuro.png)

![Diff between versions 1 and 2 of a proposal](docs/screenshots/versoes-diff.png)

![Public link on a phone: optionals and acceptance](docs/screenshots/publica-mobile.png)

Captured by the visual regression suite (`npm run e2e`) from the seeded demo with a fixed clock.

## Requirements

- Node 22+ (the app uses the built-in `node:sqlite`). Tested locally on Node 24; CI uses 22.
- For e2e: Google Chrome. For Lighthouse: Chrome as well.

## Run from source

```sh
npm ci
npm run dev                 # development
npm run build && npm start  # production
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATA_DIR` | `./data` | SQLite file and backups |
| `APP_URL` | request origin | base of the public links |
| `SEED_DEMO`, `ALLOW_DEMO_RESET` | off | demo data and owner-only restore |
| `MAIL_DRIVER` | `log` | `log` or `resend` (`RESEND_API_KEY`, `MAIL_FROM`) |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | none | AI draft; caps `AI_DAILY_CALLS`, `AI_DAILY_TOKENS` |
| `SCHEDULER` | on | `off` disables the in-app job |

Docker (standalone image, volume at `/data`, 192 MB): see [deploy/README.md](deploy/README.md). Backup: `npm run backup -- copy.db`.

## How to test

```sh
npm run lint && npm run typecheck && npm test   # 150 unit and integration tests
npm run e2e                                      # builds, then 85 Playwright tests (journeys, axe, visual at 1440 and 390)
npm run lighthouse                               # needs a build
```

Tests use a real SQLite file per test and an injectable clock; AI is a fake provider.

## Decisions

[docs/decisoes.md](docs/decisoes.md) (why `node:sqlite`, auth, tracking privacy, CSP) and [docs/arquitetura.md](docs/arquitetura.md) (modules, data model, runbook).

## Roadmap

- [x] Roles, clients, catalog, versions, tracked link, optionals, acceptance, follow-up, funnel, CSV, audit, AI draft, themes.
- [ ] Logo upload and per-client branding.
- [ ] Real e-signature provider (ICP-Brasil) behind the same acceptance interface.
- [ ] Webhooks and calendar reminders.
- [ ] PDF check in more readers than Chrome and poppler.

## Contributing

Issues and small fixes are welcome. For a large change, open an issue first.

## License

MIT. See [LICENSE](LICENSE). Syne and Manrope are SIL OFL 1.1 (licenses in `public/fonts/`).

## Privacy

Tracking stores a truncated IP (/24 or /48) and a daily keyed hash, never the full IP or cookies for visitors. Views older than 365 days are purged. Visitors with Do Not Track only count as an open, with no section timing.

---

<div align="center">

Built by <a href="https://github.com/edsoncantuaria">@edsoncantuaria</a> · <a href="https://edsondev.com.br">edsondev.com.br</a>

</div>
