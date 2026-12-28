# Beta Oil · Motion study
Interactive Thai prototype for visual review. The storyboard and captions are illustrative drafts and do not establish a physiological mechanism or treatment outcome.

Serve locally with `python -m http.server 8080 --directory public`. Vercel serves public/ directly. No build step. The 2D renderer uses local assets. WebGL2 loads Three.js on demand and falls back to Canvas when unavailable. Check scroll in both directions, the olive oil pass, and reduced motion.

Scene rendering and vessel and particle artwork adapted from projectbetaoil/betaoil-journey (83e6777). The earlier React prototype is preserved in the parent commit.
