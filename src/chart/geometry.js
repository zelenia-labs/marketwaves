/**
 * Pure deterministic geometry, continuous cubic Bezier wave segments,
 * track-space spatial hit-testing index, and anti-overlap callout solver.
 */

export function visualRank(rank, topCount = 100) {
  if (!Number.isFinite(rank)) return topCount;
  if (rank <= topCount) return rank;
  return topCount + Math.min(3.2, 0.85 + Math.log2(rank - topCount + 1) * 0.6);
}

export function computeChartLayout(width, height, years, topCount = 100, scrollX = null) {
  const compact = width < 640;
  const margin = {
    top: compact ? 36 : 44,
    right: compact ? 112 : 176,
    bottom: compact ? 14 : 16,
    left: compact ? 38 : 54
  };

  const plotWidth = Math.max(120, width - margin.left - margin.right);
  const plotHeight = Math.max(120, height - margin.top - margin.bottom);
  const yearCount = Math.max(1, years.length);

  // Default viewport window: latest ~6 years on desktop, ~4-5 years on mobile
  const visibleIntervals = compact ? (width < 440 ? 3 : 4) : 5;
  const minStep = compact ? 64 : 112;
  const stepWidth =
    yearCount <= 1
      ? plotWidth
      : Math.max(minStep, plotWidth / Math.min(yearCount - 1, visibleIntervals));

  const totalTrackWidth = yearCount <= 1 ? plotWidth : (yearCount - 1) * stepWidth;
  const maxScrollX = Math.max(0, totalTrackWidth - plotWidth);
  const clampedScrollX = scrollX === null ? maxScrollX : Math.min(maxScrollX, Math.max(0, scrollX));

  const trackX = (idx) => (yearCount === 1 ? plotWidth / 2 : idx * stepWidth);
  const yearX = (idx) => margin.left + trackX(idx) - clampedScrollX;
  const rankY = (rank) =>
    margin.top + ((visualRank(rank, topCount) - 1) / Math.max(1, topCount - 1)) * plotHeight;

  const nearestYearIndex = (x) => {
    if (yearCount <= 1) return 0;
    const raw = (x - margin.left + clampedScrollX) / stepWidth;
    return Math.min(yearCount - 1, Math.max(0, Math.round(raw)));
  };

  const startIdx = yearCount <= 1 ? 0 : Math.max(0, Math.floor(clampedScrollX / stepWidth));
  const endIdx =
    yearCount <= 1
      ? 0
      : Math.min(yearCount - 1, Math.ceil((clampedScrollX + plotWidth) / stepWidth));
  const rightmostVisibleIdx =
    yearCount <= 1
      ? 0
      : Math.min(
          yearCount - 1,
          Math.max(0, Math.floor((clampedScrollX + plotWidth + 0.5) / stepWidth))
        );

  return {
    width,
    height,
    compact,
    margin,
    plotWidth,
    plotHeight,
    innerWidth: plotWidth,
    innerHeight: plotHeight,
    stepWidth,
    totalTrackWidth,
    maxScrollX,
    scrollX: clampedScrollX,
    startIdx,
    endIdx,
    rightmostVisibleIdx,
    years,
    topCount,
    trackX,
    yearX,
    rankY,
    nearestYearIndex
  };
}

export function buildCompanySegments(companyOrRanks, layout, { useTrackX = false } = {}) {
  const rankSource = Array.isArray(companyOrRanks)
    ? companyOrRanks
    : (companyOrRanks.fullRanks ?? companyOrRanks.ranks ?? []);

  const getX = useTrackX ? layout.trackX : layout.yearX;
  const runs = [];
  let current = [];

  rankSource.forEach((rank, yearIndex) => {
    if (rank !== null && Number.isFinite(rank)) {
      current.push({
        yearIndex,
        rank,
        isOutOfTop: rank > layout.topCount,
        x: getX(yearIndex),
        y: layout.rankY(rank)
      });
    } else if (current.length > 0) {
      runs.push(current);
      current = [];
    }
  });
  if (current.length > 0) runs.push(current);

  const curves = [];
  const points = [];

  for (const run of runs) {
    for (const pt of run) points.push(pt);
    for (let i = 0; i < run.length - 1; i += 1) {
      const p0 = run[i];
      const p1 = run[i + 1];
      const dx = p1.x - p0.x;
      curves.push({
        fromIdx: p0.yearIndex,
        toIdx: p1.yearIndex,
        fromRank: p0.rank,
        toRank: p1.rank,
        x0: p0.x,
        y0: p0.y,
        cp1x: p0.x + dx * 0.44,
        cp1y: p0.y,
        cp2x: p1.x - dx * 0.44,
        cp2y: p1.y,
        x1: p1.x,
        y1: p1.y
      });
    }
  }

  return { runs, curves, points };
}

