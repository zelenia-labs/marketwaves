import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readChartPalette } from '../src/chart/renderer.js';
import { indexDataset } from '../src/data/market-client.js';
import { createStore } from '../src/state/store.js';
import { mountSearchCombobox } from '../src/ui/search-combobox.js';
import { mountThemeToggle } from '../src/ui/theme-toggle.js';
import { mountTimelineScrubber } from '../src/ui/timeline-scrubber.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
    clear: () => map.clear()
  };
}

describe('theme toggle & search combobox UI', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    document.head.replaceChildren();
    document.body.replaceChildren();
    const meta = document.createElement('meta');
    meta.name = 'color-scheme';
    meta.content = 'dark';
    document.head.append(meta);
  });

  it('toggles dark/light mode and syncs meta color-scheme and localStorage', () => {
    const btn = document.createElement('button');
    const announcer = document.createElement('div');
    document.body.append(btn, announcer);

    const store = createStore('dark');
    const ctrl = mountThemeToggle({ buttonEl: btn, announcerEl: announcer, store });

    expect(document.documentElement.dataset.theme).toBe('dark');
    btn.click();

    expect(store.getState().theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector('meta[name="color-scheme"]').content).toBe('light');
    expect(localStorage.getItem('marketwaves-theme')).toBe('light');

    ctrl.destroy();
  });

  it('filters companies, skips IME composition Enter, and pins on Enter', () => {
    const input = document.createElement('input');
    const clearBtn = document.createElement('button');
    const listbox = document.createElement('ul');
    const announcer = document.createElement('div');
    document.body.append(input, clearBtn, listbox, announcer);

    const dataset = indexDataset({
      years: [2025, 2026],
      companies: [
        {
          id: 'AAPL',
          symbol: 'AAPL',
          name: 'Apple',
          fullName: 'Apple Inc.',
          country: 'United States',
          sector: 'Technology',
          latestRank: 1,
          bestRank: 1,
          latestMarketCapUsd: 5000e9,
          ranks: [2, 1]
        },
        {
          id: 'NVDA',
          symbol: 'NVDA',
          name: 'NVIDIA',
          fullName: 'NVIDIA Corporation',
          country: 'United States',
          sector: 'Semiconductors',
          latestRank: 3,
          bestRank: 1,
          latestMarketCapUsd: 3345e9,
          ranks: [1, 3]
        }
      ]
    });

    const store = createStore('dark');
    store.setDataset(dataset, '?c=AAPL');

    const combo = mountSearchCombobox({
      inputEl: input,
      clearBtn,
      listboxEl: listbox,
      announcerEl: announcer,
      store
    });

    input.value = 'nvda';
    input.dispatchEvent(new Event('input'));
    expect(listbox.hidden).toBe(false);
    expect(store.getState().hoveredId).toBe('NVDA');

    // Composing Enter must NOT submit/pin
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })
    );
    expect(store.getState().pinnedMap.has('NVDA')).toBe(false);

    // Non-composing Enter toggles pin and closes listbox
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(store.getState().pinnedMap.has('NVDA')).toBe(true);
    expect(listbox.hidden).toBe(true);

    combo.destroy();
  });

  it('resolves canvas palette colors cleanly without raw CSS functions', () => {
    for (const theme of ['dark', 'light']) {
      document.documentElement.dataset.theme = theme;
      const palette = readChartPalette();
      for (const value of [
        palette.bg,
        palette.gridDot,
        palette.axisLine,
        palette.axisText,
        palette.hoverInk,
        palette.halo,
        ...palette.waves,
        ...palette.waveInks
      ]) {
        expect(value.length).toBeGreaterThan(0);
        expect(value).not.toContain('light-dark(');
        expect(value).not.toContain('var(');
      }
    }
  });

  it('renders flanking scrubber bounds and toggles Present button on scroll', () => {
    const controlsEl = document.createElement('div');
    const prevBtn = document.createElement('button');
    const nextBtn = document.createElement('button');
    const latestBtn = document.createElement('button');
    latestBtn.textContent = 'Present';
    const windowLabelEl = document.createElement('span');
    const scrubberEl = document.createElement('div');
    const trackEl = document.createElement('div');
    const thumbEl = document.createElement('div');
    const startBoundEl = document.createElement('span');
    const endBoundEl = document.createElement('span');
    trackEl.append(thumbEl);
    scrubberEl.append(startBoundEl, trackEl, endBoundEl);

    const chart = {
      scrollByYears: vi.fn(),
      scrollToRatio: vi.fn(),
      scrollToLatest: vi.fn()
    };

    const timeline = mountTimelineScrubber({
      controlsEl,
      prevBtn,
      nextBtn,
      latestBtn,
      windowLabelEl,
      scrubberEl,
      trackEl,
      thumbEl,
      startBoundEl,
      endBoundEl,
      chart
    });

    const years = [2008, 2009, 2010, 2021, 2022, 2026];
    timeline.setYears(years);
    expect(startBoundEl.textContent).toBe('2008');
    expect(endBoundEl.textContent).toBe('2026');

    timeline.update({
      years,
      scrollX: 400,
      maxScrollX: 1000,
      stepWidth: 100,
      plotWidth: 500,
      totalTrackWidth: 1500,
      rightmostVisibleIdx: 4
    });
    expect(latestBtn.hidden).toBe(false);

    latestBtn.click();
    expect(chart.scrollToLatest).toHaveBeenCalledTimes(1);

    timeline.update({
      years,
      scrollX: 1000,
      maxScrollX: 1000,
      stepWidth: 100,
      plotWidth: 500,
      totalTrackWidth: 1500,
      rightmostVisibleIdx: 5
    });
    expect(latestBtn.hidden).toBe(true);

    timeline.destroy();
  });
});
