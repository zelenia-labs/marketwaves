/**
 * Data client, search indexing, and locale-aware financial/temporal formatters.
 */

const DIACRITICS_RE = /\p{Diacritic}/gu;
const PUNCT_RE = /['’.,]/g;

const ORDINAL_RULES = new Intl.PluralRules('en-US', { type: 'ordinal' });
const ORDINAL_SUFFIXES = {
  one: 'st',
  two: 'nd',
  few: 'rd',
  other: 'th'
};

export function normalizeSearchText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(DIACRITICS_RE, '')
    .replace(PUNCT_RE, '')
    .toLowerCase()
    .trim();
}

export function indexDataset(raw) {
  const byId = new Map();
  const companies = (raw.companies ?? []).map((company) => {
    const indexed = {
      ...company,
      _normName: normalizeSearchText(company.name),
      _normFull: normalizeSearchText(company.fullName),
      _normSymbol: normalizeSearchText(company.symbol),
      _normId: normalizeSearchText(company.id),
      _normMeta: normalizeSearchText(`${company.country ?? ''} ${company.sector ?? ''}`)
    };
    byId.set(indexed.id, indexed);
    return indexed;
  });

  return {
    ...raw,
    companies,
    byId
  };
}

export async function fetchMarketData(url = './data/market-cap-rankings.json') {
  const response = await fetch(url, {
    cache: 'no-cache',
    signal: AbortSignal.timeout(10_000)
  });
  if (!response.ok) {
    throw new Error(`Failed to load dataset (${response.status})`);
  }
  const raw = await response.json();
  if (!Array.isArray(raw?.years) || !Array.isArray(raw?.companies)) {
    throw new Error('Invalid market dataset format');
  }
  return indexDataset(raw);
}

export function formatMarketCap(capBillions) {
  if (!Number.isFinite(capBillions) || capBillions <= 0) return '—';
  if (capBillions >= 1000) {
    return `$${(capBillions / 1000).toFixed(2)} T`;
  }
  if (capBillions >= 100) {
    return `$${Math.round(capBillions)} B`;
  }
  return `$${capBillions.toFixed(1)} B`;
}

export function formatOrdinal(rank) {
  if (!Number.isInteger(rank) || rank < 1) return '—';
  const suffix = ORDINAL_SUFFIXES[ORDINAL_RULES.select(rank)] ?? 'th';
  return `${rank}${suffix}`;
}

export function formatSlashDate(value) {
  if (!value) return '';
  return String(value).replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$1/$2/$3');
}

export function formatFreshness(updatedAtIso, asOfDate) {
  const dateFormatter = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
  const relativeFormatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  let exactLabel = formatSlashDate(asOfDate) || 'recent';
  let relativeLabel = '';
  let isoDateTime = updatedAtIso || asOfDate || '';

  if (updatedAtIso) {
    try {
      let diffMs;
      let dateObj;

      if (typeof Temporal !== 'undefined') {
        const instant = Temporal.Instant.from(updatedAtIso);
        const now = Temporal.Now.instant();
        diffMs = now.epochMilliseconds - instant.epochMilliseconds;
        dateObj = new Date(instant.epochMilliseconds);
        isoDateTime = instant.toString();
      } else {
        dateObj = new Date(updatedAtIso);
        diffMs = Date.now() - dateObj.getTime();
      }

      if (Number.isFinite(dateObj.getTime())) {
        exactLabel = dateFormatter.format(dateObj);
        const absSec = Math.abs(diffMs) / 1000;
        if (absSec < 60) {
          relativeLabel = 'just now';
        } else if (absSec < 3600) {
          relativeLabel = relativeFormatter.format(-Math.round(absSec / 60), 'minute');
        } else if (absSec < 86_400) {
          relativeLabel = relativeFormatter.format(-Math.round(absSec / 3600), 'hour');
        } else {
          relativeLabel = relativeFormatter.format(-Math.round(absSec / 86_400), 'day');
        }
      }
    } catch {
      exactLabel = formatSlashDate(asOfDate) || updatedAtIso;
    }
  }

  return {
    isoDateTime,
    exactLabel,
    relativeLabel
  };
}

export function searchCompanies(companies, query, limit = 10) {
  const q = normalizeSearchText(query);
  if (!q) {
    return companies.slice(0, limit);
  }

  const scored = [];
  for (const company of companies) {
    let score = 0;
    if (company._normSymbol === q || company._normId === q) {
      score = 1000;
    } else if (company._normSymbol.startsWith(q)) {
      score = 850;
    } else if (company._normName.startsWith(q)) {
      score = 720;
    } else if (company._normName.includes(` ${q}`) || company._normFull.startsWith(q)) {
      score = 540;
    } else if (
      company._normName.includes(q) ||
      company._normSymbol.includes(q) ||
      company._normFull.includes(q)
    ) {
      score = 320;
    } else if (company._normMeta.includes(q)) {
      score = 120;
    }

    if (score > 0) {
      scored.push({ company, score });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (a.company.latestRank ?? 999) - (b.company.latestRank ?? 999) ||
      a.company.bestRank - b.company.bestRank
  );

  return scored.slice(0, limit).map((entry) => entry.company);
}
