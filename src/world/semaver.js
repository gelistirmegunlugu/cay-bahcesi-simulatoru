// Dev semaver: odunlu paslanmaz kazan. Ölçüler ürün fotoğrafından alındı (toplam boy 5.86 m).
// Açı düzeni: a = 0 ön yüz (+z), a = 90° sağ yan (+x)
import * as THREE from 'three';
import { Takim, rng, silindir, yuvarlak, torna, boru, loft, lerp, smooth } from '../core/geo.js';
import { M } from '../core/malzeme.js';
import { Ornekler } from '../core/ornek.js';
import * as Y from './layout.js';

const RAD = Math.PI / 180, R = 0.663; // gövde yarıçapı
const uvOlcek = (g, a, b) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); return g; };
const kutup = (a, r, y) => [Math.sin(a * RAD) * r, y, Math.cos(a * RAD) * r];
const sac = (pts, seg = 96) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return uvOlcek(torna(pts, seg), 4, L); };
// sac üstüne basılmış bilezik kesiti
const bilezik = (r, y, cik, boy, n = 10) => { const p = [[r, y - boy * 0.62]]; for (let i = 0; i <= n; i++) { const q = i / n * Math.PI; p.push([r + 0.002 + Math.sin(q) * cik, y - Math.cos(q) * boy / 2]); } p.push([r, y + boy * 0.62]); return p; };
// yuvarlatılmış dikdörtgenin içine uzaklık (içerisi +)
const icUzak = (x, y, x0, y0, x1, y1, k) => { const qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + k, qy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + k; return k - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0); };
const tepe = (d, w) => Math.exp(-((d / w) ** 2));

// Kapak yüzündeki kabartma yazı: canvas'a çizilir, yükseklik olarak okunur
function kabartma(w, h, ciz) {
  const c = document.createElement('canvas'), s = 700; c.width = Math.round(w * s); c.height = Math.round(h * s);
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(s, s); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; ciz(g);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const oku = (i, j) => (i < 0 || j < 0 || i >= c.width || j >= c.height ? 0 : d[(j * c.width + i) * 4 + 3] / 255);
  return (x, y) => { let t = 0; for (let k = -2; k <= 2; k++) for (let m = -2; m <= 2; m++) t += oku(Math.round(x * s + k * 2.4), Math.round((h - y) * s + m * 2.4)); return smooth(0.08, 0.92, t / 25); }; // komşu ortalaması: pres kenarı yumuşak olsun
}
function yildiz(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.5708, q = i & 1 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }

// Gövdeye oturan bombeli kapak: yuk(x, y, d) kapak yüzünün kabartması (metre)
function kapak(a0, a1, y0, y1, yuk, adim) {
  const w = (a1 - a0) * RAD * R, h = y1 - y0;
  const eksen = (L) => { const n = Math.round(L / adim), p = [0, 0.003, 0.006, 0.009, 0.012]; for (let i = 0; i <= n; i++) p.push(lerp(0.017, L - 0.017, i / n)); for (const k of [0.012, 0.009, 0.006, 0.003, 0]) p.push(L - k); return p; };
  const xs = eksen(w), rows = eksen(h).map(y => xs.map(x => { const d = icUzak(x, y, 0, 0, w, h, 0.045), k = smooth(0, 0.012, d); return kutup(a0 + x / w * (a1 - a0), R - 0.012 + k * 0.046 + (d > 0.008 ? yuk(x, y, d) : 0), y0 + y); }));
  return uvOlcek(loft(rows), w, h);
}
// Dikey duran bükme lama: yol = [[x, z], ...]
function lama(yol, boy, kal) {
  const c = new THREE.CatmullRomCurve3(yol.map(p => new THREE.Vector3(p[0], 0, p[1])), false, 'centripetal').getPoints(yol.length * 7), ic = [], dis = [];
  c.forEach((p, i) => { const t = c[Math.min(i + 1, c.length - 1)].clone().sub(c[Math.max(i - 1, 0)]).normalize(); dis.push([p.x + t.z * kal / 2, -(p.z - t.x * kal / 2)]); ic.push([p.x - t.z * kal / 2, -(p.z + t.x * kal / 2)]); });
  const s = new THREE.Shape([...dis, ...ic.reverse()].map(p => new THREE.Vector2(...p)));
  return new THREE.ExtrudeGeometry(s, { depth: boy, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 1, steps: 1 }).rotateX(-Math.PI / 2).translate(0, -boy / 2, 0);
}

