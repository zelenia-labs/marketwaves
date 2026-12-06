/**
 * Theme-aware CSS custom property resolver for Canvas 2D rendering.
 * Evaluates light-dark() and var() tokens via a hidden probe's computed color
 * so Canvas strokeStyle/fillStyle always receive valid RGB/RGBA/Hex strings.
 */

const FALLBACK_COLORS = {
  dark: {
    bg: 'rgba(180, 188, 203, 0.19)',
    gridDot: 'rgba(244, 245, 247, 0.23)',
    axisLine: 'rgba(244, 245, 247, 0.22)',
    axisText: '#9ba4b5',
    hoverInk: '#788090',
    halo: '#090a0c',
    waves: ['#10b981', '#38bdf8', '#f59e0b', '#ef4444', '#a78bfa', '#fb7185', '#2dd4bf', '#fb923c'],
    waveInks: [
      '#090a0c',
      '#090a0c',
      '#090a0c',
      '#ffffff',
      '#090a0c',
      '#090a0c',
      '#090a0c',
      '#090a0c'
    ]
  },
  light: {
    bg: 'rgba(21, 23, 28, 0.16)',
    gridDot: 'rgba(21, 23, 28, 0.24)',
    axisLine: 'rgba(21, 23, 28, 0.22)',
    axisText: '#525966',
    hoverInk: '#6f7580',
    halo: '#f6f5f0',
    waves: ['#047857', '#0369a1', '#b45309', '#b91c1c', '#6d28d9', '#be123c', '#0f766e', '#c2410c'],
    waveInks: [
      '#ffffff',
      '#ffffff',
      '#ffffff',
      '#ffffff',
      '#ffffff',
      '#ffffff',
      '#ffffff',
      '#ffffff'
    ]
  }
};

export function readChartPalette() {
  const root = document.documentElement;
  const theme = root.dataset.theme === 'light' ? 'light' : 'dark';
  const fallback = FALLBACK_COLORS[theme];
  const styles = getComputedStyle(root);

  const probe = document.createElement('span');
  probe.style.visibility = 'hidden';
  probe.style.position = 'fixed';
  probe.style.pointerEvents = 'none';
  (document.body || root).append(probe);

  const resolveToken = (tokenName, fallbackColor) => {
    probe.style.color = '';
    probe.style.color = `var(${tokenName})`;
    const computed = probe.style.color ? getComputedStyle(probe).color : '';
    if (computed && !computed.includes('var(') && !computed.includes('light-dark(')) {
      return computed;
    }
    const rawThemeToken = styles.getPropertyValue(`${tokenName}-${theme}`).trim();
    if (rawThemeToken && !rawThemeToken.includes('var(')) {
      return rawThemeToken;
    }
    return fallbackColor;
  };

  try {
    return {
      bg: resolveToken('--wave-bg', fallback.bg),
      gridDot: resolveToken('--wave-grid-dot', fallback.gridDot),
      axisLine: resolveToken('--wave-axis-line', fallback.axisLine),
      axisText: resolveToken('--wave-axis-text', fallback.axisText),
      hoverInk: resolveToken('--wave-hover-ink', fallback.hoverInk),
      halo: resolveToken('--bg-canvas', fallback.halo),
      waves: fallback.waves.map((color, idx) => resolveToken(`--wave-${idx + 1}`, color)),
      waveInks: fallback.waveInks.map((ink, idx) => resolveToken(`--wave-${idx + 1}-ink`, ink))
    };
  } finally {
    probe.remove();
  }
}
