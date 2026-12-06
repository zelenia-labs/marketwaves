/**
 * MarketWaves ETL Pipeline (zero external dependencies).
 * Fetches live global market caps from TradingView Scanner and historical
 * monthly closes + annual share counts from Yahoo Finance from the earliest
 * complete Top-100 year available through present.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  FX_PAIRS,
  VETERAN_SYMBOLS,
  normalizeDisplayName,
  toYahooSymbol
} from './market-universe.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '../public/data/market-cap-rankings.json');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
  Accept: 'application/json'
};

const MIN_CANDIDATE_YEAR = 2008;
const PERIOD1_START = 1199145600; // 2008-01-01T00:00:00Z
const CURRENT_YEAR = new Date().getUTCFullYear();
const ALL_YEARS = Array.from(
  { length: CURRENT_YEAR - MIN_CANDIDATE_YEAR + 1 },
  (_, i) => MIN_CANDIDATE_YEAR + i
);
const TOP_COUNT = 100;

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { ...HEADERS, ...(options.headers ?? {}) },
    signal: AbortSignal.timeout(15_000)
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

function yearMonthKey(timestampSec, timeZone) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || 'UTC',
    year: 'numeric',
    month: '2-digit'
  })
    .format(timestampSec * 1000)
    .slice(0, 7);
}

function isoDate(timestampSec, timeZone) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(timestampSec * 1000);
}

async function fetchTradingViewUniverse() {
  const payload = {
    filter: [
      { left: 'is_primary', operation: 'equal', right: true },
      { left: 'type', operation: 'equal', right: 'stock' }
    ],
    columns: [
      'name',
      'description',
      'logoid',
      'market_cap_basic',
      'currency',
      'close',
      'sector',
      'country',
      'exchange'
    ],
    sort: { sortBy: 'market_cap_basic', sortOrder: 'desc' },
    range: [0, 380]
  };

  const json = await fetchJson('https://scanner.tradingview.com/global/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const seenNames = new Set();
  const candidates = [];

  for (const row of json.data ?? []) {
    const [ticker, description, , capUsd, currency, , sector, country, exchange] = row.d ?? [];
    if (!ticker || !capUsd || capUsd <= 0 || capUsd > 15e12) continue;
    const yahooSymbol = toYahooSymbol(exchange, ticker, country);
    if (!yahooSymbol) continue;

    const displayName = normalizeDisplayName(yahooSymbol, description);
    const dedupKey = displayName.toLowerCase();
    if (seenNames.has(dedupKey)) continue;
    seenNames.add(dedupKey);

    candidates.push({
      id: yahooSymbol,
      symbol: ticker,
      yahooSymbol,
      name: displayName,
      fullName: description || displayName,
      exchange: exchange || 'GLOBAL',
      country: country || 'Global',
      sector: sector || 'Diversified',
      currency: currency || 'USD',
      liveCapUsd: capUsd
    });
  }

  for (const vet of VETERAN_SYMBOLS) {
    const dedupKey = vet.name.toLowerCase();
    if (seenNames.has(dedupKey)) continue;
    seenNames.add(dedupKey);
    candidates.push({
      id: vet.symbol,
      symbol: vet.symbol.split('.')[0],
      yahooSymbol: vet.symbol,
      name: vet.name,
      fullName: vet.name,
      exchange: vet.symbol.includes('.') ? vet.symbol.split('.')[1] : 'US',
      country: vet.country,
      sector: vet.sector,
      currency: 'USD',
      liveCapUsd: null
    });
  }

  return candidates;
}

async function fetchFxHistory() {
  const fxMaps = new Map([['USD', new Map()]]);
  await Promise.all(
    FX_PAIRS.map(async (pair) => {
      const code = pair.slice(0, 3);
      try {
        const json = await fetchJson(
          `https://query1.finance.yahoo.com/v8/finance/chart/${pair}?interval=1mo&period1=${PERIOD1_START}&period2=1900000000`
        );
        const result = json.chart?.result?.[0];
        if (!result) return;
        const tz = result.meta?.exchangeTimezoneName || 'UTC';
        const closes = result.indicators?.quote?.[0]?.close ?? [];
        const monthly = new Map();
        (result.timestamp ?? []).forEach((ts, i) => {
          const val = closes[i];
          if (Number.isFinite(val) && val > 0) {
            if (!monthly.has('__earliest')) monthly.set('__earliest', val);
            monthly.set(yearMonthKey(ts, tz), val);
          }
        });
        if (result.meta?.regularMarketPrice > 0) {
          monthly.set('__latest', result.meta.regularMarketPrice);
        }
        fxMaps.set(code, monthly);
      } catch {
        // Ignore single FX lookup failure; falls back to 1.0 ratio
      }
    })
  );
  return fxMaps;
}

function getFxRate(fxMaps, currency, ymKey) {
  if (!currency) return 1;
  const normalized = currency === 'GBp' ? 'GBP' : currency === 'ILA' ? 'ILS' : currency;
  if (normalized === 'USD') return 1;
  const series = fxMaps.get(normalized);
  if (!series) return 1;
  return series.get(ymKey) ?? series.get('__earliest') ?? series.get('__latest') ?? 1;
}

async function fetchYahooCompanyHistory(candidate) {
  const sym = encodeURIComponent(candidate.yahooSymbol);
  const chartUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=1mo&period1=${PERIOD1_START}&period2=1900000000`;
  const tsUrl = `https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${sym}?type=annualOrdinarySharesNumber,trailingMarketCap&period1=${PERIOD1_START}&period2=1900000000`;

  const [chartRes, tsRes] = await Promise.allSettled([fetchJson(chartUrl), fetchJson(tsUrl)]);
  if (chartRes.status !== 'fulfilled') return null;

  const chart = chartRes.value?.chart?.result?.[0];
  if (!chart?.timestamp?.length) return null;

  const tz = chart.meta?.exchangeTimezoneName || 'UTC';
  const closes = chart.indicators?.quote?.[0]?.close ?? [];
  const monthlyClose = new Map();
  let firstYm = null;
  let lastTs = null;
  let latestClose = chart.meta?.regularMarketPrice ?? null;

  chart.timestamp.forEach((ts, idx) => {
    const close = closes[idx];
    if (!Number.isFinite(close) || close <= 0) return;
    const ym = yearMonthKey(ts, tz);
    if (!firstYm) firstYm = ym;
    monthlyClose.set(ym, close);
    lastTs = ts;
    if (!latestClose) latestClose = close;
  });

  if (!latestClose || !firstYm) return null;

  const annualShares = new Map();
  let yahooCap = null;
  let yahooCapCurrency = chart.meta?.currency || candidate.currency || 'USD';

  if (tsRes.status === 'fulfilled') {
    for (const item of tsRes.value?.timeseries?.result ?? []) {
      const key = item.meta?.type?.[0];
      const series = item[key] ?? [];
      if (key === 'annualOrdinarySharesNumber') {
        for (const pt of series) {
          const y = Number(pt.asOfDate?.slice(0, 4));
          const val = pt.reportedValue?.raw;
          if (y && Number.isFinite(val) && val > 0) annualShares.set(y, val);
        }
      } else if (key === 'trailingMarketCap' && series.length > 0) {
        const last = series[series.length - 1];
        if (last?.reportedValue?.raw > 0) {
          yahooCap = last.reportedValue.raw;
          yahooCapCurrency = last.currencyCode || yahooCapCurrency;
        }
      }
    }
  }

  return {
    tz,
    currency: chart.meta?.currency || candidate.currency || 'USD',
    yahooCap,
    yahooCapCurrency,
    firstYm,
    lastDate: lastTs ? isoDate(lastTs, tz) : null,
    latestClose,
    monthlyClose,
    annualShares
  };
}

function buildHistoricalCaps(candidate, history, fxMaps, years) {
  const latestYm = `${CURRENT_YEAR}-${String(new Date().getUTCMonth() + 1).padStart(2, '0')}`;
  let currentCapUsd = candidate.liveCapUsd;

  if (!currentCapUsd && history.yahooCap) {
    const fx = getFxRate(fxMaps, history.yahooCapCurrency, latestYm);
    currentCapUsd = history.yahooCap * fx;
  }
  if (!currentCapUsd || currentCapUsd <= 0 || currentCapUsd > 15e12) {
    return null;
  }

  const shareYears = [...history.annualShares.keys()].sort((a, b) => a - b);
  const latestShares = shareYears.length ? history.annualShares.get(shareYears.at(-1)) : null;
  const earliestShares = shareYears.length ? history.annualShares.get(shareYears[0]) : null;
  const fxNow = getFxRate(fxMaps, history.currency, latestYm);

  const capsUsd = years.map((year) => {
    if (year === CURRENT_YEAR) return currentCapUsd;
    const novYm = `${year}-11`;
    if (history.firstYm > novYm) return null;

    const closeY =
      history.monthlyClose.get(novYm) ??
      history.monthlyClose.get(`${year}-10`) ??
      history.monthlyClose.get(`${year}-12`);
    if (!closeY) return null;

    const fxY = getFxRate(fxMaps, history.currency, novYm);
    let shareFactor = 1;
    if (latestShares && earliestShares) {
      const sharesY = history.annualShares.get(year) ?? earliestShares;
      const rawRatio = sharesY / latestShares;
      shareFactor = Math.min(2.5, Math.max(0.35, rawRatio));
    }

    const cap = currentCapUsd * (closeY / history.latestClose) * (fxY / fxNow) * shareFactor;
    if (!Number.isFinite(cap) || cap <= 0 || cap > 15e12) return null;
    return cap;
  });

  return { currentCapUsd, capsUsd };
}

async function mapBatched(items, batchSize, worker) {
  const results = new Array(items.length);
  for (let i = 0; i < items.length; i += batchSize) {
    const slice = items.slice(i, i + batchSize);
    const settled = await Promise.all(slice.map((item, j) => worker(item, i + j)));
    settled.forEach((val, j) => {
      results[i + j] = val;
    });
    if (i + batchSize < items.length) {
      await new Promise((r) => setTimeout(r, 90));
    }
  }
  return results;
}

async function main() {
  console.log('Fetching global Top-380 universe from TradingView Scanner...');
  const [candidates, fxMaps] = await Promise.all([fetchTradingViewUniverse(), fetchFxHistory()]);
  console.log(`Resolved ${candidates.length} unique candidates and ${fxMaps.size} FX currencies.`);

  console.log(
    `Fetching ${MIN_CANDIDATE_YEAR}-present historical monthly prices & share counts from Yahoo Finance...`
  );
  const histories = await mapBatched(candidates, 10, (cand) => fetchYahooCompanyHistory(cand));

  const enriched = [];
  let latestAsOfDate = `${CURRENT_YEAR}-01-01`;

  candidates.forEach((cand, idx) => {
    const history = histories[idx];
    if (!history) return;
    if (history.lastDate && history.lastDate > latestAsOfDate) {
      latestAsOfDate = history.lastDate;
    }
    const computed = buildHistoricalCaps(cand, history, fxMaps, ALL_YEARS);
    if (!computed) return;
    enriched.push({
      ...cand,
      latestMarketCapUsd: Math.round(computed.currentCapUsd),
      capsUsd: computed.capsUsd
    });
  });

  // Start from the earliest year with >= 100 valid tracked companies
  let startOffset = ALL_YEARS.findIndex((_, idx) => {
    const validCount = enriched.filter(
      (c) => Number.isFinite(c.capsUsd[idx]) && c.capsUsd[idx] > 0
    ).length;
    return validCount >= TOP_COUNT;
  });
  if (startOffset < 0) startOffset = Math.max(0, ALL_YEARS.length - 9);

  const years = ALL_YEARS.slice(startOffset);
  enriched.forEach((c) => {
    c.capsUsd = c.capsUsd.slice(startOffset);
    c.ranks = years.map(() => null);
    c.fullRanks = years.map(() => null);
  });

  years.forEach((_, yearIdx) => {
    const ranked = enriched
      .filter((c) => Number.isFinite(c.capsUsd[yearIdx]) && c.capsUsd[yearIdx] > 0)
      .sort((a, b) => b.capsUsd[yearIdx] - a.capsUsd[yearIdx]);

    ranked.forEach((company, rankIdx) => {
      const globalRank = rankIdx + 1;
      company.fullRanks[yearIdx] = globalRank;
      if (globalRank <= TOP_COUNT) {
        company.ranks[yearIdx] = globalRank;
      }
    });
  });

  const companies = enriched
    .filter((c) => c.ranks.some((r) => r !== null))
    .map((c) => {
      let bestRank = Infinity;
      let bestRankYear = CURRENT_YEAR;
      c.ranks.forEach((r, idx) => {
        if (r !== null && r <= bestRank) {
          bestRank = r;
          bestRankYear = years[idx];
        }
      });

      return {
        id: c.id,
        symbol: c.symbol,
        name: c.name,
        fullName: c.fullName,
        exchange: c.exchange,
        country: c.country,
        sector: c.sector,
        latestRank: c.ranks.at(-1),
        bestRank,
        bestRankYear,
        latestMarketCapUsd: c.latestMarketCapUsd,
        ranks: c.ranks,
        fullRanks: c.fullRanks,
        capsB: c.capsUsd.map((v) => (v ? Number((v / 1e9).toFixed(1)) : null))
      };
    })
    .sort((a, b) => (a.latestRank ?? 999) - (b.latestRank ?? 999) || a.bestRank - b.bestRank);

  const output = {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    asOfDate: latestAsOfDate,
    snapshotRule: `November close (${years[0]}–${CURRENT_YEAR - 1}) & latest close (${latestAsOfDate})`,
    sources: ['TradingView Global Market Scanner', 'Yahoo Finance Historical Market Data'],
    years,
    topCount: TOP_COUNT,
    companies
  };

  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf-8');
  console.log(
    `Wrote ${companies.length} companies across ${years.length} years (${years[0]}–${years.at(-1)}) to ${OUTPUT_PATH}`
  );
  const pm = companies.find((c) => c.id === 'PM');
  if (pm) {
    console.log(
      'PM ranks:',
      years.map((y, i) => `${y}:${pm.ranks[i] ?? `(${pm.fullRanks[i] ?? '-'})`}`).join(' ')
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