export function semaverKur(sahne, carp) {
  const T = new Takim(), e = (m, ...a) => T.ekle(M[m], ...a), { x, z } = Y.SEMAVER, r = rng(4);
  T.it([x, 0, z]);
  etek(e); govde(e); const Ky = new Takim(), Ku = new Takim(); kapaklar(e, (f) => { Ky.ekle(M.galvaniz, f(1)); Ku.ekle(M.galvaniz, f(4)); }); new Ornekler(sahne, Ky.kur(), Ku.kur(), [new THREE.Matrix4().makeTranslation(x, 0, z)], { mesafe: 9, yansima: true }); musluk(T, e); ustTakim(T, e);
  T.cek();
  odunluk(e, x, z, r);
  sahne.add(T.kur()); carp.push({ x, z, r: 0.84 }, { x: x + 2.05, z: z + 0.1, r: 0.5 }, { x: x + 1.95, z: z - 1.1, r: 0.3 });
  // ızgaranın altından yere vuran ateş ışığı
  const isik = new THREE.PointLight(0xff7a2a, 1, 1.5, 1.8); isik.position.set(x, 0.3, z + 0.25); sahne.add(isik);
  return { konum: new THREE.Vector3(x, 1.7, z), baca: new THREE.Vector3(x, 5.9, z), buhar: new THREE.Vector3(x, 4.3, z), guncelle(dt, t) { isik.intensity = 0.9 + Math.sin(t * 11) * 0.12 + Math.sin(t * 23.7) * 0.1; } };
}

// Dört ayaklı pres etek: önde ve arkada geniş, yanlarda dar kemer
function etek(e) {
  const UST = 0.51, KEMER = 0.31, aci = []; // [açı, alt kenar yüksekliği]
  const kemer = (m, yari) => { for (let i = 0; i <= 36; i++) { const t = Math.sin((i / 36 - 0.5) * Math.PI); aci.push([m + t * yari, KEMER * (1 - Math.abs(t) ** 2.5) ** 0.62]); } };
  for (const [m, y] of [[0, 42], [90, 21], [180, 42], [270, 21]]) { kemer(m, y); const s = m + y, son = m + 90 - (y === 42 ? 21 : 42); for (let i = 1; i < 8; i++) aci.push([lerp(s, son, i / 8), 0]); }
  aci.push([aci[0][0] + 360, aci[0][1]]);
  const cap = (y) => lerp(0.672, 0.713, smooth(0, 0.36, y)) + 0.026 * (1 - smooth(0, 0.035, y)), rows = [];
  for (let i = 0; i <= 26; i++) { const t = (i / 26) ** 1.5; rows.push(aci.map(([a, b]) => { const y = lerp(b, UST - 0.012, t); return kutup(a, cap(y), y); })); }
  e('galvaniz', uvOlcek(loft(rows), 4.4, 0.5));
  e('galvaniz', boru(aci.slice(0, -1).map(([a, b]) => kutup(a, cap(b), b + 0.004)), 0.007, 420, 6, true));
  e('galvaniz', sac([[0.713, UST - 0.014], [0.716, UST - 0.004], [0.712, UST + 0.006], [0.7, UST + 0.01], [0.67, UST + 0.004], [R - 0.01, UST]]));
  e('mat', silindir(R - 0.01, R - 0.01, 0.01, 48), [0, 0.45, 0], undefined, 1, 0x1a1a1a); // taban sacı
  for (const a of [-37, 36]) e('galvaniz', new THREE.ConeGeometry(0.018, 0.045, 4), kutup(a, 0.69, UST + 0.028));
}

function govde(e) {
  // ateşlik (külhan) + ortadaki çift boğum + kazan + üst kenar kıvrımı
  e('paslanmaz', sac([[R, 0.5], ...bilezik(R, 0.965, 0.016, 0.05), ...bilezik(R, 1.168, 0.016, 0.05), [R, 1.4], [R, 1.86], ...bilezik(R, 1.935, 0.041, 0.085, 14)]));
  e('paslanmaz', sac([[0.672, 1.975], [0.682, 2.0], [0.684, 2.03], [0.678, 2.06], ...bilezik(0.668, 2.1, 0.038, 0.04, 12), [R, 2.14], [R, 2.3], [R, 2.5], ...bilezik(R, 2.575, 0.012, 0.03, 8), ...bilezik(R, 2.62, 0.018, 0.035, 8), [R, 2.7], [R, 3.3], [R, 3.9], [R, 3.985]]));
  e('paslanmaz', sac([[R, 3.98], [0.674, 4.005], [0.695, 4.02], [0.706, 4.04], [0.708, 4.062], [0.7, 4.084], [0.684, 4.096], [0.666, 4.092], [0.652, 4.078]]));
  e('paslanmaz', sac([[0.652, 4.078], [0.63, 4.076], [0.6, 4.092], [0.5, 4.108], [0.36, 4.124], [0.28, 4.134], [0.25, 4.146], [0.238, 4.17], [0.232, 4.175]]));
  // sacın birleştiği yerdeki koyu yarıklar
  for (const y of [1.128, 0.925]) for (const a of [-63, 117]) e('mat', new THREE.LatheGeometry([[R + 0.0015, y - 0.011], [R + 0.0035, y], [R + 0.0015, y + 0.011]].map(p => new THREE.Vector2(...p)), 40, a * RAD, 124 * RAD), undefined, undefined, undefined, 0x0b0b0c);
  // arkadaki kenet dikişi
  for (const [y0, y1] of [[1.2, 1.88], [2.65, 3.97]]) e('paslanmaz', yuvarlak(0.03, y1 - y0, 0.008, 0.003), [0, (y0 + y1) / 2, -R]);
}

