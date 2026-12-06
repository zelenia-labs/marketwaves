import { describe, expect, it, vi } from 'vitest';
import { createStore } from '../src/state/store.js';

const mockDataset = {
  years: [2021, 2022, 2023, 2024],
  topCount: 100,
  companies: [
    { id: 'AAPL', ranks: [1, 1, 1, 1] },
    { id: 'NVDA', ranks: [8, 12, 6, 1] },
    { id: 'MSFT', ranks: [2, 3, 2, 2] },
    { id: 'NEWCO', ranks: [null, null, null, 50] }
  ]
};
mockDataset.byId = new Map(mockDataset.companies.map((c) => [c.id, c]));

describe('state store', () => {
  it('selects a random multi-year company on initial dataset load', () => {
    const store = createStore('dark');
    store.setDataset(mockDataset, '');
    const { pinnedMap } = store.getState();

    expect(pinnedMap.size).toBe(1);
    const [onlyId] = [...pinnedMap.keys()];
    expect(['AAPL', 'NVDA', 'MSFT']).toContain(onlyId);
  });

  it('hydrates pinned companies from ?c= query parameter', () => {
    const store = createStore('dark');
    store.setDataset(mockDataset, '?c=NVDA,AAPL,INVALID');
    const { pinnedMap } = store.getState();

    expect([...pinnedMap.keys()]).toEqual(['NVDA', 'AAPL']);
    expect(pinnedMap.get('NVDA')).toBe(0);
    expect(pinnedMap.get('AAPL')).toBe(1);
  });

  it('preserves color slots when unpinning an earlier company', () => {
    const store = createStore('dark');
    store.setDataset(mockDataset, '?c=AAPL,NVDA');
    store.unpin('AAPL');
    expect(store.getState().pinnedMap.get('NVDA')).toBe(1);

    store.pin('MSFT');
    expect(store.getState().pinnedMap.get('MSFT')).toBe(0);
  });

  it('replaces pinned selection on pinRandom excluding current company', () => {
    const store = createStore('dark');
    store.setDataset(mockDataset, '?c=AAPL');
    const picked = store.pinRandom({ replace: true, rng: () => 0 });
    expect(picked.id).toBe('NVDA');
    expect([...store.getState().pinnedMap.keys()]).toEqual(['NVDA']);
  });

  it('emits hover events only when state changes', () => {
    const store = createStore('dark');
    const spy = vi.fn();
    const unsub = store.subscribe(spy);

    store.setHover('NVDA', 2);
    store.setHover('NVDA', 2);
    expect(spy).toHaveBeenCalledTimes(1);

    unsub();
  });
});
