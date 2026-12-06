import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const dataPath = resolve(process.cwd(), 'public/data/market-cap-rankings.json');
const dataset = JSON.parse(readFileSync(dataPath, 'utf-8'));

describe('market-cap-rankings.json integrity', () => {
  it('contains valid top-level metadata and extended historical range', () => {
    expect(dataset.schemaVersion).toBe(1);
    expect(Number.isFinite(Date.parse(dataset.updatedAt))).toBe(true);
    expect(dataset.asOfDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(dataset.years[0]).toBeLessThanOrEqual(2010);
    expect(dataset.years.at(-1)).toBeGreaterThanOrEqual(2026);
    expect(dataset.topCount).toBe(100);
  });

  it('assigns exactly 100 unique ranks (1..100) for every year and provides continuous fullRanks', () => {
    dataset.years.forEach((year, idx) => {
      const ranks = dataset.companies
        .map((c) => c.ranks[idx])
        .filter((r) => r !== null)
        .sort((a, b) => a - b);

      expect(ranks, `Year ${year} rank count`).toHaveLength(100);
      expect(ranks[0]).toBe(1);
      expect(ranks[99]).toBe(100);
      expect(new Set(ranks).size).toBe(100);
    });

    const pm = dataset.companies.find((c) => c.id === 'PM');
    expect(pm).toBeDefined();
    expect(Array.isArray(pm.fullRanks)).toBe(true);
    expect(pm.fullRanks.length).toBe(dataset.years.length);
  });

  it('includes core global leaders with valid positive valuations', () => {
    const byId = new Map(dataset.companies.map((c) => [c.id, c]));
    for (const id of ['AAPL', 'NVDA', 'MSFT', 'GOOGL', 'AMZN']) {
      const company = byId.get(id);
      expect(company, `Missing ${id}`).toBeDefined();
      expect(company.latestMarketCapUsd).toBeGreaterThan(1e11);
      expect(company.capsB.some((v) => Number.isFinite(v) && v > 0)).toBe(true);
    }
  });
});
