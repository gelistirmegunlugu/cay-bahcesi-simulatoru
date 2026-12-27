// Tüm dokular kodla üretilir: hazır görsel / telifli materyal yok.
import * as THREE from 'three';
import { rng, clamp, lerp, smooth } from './geo.js';

const N = 512;
function fbmTablo(seed, taban, oktav = 5) { // döşenebilir gürültü
  const out = new Float32Array(N * N); let amp = 1, top = 0, f = taban;
  for (let o = 0; o < oktav; o++, f *= 2, amp *= 0.5) {
    const r = rng(seed + o * 77), g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < N; y++) {
      const fy = y / N * f, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = (y0 % f) * f, b = ((y0 + 1) % f) * f;
      for (let x = 0; x < N; x++) {
        const fx = x / N * f, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), c = x0 % f, d = (x0 + 1) % f;
        out[y * N + x] += amp * lerp(lerp(g[a + c], g[a + d], sx), lerp(g[b + c], g[b + d], sx), sy);
      }
    }
    top += amp;
  }
  for (let i = 0; i < out.length; i++) out[i] /= top;
  return out;
}
const F1 = fbmTablo(11, 4), F2 = fbmTablo(29, 16), F3 = fbmTablo(53, 64, 3);
const oku = (T) => (u, v) => { // u,v: 0..1 (sarmalı), bilinear
  const x = (u - Math.floor(u)) * N, y = (v - Math.floor(v)) * N, x0 = x | 0, y0 = y | 0, tx = x - x0, ty = y - y0, x1 = (x0 + 1) % N, y1 = (y0 + 1) % N;
  const a = T[(y0 % N) * N + x0 % N], b = T[(y0 % N) * N + x1], c = T[y1 * N + x0 % N], d = T[y1 * N + x1];
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
};
export const n1 = oku(F1), n2 = oku(F2), n3 = oku(F3);
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// fn(u,v,o): o.h yükseklik, o.r,o.g,o.b (0..255 sRGB), o.p pürüz, o.m metal
export function doku(fn, { boy = 512, metre = 1, kuvvet = 2, metal = false } = {}) {
  const H = new Float32Array(boy * boy), alb = new Uint8ClampedArray(boy * boy * 4), rgh = new Uint8ClampedArray(boy * boy * 4), nor = new Uint8ClampedArray(boy * boy * 4);
  const o = { h: 0, r: 0, g: 0, b: 0, p: 0.8, m: 0 };
  for (let y = 0; y < boy; y++) for (let x = 0; x < boy; x++) {
    o.p = 0.8; o.m = 0; fn(x / boy, y / boy, o); const i = y * boy + x, k = i * 4;
    H[i] = o.h; alb[k] = o.r; alb[k + 1] = o.g; alb[k + 2] = o.b; alb[k + 3] = 255;
    rgh[k] = 255; rgh[k + 1] = o.p * 255; rgh[k + 2] = o.m * 255; rgh[k + 3] = 255;
  }
  const s = kuvvet * boy / 512;
  for (let y = 0; y < boy; y++) for (let x = 0; x < boy; x++) {
    const xm = (x + boy - 1) % boy, xp = (x + 1) % boy, ym = (y + boy - 1) % boy, yp = (y + 1) % boy, i = (y * boy + x) * 4;
    const dx = (H[y * boy + xm] - H[y * boy + xp]) * s, dy = (H[yp * boy + x] - H[ym * boy + x]) * s, L = 1 / Math.hypot(dx, dy, 1);
    nor[i] = (dx * L * 0.5 + 0.5) * 255; nor[i + 1] = (dy * L * 0.5 + 0.5) * 255; nor[i + 2] = (L * 0.5 + 0.5) * 255; nor[i + 3] = 255;
  }
  const mk = (d, srgb) => {
    const c = document.createElement('canvas'); c.width = c.height = boy; c.getContext('2d').putImageData(new ImageData(d, boy, boy), 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; t.repeat.setScalar(1 / metre);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const r = { map: mk(alb, true), normalMap: mk(nor), roughnessMap: mk(rgh) }; if (metal) r.metalnessMap = r.roughnessMap;
  return r;
}
const renk = (o, r, g, b, k = 1) => { o.r = r * k; o.g = g * k; o.b = b * k; };

// Kırmızı kilitli Türk parkesi (zikzak kenarlı taş)
export const parkeDoku = () => doku((u, v, o) => {
  const W = 1.8, L = 0.225, H = 0.1125, x = u * W, y = v * W;
  const tri = (t) => { t -= Math.floor(t); return t < 0.5 ? smooth(0.08, 0.34, t) : 1 - smooth(0.58, 0.84, t); };
  const yy = y + 0.026 * tri(x / L) , row = Math.floor(yy / H), fy = yy / H - row;
  const xx = x + (row & 1 ? L / 2 : 0), col = Math.floor(xx / L), fx = xx / L - col;
  const e = Math.min(Math.min(fx, 1 - fx) * L, Math.min(fy, 1 - fy) * H) , id = hash(((col % 8) + 8) % 8, ((row % 16) + 16) % 16);
  const derz = smooth(0.0015, 0.0055, e), n = n2(u * 2, v * 2), f = n3(u * 3, v * 3), buyuk = n1(u, v);
  o.h = derz * (0.85 + id * 0.12) + f * 0.10;
  const k = 0.80 + id * 0.3 + (n - 0.5) * 0.4 + (f - 0.5) * 0.35;
  const s = smooth(0.52, 0.75, buyuk) * 0.25; // yosun / kir
  const R = lerp(168, 120, s) * k, G = lerp(62, 74, s) * k, B = lerp(48, 50, s) * k;
  o.r = lerp(108 * (0.7 + f * 0.6), R, derz); o.g = lerp(92 * (0.7 + f * 0.6), G, derz); o.b = lerp(72 * (0.7 + f * 0.6), B, derz);
  o.p = lerp(0.98, 0.72 + f * 0.2, derz);
}, { boy: 1024, metre: 1.8, kuvvet: 3.2 });

// Patika: dökme mozaik (terrazzo) — gri harç içinde sık beyaz/krem mermer kırığı, seyrek siyah, kiremit ve hardal taş
// Taşlar ağırlıklı Voronoi hücreleridir; ızgara sarmalı olduğu için doku dikişsiz döşenir.
const kirikAg = (n, seed, agirlik) => {
  const r = rng(seed), [X, Y, W] = [0, 0, 0].map(() => new Float64Array(n * n)), [D, PX, PY] = [0, 0, 0].map(() => new Float64Array(25));
  for (let i = 0; i < n * n; i++) { X[i] = r(); Y[i] = r(); W[i] = r() ** 3 * agirlik; }
  const s = { id: 0, e: 0 }; // id: taş no, e: taş kenarına uzaklık (hücre birimi)
  return (u, v) => {
    const x = u * n, y = v * n, cx = Math.floor(x), cy = Math.floor(y); let k = 0, en = 1e9, b = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++, k++) {
      const q = ((cy + j + n) % n) * n + (cx + i + n) % n, px = cx + i + X[q], py = cy + j + Y[q], dx = px - x, dy = py - y, d = dx * dx + dy * dy - W[q];
      PX[k] = px; PY[k] = py; D[k] = d; if (d < en) { en = d; b = k; s.id = q; }
    }
    let e = 1e9; for (k = 0; k < 25; k++) if (k !== b && D[k] - en < 4) { const dx = PX[k] - PX[b], dy = PY[k] - PY[b], t = (D[k] - en) / (2 * Math.sqrt(dx * dx + dy * dy) + 1e-6); if (t < e) e = t; } // 4'ten uzak komşu kenarı etkilemez
    s.e = e; return s;
  };
};
const MERMER = [[233, 229, 219], [226, 217, 199], [214, 211, 205], [238, 235, 228], [219, 203, 178]], SIYAH = [50, 54, 53], KIREMIT = [164, 70, 48], HARDAL = [204, 152, 88];
export const mozaikDoku = () => {
  const iri = kirikAg(104, 61, 1.1), ince = kirikAg(250, 83, 0.6);
  return doku((u, v, o) => {
    const f = n3(u * 4, v * 4), m = n2(u * 2, v * 2), b = n1(u, v), kir = smooth(0.46, 0.68, b * 0.7 + m * 0.3);
    const uu = u + (f - 0.5) * 0.0034, vv = v + (n3(v * 4 + 0.3, u * 4) - 0.5) * 0.0034;
    let t = iri(uu, vv), id = t.id, e = t.e / 104, ufak = false;
    if (hash(id, 1) < 0.3) { t = ince(uu, vv); id = t.id + 20000; e = t.e / 250; ufak = true; } // iri taş düşmeyen yer: ince kırık dolgu
    const tas = ufak && hash(id, 1) < 0.25 ? 0 : smooth(0.0003, 0.0010, e - hash(id, 4) ** 2 * (ufak ? 0.0005 : 0.0014)), s = hash(id, 2), ton = hash(id, 3);
    const c = s < 0.02 ? SIYAH : s < 0.031 ? KIREMIT : s < 0.036 ? HARDAL : MERMER[Math.floor(ton * 5)];
    const k = 0.74 + hash(id, 5) * 0.2 + (f - 0.5) * 0.18 - kir * 0.06, h = 0.8 + (f - 0.5) * 0.5 + (m - 0.5) * 0.25;
    o.r = lerp(lerp(92, 118, kir) * h, c[0] * k, tas); o.g = lerp(lerp(89, 99, kir) * h, c[1] * k * (1 - kir * 0.05), tas); o.b = lerp(lerp(87, 82, kir) * h, c[2] * k * (1 - kir * 0.12), tas);
    o.h = tas * 0.22 + f * 0.05; o.p = lerp(0.8, 0.44 + ton * 0.1, tas) + kir * 0.1; // silinmiş taş hafif parlar, harç mat kalır
  }, { boy: 1536, metre: 1.6, kuvvet: 1.1 });
};

export const ahsapDoku = (r, g, b, { tahta = 6, derz = true, metre = 1.2, eski = 0.5, vernik = 0.62 } = {}) => doku((u, v, o) => {
  const y = v * tahta, i = Math.floor(y), f = y - i, id = hash(i, 5);
  const uu = u + id * 0.77, damar = n2(uu * 0.5, v * 3 + id) , ince = n3(uu * 0.25, v * 6 + id);
  const dalga = Math.sin((v * tahta * 7 + n1(uu, v * 1 + id) * 9) * 3.1) * 0.5 + 0.5;
  const e = Math.min(f, 1 - f), d = derz ? smooth(0.012, 0.05, e) : 1;
  const bx = (uu * 2) % 1 - 0.5, by = f - 0.5 - (id - 0.5) * 0.4, bu = Math.hypot(bx * 6, by) , budak = id > 0.45 ? 1 - smooth(0.05, 0.13, bu) : 0;
  o.h = d * 0.8 + ince * 0.12 + dalga * 0.05 - budak * 0.06;
  const k = (0.72 + id * 0.28 + (damar - 0.5) * 0.5 * eski + (ince - 0.5) * 0.55 + (dalga - 0.5) * 0.16) * (0.35 + d * 0.65) * (1 - budak * 0.55);
  renk(o, r, g, b, k); o.p = vernik + (1 - k) * 0.25;
}, { boy: 1024, metre, kuvvet: 2.4 });

export const cimZemin = () => doku((u, v, o) => {
  const a = n1(u, v), b = n2(u * 2, v * 2), c = n3(u * 4, v * 4); o.h = c * 0.8 + b * 0.4;
  const t = smooth(0.5, 0.72, a * 0.6 + b * 0.4); const k = 0.55 + c * 0.75;
  o.r = lerp(74, 128, t) * k; o.g = lerp(98, 112, t) * k; o.b = lerp(38, 62, t) * k; o.p = 0.95;
}, { boy: 1024, metre: 7, kuvvet: 3 });

export const asfaltDoku = () => doku((u, v, o) => {
  const a = n1(u, v), c = n3(u * 4, v * 4), d = n3(v * 5, u * 5); o.h = c * 0.6 + d * 0.5;
  const catlak = smooth(0.0, 0.012, Math.abs(n1(u * 1, v * 1 + 0.37) - 0.5)); const k = (0.65 + c * 0.45 + (a - 0.5) * 0.5) * (0.6 + catlak * 0.4);
  renk(o, 92, 90, 88, k); o.p = 0.85 + c * 0.12;
}, { boy: 1024, metre: 4, kuvvet: 2.6 });

export const cakilToprak = () => doku((u, v, o) => {
  const a = n1(u, v), b = n2(u * 2, v * 2), c = n3(u * 4, v * 4); o.h = c * 0.7 + b * 0.5; const k = 0.6 + c * 0.5 + (a - 0.5) * 0.5; renk(o, 156, 132, 98, k); o.p = 0.95;
}, { metre: 3, kuvvet: 3 });

export const kabukDoku = () => doku((u, v, o) => {
  const w = n2(u * 2, v) * 0.35, x = (u * 7 + w * 2.2), y = (v * 5 + hash(Math.floor(x)) * 3 + w), fx = x - Math.floor(x), fy = y - Math.floor(y);
  const e = Math.min(Math.min(fx, 1 - fx) * 1.1, Math.min(fy, 1 - fy) * 1.6) + (n2(u * 4, v * 3) - 0.5) * 0.22, d = smooth(0.02, 0.24, e), c = n3(u * 3, v * 3);
  o.h = d + c * 0.3; const k = 0.42 + d * 0.5 + (c - 0.5) * 0.5; o.r = 134 * k; o.g = lerp(76, 92, d) * k; o.b = lerp(50, 68, d) * k; o.p = 0.95;
}, { metre: 1.4, kuvvet: 6 });

// Pist zemini: perçinli parlak sac levhalar
export const sacZemin = () => doku((u, v, o) => {
  const n = 2, x = u * n, y = v * n, cx = Math.floor(x), cy = Math.floor(y), fx = x - cx, fy = y - cy, e = Math.min(fx, 1 - fx, fy, 1 - fy);
  const d = smooth(0.0015, 0.006, e), id = hash(cx + 1, cy + 7), c = n3(u * 4, v * 4), b = n1(u, v), m = n2(u * 2, v * 2);
  let per = 0; for (const [a, q] of [[fx, fy], [fy, fx]]) { const t = (a * 6) % 1 - 0.5, s = Math.min(q, 1 - q) * 6 - 0.16; per = Math.max(per, 1 - smooth(0.05, 0.09, Math.hypot(t, s))); }
  let ciz = 0; for (let i = 0; i < 5; i++) { const a = hash(i, 3) * 3.1, q = (u * Math.cos(a) + v * Math.sin(a)) * 3 + n1(u, v) * 0.8 + hash(i); ciz = Math.max(ciz, 1 - smooth(0.0, 0.004, Math.abs((q % 1) - 0.5))); }
  o.h = d * 0.5 + m * 0.10 + per * 0.18; const k = 0.75 + id * 0.18 + (m - 0.5) * 0.3 + ciz * 0.22 - (1 - d) * 0.45 + per * 0.1;
  renk(o, 112, 116, 122, k); o.p = clamp(0.26 + b * 0.22 + (c - 0.5) * 0.12 + (1 - d) * 0.4 + per * 0.1); o.m = 0.86;
}, { boy: 1024, metre: 4, kuvvet: 1.6, metal: true });

// Baklava desenli sac (yükseltili çerçeve)
export const baklavaSac = () => doku((u, v, o) => {
  const n = 10, x = u * n, y = v * n; let h = 0;
  for (const [ox, oy, a] of [[0, 0, 0.785], [0.5, 0.5, -0.785]]) { const fx = ((x + ox) % 1) - 0.5, fy = ((y + oy) % 1) - 0.5, p = fx * Math.cos(a) + fy * Math.sin(a), q = -fx * Math.sin(a) + fy * Math.cos(a); h = Math.max(h, 1 - smooth(0.7, 1, Math.hypot(p / 0.36, q / 0.1))); }
  const c = n3(u * 3, v * 3), b = n1(u, v), pas = smooth(0.58, 0.72, b * 0.7 + c * 0.3) * (1 - h * 0.7);
  o.h = h * 0.7 + c * 0.06; const k = 0.72 + h * 0.32 + (c - 0.5) * 0.3; o.r = lerp(150, 126, pas) * k; o.g = lerp(152, 84, pas) * k; o.b = lerp(156, 56, pas) * k; o.p = lerp(0.42, 0.9, pas) - h * 0.12; o.m = lerp(0.9, 0.15, pas);
}, { boy: 512, metre: 0.7, kuvvet: 2.4, metal: true });

export const dovmeBakir = () => doku((u, v, o) => {
  const n = 14; let m1 = 9; const x = u * n, y = v * n, X = Math.floor(x), Y = Math.floor(y);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = ((X + i) % n + n) % n, b = ((Y + j) % n + n) % n, dx = X + i + hash(a, b) - x, dy = Y + j + hash(b + 31, a) - y; m1 = Math.min(m1, dx * dx + dy * dy); }
  const b = n1(u, v), c = n3(u * 2, v * 2), is = smooth(0.5, 0.8, b); o.h = m1 * 0.5; const k = 0.85 + (c - 0.5) * 0.2 - is * 0.3;
  o.r = 226 * k; o.g = lerp(136, 104, is) * k; o.b = lerp(92, 60, is) * k; o.p = 0.24 + is * 0.22 + c * 0.06; o.m = 1;
}, { boy: 512, metre: 1, kuvvet: 1.4, metal: true });

