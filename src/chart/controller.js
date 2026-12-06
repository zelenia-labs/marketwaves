/**
 * Interactive Bump Chart Controller coordinating dual Retina canvases,
 * pointer drag/wheel/keyboard panning, hit-testing, and overlay updates.
 */

import { createChartCamera } from './camera.js';
import { buildHitIndex, computeChartLayout, hitTest } from './geometry.js';
import { renderDirectLabels, renderTooltip } from './overlays.js';
import { readChartPalette } from './palette.js';
import { drawActiveLayer, drawBaseLayer } from './renderer.js';

export function mountChartController({
  viewport,
  baseCanvas,
  activeCanvas,
  labelsLayer,
  tooltipEl,
  announcerEl,
  store,
  onCameraChange
}) {
  const baseCtx = baseCanvas.getContext('2d');
  const activeCtx = activeCanvas.getContext('2d');
  const camera = createChartCamera();

  let viewportWidth = 0;
  let viewportHeight = 0;
  let layout = null;
  let hitIndex = null;
  let palette = readChartPalette();
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let baseDirty = true;
  let activeDirty = true;
  let rafId = null;

  function rebuildLayout(resetToLatest = false) {
    const { dataset } = store.getState();
    if (!dataset || viewportWidth <= 0) return;

    const preview = computeChartLayout(
      viewportWidth,
      viewportHeight,
      dataset.years,
      dataset.topCount,
      0
    );
    const scrollX = camera.syncBounds(preview.maxScrollX, resetToLatest);

    layout = computeChartLayout(
      viewportWidth,
      viewportHeight,
      dataset.years,
      dataset.topCount,
      scrollX
    );
    hitIndex = buildHitIndex(dataset.companies, layout);
    baseDirty = true;
    activeDirty = true;
    scheduleFrame();
  }

  function resizeCanvases() {
    const rect = viewport.getBoundingClientRect();
    viewportWidth = Math.max(300, Math.round(rect.width));
    viewportHeight = Math.max(340, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (const canvas of [baseCanvas, activeCanvas]) {
      canvas.width = Math.round(viewportWidth * dpr);
      canvas.height = Math.round(viewportHeight * dpr);
    }

    palette = readChartPalette();
    rebuildLayout(false);
  }

  function scrollByYears(deltaYears) {
    if (!layout || layout.maxScrollX <= 0) return;
    camera.panBy(deltaYears * layout.stepWidth, layout.maxScrollX);
    scheduleFrame();
  }

  function scrollToRatio(ratio) {
    if (!layout) return;
    camera.setRatio(ratio, layout.maxScrollX);
    scheduleFrame();
  }

  function scrollToLatest() {
    if (!layout) return;
    camera.setRatio(1, layout.maxScrollX);
    scheduleFrame();
  }

  function renderFrame() {
    rafId = null;
    const state = store.getState();
    if (!state.dataset || viewportWidth <= 0) return;

    let animating = false;
    if (layout) {
      const step = camera.step(layout.maxScrollX);
      if (step.moved) {
        baseDirty = true;
        activeDirty = true;
      }
      animating = step.animating;
    }

    if (baseDirty) {
      layout = computeChartLayout(
        viewportWidth,
        viewportHeight,
        state.dataset.years,
        state.dataset.topCount,
        camera.getScrollX()
      );
      drawBaseLayer(baseCtx, dpr, layout, state.dataset, palette);
      baseDirty = false;
      activeDirty = true;
      onCameraChange?.(layout);
    }

    if (activeDirty && layout) {
      drawActiveLayer(activeCtx, dpr, layout, state.dataset, state, palette);
      renderDirectLabels({ labelsLayer, layout, state, palette, store });
      activeDirty = false;
    }

    if (animating) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function scheduleFrame() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(renderFrame);
  }

  let drag = null;
  let suppressClickUntil = 0;
  let lastPointer = { x: 0, y: 0 };

  function handlePointerDown(event) {
    if (event.button !== 0 || !layout) return;
    camera.flick(0);
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      startScroll: layout.scrollX,
      active: false,
      vx: 0
    };
  }

  function handlePointerMove(event) {
    if (!hitIndex || !layout) return;
    const rect = activeCanvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    lastPointer = { x, y };

    if (drag && drag.pointerId === event.pointerId) {
      const dxTotal = event.clientX - drag.startX;
      const dyTotal = event.clientY - drag.startY;
      if (!drag.active && Math.abs(dxTotal) > 6 && Math.abs(dxTotal) >= Math.abs(dyTotal)) {
        drag.active = true;
        activeCanvas.classList.add('is-dragging');
        activeCanvas.setPointerCapture?.(event.pointerId);
        tooltipEl.hidden = true;
      }
      if (drag.active && layout.maxScrollX > 0) {
        const dt = Math.max(8, event.timeStamp - drag.lastTime);
        drag.vx = (-(event.clientX - drag.lastX) / dt) * 16;
        drag.lastX = event.clientX;
        drag.lastTime = event.timeStamp;
        camera.panTo(drag.startScroll - dxTotal, layout.maxScrollX, true);
        baseDirty = true;
        activeDirty = true;
        scheduleFrame();
        return;
      }
    }

    const hit = hitTest(hitIndex, x - layout.margin.left + layout.scrollX, y, 15);
    activeCanvas.classList.toggle('is-interactive', Boolean(hit));
    if (hit) {
      store.setHover(hit.companyId, hit.yearIndex);
      renderTooltip({ tooltipEl, layout, state: store.getState(), pointerX: x, pointerY: y });
    } else {
      store.setHover(null, null);
      tooltipEl.hidden = true;
    }
  }

  function endDrag(event) {
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.active) {
      suppressClickUntil = event.timeStamp + 100;
      camera.flick(drag.vx);
      activeCanvas.classList.remove('is-dragging');
      scheduleFrame();
    }
    drag = null;
  }

  function handlePointerLeave() {
    activeCanvas.classList.remove('is-interactive');
    tooltipEl.hidden = true;
    if (!drag?.active) store.setHover(null, null);
  }

  function handleClick(event) {
    if (event.timeStamp < suppressClickUntil || !hitIndex || !layout) return;
    const rect = activeCanvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const hit = hitTest(hitIndex, x - layout.margin.left + layout.scrollX, y, 16);
    if (!hit) return;

    const company = store.getState().dataset?.byId.get(hit.companyId);
    const added = store.togglePin(hit.companyId);
    renderTooltip({
      tooltipEl,
      layout,
      state: store.getState(),
      pointerX: lastPointer.x,
      pointerY: lastPointer.y
    });

    if (announcerEl && company) {
      const verb = added ? 'pinned on' : 'unpinned from';
      announcerEl.textContent = `${company.name} ${verb} chart.`;
    }
  }

  function handleWheel(event) {
    if (!layout || layout.maxScrollX <= 0) return;
    const absX = Math.abs(event.deltaX);
    const absY = Math.abs(event.deltaY);
    if (absX <= absY && !event.shiftKey) return;
    event.preventDefault();
    camera.panBy(absX > absY ? event.deltaX : event.deltaY, layout.maxScrollX);
    scheduleFrame();
  }

  function handleKeydown(event) {
    const actions = {
      ArrowLeft: () => scrollByYears(-2),
      ArrowRight: () => scrollByYears(2),
      Home: () => scrollToRatio(0),
      End: scrollToLatest
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  const resizeObserver = new ResizeObserver(() => resizeCanvases());
  resizeObserver.observe(viewport);

  const listenerController = new AbortController();
  const listenerOpts = { signal: listenerController.signal };
  activeCanvas.addEventListener('pointerdown', handlePointerDown, listenerOpts);
  activeCanvas.addEventListener('pointermove', handlePointerMove, listenerOpts);
  activeCanvas.addEventListener('pointerup', endDrag, listenerOpts);
  activeCanvas.addEventListener('pointercancel', endDrag, listenerOpts);
  activeCanvas.addEventListener('pointerleave', handlePointerLeave, listenerOpts);
  activeCanvas.addEventListener('click', handleClick, listenerOpts);
  activeCanvas.addEventListener('wheel', handleWheel, { ...listenerOpts, passive: false });
  activeCanvas.addEventListener('keydown', handleKeydown, listenerOpts);

  const unsubscribe = store.subscribe((_state, reason) => {
    if (reason === 'dataset' || reason === 'theme') {
      palette = readChartPalette();
      rebuildLayout(reason === 'dataset');
      return;
    }
    activeDirty = true;
    scheduleFrame();
  });

  return {
    resize: resizeCanvases,
    scrollByYears,
    scrollToRatio,
    scrollToLatest,
    destroy() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      listenerController.abort();
      unsubscribe();
    }
  };
}
