/**
 * Status strip & footer metadata controller: dot-free split-block pinned tags,
 * random highlight trigger, copyright/updated timestamp, and progressive-enhanced popover="hint".
 */

import { formatFreshness, formatOrdinal, formatSlashDate } from '../data/market-client.js';

function createCloseSvg() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 12 12');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.65');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M3 3l6 6M9 3L3 9');
  path.setAttribute('stroke-linecap', 'round');
  svg.append(path);
  return svg;
}

export function mountStatusStrip({
  pinnedListEl,
  clearPinsBtn,
  randomBtn,
  copyrightYearEl,
  updatedTimeEl,
  freshnessRelativeEl,
  infoTriggerEl,
  infoPopoverEl,
  infoDetailEl,
  palette,
  announcerEl,
  store
}) {
  if (copyrightYearEl) {
    copyrightYearEl.textContent = String(new Date().getFullYear());
  }

  function renderPinnedTags(state) {
    if (!state.dataset) {
      pinnedListEl.replaceChildren();
      clearPinsBtn.hidden = true;
      return;
    }

    const tags = [];
    for (const [id, slot] of state.pinnedMap.entries()) {
      const company = state.dataset.byId.get(id);
      if (!company) continue;

      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pinned-tag';
      const idx = slot % palette.waves.length;
      btn.style.setProperty('--chip-color', palette.waves[idx]);
      btn.style.setProperty('--chip-ink', palette.waveInks[idx]);
      btn.setAttribute('aria-label', `Unpin ${company.name}`);

      const rankBlock = document.createElement('span');
      rankBlock.className = 'pinned-tag__rank';
      rankBlock.textContent =
        company.latestRank !== null ? formatOrdinal(company.latestRank) : '>100';

      const nameBlock = document.createElement('span');
      nameBlock.className = 'pinned-tag__name';
      nameBlock.textContent = company.name;

      const remove = document.createElement('span');
      remove.className = 'pinned-tag__remove';
      remove.setAttribute('aria-hidden', 'true');
      remove.append(createCloseSvg());

      btn.append(rankBlock, nameBlock, remove);
      btn.addEventListener('click', () => {
        store.unpin(company.id);
        if (announcerEl) announcerEl.textContent = `${company.name} unpinned.`;
      });
      btn.addEventListener('pointerenter', () => {
        const series = company.fullRanks ?? company.ranks;
        const lastIdx = series.findLastIndex((r) => r !== null);
        store.setHover(company.id, lastIdx >= 0 ? lastIdx : null);
      });
      btn.addEventListener('pointerleave', () => store.setHover(null, null));

      li.append(btn);
      tags.push(li);
    }

    if (tags.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'pinned-label';
      empty.textContent = 'Click any wave to highlight';
      pinnedListEl.replaceChildren(empty);
      clearPinsBtn.hidden = true;
      return;
    }

    pinnedListEl.replaceChildren(...tags);
    clearPinsBtn.hidden = tags.length < 2;
  }

  function renderFreshness(dataset) {
    if (!dataset) return;
    const info = formatFreshness(dataset.updatedAt, dataset.asOfDate);
    updatedTimeEl.dateTime = info.isoDateTime;
    updatedTimeEl.textContent = info.exactLabel;
    freshnessRelativeEl.textContent = info.relativeLabel ? `(${info.relativeLabel})` : '';
    infoDetailEl.textContent = `${formatSlashDate(dataset.snapshotRule)}. Sources: ${(dataset.sources ?? []).join(' & ')}. Market close: ${formatSlashDate(dataset.asOfDate)}.`;
  }

  function handleRandom() {
    const picked = store.pinRandom({ replace: true });
    if (picked && announcerEl) {
      announcerEl.textContent = `Highlighted random company: ${picked.name}.`;
    }
  }

  function handleClearAll() {
    store.clearPins();
    if (announcerEl) announcerEl.textContent = 'All pinned companies cleared.';
  }

  // Modern Web Guidance fallback for popover="hint", Anchor Positioning, and click/hover parity
  const popListeners = new AbortController();
  const { signal } = popListeners;

  function positionFallbackPopover() {
    const rect = infoTriggerEl.getBoundingClientRect();
    const popWidth = infoPopoverEl.offsetWidth || 336;
    const left = Math.max(12, Math.min(window.innerWidth - popWidth - 12, Math.round(rect.left)));
    const bottom = Math.max(12, Math.round(window.innerHeight - rect.top + 8));
    infoPopoverEl.style.inset = 'auto';
    infoPopoverEl.style.margin = '0';
    infoPopoverEl.style.bottom = `${bottom}px`;
    infoPopoverEl.style.left = `${left}px`;
  }

  if ('popover' in HTMLElement.prototype) {
    let pinnedOpen = false;
    const supportsAnchor =
      CSS.supports('position-area: block-start') && CSS.supports('anchor-name: --source-info');

    const probe = document.createElement('div');
    probe.setAttribute('popover', 'hint');
    if (probe.popover !== 'hint') {
      document.addEventListener(
        'beforetoggle',
        (event) => {
          if (event.target === infoPopoverEl && event.newState === 'open') {
            infoPopoverEl.setAttribute('popover', 'auto');
          }
        },
        { capture: true, signal }
      );
    }

    infoPopoverEl.addEventListener(
      'toggle',
      (event) => {
        const isOpen = event.newState === 'open';
        infoTriggerEl.setAttribute('aria-expanded', String(isOpen));
        if (!isOpen) pinnedOpen = false;
        if (isOpen && !supportsAnchor) positionFallbackPopover();
      },
      { signal }
    );

    if (!supportsAnchor) {
      infoPopoverEl.addEventListener(
        'beforetoggle',
        (event) => {
          if (event.newState === 'open') positionFallbackPopover();
        },
        { signal }
      );
      window.addEventListener(
        'resize',
        () => {
          if (infoPopoverEl.matches(':popover-open')) positionFallbackPopover();
        },
        { signal }
      );
    }

    if (!('interestForElement' in HTMLButtonElement.prototype)) {
      infoTriggerEl.addEventListener(
        'pointerenter',
        () => {
          if (!infoPopoverEl.matches(':popover-open')) infoPopoverEl.showPopover?.();
        },
        { signal }
      );
      infoTriggerEl.addEventListener(
        'pointerleave',
        () => {
          if (!pinnedOpen && infoPopoverEl.matches(':popover-open')) infoPopoverEl.hidePopover?.();
        },
        { signal }
      );
    }

    infoTriggerEl.addEventListener(
      'click',
      (event) => {
        event.preventDefault();
        if (pinnedOpen && infoPopoverEl.matches(':popover-open')) {
          pinnedOpen = false;
          infoPopoverEl.hidePopover?.();
        } else {
          pinnedOpen = true;
          if (!infoPopoverEl.matches(':popover-open')) infoPopoverEl.showPopover?.();
        }
      },
      { signal }
    );
  }

  randomBtn.addEventListener('click', handleRandom);
  clearPinsBtn.addEventListener('click', handleClearAll);

  const unsubscribe = store.subscribe((state, reason) => {
    if (reason === 'dataset') {
      renderFreshness(state.dataset);
    }
    renderPinnedTags(state);
  });

  return {
    updatePalette(nextPalette) {
      palette = nextPalette;
      renderPinnedTags(store.getState());
    },
    destroy() {
      randomBtn.removeEventListener('click', handleRandom);
      clearPinsBtn.removeEventListener('click', handleClearAll);
      popListeners.abort();
      unsubscribe();
    }
  };
}
