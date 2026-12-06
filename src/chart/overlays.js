/**
 * Chart interactive overlays: borderless direct wave callouts anchored strictly
 * outside the right edge of the plot, plus GPU-positioned hover tooltips.
 */

import { formatMarketCap, formatOrdinal } from '../data/market-client.js';
import { resolveLabelPositions, sampleCurveAtX } from './geometry.js';

export function renderDirectLabels({ labelsLayer, layout, state, palette, store }) {
  if (!layout || !state.dataset) {
    labelsLayer.replaceChildren();
    return;
  }

  const plotRight = layout.margin.left + layout.plotWidth;
  const candidates = [];

  const topEdge = layout.rankY(1);
  for (const [id, slot] of state.pinnedMap.entries()) {
    const company = state.dataset.byId.get(id);
    if (!company) continue;
    const sampled = sampleCurveAtX(company, layout, plotRight);
    if (!sampled) continue;

    const compactOffsetY = sampled.y <= topEdge + 26 ? sampled.y + 15 : sampled.y - 15;
    candidates.push({
      company,
      slot,
      anchorIdx: sampled.yearIdx,
      anchorRank: sampled.rank,
      anchorY: layout.compact ? compactOffsetY : sampled.y
    });
  }

  const minY = topEdge + (layout.compact ? 12 : 4);
  const maxY = layout.rankY(layout.topCount) + (layout.compact ? -12 : 6);
  const resolved = resolveLabelPositions(candidates, minY, maxY, layout.compact ? 23 : 25);

  const labelX = layout.compact ? plotRight - 8 : plotRight + 10;
  const callouts = resolved.map((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = layout.compact ? 'chart-callout chart-callout--inside' : 'chart-callout';
    const color = palette.waves[item.slot % palette.waves.length];
    btn.style.setProperty('--label-color', color);
    btn.style.setProperty('--label-x', `${labelX}px`);
    btn.style.setProperty('--label-y', `${item.y}px`);

    const rankText = item.anchorRank <= layout.topCount ? formatOrdinal(item.anchorRank) : '>100';
    btn.setAttribute('aria-label', `${item.company.name}, rank ${rankText}. Click to unpin`);

    const nameSpan = document.createElement('span');
    nameSpan.className = 'chart-callout__name';
    nameSpan.textContent = item.company.name;

    const rankSpan = document.createElement('span');
    rankSpan.className = 'chart-callout__rank';
    rankSpan.textContent = rankText;

    btn.append(nameSpan, rankSpan);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      store.unpin(item.company.id);
    });
    btn.addEventListener('pointerenter', () => store.setHover(item.company.id, item.anchorIdx));
    btn.addEventListener('pointerleave', () => store.setHover(null, null));
    return btn;
  });

  labelsLayer.replaceChildren(...callouts);
}

export function renderTooltip({ tooltipEl, layout, state, pointerX, pointerY }) {
  if (!layout || !state.dataset || !state.hoveredId) {
    tooltipEl.hidden = true;
    return;
  }
  const company = state.dataset.byId.get(state.hoveredId);
  if (!company) {
    tooltipEl.hidden = true;
    return;
  }

  const rankSeries = company.fullRanks ?? company.ranks;
  const yearIdx = state.hoveredYearIndex ?? rankSeries.findLastIndex((r) => r !== null);
  const year = state.dataset.years[yearIdx];
  const rank = rankSeries[yearIdx];
  const capB = company.capsB?.[yearIdx];
  const isPinned = state.pinnedMap.has(company.id);

  const head = document.createElement('div');
  head.className = 'chart-tooltip__head';
  const nameEl = document.createElement('span');
  nameEl.className = 'chart-tooltip__name';
  nameEl.textContent = company.name;
  const tickerEl = document.createElement('span');
  tickerEl.className = 'chart-tooltip__ticker';
  tickerEl.textContent = `${company.symbol} · ${company.country}`;
  head.append(nameEl, tickerEl);

  const stats = document.createElement('div');
  stats.className = 'chart-tooltip__stats';
  const rankEl = document.createElement('span');
  rankEl.className = 'chart-tooltip__rank';
  if (rank === null) {
    rankEl.textContent = `${year}: Not listed`;
  } else if (rank <= layout.topCount) {
    rankEl.textContent = `${year}: ${formatOrdinal(rank)}`;
  } else {
    rankEl.textContent = `${year}: #${rank} (Outside Top 100)`;
  }
  const capEl = document.createElement('span');
  capEl.textContent = capB ? formatMarketCap(capB) : '';
  const peakEl = document.createElement('span');
  peakEl.textContent = `Best: ${formatOrdinal(company.bestRank)} (${company.bestRankYear})`;
  stats.append(rankEl, capEl, peakEl);

  const hint = document.createElement('div');
  hint.className = 'chart-tooltip__hint';
  hint.textContent = isPinned ? 'Click to unpin' : 'Click wave to pin';

  tooltipEl.replaceChildren(head, stats, hint);
  tooltipEl.hidden = false;

  const tipX = pointerX + 255 > layout.width ? Math.max(8, pointerX - 262) : pointerX + 16;
  const tipY =
    pointerY + 95 > layout.height ? Math.max(8, pointerY - 88) : Math.max(8, pointerY - 12);

  tooltipEl.style.setProperty('--tip-x', `${tipX}px`);
  tooltipEl.style.setProperty('--tip-y', `${tipY}px`);
}
