# Arpista

Marketing site for Arpista, a specialty coffee house and roastery. Built with Vite, plain HTML/CSS/JS, and Lenis for smooth scrolling.

```bash
npm install
npm run dev      # local dev server
npm run build    # production build to dist/
```

## Structure

- `index.html`: all sections (nav, hero, intro, menu grid, dark band, gallery, footer)
- `src/styles/tokens.css`: colour roles, type scale, spacing, and motion tokens. **Change the palette here.**
- `src/styles/base.css`, `components/`, `sections/`: one stylesheet per section
- `src/styles/motion.css`: reveal states and reduced-motion overrides
- `src/js/`: `smooth-scroll` (Lenis), `reveal` (staggered IntersectionObserver), `parallax`, `nav` (theme swap and mobile menu), `fit-text` (footer wordmark), `newsletter`

Photos are hotlinked from Unsplash as placeholders. Replace them with Arpista's own photography before launch.

## Cup Orbit component

`src/components/cup-orbit/` is a self-contained looping showcase of procedural SVG paper cups on a curved 3D arc (used in the "Seasonal Cups" section).

```js
import { mountCupOrbit } from "./components/cup-orbit/cup-orbit.js";
mountCupOrbit(document.querySelector("[data-cup-orbit]"), { loopDuration: 20 }); // options override the constants
```

Tweak the constants at the top of `cup-orbit.js`: `LOOP_DURATION`, `CUP_COUNT`, `ARC_CURVATURE`, `ARC_PATH`, `TILT_INTENSITY`, `CUP_SIZE`, `FOCUS_LINGER`, `HOVER_SPEED`, and `CUP_DESIGNS` (colours, lid, pattern, curved label).
