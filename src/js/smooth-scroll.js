import Lenis from "lenis";

/**
 * Inertia scrolling. Returns null when the visitor prefers reduced motion,
 * in which case callers fall back to native scroll events.
 */
export function initSmoothScroll({ reducedMotion }) {
  if (reducedMotion) return null;

  const lenis = new Lenis({
    lerp: 0.085,
    wheelMultiplier: 0.95,
    smoothWheel: true,
  });

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);

  // In-page anchors glide with the same easing as everything else.
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href");
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    event.preventDefault();
    lenis.scrollTo(target, {
      offset: 0,
      duration: 1.4,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
  });

  return lenis;
}

/** Subscribe to scroll ticks from Lenis or, without it, native scroll. */
export function onScroll(lenis, callback) {
  if (lenis) {
    lenis.on("scroll", callback);
  } else {
    let queued = false;
    window.addEventListener(
      "scroll",
      () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          callback();
        });
      },
      { passive: true },
    );
  }
  window.addEventListener("resize", callback);
  callback();
}
