# Mathora

**A modern interactive mathematics web application.**

Mathora is a Persian, right-to-left mathematics workspace with a responsive interface, neon-inspired visual identity, light/dark themes and an installable PWA app shell.

## Current tools

- **Prime number laboratory:** primality test, prime factorization and Sieve of Eratosthenes over a selectable lower and upper bound (up to 20,000).\n- **Scientific calculator:** powers, roots, logarithms and trigonometric functions with degree-based scientific input.\n- **GCD and LCM:** calculates the greatest common divisor and least common multiple of multiple positive integers.
- **Function plotter:** plots expressions in x, including trigonometric functions, roots, logarithms and powers.
- **Vector workshop:** visualizes two vectors and their resultant, components, magnitude and direction.
- **Equation solver:** linear equations and quadratic equations, including discriminant and complex-root reporting.
- **Line equation studio:** derives a line from two points and plots it, including vertical lines.
- **Geometric tiling workbench:** combines one main polygon and up to three complementary shapes, validates the 360° vertex-angle condition, previews a colored vertex arrangement and exports PNG.

## Technology

- HTML, CSS and vanilla JavaScript; no build step or package manager required.
- Canvas-based mathematical plots.
- A small recursive-descent expression parser; user-entered expressions are never passed to eval.
- Web App Manifest and Service Worker for installability and app-shell caching.
- No account, server, paid API or custom domain is required for the current tool set.

## Run locally

Open index.html in a local static web server. The service worker requires HTTPS or localhost. GitHub Pages provides HTTPS automatically after Pages is enabled.

## Publish with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then save.
4. After deployment, open the Pages URL shown in the settings.

## Notes on mathematical scope

- Function plotting uses numerical sampling and an automatically estimated vertical range; discontinuities and extreme values may need a narrower x interval.
- The vector and line plots are visual aids with automatic scales.
- The tiling workbench checks the sum of polygon interior angles around a vertex. This is necessary for a complete vertex arrangement, but matching edge lengths and edge-to-edge compatibility are also required for a mathematically exact tiling of the whole plane. Its current preview visualizes the vertex arrangement, not a proof of a periodic plane tiling.
- The prime sieve is intentionally capped at 20,000 to keep the interface responsive on mobile devices.

## Project status

Version **0.1.0** — initial functional prototype. Future work can add interactive explanations, more equation types, richer geometric construction, vector operations and additional number-theory explorations.