export const brandaDoku = (r, g, b) => doku((u, v, o) => {
  const c = Math.sin(u * 512 * 0.8) * Math.sin(v * 512 * 0.8), a = n1(u, v), m = n2(u, v * 2), t = n3(u, v); o.h = c * 0.04 + a * 1.6 + m * 0.4;
  renk(o, r, g, b, 0.82 + a * 0.22 + (t - 0.5) * 0.18 + c * 0.03); o.p = 0.78;
}, { metre: 2.4, kuvvet: 3 });

export const pvcDoku = () => doku((u, v, o) => { const a = n1(u, v), b = n2(u, v); o.h = a * 2 + b * 0.5; renk(o, 255, 255, 255, 0.86 + b * 0.16); o.p = 0.36 + b * 0.2; }, { metre: 2, kuvvet: 3 });
export const kiremit = () => doku((u, v, o) => {
  const x = u * 6, y = v * 4, r = Math.floor(y), fx = x - Math.floor(x), fy = y - r, id = hash(Math.floor(x), r), c = n3(u * 3, v * 3), m = n1(u, v);
  o.h = Math.sin(fx * Math.PI) * 1.3 + (1 - fy) * 0.8 + c * 0.1; const k = (0.62 + id * 0.3 + (c - 0.5) * 0.35) * (0.55 + 0.45 * smooth(0, 0.18, fy)) * (0.7 + 0.3 * Math.sin(fx * Math.PI)); const y2 = smooth(0.55, 0.75, m) * 0.5;
  o.r = lerp(192, 130, y2) * k; o.g = lerp(92, 104, y2) * k; o.b = lerp(62, 66, y2) * k; o.p = 0.88;
}, { metre: 1.4, kuvvet: 4 });
export const betonDoku = () => doku((u, v, o) => { const a = n1(u, v), b = n2(u * 2, v * 2), c = n3(u * 4, v * 4); o.h = c * 0.4 + b * 0.4; renk(o, 176, 172, 162, 0.72 + (a - 0.5) * 0.5 + c * 0.35); o.p = 0.9; }, { metre: 2, kuvvet: 2 });

