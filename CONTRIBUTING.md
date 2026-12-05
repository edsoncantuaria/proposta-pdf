# Contributing

```sh
npm ci
npm run check        # glossary, design tokens, lint, types, unit and integration tests
npm run dev          # http://localhost:3000
npx playwright test  # end-to-end, axe and visual regression (needs Google Chrome)
```

Rules: money is integer cents; business rules live in `src/lib` with a test in `tests/unit` or `tests/integration`; every user-facing string goes through the glossary and exists in Portuguese and English; design values come from tokens (`npm run tokens`). Keep new files under 300 lines and functions under 40. Commits look like `area: subject`. Open an issue before a large change.
