/**
 * Event-driven immutable state store for MarketWaves.
 * Tracks dataset, pinned companies (with stable wave color slots), hover, and theme.
 */

export const WAVE_SLOT_COUNT = 8;

export function createStore(initialTheme = 'dark') {
  const bus = new EventTarget();

  let state = {
    dataset: null,
    pinnedMap: new Map(),
    hoveredId: null,
    hoveredYearIndex: null,
    theme: initialTheme
  };

  function emit(reason) {
    bus.dispatchEvent(new CustomEvent('change', { detail: { state, reason } }));
  }

  function nextColorSlot(pinnedMap) {
    const used = new Set(pinnedMap.values());
    for (let slot = 0; slot < WAVE_SLOT_COUNT; slot += 1) {
      if (!used.has(slot)) return slot;
    }
    return pinnedMap.size % WAVE_SLOT_COUNT;
  }

  function syncUrl(pinnedMap) {
    if (typeof window === 'undefined' || typeof history === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      if (pinnedMap.size > 0) {
        url.searchParams.set('c', [...pinnedMap.keys()].join(','));
      } else {
        url.searchParams.delete('c');
      }
      history.replaceState(null, '', url);
    } catch {
      // Ignore restricted history environments
    }
  }

  function setDataset(dataset, search = '') {
    const params = new URLSearchParams(search);
    const requested = (params.get('c') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((id) => dataset.byId.has(id));

    const pinnedMap = new Map();
    for (const id of requested) {
      pinnedMap.set(id, nextColorSlot(pinnedMap));
    }

    state = {
      ...state,
      dataset,
      pinnedMap,
      hoveredId: null,
      hoveredYearIndex: null
    };

    if (pinnedMap.size === 0) {
      pinRandom({ replace: true, silent: true });
    }
    emit('dataset');
  }

  function pin(companyId) {
    if (!state.dataset?.byId.has(companyId) || state.pinnedMap.has(companyId)) return false;
    const pinnedMap = new Map(state.pinnedMap);
    pinnedMap.set(companyId, nextColorSlot(pinnedMap));
    state = { ...state, pinnedMap };
    syncUrl(pinnedMap);
    emit('pin');
    return true;
  }

  function unpin(companyId) {
    if (!state.pinnedMap.has(companyId)) return false;
    const pinnedMap = new Map(state.pinnedMap);
    pinnedMap.delete(companyId);
    state = { ...state, pinnedMap };
    syncUrl(pinnedMap);
    emit('pin');
    return true;
  }

  function togglePin(companyId) {
    if (state.pinnedMap.has(companyId)) {
      unpin(companyId);
      return false;
    }
    pin(companyId);
    return true;
  }

  function clearPins() {
    if (state.pinnedMap.size === 0) return;
    const pinnedMap = new Map();
    state = { ...state, pinnedMap };
    syncUrl(pinnedMap);
    emit('pin');
  }

  function pinRandom({ replace = true, silent = false, rng = Math.random } = {}) {
    const companies = state.dataset?.companies ?? [];
    if (companies.length === 0) return null;

    const longRunning = companies.filter((c) => c.ranks.filter((r) => r !== null).length >= 7);
    const multiYear =
      longRunning.length > 0
        ? longRunning
        : companies.filter((c) => c.ranks.filter((r) => r !== null).length >= 4);
    const basePool = multiYear.length > 0 ? multiYear : companies;
    const filtered = basePool.filter((c) => !state.pinnedMap.has(c.id));
    const pool = filtered.length > 0 ? filtered : basePool;

    const picked = pool[Math.floor(rng() * pool.length)];
    if (!picked) return null;

    const pinnedMap = replace ? new Map([[picked.id, 0]]) : new Map(state.pinnedMap);
    if (!replace && !pinnedMap.has(picked.id)) {
      pinnedMap.set(picked.id, nextColorSlot(pinnedMap));
    }

    state = { ...state, pinnedMap };
    syncUrl(pinnedMap);
    if (!silent) emit('pin');
    return picked;
  }

  function setHover(companyId, yearIndex = null) {
    if (state.hoveredId === companyId && state.hoveredYearIndex === yearIndex) return;
    state = { ...state, hoveredId: companyId, hoveredYearIndex: yearIndex };
    emit('hover');
  }

  function setTheme(theme) {
    if (state.theme === theme) return;
    state = { ...state, theme };
    emit('theme');
  }

  function subscribe(listener) {
    const handler = (event) => listener(event.detail.state, event.detail.reason);
    bus.addEventListener('change', handler);
    return () => bus.removeEventListener('change', handler);
  }

  return {
    getState: () => state,
    setDataset,
    pin,
    unpin,
    togglePin,
    clearPins,
    pinRandom,
    setHover,
    setTheme,
    subscribe
  };
}