export function tuval(w, h, ciz, { srgb = true, tekrar = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// Çam ibresi dalı (alfa)
export const ibreDoku = () => tuval(512, 512, (g, w, h) => {
  const r = rng(5); g.clearRect(0, 0, w, h); g.lineCap = 'round';
  const dal = (x, y, a, L, k) => {
    const ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L; g.strokeStyle = '#4a3626'; g.lineWidth = 5 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
    const n = Math.floor(L / 2.6);
    for (let i = 0; i < n; i++) { const t = i / n, px = lerp(x, ex, t), py = lerp(y, ey, t); for (const s of [-1, 1]) {
      const aa = a + s * r.r(0.35, 1.0), l = r.r(34, 62) * k * (1 - t * 0.25), v = r(); g.strokeStyle = `rgb(${34 + v * 56},${66 + v * 72},${30 + v * 34})`; g.lineWidth = r.r(1.5, 2.8); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(aa) * l * 0.5, py + Math.sin(aa) * l * 0.5, px + Math.cos(aa - s * 0.22) * l, py + Math.sin(aa - s * 0.22) * l); g.stroke(); } }
  };
  dal(256, 500, -Math.PI / 2, 420, 1.15);
  for (let i = 0; i < 6; i++) { const y = 440 - i * 58, s = i & 1 ? 1 : -1; dal(256, y, -Math.PI / 2 + s * r.r(0.65, 0.9), 190 - i * 14, 0.9); dal(256, y - 24, -Math.PI / 2 - s * r.r(0.65, 0.9), 170 - i * 14, 0.9); }
});
export const yaprakDoku = () => tuval(256, 256, (g, w) => {
  const r = rng(8); for (let i = 0; i < 90; i++) { const x = w / 2 + (r() + r() - 1) * 115, y = w / 2 + (r() + r() - 1) * 115, v = r(); g.fillStyle = `rgb(${60 + v * 60},${96 + v * 64},${34 + v * 30})`; g.save(); g.translate(x, y); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, 13, 7, 0, 0, 6.3); g.fill(); g.restore(); }
});
export const telOrgu = () => tuval(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#c8ccd0'; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, w); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, { tekrar: true });
export const potikare = (c1 = '#c62828', c2 = '#f6efe2') => tuval(256, 256, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = c2; g.fillRect(i * 32, j * 32, 32, 32); g.globalAlpha = (i % 2 + j % 2) / 2; g.fillStyle = c1; g.fillRect(i * 32, j * 32, 32, 32); g.globalAlpha = 1; } }, { tekrar: true });

