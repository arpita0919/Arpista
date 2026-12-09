import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components/buttons.css";
import "./styles/components/nav.css";
import "./styles/sections/hero.css";
import "./styles/sections/intro.css";
import "./styles/sections/collection.css";
import "./styles/sections/band.css";
import "./styles/sections/showcase.css";
import "./styles/sections/gallery.css";
import "./styles/sections/footer.css";
import "./styles/motion.css";

import { initSmoothScroll } from "./js/smooth-scroll.js";
import { initReveals } from "./js/reveal.js";
import { initParallax } from "./js/parallax.js";
import { initNav } from "./js/nav.js";
import { initFitText } from "./js/fit-text.js";
import { initNewsletter } from "./js/newsletter.js";
import { mountCupOrbit } from "./components/cup-orbit/cup-orbit.js";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.documentElement.classList.add("js");

const lenis = initSmoothScroll({ reducedMotion });
initNav(lenis);
initReveals();
if (!reducedMotion) initParallax(lenis);
initFitText();
initNewsletter();
document.querySelectorAll("[data-cup-orbit]").forEach((el) => mountCupOrbit(el));

document.getElementById("year").textContent = new Date().getFullYear();
