/**
 * Timeline navigation controller: year step buttons, visible window indicator,
 * and draggable scrubber track across the full historical range.
 */

export function mountTimelineScrubber({
  controlsEl,
  prevBtn,
  nextBtn,
  latestBtn,
  windowLabelEl,
  scrubberEl,
  trackEl,
  thumbEl,
  startBoundEl,
  endBoundEl,
  chart
}) {
  let years = [];
  let scrubbing = false;

  function renderBounds(allYears) {
    years = allYears;
    const first = allYears[0];
    const last = allYears.at(-1);
    if (startBoundEl) startBoundEl.textContent = first !== undefined ? String(first) : '';
    if (endBoundEl) endBoundEl.textContent = last !== undefined ? String(last) : '';
  }

  function update(layout) {
    if (!layout || layout.maxScrollX <= 4) {
      controlsEl.hidden = true;
      scrubberEl.hidden = true;
      return;
    }

    controlsEl.hidden = false;
    scrubberEl.hidden = false;

    const firstYear =
      layout.years[
        Math.min(layout.years.length - 1, Math.round(layout.scrollX / layout.stepWidth))
      ];
    const lastYear = layout.years[Math.min(layout.years.length - 1, layout.rightmostVisibleIdx)];
    windowLabelEl.textContent = `${firstYear} – ${lastYear}`;

    const ratio = layout.scrollX / layout.maxScrollX;
    const visibleFraction = Math.min(1, layout.plotWidth / Math.max(1, layout.totalTrackWidth));
    const thumbWidthPct = Math.max(14, visibleFraction * 100);
    const thumbLeftPct = ratio * (100 - thumbWidthPct);

    thumbEl.style.inlineSize = `${thumbWidthPct.toFixed(2)}%`;
    thumbEl.style.insetInlineStart = `${thumbLeftPct.toFixed(2)}%`;

    prevBtn.disabled = ratio <= 0.01;
    nextBtn.disabled = ratio >= 0.99;
    latestBtn.hidden = ratio >= 0.98;
    trackEl.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
  }

  function scrubToClientX(clientX) {
    const rect = trackEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    chart.scrollToRatio(ratio);
  }

  function handlePointerDown(event) {
    scrubbing = true;
    trackEl.classList.add('is-scrubbing');
    trackEl.setPointerCapture?.(event.pointerId);
    scrubToClientX(event.clientX);
  }

  function handlePointerMove(event) {
    if (!scrubbing) return;
    scrubToClientX(event.clientX);
  }

  function handlePointerUp() {
    if (!scrubbing) return;
    scrubbing = false;
    trackEl.classList.remove('is-scrubbing');
  }

  function handleKeydown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      chart.scrollByYears(-2);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      chart.scrollByYears(2);
    } else if (event.key === 'Home') {
      event.preventDefault();
      chart.scrollToRatio(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      chart.scrollToLatest();
    }
  }

  const handlePrev = () => chart.scrollByYears(-4);
  const handleNext = () => chart.scrollByYears(4);
  const handleLatest = () => chart.scrollToLatest();

  prevBtn.addEventListener('click', handlePrev);
  nextBtn.addEventListener('click', handleNext);
  latestBtn.addEventListener('click', handleLatest);
  trackEl.addEventListener('pointerdown', handlePointerDown);
  trackEl.addEventListener('pointermove', handlePointerMove);
  trackEl.addEventListener('pointerup', handlePointerUp);
  trackEl.addEventListener('pointercancel', handlePointerUp);
  trackEl.addEventListener('keydown', handleKeydown);

  return {
    setYears(allYears) {
      if (allYears !== years) renderBounds(allYears);
    },
    update,
    destroy() {
      prevBtn.removeEventListener('click', handlePrev);
      nextBtn.removeEventListener('click', handleNext);
      latestBtn.removeEventListener('click', handleLatest);
      trackEl.removeEventListener('pointerdown', handlePointerDown);
      trackEl.removeEventListener('pointermove', handlePointerMove);
      trackEl.removeEventListener('pointerup', handlePointerUp);
      trackEl.removeEventListener('pointercancel', handlePointerUp);
      trackEl.removeEventListener('keydown', handleKeydown);
    }
  };
}
