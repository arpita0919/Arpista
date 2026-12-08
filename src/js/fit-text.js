/** Scale [data-fit] text so its inner span spans the full width of its container. */
export function initFitText() {
  const els = [...document.querySelectorAll("[data-fit]")];
  if (!els.length) return;

  const fit = () => {
    for (const el of els) {
      const span = el.firstElementChild;
      if (!span) continue;
      el.style.fontSize = "100px";
      const available = el.clientWidth;
      const natural = span.getBoundingClientRect().width;
      if (natural > 0) el.style.fontSize = `${(100 * available) / natural}px`;
    }
  };

  fit();
  document.fonts?.ready.then(fit);
  window.addEventListener("resize", fit);
}
