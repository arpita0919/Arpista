import { onScroll } from "./smooth-scroll.js";

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

/**
 * Vertical image parallax.
 * The <img data-parallax> is taller than its overflow-hidden frame (see CSS);
 * as the frame crosses the viewport the image drifts up by that extra height,
 * so it never reveals an edge.
 *
 * [data-drift="-0.25"] on any element: horizontal drift by a fraction of the
 * viewport width across its parent's scroll progress (collection backdrop).
 */
export function initParallax(lenis) {
  const images = [...document.querySelectorAll("img[data-parallax]")];
  const drifters = [...document.querySelectorAll("[data-drift]")];
  if (!images.length && !drifters.length) return;

  const update = () => {
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    for (const img of images) {
      const frame = img.parentElement;
      const rect = frame.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > vh + 100) continue;
      const progress = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
      const extra = img.offsetHeight - frame.offsetHeight;
      img.style.translate = `0 ${(-extra * progress).toFixed(1)}px`;
    }

    for (const el of drifters) {
      const rect = el.parentElement.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) continue;
      const progress = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
      const amount = parseFloat(el.dataset.drift) || -0.25;
      el.style.translate = `${(amount * vw * progress).toFixed(1)}px 0`;
    }
  };

  onScroll(lenis, update);
  window.addEventListener("load", update);
}
