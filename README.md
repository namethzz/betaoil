# Beta Oil — Digital Experience Prototype

Internal design study using React 18, Vite and Three.js. This is **not an official product website** and does not contain approved product claims or real label data. The repository is public; do not add confidential materials or unapproved assets.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
git clone https://github.com/namethzz/betaoil.git
cd betaoil
npm install
npm run dev
```

Vite prints the local address (typically http://localhost:5173).

```bash
npm run build
npm run preview
```

## Design
- Modern editorial, ivory / gold / ink palette and responsive Thai layout.
- Static CSS dimensional box, then optional real WebGL viewer with Three.js OrbitControls.
- Three.js is lazy-imported only when the viewer is opened. No continuous render loop; canvas renders on interaction or resize. Device pixel ratio capped.
- Rotate via pointer or buttons, front/back and reset, WebGL fallback.
- Native details/summary, skip link, keyboard focus and reduced-motion preference.
- Content placeholders in `src/content.js`; no claims, sales flow, tracking or customer data.
- `noindex` meta on the prototype; this is not an access-control mechanism.

## Before production
Replace the procedural carton with a company-approved GLB or verified photo/label artwork; verify dimensions and all information. Review all content and regulatory requirements. Benchmark mobile and desktop on real devices, check WCAG accessibility and browser compatibility. Remove noindex only after authorization. No live deployment, verified accessibility rating or performance score is implied by this prototype.
