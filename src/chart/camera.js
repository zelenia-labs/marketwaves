/**
 * Smooth horizontal camera state with bounded scroll clamping, exponential easing,
 * and flick-inertia physics respecting prefers-reduced-motion.
 */

export function createChartCamera() {
  let scrollX = null;
  let targetScrollX = null;
  let velocityX = 0;

  const prefersReducedMotion = () =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const clamp = (val, maxScroll) => Math.min(maxScroll, Math.max(0, val));

  return {
    getScrollX: () => scrollX,

    syncBounds(maxScroll, resetToLatest = false) {
      if (resetToLatest || scrollX === null) {
        scrollX = maxScroll;
        targetScrollX = maxScroll;
        velocityX = 0;
      } else {
        scrollX = clamp(scrollX, maxScroll);
        targetScrollX = clamp(targetScrollX ?? scrollX, maxScroll);
      }
      return scrollX;
    },

    panTo(nextScroll, maxScroll, immediate = false) {
      velocityX = 0;
      targetScrollX = clamp(nextScroll, maxScroll);
      if (immediate || prefersReducedMotion()) {
        scrollX = targetScrollX;
      }
    },

    panBy(deltaPx, maxScroll) {
      velocityX = 0;
      const base = targetScrollX ?? scrollX ?? maxScroll;
      targetScrollX = clamp(base + deltaPx, maxScroll);
    },

    setRatio(ratio, maxScroll) {
      velocityX = 0;
      targetScrollX = clamp(ratio * maxScroll, maxScroll);
    },

    flick(vx) {
      velocityX = Math.max(-42, Math.min(42, vx));
    },

    step(maxScroll) {
      if (targetScrollX === null || scrollX === null) {
        return { moved: false, animating: false };
      }

      let animating = false;
      let moved = false;

      if (Math.abs(velocityX) > 0.25) {
        targetScrollX = clamp(targetScrollX + velocityX, maxScroll);
        velocityX *= 0.91;
        animating = true;
      } else {
        velocityX = 0;
      }

      const delta = targetScrollX - scrollX;
      if (Math.abs(delta) > 0.35) {
        scrollX = prefersReducedMotion() ? targetScrollX : scrollX + delta * 0.26;
        moved = true;
        animating = !prefersReducedMotion();
      } else if (scrollX !== targetScrollX) {
        scrollX = targetScrollX;
        moved = true;
      }

      return { moved, animating };
    }
  };
}
