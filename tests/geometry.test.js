import { describe, expect, it } from 'vitest';
import {
  buildCompanySegments,
  buildHitIndex,
  computeChartLayout,
  hitTest,
  resolveLabelPositions,
  sampleCurveAtX,
  visualRank
} from '../src/chart/geometry.js';

describe('chart geometry', () => {
  const years = [2018, 2019, 2020, 2021, 2022];
  const layout = computeChartLayout(1000, 600, years, 100);

  it('maps boundary years and ranks inside chart margins', () => {
    expect(layout.yearX(0)).toBe(layout.margin.left);
    expect(layout.yearX(years.length - 1)).toBeCloseTo(1000 - layout.margin.right, 5);
    expect(layout.rankY(1)).toBe(layout.margin.top);
    expect(layout.rankY(100)).toBe(600 - layout.margin.bottom);
    expect(layout.nearestYearIndex(layout.yearX(2) + 5)).toBe(2);
    expect(visualRank(150, 100)).toBeGreaterThan(100);
  });

  it('preserves continuous wave across Top-100 exits when fullRanks exists', () => {
    const segs = buildCompanySegments(
      { ranks: [80, null, null, 73, 49], fullRanks: [80, 108, 114, 73, 49] },
      layout
    );
    expect(segs.runs).toHaveLength(1);
    expect(segs.points).toHaveLength(5);
    expect(segs.curves).toHaveLength(4);
    expect(segs.points[1].isOutOfTop).toBe(true);
  });

  it('splits contiguous runs across null gaps', () => {
    const segs = buildCompanySegments([95, 68, null, 12, 3], layout);
    expect(segs.runs).toHaveLength(2);
    expect(segs.points).toHaveLength(4);
    expect(segs.curves).toHaveLength(2);
  });

  it('samples exact curve Y and rank at plot right edge smoothly', () => {
    const company = {
      id: 'PM',
      ranks: [80, 90, 70, 50, 40],
      fullRanks: [80, 90, 70, 50, 40]
    };
    const midLayout = computeChartLayout(1000, 600, years, 100, 0);
    const rightEdge = midLayout.margin.left + midLayout.plotWidth;
    const sampled = sampleCurveAtX(company, midLayout, rightEdge);
    expect(sampled).not.toBeNull();
    expect(sampled.rank).toBe(40);
    expect(sampled.y).toBeCloseTo(midLayout.rankY(40), 1);
  });

  it('hits nearest company curve in track-space within threshold and misses outside', () => {
    const companies = [
      { id: 'NVDA', ranks: [95, 70, 20, 8, 3], fullRanks: [95, 70, 20, 8, 3] },
      { id: 'AAPL', ranks: [1, 1, 1, 1, 1], fullRanks: [1, 1, 1, 1, 1] }
    ];
    const index = buildHitIndex(companies, layout);

    const nvdaHit = hitTest(index, layout.trackX(2), layout.rankY(20) + 3, 14);
    expect(nvdaHit?.companyId).toBe('NVDA');
    expect(nvdaHit?.yearIndex).toBe(2);

    const aaplHit = hitTest(index, layout.trackX(0), layout.rankY(1), 14);
    expect(aaplHit?.companyId).toBe('AAPL');

    const miss = hitTest(index, layout.trackX(2), layout.rankY(55), 10);
    expect(miss).toBeNull();
  });

  it('resolves colliding right-edge labels while staying inside bounds', () => {
    const resolved = resolveLabelPositions(
      [
        { id: 'A', anchorY: 100 },
        { id: 'B', anchorY: 104 },
        { id: 'C', anchorY: 108 },
        { id: 'D', anchorY: 540 }
      ],
      80,
      550,
      24
    );

    expect(resolved[0].y).toBeGreaterThanOrEqual(80);
    expect(resolved[1].y - resolved[0].y).toBeGreaterThanOrEqual(24);
    expect(resolved[2].y - resolved[1].y).toBeGreaterThanOrEqual(24);
    expect(resolved[3].y).toBeLessThanOrEqual(550);
  });

  it('uses full-width compact margins on mobile and side gutters on tablet/desktop', () => {
    const mobile = computeChartLayout(375, 420, years, 100);
    const tablet = computeChartLayout(768, 560, years, 100);

    expect(mobile.compact).toBe(true);
    expect(mobile.margin.left).toBe(14);
    expect(mobile.margin.right).toBe(14);

    expect(tablet.compact).toBe(false);
    expect(tablet.margin.left).toBe(54);
    expect(tablet.margin.right).toBe(176);
  });
});
