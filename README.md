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