export function tabela(w, h, metin, { zemin = '#7a1f1f', yazi = '#ffe9b0', font = 'Lobster', boy = 0.6, cerceve = '#e0b050', alt, golge = true } = {}) {
  return tuval(w, h, (g) => {
    g.fillStyle = zemin; g.fillRect(0, 0, w, h);
    const r = rng(metin.length * 7); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() > 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.07})`; g.fillRect(r() * w, r() * h, r.r(1, 90), r.r(1, 3)); }
    if (cerceve) { g.strokeStyle = cerceve; g.lineWidth = h * 0.045; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; let px = h * boy; g.font = `${px}px ${font}`; const mw = w * 0.88, tw = g.measureText(metin).width; if (tw > mw) { px *= mw / tw; g.font = `${px}px ${font}`; }
    const y = alt ? h * 0.4 : h * 0.52; if (golge) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(metin, w / 2 + px * 0.045, y + px * 0.055); } g.fillStyle = yazi; g.fillText(metin, w / 2, y);
    if (alt) { g.font = `600 ${h * 0.17}px Rubik`; g.fillText(alt, w / 2, h * 0.79); }
  });
}

export const kaldirimDoku = () => doku((u, v, o) => { const n = 4, x = u * n, y = v * n, cx = Math.floor(x), cy = Math.floor(y), e = Math.min(x - cx, 1 - x + cx, y - cy, 1 - y + cy), d = smooth(0.004, 0.014, e), id = hash(cx + 5, cy + 2), c = n3(u * 4, v * 4), a = n1(u, v), m = n2(u * 2, v * 2); o.h = d * 0.5 + c * 0.12; const k = (0.82 + id * 0.12 + (a - 0.5) * 0.35 + (c - 0.5) * 0.3 + (m - 0.5) * 0.2) * (0.6 + d * 0.4); renk(o, 172, 168, 160, k); o.p = 0.86; }, { boy: 1024, metre: 2.4, kuvvet: 2.2 });
export const sivaDoku = () => doku((u, v, o) => { const a = n1(u, v), b = n2(u * 2, v), c = n3(u * 4, v * 4), ak = smooth(0.5, 0.75, n2(u * 3, v * 0.25 + 0.2)) * 0.3; o.h = c * 0.35 + b * 0.25; renk(o, 170, 164, 152, 0.8 + (a - 0.5) * 0.45 + (c - 0.5) * 0.18 - ak); o.p = 0.93; }, { metre: 4, kuvvet: 1.8 });
export const kabartmaDoku = () => doku((u, v, o) => { const fx = (u * 8) % 1 - 0.5, fy = (v * 8) % 1 - 0.5, t = 1 - smooth(0.24, 0.32, Math.hypot(fx, fy)), c = n3(u * 3, v * 3); o.h = t; renk(o, 196, 172, 112, 0.72 + t * 0.14 + (c - 0.5) * 0.4); o.p = 0.85; }, { boy: 256, metre: 0.42, kuvvet: 1.6 });
