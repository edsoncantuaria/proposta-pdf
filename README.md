<a id="readme-top"></a>

<div align="center">

<h1 align="center">proposta-pdf</h1>

<p align="center">
  <b>Commercial proposal generator: fill a form, check the paper, download an A4 PDF with a cover.</b><br />
  For freelancers, studios and small offices that want a proposal that looks like a studio made it.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/next.js-16-black.svg" alt="Next.js 16">
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022-339933.svg" alt="Node 22 or newer">
</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> · <a href="#what-it-is">What it is</a> · <a href="#how-to-test">Tests</a> · <a href="#reusing-the-pdf-library">PDF library</a> · <a href="https://proposta-pdf.edsondev.com.br">Demo</a> · <a href="LICENSE">License</a>
</p>

<p align="center">
  <b>English</b> · <a href="README.pt-BR.md">Português</a>
</p>

</div>

> [!IMPORTANT]
> A proposal is a quote, **not** a signed contract, and the PDF says so. The sample (Prumo Studio for Horizonte Atelier) is fictional. The server does not store proposals.

<div align="center">
  <img src="./docs/assets/preview.gif" alt="The form with the sample proposal, the A4 sheet preview and the opened PDF: a charcoal cover with the title and client, then a paper scope page with copper rules" width="760">
</div>

Demo: <https://proposta-pdf.edsondev.com.br> · by [edsondev.com.br](https://edsondev.com.br)

## What it is

A Next.js (App Router, TypeScript) app with a proposal form (issuer, client, line items, timeline, down payment, terms), a **faithful preview** of the A4 sheets and **PDF** export. The document has a charcoal typographic cover and paper pages on a 12-column grid with copper rules; Syne for titles and Manrope for body text, both embedded. Portuguese and English. Recent proposals of the session stay in the browser.

The PDF is built in plain Node with `@react-pdf/renderer`, no headless browser, and the preview shares the same page geometry, so page breaks match. `lib/pdf/` is a reusable base.

## What it is not

- Not a CRM and not a contract: no digital signature, no email sending, no billing.
- Does not store proposals on the server. "Recent" is the browser `localStorage` only (max 8).
- No logo upload and no theme store: the brand is the issuer name; two paper palettes (light and ink).
- Not tested with real customer data; everything in the repository is fictional.

## Quickstart

Requires Node 22 or newer.

```sh
git clone https://github.com/edsoncantuaria/proposta-pdf
cd proposta-pdf
npm ci
npm run dev
```

Expected: the terminal prints `Local: http://localhost:3000`; open it, it redirects to `/pt` with the sample filled in. Click "Baixar PDF" (or switch to `/en` for "Download PDF") and open the file: a cover and a scope page.

## Features

| Feature | How to see it |
| --- | --- |
| Validated form (zod) | clear the title and press "Ver o papel": the field is flagged and focused |
| A4 preview matching the PDF | covers and sheets; on narrow screens the sheets scale down without reflow |
| A4 PDF with embedded fonts | `pdffonts` lists Syne and Manrope as embedded |
| Page breaks on long lists | add 30 items: the table header repeats and the footer numbers each sheet |
| PT and EN | `/pt` and `/en`: currency, dates and document text change |
| Two palettes | light paper or dark ink pages |
| `GET /health` | `curl localhost:3000/health` returns `{"status":"ok",...,"version":"0.1.0"}` |

## Screenshots

![Form filled with the sample, total in Syne and summary on the right](docs/screenshots/formulario.png)

![Preview with the charcoal cover of the Site e cardápio digital proposal](docs/screenshots/preview.png)

![PDF cover: Syne title on charcoal, client Ateliê Horizonte and copper rules](docs/screenshots/pdf-capa.png)

![PDF scope page: item table, total, down payment and balance, timeline and terms](docs/screenshots/pdf-conteudo.png)

Real captures of the running app, produced by `npm run capturas`.

## Requirements

- Node 22+ and npm (tested locally on Node 24; CI uses 22).
- For captures: Google Chrome, `ffmpeg` and `pdftoppm` (poppler).

## Run from source

```sh
npm ci
npm run dev
npm run build && npm start
```

Docker (standalone image in `deploy/`, no browser): see [deploy/README.md](deploy/README.md).

## How to test

Same as CI:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` includes a test that **actually builds the PDF** and asserts per-page content (titles, totals, dates, "Página n de N" footer, every row of a 45-line list on its planned sheet), the cover, embedded fonts and `POST /api/pdf` (200, 400, 413).

## Reusing the PDF library

`lib/pdf/` (A4, fonts, block pagination, `renderPdfBuffer`) does not depend on the proposal app. Copy the folder plus `public/fonts/`, install `@react-pdf/renderer`, import `@/lib/pdf`. Details in [docs/decisoes.md](docs/decisoes.md) (Portuguese).

## Decisions

Why `@react-pdf/renderer` (vs `pdfmake` and Chromium), estimate-based pagination, the visual direction and limits are in [docs/decisoes.md](docs/decisoes.md).

| Path | Owns |
| --- | --- |
| `app/[locale]/` | form and preview (PT/EN) |
| `app/api/pdf/route.ts` | validates and returns the PDF |
| `lib/proposal.ts` | schema, cent-based totals, money and dates |
| `lib/plan.ts` | shared geometry and page breaking |
| `lib/proposal-pdf.tsx`, `components/ProposalSheet.tsx` | the same document as PDF and as HTML |
| `lib/pdf/` | reusable base |
| `deploy/` | Docker and ingress example |

## Roadmap

- [x] Form, validation, preview, PDF with cover, PT/EN, two palettes.
- [x] PDF-generating tests; CI; standalone Docker.
- [ ] Optional logo upload.
- [ ] Verify in more PDF readers than Chrome and poppler.

## Contributing

Issues and small fixes are welcome. For a large change, open an issue first.

## License

MIT. See [LICENSE](LICENSE). Syne and Manrope are SIL OFL 1.1 (licenses in `public/fonts/`).

## Privacy

The proposal JSON reaches the server only to build the PDF and is neither stored nor logged. Recent proposals live in browser `localStorage`. No cookies, no analytics.

---

<div align="center">

Built by <a href="https://github.com/edsoncantuaria">@edsoncantuaria</a> · <a href="https://edsondev.com.br">edsondev.com.br</a>

</div>
