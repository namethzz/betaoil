import { wake, wakeX, remaining, bloodProfile, plaqueSites, plaqueSpots, lumen, flowSpeed, bulge, stepPlaque, ease, plaqueBeads, plaqueY, capY, inflame } from './bloodPlaque.js';
const ATLAS = '/images/design/flow/particles.webp';
const CELL = 128, FILL = 0.69;
const FR = {
    rbc: [
        0,
        1,
        2,
        3,
        4,
        5
    ],
    ldl: [
        6,
        7
    ],
    hdl: [
        8
    ],
    tg: [
        9
    ]
};
const VH = 2 * 20 * Math.tan(15 * Math.PI / 180), CAMZ = 20;
export function createBloodFlat(canvas, opt) {
    const { mobile, still } = opt;
    const c = canvas.getContext('2d');
    const img = new Image();
    img.decoding = 'async';
    img.src = ATLAS;
    img.onload = ()=>{
        if (!running) draw(0);
    };
    const rnd = (a, b)=>a + Math.random() * (b - a);
    const P = bloodProfile(mobile, opt.strong), n = P.n;
    const size = {
        rbc: [
            0.9,
            1.1
        ],
        ldl: [
            0.6,
            0.68
        ],
        hdl: [
            0.4,
            0.46
        ],
        tg: [
            0.85,
            1.05
        ]
    };
    const speed = {
        rbc: 1,
        ldl: 0.8,
        hdl: 0.9,
        tg: 0.7
    };
    const ps = [];
    Object.keys(n).forEach((g)=>{
        for(let i = 0; i < n[g]; i++)ps.push({
            g,
            i,
            x: rnd(-1, 1),
            y: rnd(-1, 1),
            z: rnd(-6, 3.5),
            s: rnd(size[g][0], size[g][1]),
            v: speed[g] * rnd(0.75, 1.25),
            rx: rnd(0, 6.3),
            ry: rnd(0, 6.3),
            rz: rnd(0, 6.3),
            wx: rnd(-0.6, 0.6),
            wy: rnd(-0.5, 0.5),
            wz: rnd(-0.3, 0.3),
            ph: rnd(0, 6.3)
        });
    });
    let W = 0, H = 0, ppw = 1, half = 2, wallY = 2.3, R = 0.45, VW = VH;
    const resize = ()=>{
        W = canvas.clientWidth;
        H = canvas.clientHeight;
        if (!W || !H) return;
        const d = Math.min(devicePixelRatio, 2);
        canvas.width = Math.round(W * d);
        canvas.height = Math.round(H * d);
        c.setTransform(d, 0, 0, d, 0, 0);
        ppw = H / VH;
        VW = VH * (W / H);
        const ihFrac = Math.max(1, W * 941 / 1672 / H);
        half = 0.155 * ihFrac * VH;
        wallY = 0.175 * ihFrac * VH;
        R = Math.min(0.7, half * 0.23);
    };
    resize();
    const ro = new ResizeObserver(()=>{
        resize();
        if (!running) draw(0);
    });
    ro.observe(canvas);
    let mode = 'none';
    const level = {
        rbc: 1,
        ldl: 1,
        hdl: 1,
        tg: 1
    }, target = {
        ...level
    };
    let pin = null;
    let story = false, share = 1, shareT = 1, ringOn = true;
    let clearX = -1, clearH = 0.2;
    const setMode = (m, idx = -1)=>{
        pin = idx >= 0 ? ps.find((p)=>p.g === m && p.i === idx) ?? null : null;
        if (m === mode) {
            if (still) draw(0);
            return;
        }
        mode = m;
        Object.keys(target).forEach((k)=>target[k] = m === 'none' ? 1 : k === m ? 1.6 : 0.3);
        const pl = m === 'ldl' ? plaqueSpots(n.ldl, sites(), rnd).map((q, i)=>story ? null : q) : [];
        ps.forEach((p)=>{
            if (p.g !== 'ldl') return;
            const q = pl[p.i];
            if (q) {
                p.stick = -q.delay;
                p.tx = q.tx;
                p.ty = q.ty;
                p.tz = q.tz;
            } else p.stick = undefined;
        });
        if (still) draw(0);
    };
    let boost = 0, last = 0, t = 0, running = false, raf = 0;
    const nO = mobile ? 30 : 64;
    const oilPs = Array.from({
        length: nO
    }, (_, i)=>({
            x: rnd(-1, 1),
            off: (Math.random() + Math.random() + Math.random() - 1.5) / 1.5,
            z: rnd(-3, 3.2),
            s: i % 6 === 0 ? rnd(0.7, 1) : rnd(0.2, 0.5),
            v: rnd(0.9, 1.1),
            ph: rnd(0, 6.3),
            k: 0
        }));
    if (opt.wallReview) wake.forEach(({ s, off }, i)=>Object.assign(oilPs[i], {
            s,
            off,
            z: 0,
            ph: i
        }));
    const drop = (()=>{
        const cv = document.createElement('canvas');
        cv.width = cv.height = 64;
        const g = cv.getContext('2d'), gr = g.createRadialGradient(24, 22, 1, 32, 32, 31);
        const [c0, c1, c2] = opt.agent === 'drug' ? [
            '70,140,255',
            '200,235,255',
            '120,180,255'
        ] : [
            '255,200,60',
            '255,225,110',
            '255,190,40'
        ];
        gr.addColorStop(0, `rgba(${c0},.16)`);
        gr.addColorStop(0.62, `rgba(${c0},.3)`);
        gr.addColorStop(0.86, `rgba(${c1},.85)`);
        gr.addColorStop(0.97, `rgba(${c2},.7)`);
        gr.addColorStop(1, `rgba(${c2},0)`);
        g.fillStyle = gr;
        g.beginPath();
        g.arc(32, 32, 31, 0, 6.283);
        g.fill();
        const hl = g.createRadialGradient(22, 19, 0, 22, 19, 9);
        hl.addColorStop(0, 'rgba(255,255,255,.95)');
        hl.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = hl;
        g.beginPath();
        g.arc(22, 19, 9, 0, 6.283);
        g.fill();
        return cv;
    })();
    function drawOil(dt, front) {
        for(let i = 0; i < oilPs.length; i++){
            const p = oilPs[i];
            if (p.z >= 0 !== front) continue;
            if (!front) {
                p.x += p.v * 0.17 * (1 + boost * 2.2) * dt * 4 / span();
                if (p.x > 1) p.x -= 2;
            }
            const lead = opt.wallReview && i < wake.length;
            if (lead) p.x = wakeX(i, clearX, VW, R, t) / span();
            const yc = 0.3 * Math.sin(p.x * 2.3 - t * 0.45) + 0.1 * Math.sin(p.x * 5.2 + t * 0.6);
            let yn = Math.max(-0.95, Math.min(0.95, yc + p.off * 0.45 + Math.sin(t * 1.2 + p.ph) * 0.05));
            if (opt.wallReview) {
                const lane = lumen(p.x, pqE, sites());
                yn = (lane.lo + lane.hi) / 2 + yn * (lane.hi - lane.lo) * 0.26;
            }
            const f = CAMZ / (CAMZ - p.z), x = W / 2 + p.x * span() * ppw * f, y = H / 2 - yn * (half - R * p.s * 0.5) * ppw * f;
            const vis = clearX <= 0 ? 0 : Math.max(0, Math.min(1, (clearX - x / W) / 0.06));
            p.k = lead ? 1 : opt.wallReview ? ease(vis) : still ? vis : p.k + (vis - p.k) * Math.min(1, dt * 5);
            const r = R * p.s * p.k * ppw * f;
            if (r < 0.5) continue;
            c.globalAlpha = Math.min(1, Math.max(0.4, (p.z + 9) / 11));
            c.drawImage(drop, x - r * 1.15, y - r * 0.9, r * 2.3, r * 1.8);
        }
        c.globalAlpha = 1;
    }
    const span = ()=>VW / 2 + 2;
    let pq = 0, pqE = 0;
    let siteVal = plaqueSites(false), wide = false;
    const sites = ()=>{
        if (wide !== VW > VH * 1.4) {
            wide = !wide;
            siteVal = plaqueSites(wide);
        }
        return siteVal;
    };
    let beadImg = null, beads = [], layout = '';
    const beadSprite = ()=>{
        const cv = document.createElement('canvas');
        cv.width = cv.height = 48;
        const g = cv.getContext('2d'), gr = g.createRadialGradient(17, 16, 2, 24, 24, 23);
        gr.addColorStop(0, '#fffbe2');
        gr.addColorStop(0.3, '#fde27c');
        gr.addColorStop(0.75, '#efbb45');
        gr.addColorStop(1, '#b8741c');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(24, 24, 23, 0, 6.283);
        g.fill();
        return cv;
    };
    let off = null, offKey = '';
    function drawPlaque() {
        if (pqE < 0.004) return;
        const ss = sites(), sp = span(), vis = Math.min(1, (VW / 2 + 0.5) / sp), rB = half * (mobile ? 0.09 : 0.08);
        const key = `${ss[0].x}|${VW.toFixed(2)}|${half.toFixed(3)}`;
        if (key !== layout) {
            layout = key;
            beads = plaqueBeads(plaqueSites(VW > VH * 1.4), vis, 2 * vis * sp, half, wallY, rB, P.beads);
        }
        const q = Math.round(pqE * 30) / 30;
        const d = Math.min(devicePixelRatio, 2), ok = `${key}|${q}|${W}x${H}|${opt.wallReview ? clearX : 0}`;
        if (!off) off = document.createElement('canvas');
        if (ok !== offKey) {
            offKey = ok;
            const ow = Math.round(W * d), oh = Math.round(H * d);
            if (off.width !== ow || off.height !== oh) {
                off.width = ow;
                off.height = oh;
            }
            const o = off.getContext('2d');
            o.setTransform(d, 0, 0, d, 0, 0);
            o.clearRect(0, 0, W, H);
            beadImg ??= beadSprite();
            const X = (xn)=>W / 2 + xn * sp * ppw, Y = (y)=>H / 2 - y * ppw, Mx = mobile ? 48 : 96;
            const NS = mobile ? 24 : 40;
            for (const side of [
                1,
                -1
            ])for(let j = 0; j < NS; j++){
                const x0 = -vis + 2 * vis * j / NS, x1 = x0 + 2 * vis / NS, I = inflame((x0 + x1) / 2, side, ss) * q;
                const yD = Y(side * (wallY + half * 0.32)), yB = Y(side * (wallY - half * 0.02));
                const g = o.createLinearGradient(0, yD, 0, yB);
                g.addColorStop(0, 'rgba(255,60,70,0)');
                g.addColorStop(1, `rgba(255,70,80,${(0.55 * I).toFixed(3)})`);
                o.fillStyle = g;
                o.fillRect(X(x0), Math.min(yD, yB), X(x1) - X(x0) + 0.5, Math.abs(yB - yD));
            }
            for (const side of [
                1,
                -1
            ]){
                o.beginPath();
                o.moveTo(X(-vis), Y(side * (wallY + 0.04)));
                for(let j = 0; j <= Mx; j++){
                    const xn = -vis + 2 * vis * j / Mx;
                    o.lineTo(X(xn), Y(plaqueY(xn, side, 0.88, q, ss, half, wallY)));
                }
                o.lineTo(X(vis), Y(side * (wallY + 0.04)));
                o.closePath();
                const g = o.createLinearGradient(0, Y(side * wallY), 0, Y(side * half * 0.3));
                g.addColorStop(0, '#a8343a');
                g.addColorStop(0.5, '#c8683c');
                g.addColorStop(1, '#e3a040');
                o.fillStyle = g;
                o.fill();
            }
            const grow = Math.min(1, 0.3 + q * 0.9);
            for (const b of beads){
                const r = rB * b.r * grow * Math.sqrt(remaining(b.x, ss[0])) * ppw * (CAMZ / (CAMZ - b.z));
                o.globalAlpha = 0.86 + b.c * 0.14;
                o.drawImage(beadImg, X(b.x) - r, Y(plaqueY(b.x, b.side, b.f, q, ss, half, wallY)) - r, 2 * r, 2 * r);
            }
            o.globalAlpha = Math.min(1, q * 1.5);
            for (const side of [
                1,
                -1
            ]){
                const top = [], bot = [];
                for(let j = 0; j <= Mx; j++){
                    const xn = -vis + 2 * vis * j / Mx;
                    top.push([
                        X(xn),
                        Y(capY(xn, side, 1, q, ss, half, wallY, rB * 1.7))
                    ]);
                    bot.push([
                        X(xn),
                        Y(capY(xn, side, 0.7, q, ss, half, wallY))
                    ]);
                }
                o.beginPath();
                top.forEach(([x, y], i)=>i ? o.lineTo(x, y) : o.moveTo(x, y));
                for(let i = bot.length - 1; i >= 0; i--)o.lineTo(bot[i][0], bot[i][1]);
                o.closePath();
                const g = o.createLinearGradient(0, Y(side * wallY), 0, Y(side * half * 0.4));
                g.addColorStop(0, 'rgba(245,140,128,0)');
                g.addColorStop(1, 'rgba(248,150,138,.55)');
                o.fillStyle = g;
                o.fill();
                o.beginPath();
                top.forEach(([x, y], i)=>i ? o.lineTo(x, y) : o.moveTo(x, y));
                o.strokeStyle = 'rgba(255,208,200,.9)';
                o.lineWidth = 1.6;
                o.stroke();
            }
            o.globalAlpha = 1;
        }
        c.drawImage(off, 0, 0, W, H);
    }
    function step(p, dt) {
        const depth = 0.55 + (p.z + 6) / 9.5 * 0.6;
        if (p.stick !== undefined) {
            p.stick = Math.min(1, p.stick + dt * 0.45);
            const e = p.stick <= 0 ? 0 : 1 - Math.pow(1 - p.stick, 3);
            p.x += ((p.tx ?? 0) - p.x) * e * Math.min(1, dt * 1.6);
            const side = Math.sign(p.ty ?? 1), yT = side * (Math.abs(p.ty ?? 1) - bulge(p.x, side, pqE, sites()));
            p.y += (yT - p.y) * e * Math.min(1, dt * 2);
            p.z += ((p.tz ?? 1.5) - p.z) * e * Math.min(1, dt * 1.4);
            p.rz += p.wz * dt * 0.15;
        } else {
            p.x += p.v * (0.11 + depth * 0.05) * (1 + boost * 2.2) * flowSpeed(p.x, pqE, sites()) * dt * 4 / span();
            if (p.x > 1) {
                p.x = -1;
                p.y = rnd(-1, 1);
            }
            if (Math.abs(p.y) > 1) p.y += (Math.sign(p.y) * 0.6 - p.y) * dt;
            p.rx += p.wx * dt;
            p.ry += p.wy * dt;
            p.rz += p.wz * dt;
        }
    }
    function draw(ms) {
        const dt = still ? 0 : last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
        last = ms;
        t += dt;
        boost *= Math.pow(0.25, dt);
        Object.keys(level).forEach((k)=>level[k] += (target[k] - level[k]) * (still ? 1 : Math.min(1, dt * 5)));
        c.clearRect(0, 0, W, H);
        const grow = mode === 'ldl' && !story;
        const review = opt.wallReview && story;
        if (review) {
            for (const site of sites()){
                site.front = clearX;
                site.viewScale = span() / VW;
            }
        }
        pq = review ? 1 : still ? grow ? 1 : 0 : stepPlaque(pq, grow, dt);
        pqE = ease(pq);
        share += (shareT - share) * (still ? 1 : Math.min(1, dt * 0.7));
        drawPlaque();
        for (const p of oilPs)if (p.z >= 0) {
            p.x += p.v * 0.17 * (1 + boost * 2.2) * dt * 4 / span();
            if (p.x > 1) p.x -= 2;
        }
        drawOil(dt, false);
        ps.sort((a, b)=>a.z - b.z);
        const ready = img.complete && img.naturalWidth > 0;
        for (const p of ps){
            step(p, dt);
            const lv = level[p.g], f = CAMZ / (CAMZ - p.z);
            const wob = Math.sin(t * 1.1 + p.ph) * 0.06 * (p.stick !== undefined && p.stick > 0 ? 1 - p.stick : 1);
            const stuck = p.g === 'ldl' && p.stick !== undefined;
            let yn = Math.max(-1.1, Math.min(1.1, p.y + wob));
            if (!stuck && pqE > 0) {
                const L = lumen(p.x, pqE, sites());
                yn = L.lo + (yn / 1.1 + 1) / 2 * (L.hi - L.lo);
            }
            const yw = yn * (stuck ? wallY - R * p.s * 0.9 : half - R * p.s * 0.5);
            const x = W / 2 + p.x * span() * ppw * f, y = H / 2 - yw * ppw * f;
            let r = R * p.s * (lv > 1 ? 1 + (lv - 1) * (p.g === 'rbc' ? 0.2 : 0.6) : 1) * ppw * f * (p.g === 'ldl' && !stuck ? Math.min(1, Math.max(0, share * n.ldl - p.i)) : 1);
            if (p.g === 'ldl' && !stuck) {
                const sx = x / W, sy = y / H, d = clearX <= 0 ? -1.4 : sx < clearX && Math.abs(sy - 0.5) < clearH ? 1.2 : sx > clearX + 0.04 ? -1.4 : 0;
                p.gone = Math.min(1, Math.max(0, (p.gone ?? 0) + d * (still ? 9 : dt)));
                r *= 1 - p.gone * p.gone * (3 - 2 * p.gone);
            }
            p.sx = x;
            p.sy = y;
            p.sr = r;
            if (r < 0.5) {
                p.sx = undefined;
                continue;
            }
            if (!ready || x < -r * 2 || x > W + r * 2) continue;
            const fog = Math.min(1, Math.max(0.35, (p.z + 9) / 11));
            c.globalAlpha = fog * (p.g === 'rbc' ? Math.min(1, 0.25 + lv * 0.75) : Math.min(0.95, 0.15 + lv * 0.8));
            if (lv > 1.15 && p.g !== 'rbc') {
                const gl = c.createRadialGradient(x, y, r * 0.6, x, y, r * 2.1);
                gl.addColorStop(0, 'rgba(255,200,120,.45)');
                gl.addColorStop(1, 'rgba(255,200,120,0)');
                c.fillStyle = gl;
                c.beginPath();
                c.arc(x, y, r * 2.1, 0, 6.283);
                c.fill();
            }
            let fi;
            if (p.g === 'rbc') {
                const face = Math.abs(Math.cos(p.rx) * Math.cos(p.ry));
                fi = FR.rbc[Math.min(5, Math.floor(Math.acos(face) / (Math.PI / 2) * 6))];
            } else if (p.g === 'ldl') fi = FR.ldl[p.i % 2];
            else fi = FR[p.g][0];
            const d = 2 * r / FILL;
            c.save();
            c.translate(x, y);
            c.rotate(p.rz);
            c.drawImage(img, fi * CELL, 0, CELL, CELL, -d / 2, -d / 2, d, d);
            c.restore();
        }
        c.globalAlpha = 1;
        drawOil(dt, true);
        focus();
    }
    function focus() {
        if (!opt.onFocus) return;
        if (mode === 'none' || !ringOn) {
            opt.onFocus(0, 0, 0, false);
            return;
        }
        let best = null, bd = 1e9;
        const aim = VW > VH * 1.4 ? 0.3 : 0;
        if (pin && pin.g === mode && Math.abs(pin.x) < 0.97) best = pin;
        else {
            pin = null;
            for (const p of ps)if (p.g === mode) {
                const d = Math.abs(p.x - aim) + (p.z < 0 ? 1 : 0) + (p.stick !== undefined ? -0.3 : 0);
                if (d < bd) {
                    bd = d;
                    best = p;
                }
            }
        }
        if (best?.sx !== undefined) opt.onFocus(best.sx, best.sy, best.sr * 1.25, true);
    }
    let odd = false;
    const loop = (ms)=>{
        if (!running) return;
        if (opt.strong || (odd = !odd)) draw(ms);
        raf = requestAnimationFrame(loop);
    };
    const pick = (cx, cy)=>{
        const r = canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, minR = mobile ? 26 : 22;
        let best = null, bn = 1e9;
        for(let i = ps.length - 1; i >= 0; i--){
            const p = ps[i];
            if (p.sx === undefined) continue;
            const d = Math.hypot(p.sx - x, p.sy - y);
            if (d < p.sr) {
                best = p;
                break;
            }
            if (d < Math.max(minR, p.sr * 1.3) && d - p.sr < bn) {
                bn = d - p.sr;
                best = p;
            }
        }
        return best ? {
            mode: best.g,
            idx: best.i
        } : null;
    };
    draw(0);
    return {
        setMode,
        pick,
        story (st) {
            story = true;
            shareT = st.share;
            ringOn = st.ring;
            clearX = st.clear ?? -1;
            clearH = st.clearH ?? 0.2;
            if (still) {
                share = shareT;
                draw(0);
            }
        },
        state: ()=>({
                pq,
                level: {
                    ...level
                },
                share
            }),
        points: ()=>ps.filter((p)=>p.sx !== undefined).map((p)=>({
                    mode: p.g,
                    idx: p.i,
                    x: p.sx,
                    y: p.sy,
                    r: p.sr
                })),
        kick () {
            boost = 1;
        },
        start () {
            if (still || running) return;
            running = true;
            last = 0;
            raf = requestAnimationFrame(loop);
        },
        stop () {
            running = false;
            cancelAnimationFrame(raf);
        },
        dispose () {
            this.stop();
            ro.disconnect();
        }
    };
}
