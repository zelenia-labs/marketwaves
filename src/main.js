import './styles/layers.css';
import './styles/reset.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/controls.css';
import './styles/status.css';
import './styles/chart.css';

import { mountChartController } from './chart/controller.js';
import { readChartPalette } from './chart/renderer.js';
import { fetchMarketData } from './data/market-client.js';
import { createStore } from './state/store.js';
import { mountSearchCombobox } from './ui/search-combobox.js';
import { mountStatusStrip } from './ui/status-strip.js';
import { mountThemeToggle, readStoredTheme } from './ui/theme-toggle.js';
import { mountTimelineScrubber } from './ui/timeline-scrubber.js';

function showLoadError(feedbackEl, message, onRetry) {
  const wrapper = document.createElement('div');
  const text = document.createElement('p');
  text.textContent = message;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'chart-feedback__btn';
  btn.textContent = 'Retry';
  btn.addEventListener('click', onRetry);

  wrapper.append(text, btn);
  feedbackEl.replaceChildren(wrapper);
  feedbackEl.hidden = false;
}

function bootstrap() {
  const feedbackEl = document.getElementById('chart-feedback');
  const announcerEl = document.getElementById('sr-announcer');
  const captionEl = document.getElementById('chart-caption');

  const store = createStore(readStoredTheme());

  mountThemeToggle({
    buttonEl: document.getElementById('theme-toggle'),
    announcerEl,
    store
  });

  const statusStrip = mountStatusStrip({
    pinnedListEl: document.getElementById('pinned-list'),
    clearPinsBtn: document.getElementById('clear-pins'),
    randomBtn: document.getElementById('random-btn'),
    copyrightYearEl: document.getElementById('copyright-year'),
    updatedTimeEl: document.getElementById('updated-time'),
    freshnessRelativeEl: document.getElementById('freshness-relative'),
    infoTriggerEl: document.getElementById('source-info-trigger'),
    infoPopoverEl: document.getElementById('source-info-popover'),
    infoDetailEl: document.getElementById('source-info-detail'),
    palette: readChartPalette(),
    announcerEl,
    store
  });

  store.subscribe((_state, reason) => {
    if (reason === 'theme') {
      statusStrip.updatePalette(readChartPalette());
    }
  });

  const searchCombobox = mountSearchCombobox({
    inputEl: document.getElementById('company-search'),
    clearBtn: document.getElementById('search-clear'),
    listboxEl: document.getElementById('search-listbox'),
    announcerEl,
    store
  });

  let timeline = null;
  const chart = mountChartController({
    viewport: document.getElementById('chart-viewport'),
    baseCanvas: document.getElementById('chart-base'),
    activeCanvas: document.getElementById('chart-active'),
    labelsLayer: document.getElementById('chart-labels'),
    tooltipEl: document.getElementById('chart-tooltip'),
    announcerEl,
    store,
    onCameraChange: (layout) => timeline?.update(layout)
  });

  timeline = mountTimelineScrubber({
    controlsEl: document.getElementById('timeline-controls'),
    prevBtn: document.getElementById('pan-prev'),
    nextBtn: document.getElementById('pan-next'),
    latestBtn: document.getElementById('pan-latest'),
    windowLabelEl: document.getElementById('timeline-window-label'),
    scrubberEl: document.getElementById('timeline-scrubber'),
    trackEl: document.getElementById('timeline-track'),
    thumbEl: document.getElementById('timeline-thumb'),
    startBoundEl: document.getElementById('timeline-start'),
    endBoundEl: document.getElementById('timeline-end'),
    chart
  });

  async function loadData() {
    feedbackEl.textContent = 'Loading market data…';
    feedbackEl.hidden = false;

    try {
      const dataset = await fetchMarketData('./data/market-cap-rankings.json');
      timeline.setYears(dataset.years);
      store.setDataset(dataset, window.location.search);
      chart.resize();
      feedbackEl.hidden = true;

      if (captionEl) {
        captionEl.textContent = `Market capitalization ranking trajectories of the top ${dataset.topCount} global public companies from ${dataset.years[0]} to ${dataset.years.at(-1)} (${dataset.companies.length} companies total).`;
      }
    } catch (err) {
      showLoadError(
        feedbackEl,
        err instanceof Error ? err.message : 'Unable to load market data.',
        loadData
      );
    }
  }

  document.addEventListener('keydown', (event) => {
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (event.key === '/') {
      event.preventDefault();
      searchCombobox.focus();
    } else if (event.key.toLowerCase() === 'r') {
      store.pinRandom({ replace: true });
    }
  });

  loadData();
}

bootstrap();
