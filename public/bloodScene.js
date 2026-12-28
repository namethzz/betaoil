import { WebGLRenderer, Scene, PerspectiveCamera, LatheGeometry, Vector2, Vector3, InstancedMesh, MeshPhysicalMaterial, ShaderMaterial, Object3D, Color, HemisphereLight, DirectionalLight, PointLight, TorusGeometry, SphereGeometry, PMREMGenerator, Fog, Mesh, DoubleSide, MeshBasicMaterial, CustomBlending, AddEquation, OneFactor, ZeroFactor, BufferGeometry, BufferAttribute, MeshStandardMaterial, ACESFilmicToneMapping, SRGBColorSpace, MathUtils } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { wake, wakeX, remaining, bloodProfile, plaqueSites, plaqueSpots, lumen, flowSpeed, bulge, stepPlaque, ease, plaqueBeads, plaqueY, capY, inflame } from './bloodPlaque.js';
const dprCap = max => Math.min(devicePixelRatio || 1, max);
function rbcGeometry(seg) {
    const pts = [];
    const h = (r)=>0.5 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.207 + 2.003 * r * r - 1.123 * r ** 4);
    const N = 22;
    for(let i = 0; i <= N; i++){
        const r = Math.sin(i / N * Math.PI / 2);
        pts.push(new Vector2(r, h(r)));
    }
    for(let i = N - 1; i >= 0; i--){
        const r = Math.sin(i / N * Math.PI / 2);
        pts.push(new Vector2(r, -h(r)));
    }
    pts[0].x = 0.0001;
    pts[pts.length - 1].x = 0.0001;
    const g = new LatheGeometry(pts, seg);
    g.computeVertexNormals();
    return g;
}
function bumpySphere(detail, amp) {
    const g = new SphereGeometry(1, 10 + detail * 8, 6 + detail * 6);
    const p = g.attributes.position, v = new Vector3();
    for(let i = 0; i < p.count; i++){
        v.fromBufferAttribute(p, i).normalize();
        const n = Math.sin(v.x * 17.1 + v.y * 3.3) * Math.sin(v.y * 15.7 + v.z * 5.1) * Math.sin(v.z * 16.3 + v.x * 4.7);
        v.multiplyScalar(1 + amp * n);
        p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
}
function setupLook(renderer, scene) {
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environmentIntensity = 0.35;
    scene.add(new HemisphereLight(0xffd6c8, 0x3a0204, 1.1));
    const key = new DirectionalLight(0xfff0e0, 2.2);
    key.position.set(-4, 6, 8);
    scene.add(key);
    const rim = new DirectionalLight(0xff6a5a, 1.6);
    rim.position.set(5, -2, -6);
    scene.add(rim);
}
function makeMats(lite = false) {
    if (lite) {
        const std = (c, e, ei, rough, op = 1)=>new MeshStandardMaterial({
                color: c,
                roughness: rough,
                emissive: e,
                emissiveIntensity: ei,
                transparent: true,
                opacity: op
            });
        return {
            rbcMat: std(0xb0141b, 0x2a0000, 1, 0.4),
            ldlMat: std(0xe8961e, 0xa04800, 0.6, 0.3, 0.97),
            hdlMat: std(0xf3e3a6, 0x5a4a20, 0.35, 0.4, 0.95),
            tgMat: std(0xf5c542, 0x7a4f00, 0.45, 0.15, 0.82),
            bandMat: std(0x3f7fd0, 0x0a2040, 0.6, 0.5)
        };
    }
    const rbcMat = new MeshPhysicalMaterial({
        color: 0xb0141b,
        roughness: 0.38,
        clearcoat: 0.55,
        clearcoatRoughness: 0.35,
        sheen: 1,
        sheenColor: new Color(0xff7a6a),
        sheenRoughness: 0.45,
        emissive: 0x2a0000,
        emissiveIntensity: 1,
        transparent: true
    });
    const lipid = (c, e, rough)=>new MeshPhysicalMaterial({
            color: c,
            roughness: rough,
            clearcoat: 0.9,
            clearcoatRoughness: 0.15,
            emissive: e,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.95
        });
    const ldlMat = new MeshPhysicalMaterial({
        color: 0xe8961e,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        sheen: 0.6,
        sheenColor: new Color(0xffd070),
        sheenRoughness: 0.35,
        emissive: 0xa04800,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.97
    });
    const hdlMat = lipid(0xf3e3a6, 0x5a4a20, 0.4);
    const tgMat = new MeshPhysicalMaterial({
        color: 0xf5c542,
        roughness: 0.08,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        ior: 1.47,
        emissive: 0x7a4f00,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.82
    });
    const bandMat = new MeshPhysicalMaterial({
        color: 0x3f7fd0,
        roughness: 0.5,
        emissive: 0x0a2040,
        emissiveIntensity: 0.6,
        transparent: true
    });
    return {
        rbcMat,
        ldlMat,
        hdlMat,
        tgMat,
        bandMat
    };
}
function makeGeos(hi) {
    const mobile = !hi;
    const rbcGeo = rbcGeometry(mobile ? 20 : 44);
    const ldlGeo = bumpySphere(mobile ? 3 : 4, 0.035), hdlGeo = bumpySphere(mobile ? 2 : 3, 0.06);
    const tgGeo = new SphereGeometry(1, mobile ? 18 : 36, mobile ? 12 : 24);
    const bandGeo = new TorusGeometry(1.02, 0.1, 8, mobile ? 28 : 40);
    return {
        rbcGeo,
        ldlGeo,
        hdlGeo,
        tgGeo,
        bandGeo
    };
}
export const SPRITES = {
    size: 128,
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
    ],
    count: 10
};
export function renderSprites() {
    const S = SPRITES.size, canvas = document.createElement('canvas');
    const renderer = new WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true
    });
    renderer.setPixelRatio(1);
    renderer.setSize(S * SPRITES.count, S, false);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.setScissorTest(true);
    const scene = new Scene();
    setupLook(renderer, scene);
    const m = makeMats(), g = makeGeos(true);
    for (const k of [
        'rbcMat',
        'ldlMat',
        'hdlMat',
        'tgMat',
        'bandMat'
    ]){
        m[k].transparent = false;
        m[k].opacity = 1;
    }
    m.tgMat.transparent = true;
    m.tgMat.opacity = 0.88;
    const cam = new PerspectiveCamera(20, 1, 0.1, 50);
    cam.position.set(0, 0, 8.2);
    const frames = [
        ...[
            0,
            22,
            42,
            60,
            75,
            88
        ].map((a)=>[
                g.rbcGeo,
                m.rbcMat,
                a,
                false
            ]),
        [
            g.ldlGeo,
            m.ldlMat,
            20,
            false
        ],
        [
            g.ldlGeo,
            m.ldlMat,
            70,
            false
        ],
        [
            g.hdlGeo,
            m.hdlMat,
            35,
            true
        ],
        [
            g.tgGeo,
            m.tgMat,
            0,
            false
        ]
    ];
    frames.forEach(([geo, mat, deg, band], i)=>{
        scene.clear();
        setupLook(renderer, scene);
        const mesh = new Mesh(geo, mat);
        mesh.rotation.set(MathUtils.degToRad(deg) - Math.PI / 2, 0, 0.25);
        scene.add(mesh);
        if (geo === g.rbcGeo) mesh.rotation.set(MathUtils.degToRad(90 - deg), 0, 0);
        if (band) {
            const b = new Mesh(g.bandGeo, m.bandMat);
            b.rotation.copy(mesh.rotation);
            scene.add(b);
        }
        renderer.setViewport(i * S, 0, S, S);
        renderer.setScissor(i * S, 0, S, S);
        renderer.render(scene, cam);
    });
    return canvas.toDataURL('image/png');
}
export function createBloodScene(canvas, opt) {
    const { mobile, still } = opt;
    const P = bloodProfile(mobile, opt.strong), lite = P.lite;
    const renderer = new WebGLRenderer({
        canvas,
        antialias: !mobile,
        alpha: true,
        powerPreference: 'default'
    });
    renderer.debug.checkShaderErrors = false;
    renderer.setPixelRatio(dprCap(P.dpr));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = SRGBColorSpace;
    const scene = new Scene();
    setupLook(renderer, scene);
    scene.fog = new Fog(0x2a0405, 18, 34);
    const glow = new PointLight(0xffb070, 0, 14, 1.6);
    glow.position.set(0, 0, 5);
    scene.add(glow);
    const camera = new PerspectiveCamera(30, 1, 0.1, 60);
    camera.position.set(0, 0, 20);
    const VH = 2 * 20 * Math.tan(MathUtils.degToRad(15));
    const { rbcMat, ldlMat, hdlMat, tgMat, bandMat } = makeMats(lite);
    const nR = P.n.rbc, nL = P.n.ldl, nH = P.n.hdl, nT = P.n.tg;
    const { rbcGeo, ldlGeo, hdlGeo, tgGeo, bandGeo } = makeGeos(!lite);
    const mk = (g, m, n)=>{
        const im = new InstancedMesh(g, m, n);
        im.frustumCulled = false;
        scene.add(im);
        return im;
    };
    const rbc = mk(rbcGeo, rbcMat, nR), ldl = mk(ldlGeo, ldlMat, nL), hdl = mk(hdlGeo, hdlMat, nH), tg = mk(tgGeo, tgMat, nT);
    const ldlBand = mk(bandGeo, bandMat, nL), hdlBand = mk(bandGeo, bandMat.clone(), nH);
    let VW = VH, half = 2, wallY = 2.3, R = 0.45;
    const rnd = (a, b)=>a + Math.random() * (b - a);
    const spawn = (n, size, speed)=>Array.from({
            length: n
        }, ()=>{
            const z = rnd(-6, 3.5);
            return {
                x: rnd(-1, 1),
                y: rnd(-1, 1),
                z,
                s: size(),
                v: speed * rnd(0.75, 1.25),
                rx: rnd(0, 6.3),
                ry: rnd(0, 6.3),
                rz: rnd(0, 6.3),
                wx: rnd(-0.6, 0.6),
                wy: rnd(-0.5, 0.5),
                ph: rnd(0, 6.3)
            };
        });
    const groups = {
        rbc: {
            mesh: rbc,
            ps: spawn(nR, ()=>rnd(0.9, 1.1), 1),
            mat: rbcMat
        },
        ldl: {
            mesh: ldl,
            ps: spawn(nL, ()=>rnd(0.6, 0.68), 0.8),
            mat: ldlMat,
            band: ldlBand
        },
        hdl: {
            mesh: hdl,
            ps: spawn(nH, ()=>rnd(0.4, 0.46), 0.9),
            mat: hdlMat,
            band: hdlBand
        },
        tg: {
            mesh: tg,
            ps: spawn(nT, ()=>rnd(0.85, 1.05), 0.7),
            mat: tgMat
        }
    };
    ldlBand.visible = false;
    const nO = mobile ? lite ? 30 : 44 : 84;
    const oilMat = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: opt.agent === 'drug' ? {
            uA: {
                value: new Color(0.25, 0.55, 1)
            },
            uB: {
                value: new Color(0.78, 0.93, 1)
            },
            uC: {
                value: new Color(0.88, 0.96, 1)
            }
        } : {
            uA: {
                value: new Color(1, 0.74, 0.12)
            },
            uB: {
                value: new Color(1, 0.93, 0.45)
            },
            uC: {
                value: new Color(1, 0.95, 0.6)
            }
        },
        vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uA, uB, uC; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 n = normalize(vN), v = normalize(vV);
        float f = 1. - max(dot(n, v), 0.), rim = pow(f, 2.2);
        float sp = pow(max(dot(n, normalize(vec3(-.35, .55, .75) + v)), 0.), 70.) * 1.6;
        float ca = pow(max(dot(n, normalize(vec3(.35, -.55, .75))), 0.), 5.) * (1. - rim);
        vec3 col = mix(uA, uB, rim);
        col = mix(col, uC, ca * .6); col = mix(col, vec3(1.), min(sp, 1.));
        float a = .16 + .7 * rim + ca * .45 + sp;
        gl_FragColor = vec4(col, min(a, .95)); }`
    });
    const oil = new InstancedMesh(new SphereGeometry(1, mobile ? 18 : 28, mobile ? 12 : 20), oilMat, nO);
    oil.frustumCulled = false;
    scene.add(oil);
    oil.renderOrder = 1;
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
    for (const g of Object.values(groups))g.ps.forEach((p)=>p.x = rnd(-1, 1));
    const size = ()=>{
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        VW = VH * camera.aspect;
        const ihFrac = Math.max(1, w * 941 / 1672 / h);
        half = 0.155 * ihFrac * VH;
        wallY = 0.175 * ihFrac * VH;
        R = Math.min(0.7, half * 0.23);
    };
    size();
    const ro = new ResizeObserver(()=>{
        size();
        if (!running) draw(0);
    });
    ro.observe(canvas);
    let mode = 'none';
    const level = {
        rbc: 1,
        ldl: 1,
        hdl: 1,
        tg: 1
    };
    const target = {
        ...level
    };
    let pin = -1;
    let story = false, share = 1, shareT = 1, ringOn = true;
    let clearX = -1, clearH = 0.2;
    const cv = new Vector3();
    const setMode = (m, idx = -1)=>{
        pin = idx;
        if (m === mode) {
            if (still) draw(0);
            return;
        }
        mode = m;
        for (const k of Object.keys(target))target[k] = m === 'none' ? 1 : k === m ? 1.6 : 0.3;
        const pl = m === 'ldl' ? plaqueSpots(nL, sites(), rnd).map((q, i)=>story ? null : q) : [];
        groups.ldl.ps.forEach((p, i)=>{
            const q = pl[i];
            if (q) {
                p.stick = -q.delay;
                p.tx = q.tx;
                p.ty = q.ty;
                p.tz = q.tz;
            } else p.stick = undefined;
        });
        if (still) draw(0);
    };
    const o = new Object3D(), v3 = new Vector3();
    let boost = 0, last = 0, t = 0, running = false, raf = 0;
    const span = ()=>VW / 2 + 2;
    let pq = 0, pqE = 0;
    let siteKey = -1, siteVal = plaqueSites(false);
    const sites = ()=>{
        const w = VW > VH * 1.4 ? 1 : 0;
        if (w !== siteKey) {
            siteKey = w;
            siteVal = plaqueSites(!!w);
        }
        return siteVal;
    };
    const CZ = 20, M = mobile ? 48 : 96;
    const fatPos = new Float32Array(2 * (M + 1) * 2 * 3), fatIdx = [];
    for(let s = 0; s < 2; s++)for(let j = 0; j < M; j++){
        const a = (s * (M + 1) + j) * 2;
        fatIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const fatGeo = new BufferGeometry();
    fatGeo.setAttribute('position', new BufferAttribute(fatPos, 3));
    fatGeo.setIndex(fatIdx);
    const fatCol = new Float32Array(fatPos.length);
    for(let i = 0; i < fatCol.length; i += 6)fatCol.set([
        0.58,
        0.1,
        0.1,
        0.77,
        0.35,
        0.05
    ], i);
    fatGeo.setAttribute('color', new BufferAttribute(fatCol, 3));
    const fat = new Mesh(fatGeo, new MeshBasicMaterial({
        vertexColors: true,
        side: DoubleSide,
        toneMapped: false,
        fog: false
    }));
    fat.frustumCulled = false;
    fat.visible = false;
    scene.add(fat);
    const NB = P.beads;
    const beadMesh = new InstancedMesh(new SphereGeometry(1, lite ? 8 : 14, lite ? 6 : 10), lite ? new MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.4,
        emissive: 0x6a3a00,
        emissiveIntensity: 0.3
    }) : new MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.45,
        clearcoat: 0.5,
        clearcoatRoughness: 0.3,
        emissive: 0x6a3a00,
        emissiveIntensity: 0.3
    }), NB);
    beadMesh.frustumCulled = false;
    beadMesh.visible = false;
    beadMesh.count = 0;
    scene.add(beadMesh);
    beadMesh.setColorAt(0, new Color(1, 1, 1));
    const KC = 4, KH = 3, ZC = 1.35, ZH = -0.3;
    const strip = (K, item)=>{
        const pos = new Float32Array(2 * (M + 1) * K * 3), col = new Float32Array(2 * (M + 1) * K * item), idx = [];
        for(let s = 0; s < 2; s++)for(let j = 0; j < M; j++)for(let r = 0; r < K - 1; r++){
            const a = (s * (M + 1) + j) * K + r, b = a + K;
            idx.push(a, a + 1, b, a + 1, b + 1, b);
        }
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(pos, 3));
        g.setAttribute('color', new BufferAttribute(col, item));
        g.setIndex(idx);
        return {
            g,
            pos,
            col
        };
    };
    const cap = strip(KC, 4), halo = strip(KH, 3);
    const capMesh = new Mesh(cap.g, new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
        fog: false
    }));
    const haloMat = new MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: OneFactor,
        side: DoubleSide,
        toneMapped: false,
        fog: false
    });
    const haloMesh = new Mesh(halo.g, haloMat);
    capMesh.renderOrder = 2;
    haloMesh.renderOrder = -1;
    for (const m of [
        capMesh,
        haloMesh
    ]){
        m.frustumCulled = false;
        m.visible = false;
        scene.add(m);
    }
    const CAPF = [
        0.7,
        0.92,
        1,
        1
    ], CAPP = [
        0,
        0.4,
        1.0,
        1.35
    ], CAPC = [
        [
            0.9,
            0.32,
            0.27,
            0
        ],
        [
            0.9,
            0.34,
            0.28,
            0.36
        ],
        [
            0.95,
            0.42,
            0.36,
            0.52
        ],
        [
            1,
            0.75,
            0.7,
            0.9
        ]
    ];
    const rBead = ()=>half * (mobile ? 0.09 : 0.08) * 1.25;
    function placeExtras(ss, sp, vis) {
        const kC = (CZ - ZC) / CZ, kH = (CZ - ZH) / CZ;
        [
            1,
            -1
        ].forEach((side, s)=>{
            for(let j = 0; j <= M; j++){
                const xn = -vis + 2 * vis * j / M, x = xn * sp;
                for(let r = 0; r < KC; r++){
                    const v = (s * (M + 1) + j) * KC + r;
                    cap.pos.set([
                        x * kC,
                        capY(xn, side, CAPF[r], pqE, ss, half, wallY, CAPP[r] * rBead()) * kC,
                        ZC
                    ], v * 3);
                    cap.col.set(CAPC[r].map((c, i)=>i === 3 ? c * Math.min(1, pqE * 1.5) : c), v * 4);
                }
                const I = inflame(xn, side, ss) * pqE, ys = [
                    side * (wallY + half * 0.32),
                    side * (wallY - half * 0.02),
                    capY(xn, side, 0.55, pqE, ss, half, wallY)
                ];
                for(let r = 0; r < KH; r++){
                    const v = (s * (M + 1) + j) * KH + r, k = r === 1 ? I : r === 2 ? I * 0.35 : 0;
                    halo.pos.set([
                        x * kH,
                        ys[r] * kH,
                        ZH
                    ], v * 3);
                    halo.col.set([
                        0.85 * k,
                        0.14 * k,
                        0.13 * k
                    ], v * 3);
                }
            }
        });
        for (const q of [
            cap,
            halo
        ]){
            q.g.attributes.position.needsUpdate = true;
            q.g.attributes.color.needsUpdate = true;
        }
    }
    const cA = new Color(0xe39a12), cB = new Color(0xffcc3a), cT = new Color();
    let beads = [], layout = '', lastPq = -1;
    function placePlaque() {
        const on = pqE > 0.004;
        fat.visible = beadMesh.visible = capMesh.visible = haloMesh.visible = on;
        if (on) haloMat.color.setScalar(0.8 + 0.2 * Math.sin(t * 2.2));
        if (!on) {
            lastPq = -1;
            return;
        }
        const ss = sites(), sp = span(), vis = Math.min(1, (VW / 2 + 0.5) / sp), rB = half * (mobile ? 0.09 : 0.08);
        const key = `${ss[0].x}|${VW.toFixed(2)}|${half.toFixed(3)}`;
        if (key !== layout) {
            layout = key;
            lastPq = -1;
            beads = plaqueBeads(plaqueSites(VW > VH * 1.4), vis, 2 * vis * sp, half, wallY, rB, NB);
            beadMesh.count = beads.length;
            beads.forEach((b, i)=>beadMesh.setColorAt(i, cT.copy(cA).lerp(cB, b.c)));
            if (beadMesh.instanceColor) beadMesh.instanceColor.needsUpdate = true;
        }
        const cacheKey = opt.wallReview ? 2 + clearX : pqE;
        if (cacheKey === lastPq) return;
        lastPq = cacheKey;
        [
            1,
            -1
        ].forEach((side, s)=>{
            for(let j = 0; j <= M; j++){
                const xn = -vis + 2 * vis * j / M, x = xn * sp, a = (s * (M + 1) + j) * 2 * 3;
                fatPos.set([
                    x,
                    side * (wallY + 0.04),
                    0,
                    x,
                    plaqueY(xn, side, 0.88, pqE, ss, half, wallY),
                    0
                ], a);
            }
        });
        fatGeo.attributes.position.needsUpdate = true;
        placeExtras(ss, sp, vis);
        const grow = Math.min(1, 0.3 + pqE * 0.9);
        beads.forEach((b, i)=>{
            const k = (CZ - b.z) / CZ;
            o.position.set(b.x * sp * k, plaqueY(b.x, b.side, b.f, pqE, ss, half, wallY) * k, b.z);
            o.rotation.set(0, 0, 0);
            o.scale.setScalar(rB * b.r * grow * Math.sqrt(remaining(b.x, ss[0])));
            o.updateMatrix();
            beadMesh.setMatrixAt(i, o.matrix);
        });
        beadMesh.instanceMatrix.needsUpdate = true;
    }
    function place(g, dt) {
        const G = groups[g], lv = level[g], ps = G.ps;
        const sc = g === 'rbc' ? R : R * 1.0;
        for(let i = 0; i < ps.length; i++){
            const p = ps[i];
            const depth = MathUtils.mapLinear(p.z, -6, 3.5, 0.55, 1.15);
            if (p.stick !== undefined) {
                p.stick = Math.min(1, p.stick + dt * 0.45);
                const e = p.stick <= 0 ? 0 : 1 - Math.pow(1 - p.stick, 3);
                p.x += ((p.tx ?? 0) - p.x) * e * Math.min(1, dt * 1.6);
                const side = Math.sign(p.ty ?? 1), yT = side * (Math.abs(p.ty ?? 1) - bulge(p.x, side, pqE, sites()));
                p.y += (yT - p.y) * e * Math.min(1, dt * 2);
                p.z += ((p.tz ?? 1.5) - p.z) * e * Math.min(1, dt * 1.4);
                p.rx += p.wx * dt * 0.15;
                p.ry += p.wy * dt * 0.15;
            } else {
                p.x += p.v * (0.11 + depth * 0.05) * (1 + boost * 2.2) * flowSpeed(p.x, pqE, sites()) * dt * 4 / span();
                if (p.x > 1) {
                    p.x = -1;
                    p.y = rnd(-1, 1);
                }
                if (Math.abs(p.y) > 1) p.y += (Math.sign(p.y) * 0.6 - p.y) * dt;
                p.rx += p.wx * dt;
                p.ry += p.wy * dt;
            }
            const wob = Math.sin(t * 1.1 + p.ph) * 0.06 * (p.stick !== undefined && p.stick > 0 ? 1 - p.stick : 1);
            const stuck = g === 'ldl' && p.stick !== undefined;
            let yn = MathUtils.clamp(p.y + wob, -1.1, 1.1);
            if (!stuck && pqE > 0) {
                const L = lumen(p.x, pqE, sites());
                yn = L.lo + (yn / 1.1 + 1) / 2 * (L.hi - L.lo);
            }
            const x = p.x * span(), y = yn * (stuck ? wallY - R * p.s * 0.9 : half - R * p.s * 0.5);
            let s = sc * p.s * (lv > 1 ? 1 + (lv - 1) * (g === 'rbc' ? 0.2 : 0.6) : 1) * (g === 'ldl' && !stuck ? Math.min(1, Math.max(0, share * ps.length - i)) : 1);
            if (g === 'ldl' && !stuck) {
                let d = -1.4;
                if (clearX > 0) {
                    cv.set(x, y, p.z).project(camera);
                    const sx = (cv.x + 1) / 2, sy = (1 - cv.y) / 2;
                    d = sx < clearX && Math.abs(sy - 0.5) < clearH ? 1.2 : sx > clearX + 0.04 ? -1.4 : 0;
                }
                p.gone = Math.min(1, Math.max(0, (p.gone ?? 0) + d * (still ? 9 : dt)));
                s *= 1 - p.gone * p.gone * (3 - 2 * p.gone);
            }
            o.position.set(x, y, p.z);
            o.rotation.set(p.rx, p.ry, p.rz);
            o.scale.setScalar(s);
            if (g === 'rbc') o.scale.set(s, s, s);
            o.updateMatrix();
            G.mesh.setMatrixAt(i, o.matrix);
            if ('band' in G && G.band) G.band.setMatrixAt(i, o.matrix);
        }
        G.mesh.instanceMatrix.needsUpdate = true;
        if ('band' in G && G.band) G.band.instanceMatrix.needsUpdate = true;
    }
    function placeOil(dt) {
        const sp = span();
        for(let i = 0; i < oilPs.length; i++){
            const p = oilPs[i];
            p.x += p.v * 0.17 * (1 + boost * 2.2) * dt * 4 / sp;
            if (p.x > 1) p.x -= 2;
            const lead = opt.wallReview && i < wake.length;
            if (lead) p.x = wakeX(i, clearX, VW, R, t) / span();
            const yc = 0.3 * Math.sin(p.x * 2.3 - t * 0.45) + 0.1 * Math.sin(p.x * 5.2 + t * 0.6);
            let yn = MathUtils.clamp(yc + p.off * 0.45 + Math.sin(t * 1.2 + p.ph) * 0.05, -0.95, 0.95);
            if (opt.wallReview) {
                const lane = lumen(p.x, pqE, sites());
                yn = (lane.lo + lane.hi) / 2 + yn * (lane.hi - lane.lo) * 0.26;
            }
            const x = p.x * sp, y = yn * (half - R * p.s * 0.5);
            let vis = 0;
            if (clearX > 0) {
                cv.set(x, y, p.z).project(camera);
                vis = MathUtils.clamp((clearX - (cv.x + 1) / 2) / 0.06, 0, 1);
            }
            p.k = lead ? 1 : opt.wallReview ? ease(vis) : still ? vis : p.k + (vis - p.k) * Math.min(1, dt * 5);
            const s = R * p.s * p.k * (1 + 0.05 * Math.sin(t * 2 + p.ph));
            o.position.set(x, y, p.z);
            o.rotation.set(0, 0, Math.cos(p.x * 2.3 - t * 0.45) * 0.25);
            o.scale.set(s * 1.15, s * 0.9, s);
            o.updateMatrix();
            oil.setMatrixAt(i, o.matrix);
        }
        oil.instanceMatrix.needsUpdate = true;
    }
    function tint(dt) {
        for (const k of Object.keys(level)){
            level[k] += (target[k] - level[k]) * Math.min(1, dt * 5);
            const G = groups[k], lv = level[k];
            G.mat.opacity = k === 'rbc' ? Math.min(1, 0.25 + lv * 0.75) : Math.min(k === 'tg' ? 0.82 : 0.95, 0.15 + lv * 0.8);
            G.mat.emissiveIntensity = (k === 'rbc' ? 1 : 0.35) * (lv > 1 ? 1 + (lv - 1) * 3 : lv);
            if ('band' in G && G.band) G.band.material.opacity = Math.min(1, 0.15 + lv * 0.85);
        }
        glow.intensity += ((mode === 'none' || mode === 'rbc' ? 0 : 1.2) - glow.intensity) * Math.min(1, dt * 4);
    }
    const fo = new Object3D();
    function focus() {
        if (!opt.onFocus) return;
        if (mode === 'none' || !ringOn) {
            opt.onFocus(0, 0, 0, false);
            return;
        }
        const G = groups[mode];
        let best = -1, bd = 1e9;
        if (pin >= 0 && pin < G.ps.length && Math.abs(G.ps[pin].x) < 0.97) best = pin;
        else pin = -1;
        if (best < 0) G.ps.forEach((p, i)=>{
            const d = Math.abs(p.x - (VW > VH * 1.4 ? 0.3 : 0)) + (p.z < 0 ? 1 : 0) + (p.stick !== undefined ? -0.3 : 0);
            if (d < bd) {
                bd = d;
                best = i;
            }
        });
        if (best < 0) return;
        const m = fo;
        G.mesh.getMatrixAt(best, m.matrix);
        m.matrix.decompose(m.position, m.quaternion, m.scale);
        v3.copy(m.position).project(camera);
        const w = canvas.clientWidth, h = canvas.clientHeight;
        const dist = camera.position.z - m.position.z, pxPerUnit = h / (2 * dist * Math.tan(MathUtils.degToRad(15)));
        opt.onFocus((v3.x * 0.5 + 0.5) * w, (-v3.y * 0.5 + 0.5) * h, m.scale.x * pxPerUnit * 1.25, true);
    }
    function draw(ms) {
        const dt = last ? Math.min(0.05, (ms - last) / 1000) : 0.016;
        last = ms;
        t += dt;
        boost *= Math.pow(0.25, dt);
        tint(still ? 1 : dt);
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
        placePlaque();
        [
            'rbc',
            'tg',
            'ldl',
            'hdl'
        ].forEach((g)=>place(g, still ? 0 : dt));
        placeOil(still ? 0 : dt);
        renderer.render(scene, camera);
        focus();
    }
    const FIT = 'bo-blood-fit', basePR = renderer.getPixelRatio();
    let fit = 1;
    try {
        fit = Math.min(1, Math.max(0.55, +(localStorage.getItem(FIT) || 1) || 1));
    } catch  {}
    const applyFit = ()=>{
        renderer.setPixelRatio(basePR * fit);
        size();
    };
    if (fit < 1) applyFit();
    let fAvg = 16.7, fN = 0, fSlow = 0, fFast = 0;
    const pace = (dtMs)=>{
        if (still || dtMs > 250) return;
        fN++;
        if (fN < 45) return;
        fAvg += (dtMs - fAvg) * 0.08;
        if (fAvg > 22) {
            fFast = 0;
            if (++fSlow > 40 && fit > 0.55) {
                fit = Math.max(0.55, fit * 0.85);
                fSlow = 0;
                fAvg = 16.7;
                fN = 30;
                applyFit();
                try {
                    localStorage.setItem(FIT, fit.toFixed(2));
                } catch  {}
            }
        } else if (fAvg < 13 && fit < 1) {
            fSlow = 0;
            if (++fFast > 300) {
                fit = Math.min(1, fit / 0.85);
                fFast = 0;
                applyFit();
                try {
                    localStorage.setItem(FIT, fit.toFixed(2));
                } catch  {}
            }
        } else {
            fSlow = Math.max(0, fSlow - 1);
            fFast = 0;
        }
    };
    let lastMs = 0;
    const loop = (ms)=>{
        if (!running) return;
        if (lastMs) pace(ms - lastMs);
        lastMs = ms;
        draw(ms);
        raf = requestAnimationFrame(loop);
    };
    const mm = new Object3D();
    const pick = (cx, cy)=>{
        const r = canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
        const w = canvas.clientWidth, h = canvas.clientHeight, minR = mobile ? 26 : 22;
        let best = null, bz = -1e9, bn = 1e9;
        [
            'rbc',
            'tg',
            'ldl',
            'hdl'
        ].forEach((g)=>{
            const G = groups[g];
            for(let i = 0; i < G.ps.length; i++){
                G.mesh.getMatrixAt(i, mm.matrix);
                mm.matrix.decompose(mm.position, mm.quaternion, mm.scale);
                v3.copy(mm.position).project(camera);
                const sx = (v3.x * 0.5 + 0.5) * w, sy = (-v3.y * 0.5 + 0.5) * h;
                const pxu = h / (2 * (camera.position.z - mm.position.z) * Math.tan(MathUtils.degToRad(15)));
                const rad = mm.scale.x * pxu * (g === 'ldl' || g === 'hdl' ? 1.12 : 1);
                const d = Math.hypot(sx - x, sy - y);
                if (d < rad) {
                    if (mm.position.z > bz) {
                        bz = mm.position.z;
                        best = {
                            mode: g,
                            idx: i
                        };
                        bn = -1;
                    }
                } else if (bn >= 0 && d < Math.max(minR, rad * 1.3) && d - rad < bn) {
                    bn = d - rad;
                    best = {
                        mode: g,
                        idx: i
                    };
                }
            }
        });
        return best;
    };
    const points = ()=>{
        const w = canvas.clientWidth, h = canvas.clientHeight, out = [];
        [
            'rbc',
            'tg',
            'ldl',
            'hdl'
        ].forEach((g)=>groups[g].ps.forEach((_, i)=>{
                groups[g].mesh.getMatrixAt(i, mm.matrix);
                mm.matrix.decompose(mm.position, mm.quaternion, mm.scale);
                v3.copy(mm.position).project(camera);
                const pxu = h / (2 * (camera.position.z - mm.position.z) * Math.tan(MathUtils.degToRad(15)));
                out.push({
                    mode: g,
                    idx: i,
                    x: (v3.x * 0.5 + 0.5) * w,
                    y: (-v3.y * 0.5 + 0.5) * h,
                    r: mm.scale.x * pxu
                });
            }));
        return out;
    };
    const warmed = [
        fat,
        beadMesh,
        capMesh,
        haloMesh
    ], wasVis = warmed.map((m)=>m.visible);
    warmed.forEach((m)=>m.visible = true);
    const compiling = renderer.compileAsync(scene, camera).catch(()=>{});
    warmed.forEach((m, i)=>m.visible = wasVis[i]);
    const nextFrame = ()=>new Promise((r)=>requestAnimationFrame(()=>r()));
    const warmEach = async ()=>{
        const meshes = [], mats = new Set();
        scene.traverse((m)=>{
            const mt = m.material;
            if (m.isMesh && mt && !mats.has(mt)) {
                mats.add(mt);
                meshes.push(m);
            }
        });
        const vis = new Map();
        scene.traverse((m)=>vis.set(m, m.visible));
        for (const one of meshes){
            scene.traverse((m)=>{
                if (m.isMesh) m.visible = m === one;
            });
            const im = one, n = im.isInstancedMesh ? im.count : -1;
            if (n === 0) im.count = 1;
            renderer.render(scene, camera);
            if (n === 0) im.count = 0;
            await nextFrame();
        }
        vis.forEach((v, m)=>m.visible = v);
    };
    const ready = compiling.then(()=>still ? undefined : warmEach()).catch(()=>{}).then(()=>{
        draw(0);
    });
    return {
        ready,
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
        adopt (st) {
            pq = story ? 0 : st.pq;
            if (st.share !== undefined) share = st.share;
            pqE = ease(pq);
            lastPq = -1;
            for (const k of Object.keys(level))if (typeof st.level[k] === 'number') level[k] = st.level[k];
            if (mode === 'ldl' && pq > 0.05) groups.ldl.ps.forEach((p)=>{
                if (p.stick === undefined) return;
                p.stick = 1;
                p.x = p.tx ?? p.x;
                const side = Math.sign(p.ty ?? 1);
                p.y = side * (Math.abs(p.ty ?? 1) - bulge(p.x, side, pqE, sites()));
            });
            if (still) draw(0);
        },
        points,
        kick () {
            boost = 1;
        },
        start () {
            if (still || running) return;
            running = true;
            last = 0;
            lastMs = 0;
            raf = requestAnimationFrame(loop);
        },
        stop () {
            running = false;
            cancelAnimationFrame(raf);
        },
        dispose () {
            this.stop();
            ro.disconnect();
            renderer.dispose();
        }
    };
}
