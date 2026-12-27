// Fotoğraflardaki masa, sandalye ve çay servisi
import * as THREE from 'three';
import { Takim, rng, kutu, kalas, silindir, loft, boya, lerp, smooth, yuvarlak, torna, boru, birlestir } from '../core/geo.js';
import { Ornekler } from '../core/ornek.js';
import { M, camYap } from '../core/malzeme.js';
import { tuval } from '../core/dokular.js';
import * as Y from './layout.js';

const YESIL = 0x27543d, yuvarlakK = yuvarlak, silindirK = silindir, tornaK = torna;
// --- ince belli bardak
const DIS = [[0, 0], [0.0195, 0], [0.0255, 0.0025], [0.0298, 0.011], [0.0308, 0.02], [0.0295, 0.031], [0.0262, 0.044], [0.0238, 0.054], [0.0236, 0.06], [0.0252, 0.068], [0.029, 0.078], [0.0335, 0.087]];
export const bardakGeo = (n = 28) => torna([...DIS, [0.0342, 0.0882], [0.0334, 0.0888], [0.0324, 0.0875], ...DIS.slice(3).reverse().slice(1).map(([r, y]) => [r - 0.0013, y]), [0.024, 0.0062], [0, 0.0055]], n);
export const cayGeo = (d = 1, n = 26) => { const ust = lerp(0.012, 0.0745, d), p = [[0, 0.0062], [0.0238, 0.0066]]; const ic = DIS.slice(3).map(([r, y]) => [r - 0.0016, y]); let son = 0.028; for (const [i, [r, y]] of ic.entries()) { if (y < ust) { p.push([r, y]); son = r; } else { const o = ic[Math.max(0, i - 1)]; son = lerp(o[0], r, (ust - o[1]) / (y - o[1] || 1)); break; } } p.push([son, ust], [0, ust]); return torna(p, n); };
export const cayYuzey = (d = 1, n = 28) => new THREE.RingGeometry(0.0243, 0.0262, n).rotateX(-Math.PI / 2).translate(0, lerp(0.012, 0.0745, d) + 0.0003, 0);
// dilimli porselen tabak: kırmızı yaprak + altın süsleme
export function tabakGeo(n = 96) {
  const kes = [[0.004, 0.0045], [0.022, 0.0035], [0.027, 0.0042], [0.034, 0.0072], [0.043, 0.0112], [0.052, 0.0148], [0.0565, 0.0165], [0.0568, 0.0152], [0.05, 0.0118], [0.036, 0.0045], [0.028, 0.0], [0.004, 0.0]], uv = [], rows = kes.map(([r, y], k) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 6.28319, w = smooth(0.027, 0.055, r), d = Math.abs(Math.cos(a * 8)) ** 0.6, R = r * (1 + w * (d - 0.6) * 0.055), q = k > 6 ? 0.02 : r / 0.0575; uv.push(0.5 + Math.cos(a) * q * 0.49, 0.5 + Math.sin(a) * q * 0.49); return [Math.cos(a) * R, y + w * (d - 0.5) * 0.0016, Math.sin(a) * R]; }));
  const g = loft(rows, {}); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (g.attributes.normal.getY(n * 3) < 0) { const x = g.index.array; for (let q = 0; q < x.length; q += 3) [x[q], x[q + 1]] = [x[q + 1], x[q]]; g.computeVertexNormals(); } return g;
}
const tabakDoku = () => tuval(1024, 1024, (g) => {
  g.fillStyle = '#fbf9f6'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
  for (let i = 0; i < 16; i++) { g.save(); g.rotate(i / 16 * Math.PI * 2 + Math.PI / 16); const gr = g.createLinearGradient(250, 0, 500, 0); gr.addColorStop(0, 'rgba(120,125,150,0)'); gr.addColorStop(1, 'rgba(120,125,150,.16)'); g.fillStyle = gr; g.fillRect(250, -5, 250, 10); g.restore(); }
  for (let i = 0; i < 8; i++) {
    g.save(); g.rotate(i / 8 * Math.PI * 2); g.fillStyle = '#c4152a'; g.beginPath(); g.moveTo(300, -16); g.quadraticCurveTo(350, -56, 432, -52); g.quadraticCurveTo(462, -30, 462, 0); g.quadraticCurveTo(462, 30, 432, 52); g.quadraticCurveTo(350, 56, 300, 16); g.quadraticCurveTo(292, 0, 300, -16); g.fill(); g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.ellipse(395, -20, 45, 10, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.rotate((i + 0.5) / 8 * Math.PI * 2); g.strokeStyle = '#b8892f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(330, 0); g.lineTo(446, 0); for (const s of [-1, 1]) for (const [x, r] of [[352, 13], [385, 19], [418, 15]]) { g.moveTo(x, 0); g.bezierCurveTo(x + 10, s * r, x + 30, s * r * 1.6, x + 14, s * r * 2.0); g.moveTo(x + 14, s * r * 2); g.arc(x + 9, s * r * 1.75, 5, 0, 6.3); } g.stroke(); g.restore();
  }
  g.strokeStyle = 'rgba(184,137,47,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 499, 0, 7); g.stroke();
});
export const kasikGeo = (n = 12) => { const g = birlestir([loft([[0, 0.0022], [0.02, 0.0017], [0.06, 0.0014], [0.085, 0.0022], [0.103, 0.0042], [0.11, 0.0036], [0.114, 0.001]].map(([y, w]) => [[-w, y, 0], [0, y, 0.0009], [w, y, 0], [0, y, -0.0009]]), { kapali: true, bas: true, son: true }), new THREE.SphereGeometry(0.009, n, n > 8 ? 8 : 4).scale(0.82, 1.4, 0.28).translate(0, -0.008, 0)]); return g; };
// kristal şekerlik + küp şekerler
export function sekerlik(e, x, y, z, r, kaba) {
  const n = kaba ? 20 : 80, kes = [[0.034, 0], [0.042, 0.002], [0.046, 0.014], [0.053, 0.036], [0.061, 0.055], [0.0595, 0.056], [0.051, 0.036], [0.043, 0.014], [0.03, 0.008], [0.001, 0.007]], rows = kes.map(([q, h], k) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28319, d = Math.abs(Math.cos(a * 10)), R = q * (1 + (k > 0 && k < 6 ? 0.05 : 0.015) * d); return [Math.cos(a) * R, h + (k === 4 || k === 5 ? 0.004 * d : 0), Math.sin(a) * R]; }));
  e('kristal', loft(rows, { kapali: true, ters: true }), [x, y, z]); for (let i = 0; i < 30; i++) { const a = r() * 6.28, k = Math.floor(i / 10), q = Math.sqrt(r()) * (0.026 + k * 0.008); e('seker', kaba ? kutu(0.015, 0.0125, 0.0125) : yuvarlak(0.015, 0.0125, 0.0125, 0.0016, 1), [x + Math.cos(a) * q, y + 0.017 + k * 0.012 + r() * 0.004, z + Math.sin(a) * q], [r.r(-0.5, 0.5), r() * 3, r.r(-0.5, 0.5)]); }
}
let hazir = false;
export function servisMalzeme() {
  if (hazir) return; hazir = true;
  M.tabak = new THREE.MeshPhysicalMaterial({ map: tabakDoku(), vertexColors: true, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide, name: 'tabak' });
  M.kristal = new THREE.MeshPhysicalMaterial({ color: 0xf4faff, vertexColors: true, roughness: 0.02, transparent: true, opacity: 0.32, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false, name: 'kristal' }); M.kristal.userData.golgesiz = true; camYap(M.kristal, 0.1, 0.75);
  M.seker = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.65, metalness: 0, name: 'seker' }); M.seker.userData.toplu = M.toplu;
  const nm = tuval(256, 256, (g) => { const d = g.createImageData(256, 256), r = rng(2); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 128 + (r() - 0.5) * 30; d.data[i + 1] = 128 + (r() - 0.5) * 30; d.data[i + 2] = 250; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, { srgb: false, tekrar: true });
  M.yesilPlastik = new THREE.MeshStandardMaterial({ color: YESIL, vertexColors: true, roughness: 0.42, normalMap: nm, normalScale: new THREE.Vector2(0.06, 0.06), side: THREE.DoubleSide, name: 'yesilPlastik' });
  M.cay.color.set(0x620603); M.cay.emissive.set(0x8a0c00); M.cay.emissiveIntensity = 0.3;
  M.cayKenar = new THREE.MeshStandardMaterial({ color: 0xd8841a, emissive: 0x9a4a00, emissiveIntensity: 0.4, transparent: true, opacity: 0.6, roughness: 0.05, name: 'cayKenar', vertexColors: true }); M.cayKenar.userData.golgesiz = true;
}
// bir çay servisi; dolu: 0..1
export function cayServis(e, x, y, z, dolu, r, tabakli = true, kaba) {
  const a = r() * 6.28, n = kaba ? 12 : undefined; let b = y; if (tabakli) { e('tabak', tabakGeo(kaba ? 32 : 96), [x, y, z], [0, a, 0]); b = y + 0.0048; }
  e('cam', bardakGeo(n), [x, b, z]); if (dolu > 0) { e('cay', cayGeo(dolu, n), [x, b, z]); if (dolu > 0.8) e('cayKenar', cayYuzey(dolu, n), [x, b, z]); }
  if (tabakli) e('krom', kasikGeo(kaba ? 6 : 12), [x + Math.cos(a) * 0.008, b + 0.0255, z - Math.sin(a) * 0.008], [0, a, -0.27]);
}
export function sandalyeKur(kaba) { // ön = +z, oturma yüksekliği 0.44; kaba: uzaktan görülen sade hali
  const T = new Takim(), sv = kaba ? 4 : 12, kn = kaba ? 6 : 16, kk = kaba ? 5 : 14, kj = kaba ? 6 : 14, e = (g, ...a) => T.ekle(M.yesilPlastik, g, ...a);
  // oturak: hafif çukur, önü kavisli etekli
  const xs = kaba ? 5 : 14, plan = (u, v) => { const w = lerp(0.215, 0.24, v), z = lerp(-0.2, 0.215 + 0.035 * (1 - u * u), v); return [u * w, z]; }, st = []; for (let i = 0; i <= sv; i++) { const v = i / sv; st.push(Array.from({ length: xs + 1 }, (_, j) => { const u = j / xs * 2 - 1, [x, z] = plan(u, v); return [x, 0.445 - 0.014 * (1 - u * u) * Math.sin(v * 2.6) - 0.012 * smooth(0.86, 1, v), z]; })); } e(loft(st, {}));
  const et = (f, h0, h1) => { const a = []; for (let k = 0; k <= 4; k++) a.push(f.map(([x, y, z]) => [x * (k === 0 ? 0.985 : 1.01), k === 0 ? y : y - lerp(h0, h1, (k - 1) / 3), z + (k ? 0.004 : 0)])); e(loft(a, {})); }; et(st.at(-1), 0.008, 0.068); et(st.map(r => r[0]), 0.004, 0.05); et(st.map(r => r.at(-1)), 0.004, 0.05); et(st[0], 0.0, 0.04);
  // kesitli bacak / dikme: yuvarlatılmış L profil
  const dik = (pts, w, d) => loft(pts.map(([x, y, z, k = 1]) => Array.from({ length: kn }, (_, i) => { const a = (i + (kaba ? 0.5 : 0)) / kn * 6.283, c = Math.cos(a), s = Math.sin(a); return [x + Math.sign(c) * Math.abs(c) ** 0.45 * w * k / 2, y, z + Math.sign(s) * Math.abs(s) ** 0.45 * d * k / 2]; })), { kapali: true, bas: true, son: true, ters: pts[0][1] < pts.at(-1)[1] });
  for (const s of [-1, 1]) {
    // ön bacak: yerden kolçağa kadar tek parça, üstte öne kıvrılır
    e(dik([[s * 0.262, 0, 0.235, 0.86], [s * 0.258, 0.2, 0.222, 0.95], [s * 0.255, 0.4, 0.208, 1.05], [s * 0.256, 0.46, 0.203, 1.02], [s * 0.262, 0.54, 0.2, 0.92], [s * 0.268, 0.61, 0.207, 0.95], [s * 0.272, 0.652, 0.222, 1.15]], 0.05, 0.056));
    // arka bacak + sırt dikmesi: geriye yatık S kavis
    e(dik([[s * 0.232, 0, -0.29, 0.86], [s * 0.23, 0.2, -0.25, 0.95], [s * 0.226, 0.42, -0.212, 1.05], [s * 0.224, 0.55, -0.222, 1], [s * 0.224, 0.7, -0.252, 0.95], [s * 0.23, 0.84, -0.295, 0.92], [s * 0.243, 0.925, -0.335, 0.95]], 0.05, 0.044));
    // kolçak: geniş, yassı, kavisli
    const k = []; for (let i = 0; i <= kk; i++) { const t = i / kk, z = lerp(-0.245, 0.262, t), x = s * (0.236 + 0.05 * Math.sin(Math.min(1, t * 1.15) * 1.9)), y = 0.655 + 0.022 * Math.sin(t * 2.6) - 0.02 * smooth(0.85, 1, t), w = lerp(0.022, 0.031, smooth(0, 0.6, t)); k.push(Array.from({ length: kj }, (_, j) => { const a = j / kj * 6.283, c = Math.cos(a), q = Math.sin(a); return [x + Math.sign(c) * Math.abs(c) ** 0.6 * w, y + Math.sign(q) * Math.abs(q) ** 0.6 * 0.0115, z]; })); } e(loft(k, { kapali: true, bas: true, son: true }));
  }
  const zy = (y) => y < 0.55 ? lerp(-0.212, -0.222, (y - 0.42) / 0.13) : y < 0.7 ? lerp(-0.222, -0.252, (y - 0.55) / 0.15) : y < 0.84 ? lerp(-0.252, -0.295, (y - 0.7) / 0.14) : lerp(-0.295, -0.335, (y - 0.84) / 0.085);
  const lev = (x0, x1, y0f, y1f, kal, bomb = 0.03, n = 14, m = 6) => { if (kaba) { n = n > 9 ? 5 : 1; m = m > 9 ? 4 : 2; } const f = (u, v, on) => { const x = lerp(x0, x1, u), y = lerp(y0f(x), y1f(x), v), b = -bomb * (1 - (x / 0.23) ** 2); return [x, y, zy(y) + b + on * kal / 2]; }, a = []; for (const [v, o] of [...Array.from({ length: m + 1 }, (_, i) => [i / m, 1]), ...Array.from({ length: m + 1 }, (_, i) => [1 - i / m, -1])]) a.push(Array.from({ length: n + 1 }, (_, j) => f(j / n, v, o))); a.push(a[0]); e(loft(a, {})); for (const u of [0, 1]) { const y = []; for (let i = 0; i <= m; i++) y.push([f(u, i / m, 1), f(u, i / m, -1)]); e(loft(y, {})); } };
  const us = (x) => 0.945 - 0.35 * x * x; lev(-0.235, 0.235, (x) => us(x) - 0.066, us, 0.024); lev(-0.222, 0.222, () => 0.515, (x) => 0.572 + 0.1 * x * x, 0.022);
  for (let i = 0; i < 6; i++) { const x = -0.158 + i * 0.0632; lev(x - 0.0165, x + 0.0165, () => 0.565, (q) => us(q) - 0.06, 0.014, 0.03, 2, 10); }
  return T;
}
export function masaKur(kaba) { // uzun kenar z ekseninde 1.4 x 0.8, yükseklik 0.735
  const yuvarlak = kaba ? (w, h, d) => kutu(w, h, d) : yuvarlakK, silindir = (a, b, h, n) => silindirK(a, b, h, kaba ? 8 : n), torna = (p, n) => tornaK(p, kaba ? 8 : n), fn = kaba ? 8 : 24, fj = kaba ? 6 : 14;
  const T = new Takim(), e = (m, ...a) => T.ekle(M[m], ...a), L = 1.42, W = 0.82, H = 0.735, k = 0.105, y = H;
  // yeşil çerçeve (gönyeli, kenarı aşağı dönen)
  const dis = (o, h) => [[-W / 2 + o, h, -L / 2 + o], [W / 2 - o, h, -L / 2 + o], [W / 2 - o, h, L / 2 - o], [-W / 2 + o, h, L / 2 - o]];
  const halkalar = [dis(0.02, y - 0.06), dis(0.0, y - 0.058), dis(0.0, y - 0.006), dis(0.002, y - 0.002), dis(0.006, y), dis(k, y), dis(k, y - 0.004)];
  for (let i = 0; i < 4; i++) { const g = loft(halkalar.map(h => [h[i], h[(i + 1) % 4]]), {}); e('yesilPlastik', g.toNonIndexed ? (() => { const q = g.toNonIndexed(); q.computeVertexNormals(); return q; })() : g); }
  e('yesilPlastik', kutu(W - 0.05, 0.02, L - 0.05), [0, y - 0.022, 0]);
  // ahşap desenli iç: 8 lata x 2 + orta enine lata + şemsiye deliği
  const iw = W - 2 * k, il = L - 2 * k, n = 8, d = 0.064; e('mat', kutu(iw, 0.006, il), [0, y - 0.008, 0], undefined, 1, 0x3a2814);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const g = kalas(iw / n - 0.0035, 0.006, (il - d) / 2 - 0.003), uv = g.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) + i * 0.37 + s, uv.getY(q) + i * 0.17); const t = 0.92 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 0.045; e('kereste', g, [-iw / 2 + (i + 0.5) * iw / n, y - 0.004, s * (il + d) / 4], undefined, 1, new THREE.Color(1.28 * t, 1.12 * t, 0.86 * t)); }
  e('kereste', kalas(iw - 0.002, 0.0062, d), [0, y - 0.004, 0], undefined, 1, new THREE.Color(1.36, 1.2, 0.92)); e('yesilPlastik', silindir(0.028, 0.028, 0.007, 28), [0, y - 0.0036, 0]); e('mat', silindir(0.022, 0.022, 0.0074, 24), [0, y - 0.0036, 0], undefined, 1, 0x07100b);
  // ayaklar: çift yivli kolon + yay ayak + tapalar
  for (const s of [-1, 1]) { const z = s * 0.5; for (const x of [-0.062, 0.062]) { e('yesilPlastik', yuvarlak(0.05, 0.52, 0.062, 0.018, 3), [x, 0.43, z]); e('yesilPlastik', silindir(0.012, 0.012, 0.5, 10), [x * 0.36, 0.43, z + s * 0.012]); } e('yesilPlastik', yuvarlak(0.13, 0.5, 0.022, 0.008, 2), [0, 0.43, z - s * 0.012]); e('yesilPlastik', yuvarlak(0.6, 0.035, 0.085, 0.014, 3), [0, 0.683, z]);
    const f = []; for (let i = 0; i <= fn; i++) { const u = i / fn * 2 - 1, a = Math.abs(u), x = u * 0.34, yy = lerp(0.215, 0.066, a ** 1.45), h = lerp(0.075, 0.034, a), w = lerp(0.036, 0.029, a); f.push(Array.from({ length: fj }, (_, j) => { const q = j / fj * 6.283, c = Math.cos(q), m = Math.sin(q); return [x, yy + Math.sign(m) * Math.abs(m) ** 0.6 * h, z + Math.sign(c) * Math.abs(c) ** 0.6 * w]; })); } e('yesilPlastik', loft(f, { kapali: true, bas: true, son: true, ters: true })); for (const x of [-0.325, 0.325]) e('yesilPlastik', torna([[0, 0], [0.026, 0], [0.028, 0.012], [0.028, 0.03], [0.025, 0.033], [0.03, 0.037], [0.031, 0.085], [0, 0.09]], 20), [x, 0, z]);
    for (const q of [0.33, 0.41]) e('yesilPlastik', silindir(0.019, 0.019, 0.05, 16), [0, q, z + s * 0.045], [1.57, 0, 0]); }
  // boyuna levha kiriş
  e('yesilPlastik', yuvarlak(0.03, 0.155, 0.98, 0.012, 3), [0, 0.385, 0]); e('yesilPlastik', yuvarlak(0.046, 0.022, 0.98, 0.01, 2), [0, 0.463, 0]); e('mat', silindir(0.017, 0.017, 0.003, 18), [0, 0.4755, 0], undefined, 1, 0x07100b);
  return T;
}
export const MASA_Y = 0.735;
export const yerlestirM = (x, y, z, ry) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));
export function masalarKur(sahne, carp) {
  servisMalzeme(); const r = rng(17), ms = [], ss = [], ks = [], out = [];
  Y.MASALAR.forEach((m, i) => { ms.push(yerlestirM(m.x, 0, m.z, 0)); const kol = []; for (const [a, b] of [[-1, -0.36], [1, -0.36], [-1, 0.36], [1, 0.36]]) { const x = m.x + a * 0.76, z = m.z + b + r.r(-0.03, 0.03), ry = -a * Math.PI / 2 + r.r(-0.09, 0.09); ss.push(yerlestirM(x, 0, z, ry)); kol.push({ x: x + a * -0.0, z, ry }); }
    ks.push(yerlestirM(m.x + 0.02, MASA_Y, m.z + 0.13, r() * 6.28)); for (let k = 0; k < 179; k++) r(); // rastgelelik sırası korunur: sandalyelerin duruşu değişmesin
    carp.push({ x0: m.x - 1.0, x1: m.x + 1.0, z0: m.z - 0.78, z1: m.z + 0.78 }); out.push({ i, x: m.x, z: m.z, yol: m.yol, koltuk: kol }); });
  const sk = (kaba) => { const T = new Takim(); sekerlik((m, ...a) => T.ekle(M[m], ...a), 0, 0, 0, rng(17), kaba); return T.kur(); };
  new Ornekler(sahne, masaKur().kur(), masaKur(true).kur(), ms, { mesafe: 11, yansima: true }); new Ornekler(sahne, sandalyeKur().kur(), sandalyeKur(true).kur(), ss, { mesafe: 9, yansima: true }); new Ornekler(sahne, sk(false), sk(true), ks, { mesafe: 5, gorus: 45 }); return out;
}
