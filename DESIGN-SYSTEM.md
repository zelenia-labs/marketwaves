# Design System Specification

> [!IMPORTANT]
> This document inherits and extends the global design and accessibility standards defined in the central [Core Design Specification (DESIGN-SYSTEM.core.md)](DESIGN-SYSTEM.core.md).
> It serves as the **single source of truth** for all visual tokens, custom components, and animation settings specific to this UI. **Strict adherence is mandatory.**

## 1. Visual Identity & Aesthetic Direction

MarketWaves blends **unboxed financial cartography** with high-contrast telemetry:

- **Default Scheme (Obsidian Editorial Dark):** Seamless obsidian canvas (`#090a0c`) with crisp hairline controls, quiet context curves, and editorial wave accents led by Emerald (`#10b981`).
- **Light Mode (Alabaster Editorial Paper):** Warm archival paper canvas (`#f6f5f0`) with high-contrast charcoal ink and deep forest emerald (`#047857`) for daytime readability.
- **Unboxed Architectural Layout:** No outer stage card borders, no horizontal chrome divider stripes, no nested boxes, no neon halos, and no `backdrop-filter: blur()` over `<canvas>`.

## 2. Typography Stack

- **Primary & Telemetry Sans:** `'Inter', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Tabular Numerals:** Apply `font-variant-numeric: tabular-nums` to all ranks (`1st`–`100th`), market capitalization figures (`$3.35 T`), years (`2008`–`2026`), and update timestamps.
- **Scale:** Fluid `clamp()` headings with `rem` units; unitless `line-height` (`1.2` headings, `1.5` body).

## 3. Color Palette Tokens (`src/styles/tokens.css`)

> [!IMPORTANT]
> All executable color tokens live exclusively in `src/styles/tokens.css`. Hardcoded hex or rgb values are forbidden in components and canvas logic (canvas resolves computed CSS custom properties at runtime).

- **Surfaces & Borders:** `--bg-canvas`, `--bg-surface`, `--bg-elevated`, `--bg-hover`, `--border-hairline`, `--border-strong`
- **Text:** `--text-primary`, `--text-secondary`, `--text-muted`
- **Interactive Accents:** `--accent-primary`, `--accent-focus`
- **Wave Palette (Pinned Curves):** `--wave-1` through `--wave-8` (with paired `--wave-1-ink` through `--wave-8-ink` foreground tokens), `--wave-bg`, `--wave-grid-dot`, `--wave-axis-line`, `--wave-axis-text`, `--wave-hover-ink`, `--wave-halo`

## 4. Custom Component Patterns

- **Masthead & Combobox:** Single-row unboxed header featuring the minimalist two-wave financial SVG mark, WAI-ARIA autocomplete search input (`/` shortcut), Random spotlight button, and light/dark toggle.
- **Concentric Pinned Tags & Timeline Controls:** Architectural tags using concentric border-radius geometry (`0.5rem` outer / `0.3125rem` tinted rank badge) with zero decorative status dots, paired with smooth timeline step and scrubber controls.
- **Dual-Canvas Bump Chart & Borderless Callouts:** Stationary left-axis ordinal ticks (`1st`–`100th` without full-width horizontal lines), horizontally pannable plot window (`#chart-base` + `#chart-active`) with continuous `fullRanks` trajectories, borderless leader-bar callout labels (`#chart-labels`), and GPU-transformed hover tooltips.
