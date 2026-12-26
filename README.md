# PickYourSlot cinematic landing prototype

Standalone React, TypeScript, Vite, React Three Fiber, Three.js, and GSAP ScrollTrigger project. No company backend or production website was changed. Booking and confirmation are demonstrations.

## Start

From this directory, run `npm ci` and `npm run dev`. Open `http://127.0.0.1:5173/`. Run `npm run build` for the production bundle.

## Rendering

The main desktop experience uses a scroll-controlled canvas with responsive WebP image sequences for the service chapters. Product and booking scenes use the active modeled smartphone and clock GLBs. Features and About pages use optimized WebP imagery.

## Source and license records

See [asset-manifest.json](asset-manifest.json) for the retained model source, creator and license records. The two runtime GLBs are in `public/models/licensed/`; all other source downloads and Blender masters have been removed from this deploy project because they are not loaded by the application.

## Visual and test evidence

Run `npm test` and `npm run build` before deployment. The production preview is available with `npm run preview -- --port 5173`.
