import { describe, expect, it } from 'vitest';
import {
  formatFreshness,
  formatMarketCap,
  formatOrdinal,
  formatSlashDate,
  indexDataset,
  searchCompanies
} from '../src/data/market-client.js';

describe('market-client utilities', () => {
  const dataset = indexDataset({
    years: [2025, 2026],
    companies: [
      {
        id: 'NVDA',
        symbol: 'NVDA',
        name: 'NVIDIA',
        fullName: 'NVIDIA Corporation',
        country: 'United States',
        sector: 'Electronic Technology',
        latestRank: 3,
        bestRank: 1,
        latestMarketCapUsd: 3345e9
      },
      {
        id: 'OR.PA',
        symbol: 'OR',
        name: "L'Oréal",
        fullName: "L'Oréal S.A.",
        country: 'France',
        sector: 'Consumer Non-Durables',
        latestRank: 45,
        bestRank: 28,
        latestMarketCapUsd: 210e9
      },
      {
        id: 'AAPL',
        symbol: 'AAPL',
        name: 'Apple',
        fullName: 'Apple Inc.',
        country: 'United States',
        sector: 'Electronic Technology',
        latestRank: 1,
        bestRank: 1,
        latestMarketCapUsd: 5026e9
      }
    ]
  });

  it('scores exact ticker matches highest and strips accents', () => {
    expect(searchCompanies(dataset.companies, 'nvda')[0].id).toBe('NVDA');
    expect(searchCompanies(dataset.companies, 'loreal')[0].id).toBe('OR.PA');
    expect(searchCompanies(dataset.companies, 'france')[0].id).toBe('OR.PA');
    expect(searchCompanies(dataset.companies, '').length).toBe(3);
  });

  it('formats market caps and ordinals cleanly', () => {
    expect(formatMarketCap(3345)).toBe('$3.35 T');
    expect(formatMarketCap(456.2)).toBe('$456 B');
    expect(formatMarketCap(85.44)).toBe('$85.4 B');
    expect(formatMarketCap(null)).toBe('—');
    expect(formatOrdinal(1)).toBe('1st');
    expect(formatOrdinal(2)).toBe('2nd');
    expect(formatOrdinal(3)).toBe('3rd');
    expect(formatOrdinal(11)).toBe('11th');
    expect(formatOrdinal(25)).toBe('25th');
    expect(formatOrdinal(100)).toBe('100th');
    expect(formatOrdinal(null)).toBe('—');
  });

  it('formats freshness timestamps without throwing', () => {
    const fresh = formatFreshness(new Date(Date.now() - 120_000).toISOString(), '2026-12-04');
    expect(fresh.exactLabel.length).toBeGreaterThan(0);
    expect(fresh.relativeLabel.length).toBeGreaterThan(0);

    const fallback = formatFreshness('', '2026-12-04');
    expect(fallback.exactLabel).toBe('2026/12/04');
    expect(formatSlashDate('latest close (2026-12-04)')).toBe('latest close (2026/12/04)');
  });
});
