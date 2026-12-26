# Shubham Jain · 3D portfolio

A sunlit world of floating islands you fly through as you scroll. Built from scratch with Three.js, GSAP (ScrollTrigger, SplitText) and Lenis. Every 3D model is generated in code, so there are no third-party assets to license.

## Run it
npm install
npm run dev      # local preview
npm run build    # production files in dist/

On Vercel, import the repo and keep the defaults (Vite is detected automatically).

## Where things live
- index.html: all the text on the page
- src/data.js: Fed funds rate data (FRED, FEDFUNDS) and the skill list
- src/keys.js: camera stops for each section
- src/world.js: the 3D world
- src/main.js: scroll, loader, labels, motion toggle
