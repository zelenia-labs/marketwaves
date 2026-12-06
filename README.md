# MarketWaves

Interactive **bump chart** visualization of the **world's top 100 public companies by market capitalization** (2018–present), built as an ultra-fast zero-runtime-dependency Single Page Application for **GitHub Pages** under **zelenia-labs**.

## Features

- **Dual-Layer Canvas Engine:** `#chart-base` pre-renders the `1st`–`100th` dotted rank grid and ~100 background trajectories; `#chart-active` renders hovered and pinned waves at 60fps without re-stroking background curves.
- **Direct Interactive Exploration:** Hover any wave to illuminate its full trajectory with per-year rank and market cap tooltips; click to pin with collision-resolved direct labels, and click again to unpin.
- **Random Spotlight + Accessible Autocomplete:** Highlights a multi-year Top-100 company on initial load and provides an IME-safe WAI-ARIA combobox to search by name, ticker, country, or sector.
- **Zero-FOUC Dark & Light Modes:** Defaults to Obsidian Editorial Dark (`#090a0c`) with instant switching to Alabaster Paper Light (`#f6f5f0`) via `color-scheme` and `light-dark()`.
- **Live Market Pipeline:** `scripts/fetch-market-data.mjs` pulls global market caps from TradingView Scanner and historical monthly closes + share counts from Yahoo Finance into `public/data/market-cap-rankings.json`.

## Commands

```bash
pnpm install --no-frozen-lockfile   # first local install
pnpm run dev                         # start Vite dev server
pnpm run data:update                 # refresh dataset from live market sources
pnpm run test:run                    # run Vitest unit and dataset integrity tests
pnpm run lint                        # run ESLint
pnpm run format:check                # check Prettier formatting
pnpm run build                       # build static bundle for GitHub Pages in dist/
```

## GitHub Pages Automation

- `.github/workflows/update-market-data.yml`: runs `pnpm run data:update` weekdays after market close and commits changes to `public/data/market-cap-rankings.json`.
- `.github/workflows/deploy-pages.yml`: runs tests and deploys `dist/` to GitHub Pages on pushes to `main`.
