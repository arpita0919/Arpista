/**
 * Staggered scroll reveals.
 *  - [data-reveal]               reveals itself
 *  - [data-reveal-group] > [data-reveal]  children get --i for a staggered delay
 */
export function initReveals() {
  document.querySelectorAll("[data-reveal-group]").forEach((group) => {
    group.querySelectorAll("[data-reveal]").forEach((el, i) => {
      if (!el.style.getPropertyValue("--i")) el.style.setProperty("--i", i);
    });
  });

  const items = document.querySelectorAll("[data-reveal]");

  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
  );

  items.forEach((el) => observer.observe(el));
}
