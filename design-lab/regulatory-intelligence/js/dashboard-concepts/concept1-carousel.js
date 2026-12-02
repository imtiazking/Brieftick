/**
 * Concept 1 analytics carousels — init, gestures, keyboard, persistence.
 */
const STORAGE_PREFIX = 'forgeniq-c1-carousel-';

function readIndex(panelKey, slideCount) {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${panelKey}`);
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 0 && n < slideCount) return n;
  } catch {
    /* quota / private mode */
  }
  return 0;
}

function writeIndex(panelKey, index) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${panelKey}`, String(index));
  } catch {
    /* ignore */
  }
}

function mountCarousel(root) {
  if (root.dataset.c1Mounted === '1') return;
  root.dataset.c1Mounted = '1';
  const panelKey = root.getAttribute('data-c1-carousel');
  const slideCount = Number(root.getAttribute('data-c1-slide-count')) || 0;
  if (!panelKey || slideCount < 1) return;

  const track = root.querySelector('[data-c1-track]');
  const titleEl = root.querySelector('[data-c1-title]');
  const panel = root.closest('.ri-dash-c1-panel');
  const panelSub = panel?.querySelector('[data-c1-panel-sub]');
  const panelTitle = panel?.querySelector('[data-c1-panel-title]');

  let index = readIndex(panelKey, slideCount);
  let touchStartX = 0;
  let touchStartY = 0;

  function apply(i) {
    index = ((i % slideCount) + slideCount) % slideCount;
    track.style.transform = `translate3d(${-index * 100}%, 0, 0)`;
    const slide = track.children[index];
    if (slide) {
      const graphTitle = slide.getAttribute('data-slide-title');
      if (titleEl && graphTitle) titleEl.textContent = graphTitle;
      if (panelTitle && graphTitle) panelTitle.textContent = graphTitle;
      if (panelSub) {
        const sub = slide.getAttribute('data-slide-sub');
        if (sub) panelSub.textContent = sub;
      }
    }
    root.setAttribute('data-c1-active', String(index));
    writeIndex(panelKey, index);
  }

  root.querySelector('[data-c1-prev]')?.addEventListener('click', () => apply(index - 1));
  root.querySelector('[data-c1-next]')?.addEventListener('click', () => apply(index + 1));

  root.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      apply(index - 1);
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      apply(index + 1);
    } else if (ev.key === 'Home') {
      ev.preventDefault();
      apply(0);
    } else if (ev.key === 'End') {
      ev.preventDefault();
      apply(slideCount - 1);
    }
  });

  root.addEventListener(
    'touchstart',
    (ev) => {
      if (ev.touches.length !== 1) return;
      touchStartX = ev.touches[0].clientX;
      touchStartY = ev.touches[0].clientY;
    },
    { passive: true },
  );

  root.addEventListener(
    'touchend',
    (ev) => {
      if (ev.changedTouches.length !== 1) return;
      const dx = ev.changedTouches[0].clientX - touchStartX;
      const dy = ev.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      if (dx < 0) apply(index + 1);
      else apply(index - 1);
    },
    { passive: true },
  );

  root.addEventListener('wheel', (ev) => {
    if (
      document.documentElement.dataset.c1DashboardEdit === '1' &&
      ev.target.closest('[data-c1-drag-handle], [data-c1-lib-drag], .ri-dash-c1-grid__item--dragging')
    ) {
      return;
    }
    if (!ev.shiftKey && Math.abs(ev.deltaX) < Math.abs(ev.deltaY)) return;
    const delta = ev.deltaX || (ev.shiftKey ? ev.deltaY : 0);
    if (Math.abs(delta) < 8) return;
    ev.preventDefault();
    if (delta > 0) apply(index + 1);
    else apply(index - 1);
  }, { passive: false });

  apply(index);
}

export function initConcept1Carousels() {
  const concept = document.querySelector('[data-dash-concept="1"]');
  if (!concept) return;
  concept.querySelectorAll('.ri-dash-c1-carousel').forEach(mountCarousel);
}

let observerStarted = false;

function startObserver() {
  if (observerStarted) return;

  const attach = (main) => {
    if (observerStarted) return;
    observerStarted = true;
    const run = () => {
      if (document.querySelector('[data-dash-concept="1"] .ri-dash-c1-carousel')) {
        initConcept1Carousels();
      }
    };
    run();
    const obs = new MutationObserver(() => requestAnimationFrame(run));
    obs.observe(main, { childList: true, subtree: true });
    window.addEventListener('hashchange', () => {
      requestAnimationFrame(run);
    });
  };

  const main = document.getElementById('ri-main');
  if (main) {
    attach(main);
    return;
  }

  const bootHost = document.getElementById('ri-app') || document.body;
  if (!bootHost) return;
  const bootObs = new MutationObserver(() => {
    const readyMain = document.getElementById('ri-main');
    if (!readyMain) return;
    bootObs.disconnect();
    attach(readyMain);
  });
  bootObs.observe(bootHost, { childList: true, subtree: true });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver);
  } else {
    startObserver();
  }
}