function evalCubic(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

/**
 * Evaluates a company's exact curve height & interpolated rank at viewport X
 * so right-gutter callouts glide smoothly along the plot boundary during scroll.
 */
export function sampleCurveAtX(company, layout, targetX) {
  const { curves, points } = buildCompanySegments(company, layout);

  for (const seg of curves) {
    if (targetX >= seg.x0 - 0.5 && targetX <= seg.x1 + 0.5) {
      let lo = 0;
      let hi = 1;
      for (let iter = 0; iter < 10; iter += 1) {
        const mid = (lo + hi) * 0.5;
        const mx = evalCubic(seg.x0, seg.cp1x, seg.cp2x, seg.x1, mid);
        if (mx < targetX) lo = mid;
        else hi = mid;
      }
      const t = (lo + hi) * 0.5;
      return {
        yearIdx: t < 0.5 ? seg.fromIdx : seg.toIdx,
        rank: Math.round(seg.fromRank + (seg.toRank - seg.fromRank) * t),
        y: evalCubic(seg.y0, seg.cp1y, seg.cp2y, seg.y1, t)
      };
    }
  }

  // Fallback for single-point recent listings (e.g. IPO inside visible window)
  const plotLeft = layout.margin.left;
  const visiblePts = points.filter((pt) => pt.x >= plotLeft - 2 && pt.x <= targetX + 2);
  const last = visiblePts.at(-1);
  return last ? { yearIdx: last.yearIndex, rank: last.rank, y: last.y } : null;
}

/**
 * Spatial hit index stored in track-space X coordinates so horizontal camera
 * panning requires zero index rebuilds.
 */
export function buildHitIndex(companies, layout, samplesPerCurve = 14) {
  const bucketWidth = 28;
  const buckets = new Map();

  function addSample(sample) {
    const key = Math.floor(sample.x / bucketWidth);
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push(sample);
  }

  for (const company of companies) {
    const { runs, curves } = buildCompanySegments(company, layout, { useTrackX: true });

    for (const run of runs) {
      if (run.length === 1) {
        const pt = run[0];
        addSample({
          companyId: company.id,
          yearIndex: pt.yearIndex,
          x: pt.x,
          y: pt.y
        });
      }
    }

    for (const seg of curves) {
      for (let s = 0; s <= samplesPerCurve; s += 1) {
        const t = s / samplesPerCurve;
        addSample({
          companyId: company.id,
          yearIndex: t < 0.5 ? seg.fromIdx : seg.toIdx,
          x: evalCubic(seg.x0, seg.cp1x, seg.cp2x, seg.x1, t),
          y: evalCubic(seg.y0, seg.cp1y, seg.cp2y, seg.y1, t)
        });
      }
    }
  }

  return { bucketWidth, buckets };
}

export function hitTest(hitIndex, trackX, y, maxDistance = 14) {
  if (!hitIndex) return null;
  const centerBucket = Math.floor(trackX / hitIndex.bucketWidth);
  const maxDistSq = maxDistance * maxDistance;
  let best = null;
  let bestDistSq = maxDistSq;

  for (let b = centerBucket - 1; b <= centerBucket + 1; b += 1) {
    const samples = hitIndex.buckets.get(b);
    if (!samples) continue;
    for (const sample of samples) {
      const dx = sample.x - trackX;
      const dy = sample.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = sample;
      }
    }
  }

  return best ? { ...best, distance: Math.sqrt(bestDistSq) } : null;
}

export function resolveLabelPositions(items, minY, maxY, minGap = 24) {
  if (items.length === 0) return [];
  const sorted = items
    .map((item) => ({
      ...item,
      y: Math.min(maxY, Math.max(minY, item.anchorY))
    }))
    .sort((a, b) => a.y - b.y);

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    if (sorted[i].y - prev.y < minGap) {
      sorted[i].y = prev.y + minGap;
    }
  }

  const lastIdx = sorted.length - 1;
  if (sorted[lastIdx].y > maxY) {
    sorted[lastIdx].y = maxY;
    for (let i = lastIdx - 1; i >= 0; i -= 1) {
      if (sorted[i + 1].y - sorted[i].y < minGap) {
        sorted[i].y = Math.max(minY, sorted[i + 1].y - minGap);
      }
    }
  }

  return sorted;
}
