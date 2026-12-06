/**
 * Accessible WAI-ARIA 1.2 Autocomplete Combobox for company lookup.
 * Illuminates candidate waves on arrow navigation or hover, and toggles pin on select.
 */

import { formatMarketCap, formatOrdinal, searchCompanies } from '../data/market-client.js';

export function mountSearchCombobox({ inputEl, clearBtn, listboxEl, announcerEl, store }) {
  let results = [];
  let activeIndex = -1;
  let isOpen = false;
  let lastCompositionEndAt = null;

  function updateClearVisibility() {
    clearBtn.hidden = inputEl.value.length === 0;
  }

  function highlightResult(company) {
    if (!company) {
      store.setHover(null, null);
      return;
    }
    const lastIdx = company.ranks.findLastIndex((r) => r !== null);
    store.setHover(company.id, lastIdx >= 0 ? lastIdx : null);
  }

  function renderOptions() {
    const { dataset, pinnedMap } = store.getState();
    const companies = dataset?.companies ?? [];
    results = searchCompanies(companies, inputEl.value, 10);

    if (activeIndex >= results.length) {
      activeIndex = results.length > 0 ? 0 : -1;
    }

    if (results.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'search-empty';
      empty.setAttribute('role', 'option');
      empty.setAttribute('aria-disabled', 'true');
      empty.textContent = 'No matches in historical Top 100.';
      listboxEl.replaceChildren(empty);
      inputEl.removeAttribute('aria-activedescendant');
      return;
    }

    const items = results.map((company, idx) => {
      const li = document.createElement('li');
      li.id = `search-opt-${company.id}`;
      li.className = idx === activeIndex ? 'search-option is-active' : 'search-option';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(idx === activeIndex));

      const main = document.createElement('span');
      main.className = 'search-option__main';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'search-option__name';
      nameSpan.textContent = company.name;
      const tickerSpan = document.createElement('span');
      tickerSpan.className = 'search-option__ticker';
      tickerSpan.textContent = company.symbol;
      main.append(nameSpan, tickerSpan);

      const meta = document.createElement('span');
      meta.className = 'search-option__meta';
      if (pinnedMap.has(company.id)) {
        const badge = document.createElement('span');
        badge.className = 'search-option__pin-badge';
        badge.textContent = 'Pinned';
        meta.append(badge);
      }

      const rankText =
        company.latestRank !== null
          ? formatOrdinal(company.latestRank)
          : `Peak ${formatOrdinal(company.bestRank)}`;
      const rankSpan = document.createElement('span');
      rankSpan.textContent = rankText;

      const capSpan = document.createElement('span');
      capSpan.textContent = formatMarketCap(company.latestMarketCapUsd / 1e9);

      meta.append(rankSpan, capSpan);
      li.append(main, meta);

      li.addEventListener('pointerenter', () => {
        setActiveIndex(idx, false);
      });
      li.addEventListener('mousedown', (e) => {
        e.preventDefault();
        selectCompany(company);
      });

      return li;
    });

    listboxEl.replaceChildren(...items);
    if (activeIndex >= 0 && results[activeIndex]) {
      inputEl.setAttribute('aria-activedescendant', `search-opt-${results[activeIndex].id}`);
    } else {
      inputEl.removeAttribute('aria-activedescendant');
    }
  }

  function open() {
    if (!store.getState().dataset) return;
    isOpen = true;
    listboxEl.hidden = false;
    inputEl.setAttribute('aria-expanded', 'true');
    renderOptions();
  }

  function close({ clearHover = true } = {}) {
    isOpen = false;
    activeIndex = -1;
    listboxEl.hidden = true;
    inputEl.setAttribute('aria-expanded', 'false');
    inputEl.removeAttribute('aria-activedescendant');
    if (clearHover) store.setHover(null, null);
  }

  function setActiveIndex(idx, scrollIntoView = true) {
    activeIndex = idx;
    const children = listboxEl.children;
    for (let i = 0; i < children.length; i += 1) {
      const active = i === activeIndex;
      children[i].classList.toggle('is-active', active);
      children[i].setAttribute('aria-selected', String(active));
    }
    const target = results[activeIndex];
    if (target) {
      inputEl.setAttribute('aria-activedescendant', `search-opt-${target.id}`);
      highlightResult(target);
      if (scrollIntoView && children[activeIndex]?.scrollIntoView) {
        children[activeIndex].scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function selectCompany(company) {
    if (!company) return;
    const added = store.togglePin(company.id);
    if (announcerEl) {
      announcerEl.textContent = added
        ? `${company.name} pinned and highlighted on chart.`
        : `${company.name} unpinned.`;
    }
    inputEl.value = '';
    updateClearVisibility();
    close({ clearHover: false });
    highlightResult(added ? company : null);
  }

  function handleCompositionEnd(event) {
    lastCompositionEndAt = event.timeStamp;
  }

  function handleInput() {
    updateClearVisibility();
    activeIndex = inputEl.value.trim() ? 0 : -1;
    open();
    if (activeIndex === 0 && results[0]) {
      highlightResult(results[0]);
    }
  }

  function handleKeydown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) {
        open();
        setActiveIndex(0);
      } else if (results.length > 0) {
        setActiveIndex((activeIndex + 1) % results.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (isOpen && results.length > 0) {
        setActiveIndex(activeIndex <= 0 ? results.length - 1 : activeIndex - 1);
      }
    } else if (event.key === 'Home' && isOpen && results.length > 0) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End' && isOpen && results.length > 0) {
      event.preventDefault();
      setActiveIndex(results.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (
        event.isComposing ||
        event.keyCode === 229 ||
        (lastCompositionEndAt !== null && Math.abs(event.timeStamp - lastCompositionEndAt) < 50)
      ) {
        return;
      }
      const chosen = results[activeIndex >= 0 ? activeIndex : 0];
      if (chosen) selectCompany(chosen);
    } else if (event.key === 'Escape') {
      if (isOpen) {
        event.stopPropagation();
        close();
      } else if (inputEl.value) {
        inputEl.value = '';
        updateClearVisibility();
      }
    }
  }

  function handleClear() {
    inputEl.value = '';
    updateClearVisibility();
    open();
    inputEl.focus();
  }

  function handleDocPointerDown(event) {
    if (!isOpen) return;
    if (!inputEl.contains(event.target) && !listboxEl.contains(event.target)) {
      close();
    }
  }

  inputEl.addEventListener('focus', open);
  inputEl.addEventListener('input', handleInput);
  inputEl.addEventListener('keydown', handleKeydown);
  inputEl.addEventListener('compositionend', handleCompositionEnd);
  clearBtn.addEventListener('click', handleClear);
  document.addEventListener('pointerdown', handleDocPointerDown);

  const unsubscribe = store.subscribe((_state, reason) => {
    if (isOpen && (reason === 'pin' || reason === 'dataset')) {
      renderOptions();
    }
  });

  updateClearVisibility();

  return {
    focus() {
      inputEl.focus();
      open();
    },
    destroy() {
      inputEl.removeEventListener('focus', open);
      inputEl.removeEventListener('input', handleInput);
      inputEl.removeEventListener('keydown', handleKeydown);
      inputEl.removeEventListener('compositionend', handleCompositionEnd);
      clearBtn.removeEventListener('click', handleClear);
      document.removeEventListener('pointerdown', handleDocPointerDown);
      unsubscribe();
    }
  };
}
