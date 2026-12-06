# Agentic Engineering Protocols

> [!IMPORTANT]
> This repository inherits and extends the global engineering protocols defined in the central [Core Agentic Protocols (AGENTS.core.md)](AGENTS.core.md).
> All contributors and AI agents must adhere to the core guidelines plus the project-specific rules documented below.

## Development Environment

You are working in a **Vanilla ES2024 JavaScript + Semantic HTML5 + Layered CSS + Vite** single-page application (**MarketWaves**) hosted on **GitHub Pages** under `zelenia-labs`.

## Architecture (Zero Runtime Dependencies)

- `index.html`: Single-page document shell with anti-FOUC color-scheme initialization, semantic landmarks (`<header>`, `<search>`, `<main>`, `<figure>`, `<footer>`), and native `<dialog>` / `[popover]` controls.
- `src/styles/`: Cascade-layered CSS architecture (`reset.css`, `tokens.css`, `base.css`, `layout.css`, `components.css`, `main.css`).
- `src/data/`: Client data fetcher, accent-insensitive search scoring, and `Intl` / `Temporal` formatters (`market-client.js`).
- `src/state/`: Immutable event-driven state store with URL query sync (`store.js`).
- `src/chart/`: Pure deterministic geometry & spatial hit-index (`geometry.js`), dual-layer Retina `<canvas>` renderer (`renderer.js`), and interactive pointer/label controller (`controller.js`).
- `src/ui/`: Accessible WAI-ARIA combobox (`search-combobox.js`), theme override controller (`theme-toggle.js`), and freshness/pinned strip (`status-strip.js`).
- `scripts/fetch-market-data.mjs`: Zero-dependency Node.js ETL script pulling live global market caps from TradingView Scanner and historical monthly/share data from Yahoo Finance into `public/data/market-cap-rankings.json`.
- `tests/`: Vitest unit & dataset integrity tests.

## Project-Specific Rules

### Project Rule 1: Modern Web Guidance & Zero Runtime Bloat

- Adhere strictly to **Modern Web Guidance** standards (`light-dark()`, `@layer`, `:has()`, native `popover="hint"` with progressive fallbacks, `URLSearchParams`, `replaceChildren()`, `AbortSignal.timeout()`, `prefers-reduced-motion`, `forced-colors`).
- Keep `dependencies` in `package.json` empty; do not add third-party UI, charting, or utility frameworks.
- Never use `innerHTML` or `outerHTML`; construct DOM nodes safely using `document.createElement()`, `textContent`, and `replaceChildren()`.

### Project Rule 2: Performance & Dual-Canvas Integrity

- Maintain the dual-layer `<canvas>` split (`#chart-base` for static grid + ~100 muted waves, `#chart-active` for interactive hovered/pinned waves) so pointer tracking runs in sub-millisecond time without re-stroking background curves.
- Coalesce canvas redraws with `requestAnimationFrame` and clean up `ResizeObserver`, listeners, and animation frames on teardown.
- Keep every source file concise (< 300 lines) with single-responsibility modules.

### Project Rule 3: Anti-AI-Slop & Visual Discipline

- Follow [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) as the single source of truth; zero hardcoded hex/rgb values outside `src/styles/tokens.css`.
- Forbidden patterns: card-in-card nesting, glowing neon shadows, bracketed pseudo-robotic labels, `backdrop-filter: blur()` over `<canvas>`, and button translation on hover.

### Project Rule 4: Browser Subagent Restriction

- NEVER invoke, launch, or message the `browser` subagent unless the user explicitly asks to open, inspect, or interact with a page in the browser during the current turn.
