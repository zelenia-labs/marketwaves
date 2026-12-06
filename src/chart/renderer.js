/**
 * Dual-layer Retina Canvas renderer.
 * Clips curves horizontally inside the scrollable plot window and draws
 * stationary left-axis ordinal ticks without full-width horizontal lines.
 */

import { formatOrdinal } from '../data/market-client.js';
import { buildCompanySegments } from './geometry.js';

export { readChartPalette } from './palette.js';

function isSegmentVisible(seg, leftEdge, rightEdge) {
  return seg.x1 >= leftEdge && seg.x0 <= rightEdge;
}

function strokeWave(ctx, segments, color, lineWidth, haloColor, haloWidth, leftEdge, rightEdge) {
  const visibleCurves = segments.curves.filter((seg) => isSegmentVisible(seg, leftEdge, rightEdge));
  if (visibleCurves.length === 0) return;

  const drawPath = () => {
    ctx.beginPath();
    for (const seg of visibleCurves) {
      ctx.moveTo(seg.x0, seg.y0);
      ctx.bezierCurveTo(seg.cp1x, seg.cp1y, seg.cp2x, seg.cp2y, seg.x1, seg.y1);
    }
    ctx.stroke();
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (haloColor && haloWidth > 0) {
    ctx.strokeStyle = haloColor;
    ctx.lineWidth = haloWidth;
    drawPath();
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  drawPath();
}

function drawNodes(ctx, points, color, radius, ringColor, focusedYearIdx, leftEdge, rightEdge) {
  for (const pt of points) {
    if (pt.x < leftEdge || pt.x > rightEdge) continue;
    const isFocused = focusedYearIdx !== null && pt.yearIndex === focusedYearIdx;
    if (pt.isOutOfTop && !isFocused) continue;

    const r = isFocused ? radius + 2.2 : radius;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r + 1.4, 0, Math.PI * 2);
    ctx.fillStyle = ringColor;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

export function drawBaseLayer(ctx, dpr, layout, dataset, palette) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, layout.width, layout.height);

  const fontFamily = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
  const yStart = layout.rankY(1);
  const yFloor = layout.rankY(layout.topCount) + 12;
  const xLeft = layout.margin.left;
  const xRight = layout.margin.left + layout.plotWidth;

  // 1. Stationary left-axis reference ticks & ordinal labels (hidden on compact mobile)
  if (!layout.compact) {
    const guideRanks = [1, 25, 50, 75, 100];
    ctx.font = `500 11px ${fontFamily}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (const rank of guideRanks) {
      const y = layout.rankY(rank);
      ctx.strokeStyle = palette.axisLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xLeft - 7, y);
      ctx.lineTo(xLeft - 1, y);
      ctx.stroke();

      ctx.fillStyle = palette.axisText;
      ctx.fillText(formatOrdinal(rank), xLeft - 10, y);
    }
  }

  // 2. Clipped scrollable header years & dotted rank columns
  ctx.save();
  ctx.beginPath();
  ctx.rect(xLeft - 14, 0, layout.plotWidth + 28, layout.margin.top);
  ctx.clip();

  ctx.font = `600 ${layout.compact ? 11 : 12}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';

  for (let idx = layout.startIdx; idx <= layout.endIdx; idx += 1) {
    const year = layout.years[idx];
    const x = layout.yearX(idx);

    ctx.strokeStyle = palette.axisLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, yStart - 8);
    ctx.lineTo(x, yStart);
    ctx.stroke();

    ctx.fillStyle = palette.axisText;
    ctx.fillText(String(year), x, yStart - 13);
  }
  ctx.restore();

  // 3. Plot area clip for rank dot matrix + background waves
  ctx.save();
  ctx.beginPath();
  ctx.rect(xLeft - 1, layout.margin.top - 4, layout.plotWidth + 2, yFloor - layout.margin.top + 4);
  ctx.clip();

  ctx.fillStyle = palette.gridDot;
  for (let idx = layout.startIdx; idx <= layout.endIdx; idx += 1) {
    const x = layout.yearX(idx);
    if (x < xLeft - 2 || x > xRight + 2) continue;
    for (let rank = 1; rank <= layout.topCount; rank += 1) {
      const y = layout.rankY(rank);
      ctx.beginPath();
      ctx.arc(x, y, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const leftEdge = xLeft - layout.stepWidth;
  const rightEdge = xRight + layout.stepWidth;
  ctx.strokeStyle = palette.bg;
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();

  for (const company of dataset.companies) {
    const { curves } = buildCompanySegments(company, layout);
    for (const seg of curves) {
      if (!isSegmentVisible(seg, leftEdge, rightEdge)) continue;
      ctx.moveTo(seg.x0, seg.y0);
      ctx.bezierCurveTo(seg.cp1x, seg.cp1y, seg.cp2x, seg.cp2y, seg.x1, seg.y1);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function drawActiveLayer(ctx, dpr, layout, dataset, state, palette) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, layout.width, layout.height);

  const xLeft = layout.margin.left;
  const xRight = layout.margin.left + layout.plotWidth;
  const yFloor = layout.rankY(layout.topCount) + 12;
  const leftEdge = xLeft - layout.stepWidth;
  const rightEdge = xRight + layout.stepWidth;

  ctx.save();
  ctx.beginPath();
  ctx.rect(xLeft - 2, layout.margin.top - 4, layout.plotWidth + 4, yFloor - layout.margin.top + 4);
  ctx.clip();

  if (state.hoveredYearIndex !== null && state.hoveredId !== null) {
    const hx = layout.yearX(state.hoveredYearIndex);
    if (hx >= xLeft && hx <= xRight) {
      ctx.strokeStyle = palette.axisLine;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, layout.rankY(1));
      ctx.lineTo(hx, layout.rankY(layout.topCount));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  for (const [id, slot] of state.pinnedMap.entries()) {
    if (id === state.hoveredId) continue;
    const company = dataset.byId.get(id);
    if (!company) continue;
    const color = palette.waves[slot % palette.waves.length];
    const segments = buildCompanySegments(company, layout);
    strokeWave(ctx, segments, color, 2.6, palette.halo, 5.5, leftEdge, rightEdge);
    drawNodes(ctx, segments.points, color, 3.2, palette.halo, null, xLeft - 2, xRight + 2);
  }

  if (state.hoveredId) {
    const company = dataset.byId.get(state.hoveredId);
    if (company) {
      const isPinned = state.pinnedMap.has(state.hoveredId);
      const color = isPinned
        ? palette.waves[state.pinnedMap.get(state.hoveredId) % palette.waves.length]
        : palette.hoverInk;
      const segments = buildCompanySegments(company, layout);
      strokeWave(
        ctx,
        segments,
        color,
        isPinned ? 3.6 : 2,
        palette.halo,
        isPinned ? 6.5 : 3.8,
        leftEdge,
        rightEdge
      );
      drawNodes(
        ctx,
        segments.points,
        color,
        isPinned ? 3.6 : 2.3,
        palette.halo,
        state.hoveredYearIndex,
        xLeft - 2,
        xRight + 2
      );
    }
  }

  ctx.restore();
}
