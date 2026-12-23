# PickYourSlot cinematic landing prototype

Standalone React, TypeScript, Vite, React Three Fiber, Three.js, and GSAP ScrollTrigger project. No company backend or production website was changed. Booking and confirmation are demonstrations.

## Start

From this directory, run `npm ci` and `npm run dev`. Open `http://127.0.0.1:5173/`. Run `npm run build` for the production bundle. Blender source scenes and the asset processing scripts are in `asset-source/`.

## Rendering

The main desktop experience is a live WebGL canvas. The camera, object transforms, clock hands, lights, and venue selection follow scroll progress in both directions. Scene changes blend two camera views while both remain WebGL renders. The six services, product, calendar, confirmation and city use actual mesh geometry. The generated service images and Blender renders are visual references or fallbacks for reduced motion and missing WebGL.

Football uses Blender authored fencing and markings, scanned PBR turf, a Cycles baked illumination map, detailed floodlights, trees, apartment models and a separately modeled football. Badminton, fitness, salon and car wash use Blender authored architectural GLBs with PBR surfaces. The car wash uses a real reflection pass for the wet floor. Cricket uses three dimensional practice net structures and wickets. Product and booking scenes use a modeled smartphone and clock.

## Source and license records

See [asset-manifest.json](asset-manifest.json) for model source, creator, license, triangles and sizes. The final booking chapter loads one of three Sketchfab venues for football, fitness and car wash. The files are CC BY 4.0. The [public credits page](public/credits.html) lists the creators, sources, license and modifications. Original downloads are in `asset-source/downloads/sketchfab/`. Editable masters are in `asset-source/blend/`. The separate service chapters show the five-a-side court, cardio and strength equipment, and detailing bay. Other third-party models, textures and HDR environments are listed individually in the manifest.

The browser GLBs are separate from editable Blender files and original downloads. Tevy GLBs use Meshopt geometry and KTX2 textures. The three supplied venues use simplified meshes, Meshopt compression and WebP textures up to 1024 pixels. Most standalone PBR textures are 1K. The site uses 1K or 2K HDR environments.

## Visual and test evidence

The current first-visit audit, before-and-after measurements, and remaining GPU limitation are documented in [test-evidence/cold-final-report.md](test-evidence/cold-final-report.md). The optimized sedan is generated with `node asset-source/optimize_sedan.mjs`. The original licensed GLB remains in `public/models/licensed/`.

- [Open the visual comparison](test-evidence/index.html) to inspect each chapter and its references.
- Previous browser screenshots are in `test-evidence/before/`.
- Final browser screenshots are in `test-evidence/`.
- Blender Cycles references are in `test-evidence/cycles/`.
- Browser checks and measured frame data are in `test-evidence/quality-report.json` and `test-evidence/performance-report.json`.

The stadium has repeated seat geometry and the courtyard has limited interior detail. In the service close-ups, the synthetic turf, equipment finishes and indirect shadows differ visibly from the photographic references. The comparison gallery preserves these differences for review. The current cold and warm measurements, including the remaining first-render stalls, are in the first-visit report. JavaScript heap and renderer counters do not measure GPU memory directly.

To reproduce the measurements on Windows, run the production build, start `npm run preview -- --port 5173`, and run `npm test`, `node tests/quality.mjs` `node tests/performance.mjs` and `node tests/transitions.mjs` in the project directory. The browser checks use the local Chrome installation. Set `CHROME_PATH` to use another Chromium executable. Run the browser scripts separately for consistent timing.
