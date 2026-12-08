import { onScroll } from "./smooth-scroll.js";

/**
 * - Swaps the bar between light/dark ink depending on the section beneath it
 *   (sections declare data-nav-theme="dark" | "light").
 * - Mobile menu sheet with focus handling and Escape to close.
 */
export function initNav(lenis) {
  const nav = document.querySelector(".site-nav");
  if (!nav) return;

  const sections = [...document.querySelectorAll("[data-nav-theme]")];
  const probe = () => nav.offsetHeight / 2;

  onScroll(lenis, () => {
    if (nav.classList.contains("menu-open")) return;
    nav.classList.toggle("is-scrolled", window.scrollY > 24);
    const y = probe();
    const current = sections.find((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= y && r.bottom > y;
    });
    nav.dataset.theme = current ? current.dataset.navTheme : "dark";
  });

  // Mobile menu ------------------------------------------------------------
  const toggle = nav.querySelector(".menu-toggle");
  const menu = document.getElementById("mobile-menu");
  if (!toggle || !menu) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
    menu.inert = !open;
    nav.classList.toggle("menu-open", open);
    if (open) {
      nav.dataset.theme = "dark";
      lenis?.stop();
      document.body.style.overflow = "hidden";
      menu.querySelector("a")?.focus({ preventScroll: true });
    } else {
      lenis?.start();
      document.body.style.overflow = "";
      window.dispatchEvent(new Event("resize")); // re-sync nav theme
    }
  };

  menu.inert = true;
  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
}
