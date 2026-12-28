export function bloodProfile(small, strong) {
    if (!small) return {
        lite: false,
        n: {
            rbc: 56,
            ldl: 22,
            hdl: 12,
            tg: 7
        },
        beads: 640,
        dpr: 2
    };
    if (strong) return {
        lite: false,
        n: {
            rbc: 30,
            ldl: 15,
            hdl: 8,
            tg: 5
        },
        beads: 240,
        dpr: 1.5
    };
    return {
        lite: true,
        n: {
            rbc: 18,
            ldl: 11,
            hdl: 5,
            tg: 4
        },
        beads: 150,
        dpr: 1.25
    };
}
export const plaqueSites = (wide)=>[
        {
            x: wide ? 0.32 : 0.18,
            side: 1,
            depth: wide ? 0.34 : 0.3,
            w: wide ? 0.28 : 0.3
        },
        {
            x: wide ? -0.12 : -0.4,
            side: -1,
            depth: wide ? 0.26 : 0.26,
            w: wide ? 0.28 : 0.3
        }
    ];
export function remaining(x, site) {
    if (site.front === undefined) return 1;
    const distance = site.front - (0.5 + x * (site.viewScale ?? 0.5));
    return 1 - 0.78 * ease(Math.min(1, Math.max(0, (distance - 0.035) / 0.22)));
}
const bump = (x, s)=>Math.exp(-(((x - s.x) / s.w) ** 2));
export function bulge(x, side, pq, sites) {
    if (pq <= 0) return 0;
    const s = sites.find((q)=>q.side === side);
    if (!s) return 0;
    const ph = side > 0 ? 0 : 2.1;
    const wave = 0.07 * Math.sin(x * 12 + ph) + 0.045 * Math.sin(x * 27 + ph * 1.7) + 0.03 * Math.sin(x * 51 + ph * 0.6);
    return Math.max(0, 0.16 + 2 * s.depth * bump(x, s) + wave) * pq * remaining(x, s);
}
export function lumen(x, pq, sites) {
    return {
        lo: -1 + bulge(x, -1, pq, sites),
        hi: 1 - bulge(x, 1, pq, sites)
    };
}
export function flowSpeed(x, pq, sites) {
    let f = 1;
    for (const s of sites){
        const k = pq * Math.min(1, s.depth / 0.4);
        const up = Math.exp(-(((x - (s.x - s.w * 1.7)) / (s.w * 1.5)) ** 2));
        f *= (1 - 0.7 * k * up) * (1 + 0.6 * k * bump(x, s));
    }
    return Math.max(0.12, f);
}
export function plaqueSpots(n, sites, rnd) {
    return Array.from({
        length: n
    }, (_, i)=>{
        if (i % 3 === 2) return null;
        const s = sites[i % 5 < 3 ? 0 : 1];
        return {
            tx: s.x + rnd(-1, 1) * s.w * 0.9,
            ty: s.side * rnd(0.94, 1.08),
            tz: rnd(0.2, 2.4),
            delay: rnd(0, 0.8)
        };
    });
}
export const stepPlaque = (pq, on, dt)=>on ? Math.min(1, pq + dt * 0.32) : Math.max(0, pq - dt * 0.9);
export const ease = (v)=>v * v * (3 - 2 * v);
export function plaqueBeads(sites, vis, len, half, wallY, rB, max) {
    const T = (x, side)=>wallY - half + bulge(x, side, 1, sites) * half;
    let tMax = 0, area = 0;
    for(let i = 0; i <= 60; i++){
        const x = -vis + 2 * vis * i / 60;
        for (const sd of [
            1,
            -1
        ]){
            const t = T(x, sd);
            tMax = Math.max(tMax, t);
            area += t * len / 61;
        }
    }
    const n = Math.min(max, Math.round(area * 1.15 / (Math.PI * rB * rB)));
    const out = [];
    for(let g = 0; out.length < n && g < n * 40; g++){
        const side = Math.random() < 0.5 ? 1 : -1, x = -vis + Math.random() * 2 * vis;
        if (Math.random() * tMax > T(x, side)) continue;
        out.push({
            x,
            side,
            f: 0.08 + Math.sqrt(Math.random()) * 0.97,
            z: 0.05 + Math.random() * 1.2,
            r: 0.7 + Math.random() * 0.5,
            c: Math.random()
        });
    }
    return out.sort((a, b)=>a.z - b.z);
}
export const plaqueY = (x, side, f, pq, sites, half, wallY)=>side * (wallY - f * ((wallY - half) * Math.min(1, pq * 3) + bulge(x, side, pq, sites) * half));
export function smoothBulge(x, side, pq, sites) {
    let s = 0;
    for (const d of [
        -0.08,
        -0.04,
        0,
        0.04,
        0.08
    ])s += bulge(x + d, side, pq, sites);
    return s / 5;
}
export const capY = (x, side, f, pq, sites, half, wallY, pad = 0)=>side * (wallY - f * ((wallY - half) * Math.min(1, pq * 3) + smoothBulge(x, side, pq, sites) * half) - pad * Math.min(1, pq * 2) * Math.sqrt(remaining(x, sites[0])));
export function inflame(x, side, sites) {
    const s = sites.find((q)=>q.side === side);
    if (!s) return 0;
    const d = (x - s.x) / s.w;
    return remaining(x, s) * Math.min(1, 0.22 + 0.78 * Math.exp(-((Math.abs(d) - 0.55) ** 2) / 0.9));
}
export const wake = [
    {
        s: 1.06,
        off: 0,
        gap: 0
    },
    {
        s: 0.52,
        off: -0.42,
        gap: 1.94
    },
    {
        s: 0.35,
        off: 0.51,
        gap: 2.33
    },
    {
        s: 0.24,
        off: -0.08,
        gap: 3.1
    }
];
export function wakeX(i, front, width, radius, time) {
    return (front - 0.5) * width - radius * wake[i].gap * (1 + 0.06 * Math.sin(time * 1.4 + i));
}
