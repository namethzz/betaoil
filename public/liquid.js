import { smoothBulge, ease } from './bloodPlaque.js';

const clamp = v => Math.min(1, Math.max(0, v));
const { sin, sqrt, abs } = Math;
const shine = x => 1 / (1 + x*x);

// Render just the lumen strip, shared by the WebGL and Canvas scenes.
// A moving cross-section follows both walls. The phase gradient increases
// through narrow sections so the reflections travel faster there.
export function createLiquid(canvas, still) {
    const ctx = canvas.getContext('2d');
    let pixels, empty = true;
    let quality = 1, slowFrames = 0;
    return function paint(ms, front, scale, sites, halfHeight) {
        const tail = front - 0.88;
        if (front <= 0 || tail >= 1) {
            if (!empty) ctx.clearRect(0, 0, canvas.width, canvas.height);
            empty = true;
            return;
        }
        const started = performance.now();
        const mobile = canvas.clientWidth < 760;
        const density = Math.min(1.5, devicePixelRatio);
        const w = Math.round(quality * Math.min(mobile ? 600 : 1080, canvas.clientWidth * density));
        const h = Math.round(quality * Math.min(mobile ? 194 : 264, canvas.clientHeight * density));
        if (!w || !h) return;
        if (!pixels || pixels.width !== w || pixels.height !== h) {
            canvas.width = w;
            canvas.height = h;
            pixels = ctx.createImageData(w, h);
        }
        empty = false;
        const rgba = pixels.data;
        rgba.fill(0);
        const time = still ? 0 : ms * 0.001;
        const phase = time * 1.55 + front * 7;
        const radius = h * halfHeight / 0.5;
        let travel = 0;
        // Integrate from the same origin even when the tail is on screen.
        for (let i = 0; i < w; i++) {
            const x = (i + 0.5) / w;
            if (x >= front) break;
            const u = (x - 0.5) / scale;
            const top = h/2 - radius * (1 - smoothBulge(u, 1, 1, sites));
            const bottom = h/2 + radius * (1 - smoothBulge(u, -1, 1, sites));
            const gap = (bottom - top) / 2;
            travel += Math.max(.45, gap / radius) * 15 / w;
            if (x <= tail) continue;

            const a = travel - phase;
            const b = 1.87 * travel - phase * 1.31;
            const ripple = sin(a + 0.45 * sin(b));
            const wave = 0.11 * ripple + 0.045 * sin(b) + 0.025 * sin(3.1*b);
            const head = clamp((front - x) / .16);
            const rear = clamp((x - tail) / .29);
            const nose = sqrt(head * (2 - head)) * (.61 + .39 * ease(head));
            const width = gap * (.82 + .055 * sin(b + 1) + .035 * ripple) * nose;
            const center = (top + bottom)/2 + gap * wave;
            const fold = .34 * sin(a + .9) + .13 * sin(b);
            const glint = .5 + .5 * sin(1.45*b + ripple);
            const split = (1 - ease(rear)) * (.76 + .09 * ripple);
            const fade = ease(clamp(rear * 2.3));
            const start = Math.max(0, Math.floor(center - width));
            const end = Math.min(h, Math.ceil(center + width));
            for (let j = start; j < end; j++) {
                const y = (j + .5 - center) / width;
                const edge = 1 - abs(y);
                if (edge <= 0) continue;
                const seam = abs(y - fold * .26) - split;
                const coverage = clamp(edge * width) * fade * (1 - split * 1.18 * clamp(-seam * 12));
                // Specular bands bend around the nose and curl into two wisps at the rear.
                const v = y + fold * (1 - y*y) + .12 * sin(b) * y;
                const rim = shine((edge - .036) * 42);
                const streak = shine((v + .58 - .12 * ripple) * 19) * (.35 + .65 * glint)
                    + shine((v - .38 + .14 * sin(b)) * 12) * (.8 - .52 * glint)
                    + shine(seam * 22) * split;
                const light = rim * .83 + streak + shine((head - .1 - y*y*.42) * 22) * .64;
                const gold = .48 + .36 * sin(7*v + a + .9 * sin(b)) + .16 * ripple;
                const p = (j*w + i) * 4;
                rgba[p] = 229 + 40 * gold + 90 * light;
                rgba[p+1] = 129 + 96 * gold + 105 * light;
                rgba[p+2] = 5 + 8 * gold + 174 * light * light;
                rgba[p+3] = 255 * coverage * (.54 + .26 * gold + .43 * light);
            }
        }
        ctx.putImageData(pixels, 0, 0);
        // Reduce only the liquid texture, leaving text and blood cells sharp.
        if (!still && quality > .65) {
            slowFrames = Math.max(0, slowFrames + (performance.now() - started > 6 ? 1 : -1));
            if (slowFrames >= 10) {
                quality *= .8;
                slowFrames = 0;
            }
        }
    };
}