// ek: kabartmalı yüzler, k yüz ağının kaç kat seyrek olacağı
function kapaklar(e, ek) {
  // ateş kapağı
  { const a0 = -48, a1 = 37, y0 = 1.15, y1 = 1.88, w = (a1 - a0) * RAD * R, h = y1 - y0, X0 = w * 0.107, X1 = w * 0.88, yy = (t) => h * (1 - t);
    const yazi = kabartma(w, h, (g) => { const m = (X0 + X1) / 2; g.font = '700 0.125px Rubik, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '0.028px'; g.fillText('TOKAT', m + 0.014, h * 0.292); for (let i = 0; i < 5; i++) yildiz(g, m + (i - 2) * 0.125, h * 0.735, 0.046); });
    ek((k) => kapak(a0, a1, y0, y1, (px, py, d) => { const p = icUzak(px, py, X0, yy(0.895), X1, yy(0.155), 0.035), u = icUzak(px, py, X0, yy(0.43), X1, yy(0.155), 0.03), l = icUzak(px, py, X0, yy(0.895), X1, yy(0.585), 0.03); return tepe(d - 0.022, 0.012) * 0.012 + tepe(p, 0.009) * 0.009 + smooth(0, 0.012, u) * 0.004 + smooth(0, 0.012, l) * 0.004 + (tepe(u, 0.008) + tepe(l, 0.008)) * 0.004 + yazi(px, py) * 0.012; }, 0.0038 * k));
    e('celik', silindir(0.013, 0.013, 0.6, 12), kutup(a0 - 2, R + 0.012, 1.515)); for (const y of [1.3, 1.515, 1.73]) { e('galvaniz', silindir(0.018, 0.018, 0.075, 14), kutup(a0 - 2, R + 0.012, y)); e('galvaniz', yuvarlak(0.075, 0.05, 0.008, 0.003), kutup(a0 + 2, R + 0.044, y), [0, (a0 + 2) * RAD, 0]); }
    mandal(e, 1.497); }
  // kül kapağı
  { const a0 = -32, a1 = 32, y0 = 0.535, y1 = 1.0, w = (a1 - a0) * RAD * R, h = y1 - y0, X0 = w * 0.15, X1 = w * 0.845, yy = (t) => h * (1 - t);
    const yazi = kabartma(w, h, (g) => { const m = (X0 + X1) / 2; g.font = '700 0.055px Rubik, sans-serif'; if ('letterSpacing' in g) g.letterSpacing = '0.02px'; g.fillText('TOKAT', m, h * 0.27); for (let i = 0; i < 7; i++) yildiz(g, m + (i - 3) * 0.055, h * 0.6, 0.017); });
    ek((k) => kapak(a0, a1, y0, y1, (px, py, d) => { const p = icUzak(px, py, X0, yy(0.82), X1, yy(0.15), 0.03); return tepe(d - 0.02, 0.011) * 0.011 + tepe(p, 0.008) * 0.008 + smooth(0, 0.012, p) * 0.004 + yazi(px, py) * 0.009; }, 0.0036 * k));
    for (const a of [-18, -10.1, -2.4, 5.5, 13.3]) { const y = y0 + h * 0.265; e('mat', silindir(0.019, 0.019, 0.004, 20), kutup(a, R + 0.0385, y), [Math.PI / 2, 0, -a * RAD], 1, 0x060606); }
    e('galvaniz', yuvarlak(0.05, 0.4, 0.012, 0.004), kutup(-35.3, R + 0.006, 0.775), [0, -35.3 * RAD, 0]); e('celik', silindir(0.011, 0.011, 0.42, 12), kutup(-33.4, R + 0.018, 0.775)); for (let i = 0; i < 6; i++) e('celik', new THREE.SphereGeometry(0.008, 10, 8), kutup(-35.8, R + 0.013, 0.61 + i * 0.066));
    mandal(e, 0.79); }
}
// Yaylı kapak mandalı: perçinli lama + gövdedeki tırnak
function mandal(e, y) {
  const P = (a, q) => { const p = kutup(a, q, 0); return [p[0], p[2]]; }, q = R + 0.056;
  e('galvaniz', lama([P(13, q), P(20, q), P(27, q), P(34, q + 0.006), P(40, q + 0.02), P(45, q + 0.012), P(49, q + 0.03), [0.63, 0.47], [0.675, 0.475], [0.705, 0.45], [0.7, 0.425]], 0.055, 0.007), [0, y, 0]);
  e('celik', yuvarlak(0.012, 0.062, 0.02, 0.003), kutup(13, q, y), [0, 13 * RAD, 0]);
  e('celik', silindir(0.017, 0.02, 0.014, 18), kutup(17, q + 0.008, y), [Math.PI / 2, 0, -17 * RAD]);
  e('celik', yuvarlak(0.052, 0.2, 0.009, 0.003), kutup(43.5, R + 0.007, y - 0.035), [0, 43.5 * RAD, 0], 1, 0x8a8d90);
  for (const s of [-1, 1]) e('celik', yuvarlak(0.05, 0.012, 0.1, 0.003), kutup(43.5, R + 0.052, y + s * 0.038), [0, 43.5 * RAD, 0]);
  e('celik', new THREE.SphereGeometry(0.009, 10, 8), kutup(43.5, R + 0.013, y - 0.11));
}

function musluk(T, e) {
  T.it([0.05, 2.2, R], [0, 4 * RAD, 0]);
  e('krom', torna([[0, 0], [0.052, 0], [0.052, 0.012], [0.036, 0.018], [0.024, 0.024], [0.024, 0.1], [0, 0.1]], 28).rotateX(Math.PI / 2)); e('krom', silindir(0.036, 0.036, 0.022, 6), [0, 0, 0.034], [Math.PI / 2, 0, 0]);
  // kırmızı plastik gövde, üstte krom mil, altta krom ağız
  e('plastik', torna([[0, -0.115], [0.03, -0.115], [0.034, -0.1], [0.037, -0.05], [0.05, -0.02], [0.062, 0.02], [0.062, 0.055], [0.052, 0.082], [0.034, 0.098], [0, 0.104]], 32), [0, 0, 0.135], undefined, 1, 0xd0141c);
  e('plastik', silindir(0.042, 0.046, 0.05, 24), [0, 0.012, 0.09], [Math.PI / 2, 0, 0], 1, 0xd0141c);
  e('krom', torna([[0, 0.09], [0.026, 0.09], [0.03, 0.102], [0.03, 0.128], [0.018, 0.136], [0.012, 0.15], [0.012, 0.19], [0.02, 0.196], [0.02, 0.208], [0.008, 0.22], [0, 0.222]], 24), [0, 0, 0.135]);
  e('krom', torna([[0.017, -0.226], [0.024, -0.228], [0.027, -0.22], [0.025, -0.15], [0.029, -0.14], [0.029, -0.108], [0, -0.108]], 24), [0, 0, 0.135]); e('mat', silindir(0.017, 0.017, 0.002, 16), [0, -0.222, 0.135], undefined, 1, 0x0a0a0a);
  // sağa uzanan yassı kol
  const yol = new THREE.CatmullRomCurve3([[0.02, 0.05], [0.07, 0.065], [0.12, 0.1], [0.19, 0.125], [0.29, 0.132], [0.385, 0.14]].map(p => new THREE.Vector3(p[0], p[1], 0))), rows = [], n = 36;
  for (let i = 0; i <= n; i++) { const t = i / n, p = yol.getPointAt(t), d = yol.getTangentAt(t), son = Math.sqrt(1 - Math.max(0, (t - 0.93) / 0.071) ** 2), hy = lerp(0.027, 0.011, smooth(0, 0.45, t)) * son, hz = lerp(0.03, 0.026, t) * son, row = []; for (let j = 0; j < 16; j++) { const a = j / 16 * 6.2832, c = Math.cos(a), s = Math.sin(a), u = Math.sign(c) * Math.abs(c) ** 0.6 * hy, v = Math.sign(s) * Math.abs(s) ** 0.6 * hz; row.push([p.x - d.y * u, p.y + d.x * u, 0.135 + v]); } rows.push(row); }
  e('plastik', loft(rows, { kapali: true, bas: true, son: true }), undefined, undefined, undefined, 0xd8161e);
  T.cek();
  e('celik', silindir(0.01, 0.01, 0.006, 12), [0.03, 2.597, R + 0.014], [Math.PI / 2, 0, 0]);
}

function ustTakim(T, e) {
  // iki parça soba borusu; ağzı açık, içi isli
  e('paslanmaz', sac([[0.229, 4.13], [0.229, 4.2], ...bilezik(0.227, 4.27, 0.015, 0.036, 8), [0.227, 4.4], [0.227, 5.0], [0.227, 5.55], ...bilezik(0.227, 5.655, 0.015, 0.036, 8), [0.227, 5.75], [0.227, 5.856], [0.225, 5.86], [0.222, 5.856]], 64));
  e('mat', sac([[0.222, 5.857], [0.221, 5.7], [0.221, 5.3], [0, 5.3]], 40), undefined, undefined, undefined, 0x24211f);
  // demlik yuvalarının üstünde iki çanak
  for (const s of [-1, 1]) { T.it([s * 0.508, 4.106, 0]);
    e('paslanmaz', torna([[0.19, -0.02], [0.184, 0.008], [0.17, 0.016], [0.156, 0.014], [0.15, 0.004]], 48));
    e('paslanmaz', torna([[0, 0.02], [0.128, 0.02], [0.138, 0.026], [0.146, 0.04], [0.208, 0.15], [0.218, 0.156], [0.229, 0.156], [0.232, 0.161], [0.228, 0.166], [0.214, 0.166], [0.203, 0.158], [0.14, 0.044], [0.128, 0.032], [0, 0.03]], 56)); T.cek(); }
  // tel kulplar, bordo ahşap tutamak
  for (const s of [-1, 1]) {
    const on = [[0.6, 3.83, 0.302], [0.622, 3.89, 0.292], [0.69, 3.93, 0.255], [0.712, 3.985, 0.222], [0.722, 4.045, 0.206], [0.79, 4.088, 0.2], [0.85, 4.1, 0.197], [0.866, 4.1, 0.17], [0.866, 4.1, 0.1]], tam = [...on, ...on.map(p => [p[0], p[1], -p[2]]).reverse()].map(p => [p[0] * s, p[1], p[2]]);
    e('krom', boru(tam, 0.0125, 120, 10));
    e('boya', torna([[0.013, -0.17], [0.036, -0.17], [0.046, -0.16], [0.054, -0.12], [0.059, -0.05], [0.06, 0], [0.059, 0.05], [0.054, 0.12], [0.046, 0.16], [0.036, 0.17], [0.013, 0.17]], 28), [s * 0.866, 4.1, 0], [Math.PI / 2, 0, 0], 1, 0x6e1226);
    for (const o of [-1, 1]) { const a = s * (90 - o * 26.5); e('galvaniz', yuvarlak(0.075, 0.17, 0.01, 0.004), kutup(a, R + 0.005, 3.82), [0, a * RAD, 0]); e('galvaniz', silindir(0.019, 0.019, 0.07, 14), kutup(a, R + 0.013, 3.85)); for (const k of [-0.055, 0.075]) e('krom', new THREE.SphereGeometry(0.0105, 12, 8), kutup(a, R + 0.011, 3.81 + k)); }
  }
}

function odunluk(e, x, z, r) {
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6 - k; i++) { const px = x + 2.05, pz = z + 0.5 - (6 - k) * 0.08 + i * 0.165, py = 0.08 + k * 0.142; e('kabuk', silindir(0.075, 0.08, 0.6, 9), [px, py, pz], [r() * 6, 0, 1.57]); for (const s of [-1, 1]) e('mat', silindir(0.07, 0.07, 0.006, 9), [px + s * 0.301, py, pz], [0, 0, 1.57], 1, 0xd8a868); }
  e('kabuk', silindir(0.24, 0.27, 0.42, 14), [x + 1.95, 0.21, z - 1.1]); e('mat', silindir(0.235, 0.235, 0.01, 14), [x + 1.95, 0.422, z - 1.1], undefined, 1, 0xd2a266);
  e('kereste', silindir(0.016, 0.02, 0.7, 8), [x + 2.13, 0.66, z - 1.1], [0, 0, -0.75]); e('celik', yuvarlak(0.19, 0.03, 0.12, 0.01), [x + 1.93, 0.45, z - 1.1], [0, 0, -0.75]);
}
